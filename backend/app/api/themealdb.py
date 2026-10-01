import json
import urllib.request
import urllib.parse
import unicodedata
from fastapi import APIRouter, Query, HTTPException

router = APIRouter(prefix="/themealdb", tags=["themealdb"])

# Cache en memoria para traducciones automáticas
TRANSLATION_CACHE: dict[str, str] = {}

CATEGORY_TRANSLATIONS = {
    "beef": "Carne / Ternera",
    "chicken": "Pollo",
    "dessert": "Postre",
    "lamb": "Cordero",
    "miscellaneous": "Varios",
    "pasta": "Pasta",
    "pork": "Cerdo",
    "seafood": "Marisco / Pescado",
    "side": "Guarnición",
    "starter": "Entrante",
    "vegan": "Vegano",
    "vegetarian": "Vegetariano",
    "breakfast": "Desayuno",
    "goat": "Cabra",
}

AREA_TRANSLATIONS = {
    "american": "Americana",
    "british": "Británica",
    "canadian": "Canadiense",
    "chinese": "China",
    "croatian": "Croata",
    "dutch": "Holandesa",
    "egyptian": "Egipcia",
    "filipino": "Filipina",
    "french": "Francesa",
    "greek": "Griega",
    "indian": "India",
    "irish": "Irlandesa",
    "italian": "Italiana",
    "jamaican": "Jamaicana",
    "japanese": "Japonesa",
    "kenyan": "Keniata",
    "malaysian": "Malasia",
    "mexican": "Mexicana",
    "moroccan": "Marroquí",
    "polish": "Polaca",
    "portuguese": "Portuguesa",
    "russian": "Rusa",
    "spanish": "Española",
    "thai": "Tailandesa",
    "tunisian": "Tunecina",
    "turkish": "Turca",
    "ukrainian": "Ucraniana",
    "vietnamese": "Vietnamita",
}

ES_PHRASES_MAP = {
    "tarta de queso": "cheesecake",
    "pastel de queso": "cheesecake",
    "tarta de manzana": "apple pie",
    "pastel de manzana": "apple pie",
    "pastel de chocolate": "chocolate cake",
    "tarta de chocolate": "chocolate cake",
    "sopa de pollo": "chicken soup",
    "arroz con pollo": "chicken rice",
    "ensalada cesar": "caesar salad",
    "perrito caliente": "hot dog",
    "patatas fritas": "fries",
    "papas fritas": "fries",
    "frutos del mar": "seafood",
    "comida china": "chinese",
    "comida italiana": "italian",
    "comida mexicana": "mexican",
    "comida japonesa": "japanese",
    "comida india": "indian",
}

ES_WORDS_MAP = {
    "sopa": "soup", "sopas": "soup", "caldo": "soup", "caldos": "soup", "crema": "cream",
    "guiso": "stew", "guisos": "stew", "estofado": "stew", "estofados": "stew",
    "ensalada": "salad", "ensaladas": "salad", "pasta": "pasta", "pastas": "pasta",
    "espaguetis": "spaghetti", "espagueti": "spaghetti", "macarrones": "macaroni",
    "lasana": "lasagna", "lasaña": "lasagna", "arroz": "rice", "arroces": "rice",
    "paella": "paella", "fideos": "noodles", "pan": "bread", "pizza": "pizza",
    "pizzas": "pizza", "hamburguesa": "burger", "hamburguesas": "burger",
    "taco": "taco", "tacos": "taco", "sandwich": "sandwich", "sandwiches": "sandwich",
    "pastel": "cake", "pasteles": "cake", "tarta": "cake", "tartas": "cake",
    "bizcocho": "cake", "postre": "dessert", "postres": "dessert", "dulce": "dessert",
    "galleta": "cookie", "galletas": "cookie", "helado": "ice cream", "helados": "ice cream",
    
    "pollo": "chicken", "pollos": "chicken", "pechuga": "chicken breast",
    "ternera": "beef", "carne": "beef", "carnes": "beef", "res": "beef", "buey": "beef",
    "cerdo": "pork", "tocino": "bacon", "bacon": "bacon", "panceta": "bacon",
    "jamon": "ham", "jamón": "ham", "cordero": "lamb", "pato": "duck", "pavo": "turkey",
    "pescado": "fish", "pescados": "fish", "marisco": "seafood", "mariscos": "seafood",
    "salmon": "salmon", "salmón": "salmon", "atun": "tuna", "atún": "tuna",
    "bacalao": "cod", "gamba": "prawn", "gambas": "prawn", "camaron": "shrimp",
    "camarones": "shrimp", "langostino": "prawn", "langostinos": "prawn",
    "huevo": "egg", "huevos": "egg", "tofu": "tofu",

    "patata": "potato", "patatas": "potato", "papa": "potato", "papas": "potato",
    "tomate": "tomato", "tomates": "tomato", "cebolla": "onion", "cebollas": "onion",
    "ajo": "garlic", "ajos": "garlic", "zanahoria": "carrot", "zanahorias": "carrot",
    "seta": "mushroom", "setas": "mushroom", "champinon": "mushroom", "champinones": "mushroom",
    "champiñon": "mushroom", "champiñones": "mushroom", "espinaca": "spinach", "espinacas": "spinach",
    "pimiento": "pepper", "pimientos": "pepper", "calabacin": "zucchini", "calabacín": "zucchini",
    "berenjena": "aubergine", "berenjenas": "aubergine", "lechuga": "lettuce", "maiz": "corn",
    "maíz": "corn", "aguacate": "avocado", "aguacates": "avocado",
    "manzana": "apple", "manzanas": "apple", "platano": "banana", "plátano": "banana",
    "platanos": "banana", "plátanos": "banana", "fresa": "strawberry", "fresas": "strawberry",
    "naranja": "orange", "naranjas": "orange", "limon": "lemon", "limón": "lemon",

    "queso": "cheese", "quesos": "cheese", "leche": "milk", "mantequilla": "butter",
    "nata": "cream", "yogur": "yogurt", "chocolate": "chocolate", "azucar": "sugar",
    "azúcar": "sugar", "harina": "flour", "aceite": "oil",

    "vegetariano": "vegetarian", "vegetariana": "vegetarian", "vegano": "vegan", "vegana": "vegan",
    "desayuno": "breakfast", "mar": "seafood",

    "italiana": "Italian", "italiano": "Italian", "italia": "Italian",
    "mexicana": "Mexican", "mexicano": "Mexican", "mexico": "Mexican", "méxico": "Mexican",
    "espanola": "Spanish", "española": "Spanish", "espanol": "Spanish", "español": "Spanish", "espana": "Spanish", "españa": "Spanish",
    "china": "Chinese", "chino": "Chinese", "japonesa": "Japanese", "japones": "Japanese", "japonés": "Japanese", "japon": "Japanese", "japón": "Japanese",
    "francesa": "French", "frances": "French", "francés": "French", "francia": "French",
    "india": "Indian", "indio": "Indian", "americana": "American", "americano": "American",
    "griega": "Greek", "griego": "Greek", "grecia": "Greek", "marroqui": "Moroccan", "marroquí": "Moroccan", "marruecos": "Moroccan",
    "tailandesa": "Thai", "tailandes": "Thai", "tailandés": "Thai", "tailandia": "Thai",
    "turca": "Turkish", "turco": "Turkish", "turquia": "Turkish", "turquía": "Turkish",
    "vietnamita": "Vietnamese", "vietnam": "Vietnamese", "britanica": "British", "britanico": "British", "inglesa": "British", "ingles": "British"
}

STOP_WORDS = {"de", "con", "al", "a", "la", "el", "los", "las", "del", "en", "para", "y", "o"}


def normalize_string(text: str) -> str:
    text = text.lower().strip()
    return "".join(
        c for c in unicodedata.normalize("NFD", text) if unicodedata.category(c) != "Mn"
    )


def translate_spanish_query(q: str) -> str:
    norm = normalize_string(q)
    if norm in ES_PHRASES_MAP:
        return ES_PHRASES_MAP[norm]
    if norm in ES_WORDS_MAP:
        return ES_WORDS_MAP[norm]
    words = norm.split()
    translated_words = []
    for w in words:
        if w in STOP_WORDS and len(words) > 1:
            continue
        translated_words.append(ES_WORDS_MAP.get(w, w))
    return " ".join(translated_words) if translated_words else norm


def translate_to_spanish(text: str) -> str:
    """Traduce texto de inglés a español con caché en memoria."""
    if not text or not text.strip():
        return ""
    t = text.strip()
    if t in TRANSLATION_CACHE:
        return TRANSLATION_CACHE[t]
    try:
        url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=es&dt=t&q=" + urllib.parse.quote(t)
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"})
        with urllib.request.urlopen(req, timeout=5) as response:
            res = json.loads(response.read().decode("utf-8"))
            translated = "".join([part[0] for part in res[0] if part and part[0]])
            if translated:
                TRANSLATION_CACHE[t] = translated
                return translated
            return t
    except Exception:
        return t


def translate_category(cat: str | None) -> str | None:
    if not cat:
        return None
    key = normalize_string(cat)
    return CATEGORY_TRANSLATIONS.get(key, cat)


def translate_area(area: str | None) -> str | None:
    if not area:
        return None
    key = normalize_string(area)
    return AREA_TRANSLATIONS.get(key, area)


def parse_meal(meal: dict, translate_deep: bool = True) -> dict:
    raw_label = meal.get("strMeal") or ""
    raw_instructions = meal.get("strInstructions") or ""
    raw_category = meal.get("strCategory")
    raw_area = meal.get("strArea")

    category = translate_category(raw_category)
    area = translate_area(raw_area)

    label = translate_to_spanish(raw_label) if translate_deep else raw_label

    instructions = ""
    if raw_instructions:
        instructions = translate_to_spanish(raw_instructions) if translate_deep else raw_instructions

    # Recoger pares de ingredientes y medidas
    raw_ingredients = []
    for i in range(1, 21):
        ing = (meal.get(f"strIngredient{i}") or "").strip()
        measure = (meal.get(f"strMeasure{i}") or "").strip()
        if ing:
            raw_ingredients.append((ing, measure))

    ingredients = []
    if raw_ingredients:
        if translate_deep:
            # Traducción por lote en 1 sola llamada para máxima velocidad
            batch_lines = [f"{m} {ing}".strip() if m else ing for (ing, m) in raw_ingredients]
            batch_translated = translate_to_spanish("\n".join(batch_lines))
            translated_lines = batch_translated.split("\n")
            
            for idx, (orig_ing, orig_m) in enumerate(raw_ingredients):
                if idx < len(translated_lines) and translated_lines[idx].strip():
                    line = translated_lines[idx].strip()
                    # Mapear medida y nombre
                    if orig_m and orig_m.lower() in line.lower():
                        measure_part = translate_to_spanish(orig_m)
                        name_part = translate_to_spanish(orig_ing)
                        ingredients.append({"name": name_part, "measure": measure_part})
                    else:
                        ingredients.append({"name": line, "measure": translate_to_spanish(orig_m) if orig_m else ""})
                else:
                    ingredients.append({"name": translate_to_spanish(orig_ing), "measure": translate_to_spanish(orig_m) if orig_m else ""})
        else:
            for (ing, measure) in raw_ingredients:
                ingredients.append({"name": ing, "measure": measure})

    raw_tags = meal.get("strTags") or ""
    tags = [t.strip() for t in raw_tags.split(",") if t.strip()]
    if translate_deep and tags:
        tags = [translate_to_spanish(t) for t in tags]

    return {
        "id": meal.get("idMeal"),
        "title": label,
        "label": label,
        "description": f"Receta tradicional de la cocina {area or 'internacional'} (Categoría: {category or 'General'}).",
        "image": meal.get("strMealThumb"),
        "image_url": meal.get("strMealThumb"),
        "category": category,
        "area": area,
        "instructions": instructions,
        "tags": tags,
        "youtube_url": meal.get("strYoutube"),
        "source_url": meal.get("strSource"),
        "ingredients": ingredients,
        "is_public": True,
        "created_at": "2026-01-01T00:00:00Z",
        "author": {
            "id": "themealdb",
            "username": "TheMealDB",
            "profile_picture_url": None,
        },
        "likes_count": 0,
        "comments_count": 0,
        "is_liked_by_me": False,
        "is_saved_by_me": False,
        "url": meal.get("strSource") or meal.get("strYoutube") or f"https://www.themealdb.com/meal/{meal.get('idMeal')}",
        "source": "TheMealDB",
    }


def fetch_json(url: str) -> dict:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "CookClique-App/1.0", "Accept": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=10) as response:
        return json.loads(response.read().decode("utf-8"))


@router.get("/search")
def search_themealdb_recipes(
    q: str = Query(..., min_length=1, description="Texto de búsqueda en español o inglés"),
    filter_by: str = Query("meal", description="Tipo de filtro: meal (plato), ingredient (ingrediente), category (categoría), area (país/cocina)"),
):
    try:
        translated_q = translate_spanish_query(q)
        encoded_q = urllib.parse.quote(translated_q.strip())

        if filter_by == "ingredient":
            url = f"https://www.themealdb.com/api/json/v1/1/filter.php?i={encoded_q}"
        elif filter_by == "category":
            url = f"https://www.themealdb.com/api/json/v1/1/filter.php?c={encoded_q}"
        elif filter_by == "area":
            url = f"https://www.themealdb.com/api/json/v1/1/filter.php?a={encoded_q}"
        else:
            url = f"https://www.themealdb.com/api/json/v1/1/search.php?s={encoded_q}"

        data = fetch_json(url)
        raw_meals = data.get("meals") or []

        if not raw_meals and filter_by != "meal":
            fallback_url = f"https://www.themealdb.com/api/json/v1/1/search.php?s={encoded_q}"
            data = fetch_json(fallback_url)
            raw_meals = data.get("meals") or []

        hits = []
        for m in raw_meals:
            if "strInstructions" in m and m.get("strInstructions"):
                hits.append(parse_meal(m, translate_deep=False))
            else:
                raw_name = m.get("strMeal") or ""
                label_trans = translate_to_spanish(raw_name)
                hits.append({
                    "id": m.get("idMeal"),
                    "title": label_trans,
                    "label": label_trans,
                    "description": "Receta internacional de TheMealDB.",
                    "image": m.get("strMealThumb"),
                    "image_url": m.get("strMealThumb"),
                    "category": None,
                    "area": None,
                    "instructions": None,
                    "tags": [],
                    "youtube_url": None,
                    "source_url": None,
                    "ingredients": [],
                    "is_public": True,
                    "created_at": "2026-01-01T00:00:00Z",
                    "author": {
                        "id": "themealdb",
                        "username": "TheMealDB",
                        "profile_picture_url": None,
                    },
                    "likes_count": 0,
                    "comments_count": 0,
                    "is_liked_by_me": False,
                    "is_saved_by_me": False,
                    "url": f"https://www.themealdb.com/meal/{m.get('idMeal')}",
                    "source": "TheMealDB",
                })

        return {
            "q": q,
            "translated_q": translated_q,
            "filter_by": filter_by,
            "count": len(hits),
            "hits": hits,
        }
    except Exception as e:
        raise HTTPException(
            status_code=502,
            detail=f"Error consultando TheMealDB: {str(e)}"
        )


@router.get("/lookup/{meal_id}")
def lookup_themealdb_recipe(meal_id: str):
    try:
        url = f"https://www.themealdb.com/api/json/v1/1/lookup.php?i={urllib.parse.quote(meal_id.strip())}"
        data = fetch_json(url)
        meals = data.get("meals") or []
        if not meals:
            raise HTTPException(status_code=404, detail="Receta no encontrada en TheMealDB")
        return parse_meal(meals[0], translate_deep=True)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Error consultando detalle en TheMealDB: {str(e)}")


@router.get("/random")
def get_random_themealdb_recipe():
    try:
        url = "https://www.themealdb.com/api/json/v1/1/random.php"
        data = fetch_json(url)
        meals = data.get("meals") or []
        hits = [parse_meal(m, translate_deep=True) for m in meals]
        return {
            "count": len(hits),
            "hits": hits,
        }
    except Exception as e:
        raise HTTPException(
            status_code=502,
            detail=f"Error obteniendo receta aleatoria de TheMealDB: {str(e)}"
        )
