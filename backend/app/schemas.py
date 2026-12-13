from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class SignupIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    studio_name: str | None = None


class PhotographerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: EmailStr
    studio_name: str | None


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"


class EventIn(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    event_date: date | None = None


class EventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    event_date: date | None
    public_token: str
    created_at: datetime
