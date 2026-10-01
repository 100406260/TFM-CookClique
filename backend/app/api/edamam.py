from fastapi import APIRouter, Query
from .themealdb import search_themealdb_recipes

router = APIRouter(prefix="/edamam", tags=["edamam"])

@router.get("/search")
def search_edamam_recipes(
    q: str = Query(..., min_length=1, description="Término de búsqueda de recetas"),
    from_index: int = Query(0, alias="from"),
    to_index: int = Query(20, alias="to"),
):
    # Delegar a TheMealDB directamente para acceso libre y gratuito a recetas
    return search_themealdb_recipes(q=q)
