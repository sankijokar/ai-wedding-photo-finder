import uuid
from pathlib import Path

import numpy as np
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import face, models, security
from ..database import get_db
from .events import get_own_event

STORAGE = Path(__file__).resolve().parent.parent.parent / "storage"
ALLOWED = {".jpg", ".jpeg", ".png", ".webp"}
MAX_BYTES = 15 * 1024 * 1024

router = APIRouter(tags=["photos"])


@router.post("/events/{event_id}/photos", status_code=201)
def upload_photos(
    event_id: int,
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
    user: models.Photographer = Depends(security.get_current_photographer),
):
    event = get_own_event(db, event_id, user)
    folder = STORAGE / "events" / str(event.id)
    folder.mkdir(parents=True, exist_ok=True)
    saved, skipped = [], []
    for f in files:
        ext = Path(f.filename or "").suffix.lower()
        data = f.file.read(MAX_BYTES + 1)
        if ext not in ALLOWED or len(data) > MAX_BYTES:
            skipped.append({"file": f.filename, "reason": "bad type or bigger than 15MB"})
            continue
        img = face.read_image(data)
        if img is None:
            skipped.append({"file": f.filename, "reason": "not a valid image"})
            continue
        name = f"{uuid.uuid4().hex}{ext}"
        (folder / name).write_bytes(data)
        embeddings = face.face_embeddings(img)
        photo = models.Photo(
            event_id=event.id,
            filename=name,
            original_name=f.filename or name,
            face_count=len(embeddings),
        )
        db.add(photo)
        db.flush()
        for e in embeddings:
            db.add(models.FaceEmbedding(photo_id=photo.id, embedding=e.tobytes()))
        db.commit()
        saved.append({"id": photo.id, "faces": len(embeddings)})
    return {"saved": saved, "skipped": skipped}


@router.get("/events/{event_id}/photos")
def list_photos(
    event_id: int,
    db: Session = Depends(get_db),
    user: models.Photographer = Depends(security.get_current_photographer),
):
    event = get_own_event(db, event_id, user)
    rows = db.scalars(
        select(models.Photo).where(models.Photo.event_id == event.id).order_by(models.Photo.id)
    ).all()
    return [{"id": p.id, "original_name": p.original_name, "faces": p.face_count} for p in rows]


@router.post("/public/events/{token}/match")
def match_selfie(
    token: str,
    consent: bool = Form(...),
    selfie: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    event = db.scalar(
        select(models.Event).where(models.Event.public_token == token, models.Event.is_active == True)  # noqa: E712
    )
    if not event:
        raise HTTPException(404, "Event not found")
    if not consent:
        raise HTTPException(400, "Consent is required to match your selfie")
    data = selfie.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(400, "Selfie too large")
    img = face.read_image(data)
    if img is None:
        raise HTTPException(400, "Not a valid image")
    faces = face.face_embeddings(img)
    if not faces:
        raise HTTPException(400, "No face found in selfie")

    guest = models.Guest(event_id=event.id)
    db.add(guest)
    db.flush()
    db.add(models.Consent(guest_id=guest.id, event_id=event.id, consent_given=True, text_version="v1"))
    db.commit()

    query = faces[0]  # sabse bada chehra
    rows = db.execute(
        select(models.FaceEmbedding.photo_id, models.FaceEmbedding.embedding)
        .join(models.Photo, models.Photo.id == models.FaceEmbedding.photo_id)
        .where(models.Photo.event_id == event.id)
    ).all()
    best = {}
    for photo_id, blob in rows:
        score = float(np.dot(query, np.frombuffer(blob, dtype=np.float32)))
        if score >= face.MATCH_THRESHOLD and score > best.get(photo_id, -1):
            best[photo_id] = score
    matches = sorted(best.items(), key=lambda x: -x[1])
    return {
        "matches": [
            {"photo_id": pid, "score": round(s, 3), "url": f"/public/events/{token}/photos/{pid}"}
            for pid, s in matches
        ]
    }


@router.get("/public/events/{token}/photos/{photo_id}")
def public_photo(token: str, photo_id: int, db: Session = Depends(get_db)):
    photo = db.scalar(
        select(models.Photo)
        .join(models.Event, models.Event.id == models.Photo.event_id)
        .where(
            models.Photo.id == photo_id,
            models.Event.public_token == token,
            models.Event.is_active == True,  # noqa: E712
        )
    )
    if not photo:
        raise HTTPException(404, "Photo not found")
    return FileResponse(STORAGE / "events" / str(photo.event_id) / photo.filename)
