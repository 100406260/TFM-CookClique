import os
import uuid
import shutil
import urllib.request
import urllib.error
from pathlib import Path
from dotenv import load_dotenv
from fastapi import APIRouter, UploadFile, File, HTTPException, Request

router = APIRouter(prefix="/upload", tags=["upload"])

ENV_PATH = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(dotenv_path=ENV_PATH)

# Carpeta de subida local de respaldo
UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MIME_TYPES = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".avif": "image/avif",
}

ALLOWED_EXTENSIONS = set(MIME_TYPES.keys())


def upload_to_supabase(file_bytes: bytes, filename: str, content_type: str) -> str:
    supabase_url = os.getenv("SUPABASE_URL", "https://ltusxjndwichcpdcudmx.supabase.co").rstrip("/")
    supabase_key = os.getenv("SUPABASE_KEY", os.getenv("SUPABASE_SERVICE_ROLE_KEY", os.getenv("SUPABASE_ANON_KEY", ""))).strip()
    bucket = os.getenv("SUPABASE_BUCKET", "recipes").strip()

    if not supabase_key:
        raise ValueError("SUPABASE_KEY no configurado en backend/.env")

    upload_endpoint = f"{supabase_url}/storage/v1/object/{bucket}/{filename}"
    headers = {
        "apikey": supabase_key,
        "Authorization": f"Bearer {supabase_key}",
        "Content-Type": content_type,
    }

    req = urllib.request.Request(upload_endpoint, data=file_bytes, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req) as resp:
            if resp.status not in (200, 201):
                raise RuntimeError(f"Código inesperado de Supabase Storage: {resp.status}")
    except urllib.error.HTTPError as e:
        err_text = e.read().decode("utf-8", errors="ignore")
        raise RuntimeError(f"Error {e.code} de Supabase Storage: {err_text}")
    except Exception as e:
        raise RuntimeError(f"Fallo de conexión con Supabase Storage: {str(e)}")

    return f"{supabase_url}/storage/v1/object/public/{bucket}/{filename}"


@router.post("/image")
async def upload_image(
    request: Request,
    file: UploadFile = File(...)
):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Formato no permitido ({ext}). Extensiones permitidas: {', '.join(sorted(ALLOWED_EXTENSIONS))}"
        )

    # Nombre único con UUID
    unique_filename = f"{uuid.uuid4().hex}{ext}"
    content_type = MIME_TYPES[ext]
    file_bytes = await file.read()

    supabase_key = os.getenv("SUPABASE_KEY", os.getenv("SUPABASE_SERVICE_ROLE_KEY", os.getenv("SUPABASE_ANON_KEY", ""))).strip()

    if supabase_key:
        try:
            image_url = upload_to_supabase(file_bytes, unique_filename, content_type)
            return {
                "filename": unique_filename,
                "image_url": image_url,
                "storage": "supabase",
            }
        except Exception as e:
            raise HTTPException(
                status_code=502,
                detail=f"Error al subir imagen a Supabase Storage: {str(e)}"
            )
    else:
        # Fallback local si aún no se ha configurado SUPABASE_KEY en .env
        dest_path = UPLOAD_DIR / unique_filename
        try:
            with open(dest_path, "wb") as buffer:
                buffer.write(file_bytes)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Error al guardar imagen localmente: {str(e)}")

        base_url = str(request.base_url).rstrip("/")
        image_url = f"{base_url}/static/uploads/{unique_filename}"
        print(f"[STORAGE WARNING] SUPABASE_KEY no configurado en backend/.env. Guardada localmente en: {dest_path}")

        return {
            "filename": unique_filename,
            "image_url": image_url,
            "storage": "local_fallback",
        }
