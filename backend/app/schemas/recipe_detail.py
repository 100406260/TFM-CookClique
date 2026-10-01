from pydantic import BaseModel, HttpUrl, ConfigDict
from typing import Optional, List
from datetime import datetime
import uuid

class AuthorMini(BaseModel):
    id: uuid.UUID
    username: str
    profile_picture_url: Optional[str] = None

class IngredientOut(BaseModel):
    id: uuid.UUID
    name: str
    quantity: Optional[str] = None
    unit: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)


class CommentAuthor(BaseModel):
    id: uuid.UUID
    username: str
    profile_picture_url: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class CommentOut(BaseModel):
    id: uuid.UUID
    content: str
    created_at: datetime
    author: CommentAuthor

    model_config = ConfigDict(from_attributes=True)
class TagOut(BaseModel):
    id: uuid.UUID
    name: str

    model_config = ConfigDict(from_attributes=True)

class RecipeDetail(BaseModel):
    id: uuid.UUID
    title: str
    description: Optional[str] = None
    instructions: Optional[str] = None
    image_url: Optional[str] = None
    is_public: bool = True
    created_at: datetime
    author: AuthorMini
    ingredients: List[IngredientOut] = []
    comments: List[CommentOut] = []
    tags: List[TagOut] = []
    likes_count: int = 0
    comments_count: int = 0
    is_liked_by_me: bool = False
    is_saved_by_me: bool = False

    model_config = ConfigDict(from_attributes=True)
