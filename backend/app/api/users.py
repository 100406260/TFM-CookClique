from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func, exists
from passlib.context import CryptContext
import uuid

from ..db import get_db
from ..models import User, Recipe, Follow
from ..schemas import UserCreate, UserResponse, UserProfileOut, UserUpdateIn
from .auth import get_current_user

router = APIRouter(prefix="/users", tags=["users"])
pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")

@router.post("/", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(payload: UserCreate, db: Session = Depends(get_db)):

    if db.query(User).filter(User.username == payload.username).first():
        raise HTTPException(status_code=400, detail="username ya existe")
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="email ya existe")

    hashed = pwd_ctx.hash(payload.password)
    user = User(
        username=payload.username,
        email=payload.email,
        password_hash=hashed,
        profile_picture_url=payload.profile_picture_url,
        bio=payload.bio
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@router.get("/", response_model=list[UserResponse])
def list_users(db: Session = Depends(get_db)):
    q = db.query(User)
    try:
        q = q.order_by(User.created_at.desc())
    except Exception:
        q = q.order_by(User.username.asc())

    return q.all()

@router.get("/{user_id}", response_model=UserProfileOut)
def get_user_profile(
    user_id: str,
    db: Session = Depends(get_db),
    viewer_id: str | None = Query(None)
):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    recipes_count = db.query(func.count(Recipe.id)).filter(Recipe.user_id == user.id, Recipe.is_public.is_(True)).scalar() or 0
    followers_count = db.query(func.count(Follow.follower_id)).filter(Follow.followed_id == user.id).scalar() or 0
    following_count = db.query(func.count(Follow.followed_id)).filter(Follow.follower_id == user.id).scalar() or 0

    is_following = False
    if viewer_id:
        is_following = db.query(
            exists().where((Follow.follower_id == viewer_id) & (Follow.followed_id == user.id))
        ).scalar()

    return UserProfileOut(
        id=user.id,
        username=user.username,
        email=user.email if viewer_id == str(user.id) else None,
        profile_picture_url=user.profile_picture_url,
        bio=user.bio,
        created_at=user.created_at,
        recipes_count=int(recipes_count),
        followers_count=int(followers_count),
        following_count=int(following_count),
        is_following=bool(is_following),
    )

@router.put("/me", response_model=UserProfileOut)
def update_my_profile(
    payload: UserUpdateIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.bio is not None:
        current_user.bio = payload.bio.strip()
    if payload.profile_picture_url is not None:
        current_user.profile_picture_url = payload.profile_picture_url.strip()

    db.commit()
    db.refresh(current_user)

    recipes_count = db.query(func.count(Recipe.id)).filter(Recipe.user_id == current_user.id).scalar() or 0
    followers_count = db.query(func.count(Follow.follower_id)).filter(Follow.followed_id == current_user.id).scalar() or 0
    following_count = db.query(func.count(Follow.followed_id)).filter(Follow.follower_id == current_user.id).scalar() or 0

    return UserProfileOut(
        id=current_user.id,
        username=current_user.username,
        email=current_user.email,
        profile_picture_url=current_user.profile_picture_url,
        bio=current_user.bio,
        created_at=current_user.created_at,
        recipes_count=int(recipes_count),
        followers_count=int(followers_count),
        following_count=int(following_count),
        is_following=False,
    )

@router.post("/{user_id}/follow")
def toggle_follow(
    user_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if str(current_user.id) == str(user_id):
        raise HTTPException(status_code=400, detail="No puedes seguirte a ti mismo")

    target = db.get(User, user_id)
    if not target:
        raise HTTPException(status_code=404, detail="Usuario a seguir no encontrado")

    follow_record = db.query(Follow).filter(
        Follow.follower_id == current_user.id,
        Follow.followed_id == target.id
    ).first()

    if follow_record:
        db.delete(follow_record)
        db.commit()
        is_following = False
    else:
        new_follow = Follow(follower_id=current_user.id, followed_id=target.id)
        db.add(new_follow)
        db.commit()
        is_following = True

    followers_count = db.query(func.count(Follow.follower_id)).filter(Follow.followed_id == target.id).scalar() or 0

    return {
        "user_id": str(target.id),
        "is_following": is_following,
        "followers_count": int(followers_count),
    }

@router.get("/{user_id}/followers", response_model=list[UserProfileOut])
def get_user_followers(
    user_id: str,
    db: Session = Depends(get_db),
    viewer_id: str | None = Query(None),
):
    target = db.get(User, user_id)
    if not target:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    followers = (
        db.query(User)
        .join(Follow, Follow.follower_id == User.id)
        .filter(Follow.followed_id == user_id)
        .order_by(Follow.followed_at.desc())
        .all()
    )

    results: list[UserProfileOut] = []
    for u in followers:
        is_fol = False
        if viewer_id:
            is_fol = db.query(
                exists().where((Follow.follower_id == viewer_id) & (Follow.followed_id == u.id))
            ).scalar()

        rec_cnt = db.query(func.count(Recipe.id)).filter(Recipe.user_id == u.id, Recipe.is_public.is_(True)).scalar() or 0
        fol_cnt = db.query(func.count(Follow.follower_id)).filter(Follow.followed_id == u.id).scalar() or 0
        fing_cnt = db.query(func.count(Follow.followed_id)).filter(Follow.follower_id == u.id).scalar() or 0

        results.append(
            UserProfileOut(
                id=u.id,
                username=u.username,
                email=u.email if viewer_id == str(u.id) else None,
                profile_picture_url=u.profile_picture_url,
                bio=u.bio,
                created_at=u.created_at,
                recipes_count=int(rec_cnt),
                followers_count=int(fol_cnt),
                following_count=int(fing_cnt),
                is_following=bool(is_fol),
            )
        )
    return results

@router.get("/{user_id}/following", response_model=list[UserProfileOut])
def get_user_following(
    user_id: str,
    db: Session = Depends(get_db),
    viewer_id: str | None = Query(None),
):
    target = db.get(User, user_id)
    if not target:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    following = (
        db.query(User)
        .join(Follow, Follow.followed_id == User.id)
        .filter(Follow.follower_id == user_id)
        .order_by(Follow.followed_at.desc())
        .all()
    )

    results: list[UserProfileOut] = []
    for u in following:
        is_fol = False
        if viewer_id:
            is_fol = db.query(
                exists().where((Follow.follower_id == viewer_id) & (Follow.followed_id == u.id))
            ).scalar()

        rec_cnt = db.query(func.count(Recipe.id)).filter(Recipe.user_id == u.id, Recipe.is_public.is_(True)).scalar() or 0
        fol_cnt = db.query(func.count(Follow.follower_id)).filter(Follow.followed_id == u.id).scalar() or 0
        fing_cnt = db.query(func.count(Follow.followed_id)).filter(Follow.follower_id == u.id).scalar() or 0

        results.append(
            UserProfileOut(
                id=u.id,
                username=u.username,
                email=u.email if viewer_id == str(u.id) else None,
                profile_picture_url=u.profile_picture_url,
                bio=u.bio,
                created_at=u.created_at,
                recipes_count=int(rec_cnt),
                followers_count=int(fol_cnt),
                following_count=int(fing_cnt),
                is_following=bool(is_fol),
            )
        )
    return results
