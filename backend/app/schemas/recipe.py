from pydantic import BaseModel, HttpUrl
from typing import Optional
from datetime import datetime
import uuid

class RecipeBase(BaseModel):
    title: str
    description: Optional[str] = None
    instructions: Optional[str] = None
    image_url: Optional[str] = None
    is_public: bool = True

class RecipeCreate(RecipeBase):
    user_id: uuid.UUID

class IngredientInput(BaseModel):
    name: str
    quantity: Optional[str] = None
    unit: Optional[str] = None

class RecipeCreateIn(BaseModel):
    title: str
    description: Optional[str] = None
    instructions: Optional[str] = None
    image_url: Optional[str] = None
    is_public: bool = True
    tags: Optional[list[str]] = None
    ingredients: Optional[list[IngredientInput]] = None

class RecipeUpdateIn(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    instructions: Optional[str] = None
    image_url: Optional[str] = None
    is_public: Optional[bool] = None
    tags: Optional[list[str]] = None
    ingredients: Optional[list[IngredientInput]] = None

class RecipeResponse(RecipeBase):
    id: uuid.UUID
    user_id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
