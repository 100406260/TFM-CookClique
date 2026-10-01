import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { fetchRecipeDetail, updateRecipe, uploadImage, deleteRecipe, type NewIngredient } from "../api";
import { useAuth } from "../context/AuthContext";

export default function EditRecipePage() {
  const { id } = useParams<{ id: string }>();
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [tagInput, setTagInput] = useState("");
  const [ingredients, setIngredients] = useState<NewIngredient[]>([
    { name: "", quantity: "", unit: "" },
  ]);

  const [loading, setLoading] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function loadInitialData() {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const r = await fetchRecipeDetail(id, user?.id);
        if (mounted) {
          // Verificar autoría
          if (user && r.author.id !== user.id) {
            setError("No tienes permisos para editar esta receta.");
            setLoading(false);
            return;
          }
          setTitle(r.title || "");
          setDescription(r.description || "");
          setInstructions(r.instructions || "");
          setImageUrl(r.image_url || "");
          setIsPublic(r.is_public ?? true);

          const tagNames = (r.tags || []).map((t) =>
            typeof t === "string" ? t : t.name
          );
          setTagInput(tagNames.join(", "));

          if (r.ingredients && r.ingredients.length > 0) {
            setIngredients(
              r.ingredients.map((ing) => ({
                name: ing.name,
                quantity: ing.quantity || "",
                unit: ing.unit || "",
              }))
            );
          }
        }
      } catch {
        if (mounted) setError("No se pudo cargar la receta para editar.");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadInitialData();
    return () => {
      mounted = false;
    };
  }, [id, user]);

  function updateIngredient(i: number, field: keyof NewIngredient, val: string) {
    setIngredients((prev) => {
      const copy = [...prev];
      copy[i] = { ...copy[i], [field]: val };
      return copy;
    });
  }

  function addIngredientRow() {
    // Añadir al principio (arriba)
    setIngredients((prev) => [{ name: "", quantity: "", unit: "" }, ...prev]);
  }

  function removeIngredientRow(i: number) {
    setIngredients((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function handleImageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    setError(null);
    try {
      const res = await uploadImage(file);
      setImageUrl(res.image_url);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          "Error al subir la imagen local. Asegúrate de que sea formato JPG/PNG/WEBP."
      );
    } finally {
      setUploadingImage(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !token) return;
    setError(null);
    if (!title.trim()) {
      setError("El título es obligatorio.");
      return;
    }

    setSubmitting(true);
    try {
      const tags =
        tagInput
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean) || [];

      const cleanIngs = ingredients
        .map((i) => ({
          name: i.name.trim(),
          quantity: i.quantity?.trim() || null,
          unit: i.unit?.trim() || null,
        }))
        .filter((i) => i.name);

      await updateRecipe(
        id,
        {
          title: title.trim(),
          description: description.trim() || null,
          instructions: instructions.trim() || null,
          image_url: imageUrl.trim() || null,
          is_public: isPublic,
          tags,
          ingredients: cleanIngs,
        },
        token
      );

      navigate(`/recipe/${id}`);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          "No se pudo guardar la receta. Revisa los datos."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!id || !token) return;
    if (!confirm("¿Estás seguro de que quieres eliminar esta receta? Esta acción no se puede deshacer.")) {
      return;
    }
    setDeleting(true);
    try {
      await deleteRecipe(id, token);
      navigate("/profile");
    } catch {
      alert("No se pudo eliminar la receta.");
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="h-48 w-full animate-pulse rounded-2xl bg-white border" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <form
        onSubmit={onSubmit}
        className="space-y-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center justify-between border-b pb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Editar receta</h1>
            <p className="text-xs text-gray-500">
              Modifica los detalles, pasos, fotos e ingredientes de tu receta.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100 transition cursor-pointer"
          >
            {deleting ? "Eliminando..." : "Eliminar receta"}
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Título */}
        <div>
          <label className="block text-sm font-semibold text-gray-800">
            Título de la receta *
          </label>
          <input
            className="mt-1 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 text-sm"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        {/* Descripción e Instrucciones */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-800">
              Descripción
            </label>
            <textarea
              className="mt-1 w-full min-h-[120px] rounded-xl border border-gray-300 px-3.5 py-2.5 outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 text-sm"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-800">
              Instrucciones / Pasos
            </label>
            <textarea
              className="mt-1 w-full min-h-[120px] rounded-xl border border-gray-300 px-3.5 py-2.5 outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 text-sm"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
            />
          </div>
        </div>

        {/* Imagen Local o URL */}
        <div>
          <label className="block text-sm font-semibold text-gray-800 mb-1">
            Foto del plato (subir desde tu ordenador)
          </label>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <label className="cursor-pointer inline-flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-medium text-emerald-800 hover:bg-emerald-100 transition">
              <span>{uploadingImage ? "Subiendo..." : "Cambiar imagen local"}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageFile}
                disabled={uploadingImage}
                className="hidden"
              />
            </label>
            <span className="text-xs text-gray-400">o editar URL:</span>
            <input
              className="flex-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
            />
          </div>

          {imageUrl && (
            <div className="mt-3 overflow-hidden rounded-xl border border-gray-200 bg-gray-50 relative group max-w-sm">
              <div className="relative aspect-[4/3] w-full">
                <img
                  src={imageUrl}
                  alt="Previsualización"
                  className="absolute inset-0 h-full w-full object-cover rounded-xl"
                  onError={(e) => {
                    e.currentTarget.style.opacity = "0.2";
                  }}
                />
              </div>
              <button
                type="button"
                onClick={() => setImageUrl("")}
                className="absolute top-2 right-2 rounded-lg bg-black/60 px-2 py-1 text-xs text-white hover:bg-black/80"
              >
                Eliminar foto
              </button>
            </div>
          )}
        </div>

        {/* Tags */}
        <div>
          <label className="block text-sm font-semibold text-gray-800">
            Etiquetas / Tags (separados por comas)
          </label>
          <input
            className="mt-1 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 text-sm"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
          />
        </div>

        {/* Privacidad */}
        <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-200">
          <input
            id="is_public_edit"
            type="checkbox"
            checked={isPublic}
            onChange={(e) => setIsPublic(e.target.checked)}
            className="h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500"
          />
          <label htmlFor="is_public_edit" className="text-sm font-medium text-gray-700 cursor-pointer">
            Receta pública (visible para toda la comunidad)
          </label>
        </div>

        {/* Ingredientes en una misma línea */}
        <div className="space-y-3 pt-2 border-t border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-semibold text-gray-800">Ingredientes</label>
              <p className="text-xs text-gray-500">
                Los nuevos ingredientes se agregan arriba en una misma línea.
              </p>
            </div>
            <button
              type="button"
              onClick={addIngredientRow}
              className="rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition cursor-pointer shadow-sm"
            >
              + Añadir ingrediente al principio
            </button>
          </div>

          <div className="space-y-2">
            {ingredients.map((ing, i) => (
              <div
                key={i}
                className="flex flex-row items-center gap-2 bg-gray-50/70 p-2 rounded-xl border border-gray-200"
              >
                <input
                  className="flex-[2] min-w-[120px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                  placeholder="Ingrediente (ej. Harina de trigo)"
                  value={ing.name}
                  onChange={(e) => updateIngredient(i, "name", e.target.value)}
                />
                <input
                  className="flex-1 min-w-[80px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                  placeholder="Cant. (ej. 250)"
                  value={ing.quantity || ""}
                  onChange={(e) => updateIngredient(i, "quantity", e.target.value)}
                />
                <input
                  className="flex-1 min-w-[80px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                  placeholder="Unidad (ej. g, ml, taza)"
                  value={ing.unit || ""}
                  onChange={(e) => updateIngredient(i, "unit", e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => removeIngredientRow(i)}
                  className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition cursor-pointer"
                  disabled={ingredients.length === 1}
                  title="Eliminar este ingrediente"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Botones de acción */}
        <div className="flex items-center gap-3 pt-4 border-t border-gray-100">
          <button
            type="submit"
            disabled={submitting || uploadingImage}
            className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition cursor-pointer shadow-sm"
          >
            {submitting ? "Guardando cambios..." : "Guardar cambios"}
          </button>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
