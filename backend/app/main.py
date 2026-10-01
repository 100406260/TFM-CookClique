import os
from pathlib import Path
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from starlette.middleware.cors import CORSMiddleware

from .api import (
    auth_router,
    users_router,
    recipes_router,
    ingredients_router,
    tags_router,
    feed_router,
    likes_router,
    comments_router,
    edamam_router,
    upload_router,
    themealdb_router,
)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Servir archivos estáticos subidos localmente
UPLOAD_DIR = Path(__file__).resolve().parents[1] / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/static/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="static_uploads")

# Routers
app.include_router(auth_router)
app.include_router(users_router)
app.include_router(recipes_router)
app.include_router(ingredients_router)
app.include_router(tags_router)
app.include_router(feed_router)
app.include_router(likes_router)
app.include_router(comments_router)
app.include_router(edamam_router)
app.include_router(upload_router)
app.include_router(themealdb_router)

@app.get("/ping")
def ping():
    return {"ok": True}
