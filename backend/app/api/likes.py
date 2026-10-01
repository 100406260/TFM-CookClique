from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import exists, func
import uuid

from ..db import get_db
from ..models import RecipeLike, Recipe
from pydantic import BaseModel

router = APIRouter(prefix="/likes", tags=["likes"])

class LikeToggleIn(BaseModel):
    recipe_id: uuid.UUID
    user_id: uuid.UUID

class LikeToggleOut(BaseModel):
    recipe_id: uuid.UUID
    is_liked: bool
    likes_count: int

@router.post("/toggle", response_model=LikeToggleOut, status_code=200)
def toggle_like(payload: LikeToggleIn, db: Session = Depends(get_db)):
    
    recipe = db.query(Recipe).filter(Recipe.id == payload.recipe_id).first()
    if not recipe:
        raise HTTPException(status_code=404, detail="Receta no encontrada")

    
    exists_like = db.query(
        exists().where(
            (RecipeLike.user_id == payload.user_id) &
            (RecipeLike.recipe_id == payload.recipe_id)
        )
    ).scalar()

    if exists_like:
        
        db.query(RecipeLike).filter(
            (RecipeLike.user_id == payload.user_id) &
            (RecipeLike.recipe_id == payload.recipe_id)
        ).delete()
        db.commit()
        is_liked = False
    else:
        
        db.add(RecipeLike(user_id=payload.user_id, recipe_id=payload.recipe_id))
        db.commit()
        is_liked = True

    likes_count = db.query(func.count(RecipeLike.user_id)).filter(
        RecipeLike.recipe_id == payload.recipe_id
    ).scalar() or 0

    return LikeToggleOut(
        recipe_id=payload.recipe_id,
        is_liked=is_liked,
        likes_count=int(likes_count),
    )
