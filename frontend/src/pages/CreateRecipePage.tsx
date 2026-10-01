import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createRecipe, uploadImage, type NewIngredient } from "../api";
import { useAuth } from "../context/AuthContext";

export default function CreateRecipePage() {
  const { token } = useAuth();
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

  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    setError(null);
    if (!token) {
      setError("Debes iniciar sesión para publicar una receta.");
      return;
    }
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

      // Crear receta completa con tags e ingredientes
      const created = await createRecipe(
        {
          title: title.trim(),
          description: description.trim() || null,
          instructions: instructions.trim() || null,
          image_url: imageUrl.trim() || null,
          is_public: isPublic,
          tags: tags.length ? tags : undefined,
          ingredients: cleanIngs.length ? cleanIngs : undefined,
        },
        token
      );

      navigate(`/recipe/${created.id}`);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          "No se pudo crear la receta. Revisa los datos."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <form
        onSubmit={onSubmit}
        className="space-y-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center justify-between border-b pb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Crear receta</h1>
            <p className="text-xs text-gray-500">
              Comparte tus mejores platos e ingredientes con la comunidad.
            </p>
          </div>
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
            placeholder="Ej. Tarta de queso cremosa al horno"
            required
          />
        </div>

        {/* Descripción e Instrucciones */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-800">
              Descripción breve
            </label>
            <textarea
              className="mt-1 w-full min-h-[120px] rounded-xl border border-gray-300 px-3.5 py-2.5 outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 text-sm"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Una tarta deliciosa con base de galleta y toque de vainilla..."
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
              placeholder={`1) Precalienta el horno a 180°C.\n2) Bate el queso crema con los huevos.\n3) Hornea 40 minutos.`}
            />
          </div>
        </div>

        {/* Subida de Imagen Local */}
        <div>
          <label className="block text-sm font-semibold text-gray-800 mb-1">
            Foto del plato (subir desde tu ordenador)
          </label>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <label className="cursor-pointer inline-flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-medium text-emerald-800 hover:bg-emerald-100 transition">
              <span>{uploadingImage ? "Subiendo..." : "Seleccionar imagen local"}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageFile}
                disabled={uploadingImage}
                className="hidden"
              />
            </label>
            {/* <span className="text-xs text-gray-400">o pega un enlace:</span>
            <input
              className="flex-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://... o ruta local subida"
            /> */}
          </div>

          {/* {imageUrl && (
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
          )} */}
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
            placeholder="postre, queso, fácil, repostería"
          />
        </div>

        {/* Privacidad */}
        <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-200">
          <input
            id="is_public"
            type="checkbox"
            checked={isPublic}
            onChange={(e) => setIsPublic(e.target.checked)}
            className="h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500"
          />
          <label htmlFor="is_public" className="text-sm font-medium text-gray-700 cursor-pointer">
            Receta pública (visible para toda la comunidad y en el feed)
          </label>
        </div>

        {/* Sección de Ingredientes en una sola línea */}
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
              + Añadir ingrediente
            </button>
          </div>

          <div className="space-y-2">
            {ingredients.map((ing, i) => (
              <div
                key={i}
                className="flex flex-row items-center gap-2 bg-gray-50/70 p-2 rounded-xl border border-gray-200"
              >
                {/* Nombre */}
                <input
                  className="flex-[2] min-w-[120px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                  placeholder="Ingrediente (ej. Harina de trigo)"
                  value={ing.name}
                  onChange={(e) => updateIngredient(i, "name", e.target.value)}
                />
                {/* Cantidad */}
                <input
                  className="flex-1 min-w-[80px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                  placeholder="Cant. (ej. 250)"
                  value={ing.quantity || ""}
                  onChange={(e) => updateIngredient(i, "quantity", e.target.value)}
                />
                {/* Unidad */}
                <input
                  className="flex-1 min-w-[80px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                  placeholder="Unidad (ej. g, ml, taza)"
                  value={ing.unit || ""}
                  onChange={(e) => updateIngredient(i, "unit", e.target.value)}
                />
                {/* Eliminar */}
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
            {submitting ? "Publicando receta..." : "Publicar receta"}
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
