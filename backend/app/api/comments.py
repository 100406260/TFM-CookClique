# app/api/comments.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List
import uuid

from ..db import get_db
from ..models import RecipeComment, User  # Asegúrate de tener estos modelos
from ..schemas.comment import CommentCreate, CommentOut, CommentAuthorOut

router = APIRouter(prefix="/comments", tags=["comments"])

@router.get("/by-recipe/{recipe_id}", response_model=List[CommentOut])
def list_comments_by_recipe(recipe_id: uuid.UUID, db: Session = Depends(get_db)):
    rows = (
        db.query(RecipeComment, User)
        .join(User, User.id == RecipeComment.user_id)
        .filter(RecipeComment.recipe_id == recipe_id)
        .order_by(desc(RecipeComment.created_at))
        .all()
    )
    return [
        CommentOut(
            id=c.id,
            content=c.content,
            created_at=c.created_at,
            author=CommentAuthorOut(
                id=u.id,
                username=u.username,
                profile_picture_url=u.profile_picture_url,
            ),
        )
        for c, u in rows
    ]

@router.post("/", response_model=CommentOut, status_code=status.HTTP_201_CREATED)
def create_comment(payload: CommentCreate, db: Session = Depends(get_db)):
    if not payload.content.strip():
        raise HTTPException(status_code=400, detail="El contenido no puede estar vacío")

    user = db.query(User).get(payload.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    c = RecipeComment(
        recipe_id=payload.recipe_id,
        user_id=payload.user_id,
        content=payload.content.strip(),
    )
    db.add(c)
    db.commit()
    db.refresh(c)

    return CommentOut(
        id=c.id,
        content=c.content,
        created_at=c.created_at,
        author=CommentAuthorOut(
            id=user.id,
            username=user.username,
            profile_picture_url=user.profile_picture_url,
        ),
    )
