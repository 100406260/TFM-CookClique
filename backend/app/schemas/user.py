from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
import uuid

class UserBase(BaseModel):
    username: str
    email: EmailStr
    profile_picture_url: Optional[str] = None
    bio: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserProfileOut(BaseModel):
    id: uuid.UUID
    username: str
    email: Optional[EmailStr] = None
    profile_picture_url: Optional[str] = None
    bio: Optional[str] = None
    created_at: Optional[datetime] = None
    recipes_count: int = 0
    followers_count: int = 0
    following_count: int = 0
    is_following: bool = False

    class Config:
        from_attributes = True

class UserUpdateIn(BaseModel):
    bio: Optional[str] = None
    profile_picture_url: Optional[str] = None

class UserResponse(UserBase):
    id: uuid.UUID
    created_at: datetime

    class Config:
        from_attributes = True
