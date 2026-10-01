# backend/app/schemas/feed.py
from pydantic import BaseModel, HttpUrl, ConfigDict
from typing import Optional
from datetime import datetime
import uuid

class FeedAuthor(BaseModel):
    id: uuid.UUID
    username: str
    profile_picture_url: Optional[str] = None

class FeedItem(BaseModel):
    id: uuid.UUID
    title: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    created_at: datetime
    author: FeedAuthor
    likes_count: int = 0
    comments_count: int = 0
    is_liked_by_me: bool = False
    is_saved_by_me: bool = False

    model_config = ConfigDict(from_attributes=True)
