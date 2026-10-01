import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func, exists, or_
from ..db import get_db
from ..models import Recipe, User, RecipeLike, RecipeComment, Ingredient, Tag, RecipeSave
from ..schemas import (
    RecipeDetail,
    AuthorMini,
    IngredientOut,
    TagOut,
    CommentOut,
    CommentAuthor,
    RecipeCreateIn,
    RecipeUpdateIn,
)
from .auth import get_current_user

router = APIRouter(prefix="/recipes", tags=["recipes"])


def build_recipe_details(rows, db: Session, viewer_id: str | None = None) -> list[RecipeDetail]:
    if not rows:
        return []
    recipe_ids = [r.id for (r, _u) in rows]

    likes_counts = {
        rid: cnt
        for rid, cnt in (
            db.query(RecipeLike.recipe_id, func.count(RecipeLike.user_id))
            .filter(RecipeLike.recipe_id.in_(recipe_ids))
            .group_by(RecipeLike.recipe_id)
            .all()
        )
    }
    comments_counts = {
        rid: cnt
        for rid, cnt in (
            db.query(RecipeComment.recipe_id, func.count(RecipeComment.id))
            .filter(RecipeComment.recipe_id.in_(recipe_ids))
            .group_by(RecipeComment.recipe_id)
            .all()
        )
    }
    ing_rows = (
        db.query(Ingredient)
        .filter(Ingredient.recipe_id.in_(recipe_ids))
        .order_by(Ingredient.recipe_id.asc(), Ingredient.name.asc())
        .all()
    )
    ing_map: dict = {}
    for ing in ing_rows:
        ing_map.setdefault(ing.recipe_id, []).append(
            IngredientOut(
                id=ing.id,
                name=ing.name,
                quantity=getattr(ing, "quantity", None),
                unit=getattr(ing, "unit", None),
            )
        )

    tag_rows = (
        db.query(Tag)
        .filter(Tag.recipe_id.in_(recipe_ids))
        .order_by(Tag.recipe_id.asc(), Tag.tag_name.asc())
        .all()
    )
    tag_map: dict = {}
    for tag in tag_rows:
        tag_map.setdefault(tag.recipe_id, []).append(
            TagOut(id=tag.id, name=tag.tag_name)
        )

    liked_set = set()
    saved_set = set()
    if viewer_id and isinstance(viewer_id, (str, uuid.UUID)):
        v_str = str(viewer_id)
        liked_set = {
            rid
            for (rid,) in (
                db.query(RecipeLike.recipe_id)
                .filter(RecipeLike.recipe_id.in_(recipe_ids), RecipeLike.user_id == v_str)
                .all()
            )
        }
        saved_set = {
            rid
            for (rid,) in (
                db.query(RecipeSave.recipe_id)
                .filter(RecipeSave.recipe_id.in_(recipe_ids), RecipeSave.user_id == v_str)
                .all()
            )
        }

    results: list[RecipeDetail] = []
    for recipe, author in rows:
        results.append(
            RecipeDetail(
                id=recipe.id,
                title=recipe.title,
                description=recipe.description,
                instructions=recipe.instructions,
                image_url=recipe.image_url,
                is_public=recipe.is_public,
                created_at=recipe.created_at,
                author=AuthorMini(
                    id=author.id,
                    username=author.username,
                    profile_picture_url=author.profile_picture_url,
                ),
                ingredients=ing_map.get(recipe.id, []),
                tags=tag_map.get(recipe.id, []),
                likes_count=int(likes_counts.get(recipe.id, 0)),
                comments_count=int(comments_counts.get(recipe.id, 0)),
                is_liked_by_me=recipe.id in liked_set,
                is_saved_by_me=recipe.id in saved_set,
            )
        )
    return results


@router.post("/", response_model=RecipeDetail, status_code=status.HTTP_201_CREATED)
def create_recipe(
    payload: RecipeCreateIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    recipe = Recipe(
        user_id=current_user.id,
        title=payload.title.strip(),
        description=payload.description.strip() if payload.description else None,
        instructions=payload.instructions.strip() if payload.instructions else None,
        image_url=payload.image_url.strip() if payload.image_url else None,
        is_public=payload.is_public,
    )
    db.add(recipe)
    db.commit()
    db.refresh(recipe)

    tags_out: list[TagOut] = []
    if payload.tags:
        for tag_text in payload.tags:
            clean_tag = tag_text.strip()
            if clean_tag:
                tag_obj = Tag(recipe_id=recipe.id, tag_name=clean_tag)
                db.add(tag_obj)
                db.flush()
                tags_out.append(TagOut(id=tag_obj.id, name=tag_obj.tag_name))

    ings_out: list[IngredientOut] = []
    if payload.ingredients:
        for ing in payload.ingredients:
            clean_name = ing.name.strip()
            if clean_name:
                ing_obj = Ingredient(
                    recipe_id=recipe.id,
                    name=clean_name,
                    quantity=ing.quantity.strip() if ing.quantity else None,
                    unit=ing.unit.strip() if ing.unit else None,
                )
                db.add(ing_obj)
                db.flush()
                ings_out.append(
                    IngredientOut(
                        id=ing_obj.id,
                        name=ing_obj.name,
                        quantity=ing_obj.quantity,
                        unit=ing_obj.unit,
                    )
                )

    db.commit()

    return RecipeDetail(
        id=recipe.id,
        title=recipe.title,
        description=recipe.description,
        instructions=recipe.instructions,
        image_url=recipe.image_url,
        is_public=recipe.is_public,
        created_at=recipe.created_at,
        author=AuthorMini(
            id=current_user.id,
            username=current_user.username,
            profile_picture_url=current_user.profile_picture_url,
        ),
        ingredients=ings_out,
        comments=[],
        tags=tags_out,
        likes_count=0,
        comments_count=0,
        is_liked_by_me=False,
        is_saved_by_me=False,
    )


@router.put("/{recipe_id}", response_model=RecipeDetail)
def update_recipe(
    recipe_id: str,
    payload: RecipeUpdateIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    recipe = db.get(Recipe, recipe_id)
    if not recipe:
        raise HTTPException(status_code=404, detail="Receta no encontrada")
    if str(recipe.user_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="No tienes permisos para editar esta receta")

    if payload.title is not None:
        recipe.title = payload.title.strip()
    if payload.description is not None:
        recipe.description = payload.description.strip() if payload.description else None
    if payload.instructions is not None:
        recipe.instructions = payload.instructions.strip() if payload.instructions else None
    if payload.image_url is not None:
        recipe.image_url = payload.image_url.strip() if payload.image_url else None
    if payload.is_public is not None:
        recipe.is_public = payload.is_public

    if payload.tags is not None:
        db.query(Tag).filter(Tag.recipe_id == recipe.id).delete()
        for tag_text in payload.tags:
            clean_tag = tag_text.strip()
            if clean_tag:
                db.add(Tag(recipe_id=recipe.id, tag_name=clean_tag))

    if payload.ingredients is not None:
        db.query(Ingredient).filter(Ingredient.recipe_id == recipe.id).delete()
        for ing in payload.ingredients:
            clean_name = ing.name.strip()
            if clean_name:
                db.add(
                    Ingredient(
                        recipe_id=recipe.id,
                        name=clean_name,
                        quantity=ing.quantity.strip() if ing.quantity else None,
                        unit=ing.unit.strip() if ing.unit else None,
                    )
                )

    db.commit()
    db.refresh(recipe)

    return recipe_detail(recipe_id=str(recipe.id), db=db, viewer_id=str(current_user.id))


@router.delete("/{recipe_id}", status_code=204)
def delete_recipe(
    recipe_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    recipe = db.get(Recipe, recipe_id)
    if not recipe:
        raise HTTPException(status_code=404, detail="Receta no encontrada")
    if str(recipe.user_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="No tienes permisos para eliminar esta receta")

    db.delete(recipe)
    db.commit()


@router.post("/{recipe_id}/save")
def toggle_save_recipe(
    recipe_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    recipe = db.get(Recipe, recipe_id)
    if not recipe:
        raise HTTPException(status_code=404, detail="Receta no encontrada")

    existing_save = db.query(RecipeSave).filter(
        RecipeSave.user_id == current_user.id,
        RecipeSave.recipe_id == recipe.id,
    ).first()

    if existing_save:
        db.delete(existing_save)
        db.commit()
        is_saved = False
    else:
        db.add(RecipeSave(user_id=current_user.id, recipe_id=recipe.id))
        db.commit()
        is_saved = True

    return {
        "recipe_id": str(recipe.id),
        "is_saved": is_saved,
    }


@router.get("/saved", response_model=list[RecipeDetail])
def get_my_saved_recipes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows = (
        db.query(Recipe, User)
        .join(RecipeSave, RecipeSave.recipe_id == Recipe.id)
        .join(User, User.id == Recipe.user_id)
        .filter(RecipeSave.user_id == current_user.id)
        .order_by(RecipeSave.created_at.desc())
        .all()
    )
    return build_recipe_details(rows, db, viewer_id=str(current_user.id))


@router.get("/{recipe_id}/detail", response_model=RecipeDetail)
def recipe_detail(
    recipe_id: str,
    db: Session = Depends(get_db),
    viewer_id: str | None = Query(None, description="UUID del usuario que ve (para saber si likeó/guardó)"),
):
    r = (
        db.query(Recipe, User)
        .join(User, User.id == Recipe.user_id)
        .filter(Recipe.id == recipe_id)
        .first()
    )
    if not r:
        raise HTTPException(status_code=404, detail="Receta no encontrada")
    recipe, author = r

    if not recipe.is_public and str(viewer_id) != str(recipe.user_id):
        raise HTTPException(status_code=403, detail="Esta receta es privada")

    ing_rows = (
        db.query(Ingredient)
        .filter(Ingredient.recipe_id == recipe.id)
        .order_by(Ingredient.name.asc())
        .all()
    )

    comments_rows = (
        db.query(RecipeComment, User)
        .join(User, User.id == RecipeComment.user_id)
        .filter(RecipeComment.recipe_id == recipe.id)
        .order_by(RecipeComment.created_at.asc())
        .all()
    )

    tag_rows = (
        db.query(Tag)
        .filter(Tag.recipe_id == recipe.id)
        .order_by(Tag.tag_name.asc())
        .all()
    )

    likes_count = db.query(func.count(RecipeLike.user_id)).filter(RecipeLike.recipe_id == recipe.id).scalar() or 0
    comments_count = db.query(func.count(RecipeComment.id)).filter(RecipeComment.recipe_id == recipe.id).scalar() or 0

    is_liked_by_me = False
    is_saved_by_me = False
    if viewer_id:
        is_liked_by_me = db.query(
            exists().where((RecipeLike.user_id == viewer_id) & (RecipeLike.recipe_id == recipe.id))
        ).scalar()
        is_saved_by_me = db.query(
            exists().where((RecipeSave.user_id == viewer_id) & (RecipeSave.recipe_id == recipe.id))
        ).scalar()

    return RecipeDetail(
        id=recipe.id,
        title=recipe.title,
        description=recipe.description,
        instructions=recipe.instructions,
        image_url=recipe.image_url,
        is_public=recipe.is_public,
        created_at=recipe.created_at,
        author=AuthorMini(
            id=author.id,
            username=author.username,
            profile_picture_url=author.profile_picture_url,
        ),
        ingredients=[
            IngredientOut(
                id=i.id,
                name=i.name,
                quantity=getattr(i, "quantity", None),
                unit=getattr(i, "unit", None),
            )
            for i in ing_rows
        ],
        comments=[
            CommentOut(
                id=c.id,
                content=c.content,
                created_at=c.created_at,
                author=CommentAuthor(
                    id=u.id,
                    username=u.username,
                    profile_picture_url=u.profile_picture_url,
                ),
            )
            for (c, u) in comments_rows
        ],
        tags=[TagOut(id=t.id, name=t.tag_name) for t in tag_rows],
        likes_count=int(likes_count),
        comments_count=int(comments_count),
        is_liked_by_me=bool(is_liked_by_me),
        is_saved_by_me=bool(is_saved_by_me),
    )


@router.get("/search", response_model=list[RecipeDetail])
def search_recipes(
    q: str,
    filter_by: str = Query("all", description="Filtro de búsqueda: all, title, ingredient, tag, author"),
    db: Session = Depends(get_db),
    limit: int = 20,
    offset: int = 0,
    viewer_id: str | None = Query(None),
):
    q_str = q.strip()
    q_base = (
        db.query(Recipe, User)
        .join(User, User.id == Recipe.user_id)
        .outerjoin(Ingredient, Ingredient.recipe_id == Recipe.id)
        .outerjoin(Tag, Tag.recipe_id == Recipe.id)
        .filter(Recipe.is_public.is_(True))
    )

    if filter_by == "title":
        q_base = q_base.filter(
            or_(Recipe.title.ilike(f"%{q_str}%"), Recipe.description.ilike(f"%{q_str}%"))
        )
    elif filter_by == "ingredient":
        q_base = q_base.filter(Ingredient.name.ilike(f"%{q_str}%"))
    elif filter_by == "tag":
        q_base = q_base.filter(Tag.tag_name.ilike(f"%{q_str}%"))
    elif filter_by == "author":
        q_base = q_base.filter(User.username.ilike(f"%{q_str}%"))
    else:
        q_base = q_base.filter(
            or_(
                Recipe.title.ilike(f"%{q_str}%"),
                Recipe.description.ilike(f"%{q_str}%"),
                User.username.ilike(f"%{q_str}%"),
                Ingredient.name.ilike(f"%{q_str}%"),
                Tag.tag_name.ilike(f"%{q_str}%"),
            )
        )

    rows = (
        q_base
        .distinct(Recipe.id)
        .order_by(Recipe.id, Recipe.created_at.desc())
        .limit(limit)
        .offset(offset)
        .all()
    )

    return build_recipe_details(rows, db, viewer_id=viewer_id)


@router.get("/user/{user_id}", response_model=list[RecipeDetail])
def get_user_recipes(
    user_id: str,
    db: Session = Depends(get_db),
    viewer_id: str | None = Query(None),
):
    q = (
        db.query(Recipe, User)
        .join(User, User.id == Recipe.user_id)
        .filter(Recipe.user_id == user_id)
    )
    if str(viewer_id) != str(user_id):
        q = q.filter(Recipe.is_public.is_(True))

    rows = q.order_by(Recipe.created_at.desc()).all()
    return build_recipe_details(rows, db, viewer_id=viewer_id)