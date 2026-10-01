from .users import router as users_router
from .recipes import router as recipes_router
from .ingredients import router as ingredients_router
from .tags import router as tags_router
from .feed import router as feed_router
from .likes import router as likes_router
from .comments import router as comments_router
from .auth import router as auth_router
from .edamam import router as edamam_router
from .upload import router as upload_router
from .themealdb import router as themealdb_router

__all__ = [
    "auth_router",
    "users_router",
    "recipes_router",
    "ingredients_router",
    "tags_router",
    "feed_router",
    "likes_router",
    "comments_router",
    "edamam_router",
    "upload_router",
    "themealdb_router",
]
