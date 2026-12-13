from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models, schemas, security
from ..database import get_db

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/signup", response_model=schemas.PhotographerOut, status_code=201)
def signup(data: schemas.SignupIn, db: Session = Depends(get_db)):
    email = data.email.lower()
    if db.scalar(select(models.Photographer).where(models.Photographer.email == email)):
        raise HTTPException(400, "Email already registered")
    user = models.Photographer(
        name=data.name,
        email=email,
        password_hash=security.hash_password(data.password),
        studio_name=data.studio_name,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/login", response_model=schemas.TokenOut)
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.scalar(
        select(models.Photographer).where(models.Photographer.email == form.username.lower())
    )
    if not user or not security.verify_password(form.password, user.password_hash):
        raise HTTPException(401, "Wrong email or password")
    return {"access_token": security.create_token(user.id)}


@router.get("/me", response_model=schemas.PhotographerOut)
def me(user: models.Photographer = Depends(security.get_current_photographer)):
    return user
