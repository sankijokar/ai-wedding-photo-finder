from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import models  # noqa: F401  (tables register hone ke liye)
from .database import Base, engine
from .routers import auth, events, photos

Base.metadata.create_all(bind=engine)

app = FastAPI(title="AI Wedding Photo Finder")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(events.router)
app.include_router(photos.router)


@app.get("/health")
def health():
    return {"status": "ok"}
