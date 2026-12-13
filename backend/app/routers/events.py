import io
import secrets

import qrcode
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models, schemas, security
from ..config import settings
from ..database import get_db

router = APIRouter(prefix="/events", tags=["events"])


def get_own_event(db: Session, event_id: int, user: models.Photographer) -> models.Event:
    event = db.get(models.Event, event_id)
    if not event or event.photographer_id != user.id:
        raise HTTPException(404, "Event not found")
    return event


@router.post("", response_model=schemas.EventOut, status_code=201)
def create_event(
    data: schemas.EventIn,
    db: Session = Depends(get_db),
    user: models.Photographer = Depends(security.get_current_photographer),
):
    event = models.Event(
        photographer_id=user.id,
        title=data.title,
        event_date=data.event_date,
        public_token=secrets.token_urlsafe(8),
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@router.get("", response_model=list[schemas.EventOut])
def list_events(
    db: Session = Depends(get_db),
    user: models.Photographer = Depends(security.get_current_photographer),
):
    query = select(models.Event).where(models.Event.photographer_id == user.id).order_by(models.Event.id.desc())
    return db.scalars(query).all()


@router.get("/{event_id}/qr")
def event_qr(
    event_id: int,
    db: Session = Depends(get_db),
    user: models.Photographer = Depends(security.get_current_photographer),
):
    event = get_own_event(db, event_id, user)
    image = qrcode.make(f"{settings.frontend_url}/e/{event.public_token}")
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    return Response(buffer.getvalue(), media_type="image/png")
