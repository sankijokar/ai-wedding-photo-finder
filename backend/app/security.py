from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from . import models
from .config import settings
from .database import get_db

oauth2 = OAuth2PasswordBearer(tokenUrl="/auth/login")


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode()[:72], bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode()[:72], hashed.encode())


def create_token(photographer_id: int) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.token_expire_minutes)
    return jwt.encode({"sub": str(photographer_id), "exp": expire}, settings.secret_key, algorithm="HS256")


def get_current_photographer(token: str = Depends(oauth2), db: Session = Depends(get_db)):
    error = HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or expired token")
    try:
        data = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
        user_id = int(data["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        raise error
    user = db.get(models.Photographer, user_id)
    if not user:
        raise error
    return user


def create_photo_access_token(event_id: int, photo_ids: list[int] | None = None, minutes: int = 120) -> str:
    """Photo dekhne ka chhota pass. photo_ids=None matlab us event ki saari photos (photographer)."""
    expire = datetime.now(timezone.utc) + timedelta(minutes=minutes)
    payload = {"typ": "photo", "event": event_id, "exp": expire}
    if photo_ids is None:
        payload["all"] = True
    else:
        payload["photos"] = photo_ids
    return jwt.encode(payload, settings.secret_key, algorithm="HS256")


def read_photo_access_token(token: str) -> dict:
    try:
        data = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Photo link expired. Please search again.")
    if data.get("typ") != "photo":
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid photo link")
    return data


def create_photo_access_token(event_id: int, photo_ids: list[int] | None = None, minutes: int = 120) -> str:
    """Photo dekhne ka chhota pass. photo_ids=None matlab us event ki saari photos (photographer)."""
    expire = datetime.now(timezone.utc) + timedelta(minutes=minutes)
    payload = {"typ": "photo", "event": event_id, "exp": expire}
    if photo_ids is None:
        payload["all"] = True
    else:
        payload["photos"] = photo_ids
    return jwt.encode(payload, settings.secret_key, algorithm="HS256")


def read_photo_access_token(token: str) -> dict:
    try:
        data = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Photo link expired. Please search again.")
    if data.get("typ") != "photo":
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid photo link")
    return data
