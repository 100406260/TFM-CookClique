# app/schemas/comments.py
from pydantic import BaseModel
from pydantic.config import ConfigDict
from typing import Optional, List
from datetime import datetime
import uuid

class CommentAuthorOut(BaseModel):
    id: uuid.UUID
    username: str
    profile_picture_url: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class CommentOut(BaseModel):
    id: uuid.UUID
    content: str
    created_at: datetime
    author: CommentAuthorOut

    model_config = ConfigDict(from_attributes=True)

class CommentCreate(BaseModel):
    recipe_id: uuid.UUID
    user_id: uuid.UUID
    content: str
