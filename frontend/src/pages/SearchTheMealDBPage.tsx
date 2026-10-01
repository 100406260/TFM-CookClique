import { useEffect, useState } from "react";
import { searchTheMealDB, fetchRandomMeal, lookupTheMealDB } from "../api";
import type { TheMealDBRecipe } from "../types";

const SUGGESTIONS = [
  "Sopa",
  "Pollo",
  "Pasta",
  "Ternera",
  "Pescado",
  "Tarta",
  "Arroz",
  "Pizza",
  "Vegetariano",
  "Italiana",
  "Mexicana",
  "China",
];

export default function SearchEdamamPage() {
  const [q, setQ] = useState("");
  const [filterBy, setFilterBy] = useState("meal");
  const [results, setResults] = useState<TheMealDBRecipe[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Modal / Vista detallada de receta unificada
  const [selectedMeal, setSelectedMeal] = useState<TheMealDBRecipe | null>(null);
  const [loadingMealDetail, setLoadingMealDetail] = useState(false);

  // Cargar sugerencias iniciales
  useEffect(() => {
    executeSearch("Sopa", "meal");
  }, []);

  async function executeSearch(query: string, filter: string = filterBy) {
    if (!query.trim()) return;
    setLoading(true);
    setErr(null);
    try {
      const data = await searchTheMealDB(query.trim(), filter);
      setResults(data.hits || []);
      if (data.hits.length === 0) {
        setErr(`No se encontraron recetas para "${query}". Prueba con otro término (ej. "Pollo", "Arroz", "Pasta").`);
      }
    } catch {
      setErr("No se pudo consultar el servicio de recetas de TheMealDB.");
    } finally {
      setLoading(false);
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    executeSearch(q, filterBy);
  }

  async function handleRandomMeal() {
    setLoading(true);
    setErr(null);
    try {
      const data = await fetchRandomMeal();
      if (data.hits.length > 0) {
        setResults(data.hits);
        setSelectedMeal(data.hits[0]);
      }
    } catch {
      setErr("Error al obtener receta aleatoria.");
    } finally {
      setLoading(false);
    }
  }

  async function handleOpenDetail(meal: TheMealDBRecipe) {
    if (meal.instructions && meal.ingredients && meal.ingredients.length > 0) {
      setSelectedMeal(meal);
      return;
    }

    setLoadingMealDetail(true);
    try {
      const full = await lookupTheMealDB(meal.id);
      setSelectedMeal(full);
    } catch {
      setSelectedMeal(meal);
    } finally {
      setLoadingMealDetail(false);
    }
  }

  function getFilterPlaceholder() {
    switch (filterBy) {
      case "ingredient":
        return "Buscar por ingrediente (ej. Pollo, Tomate, Queso)...";
      case "category":
        return "Buscar por categoría (ej. Postre, Marisco, Pasta)...";
      case "area":
        return "Buscar por país o cocina (ej. Mexicana, Italiana, Española)...";
      default:
        return "Buscar plato o receta (ej. Sopa de pollo, Tarta de manzana)...";
    }
  }

  return (
    <div className="space-y-6">
      {/* Encabezado sin emoticonos */}
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Explorador TheMealDB (Recetas Internacionales)
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              Busca recetas de todo el mundo traducidas al español por plato, ingrediente, categoría o país.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRandomMeal}
            disabled={loading}
            className="self-start sm:self-auto rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition cursor-pointer shadow-sm disabled:opacity-50"
          >
            Receta aleatoria
          </button>
        </div>

        {/* Barra de búsqueda con selector */}
        <form onSubmit={handleSearchSubmit} className="mt-4 flex flex-col sm:flex-row gap-2.5">
          <select
            value={filterBy}
            onChange={(e) => setFilterBy(e.target.value)}
            className="rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2.5 text-sm font-semibold text-gray-700 outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 cursor-pointer"
          >
            <option value="meal">Plato / Nombre</option>
            <option value="ingredient">Ingrediente principal</option>
            <option value="category">Categoría</option>
            <option value="area">País / Cocina</option>
          </select>

          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={getFilterPlaceholder()}
            className="flex-1 rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
          />

          <button
            type="submit"
            disabled={loading || !q.trim()}
            className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition cursor-pointer shadow-sm"
          >
            {loading ? "Buscando..." : "Buscar"}
          </button>
        </form>

        {/* Chips de sugerencias */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-gray-400 font-medium mr-1">Sugerencias:</span>
          {SUGGESTIONS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setQ(item);
                executeSearch(item, filterBy);
              }}
              className="rounded-lg bg-gray-50 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-600 transition cursor-pointer"
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Alerta de Error */}
      {err && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          {err}
        </div>
      )}

      {/* Grid de Resultados estilo tarjetas unificadas CookClique */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {loading &&
          [...Array(6)].map((_, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
            >
              <div className="aspect-[4/3] w-full animate-pulse bg-gray-200" />
              <div className="p-4 space-y-2">
                <div className="h-4 w-2/3 animate-pulse rounded bg-gray-200" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-gray-200" />
              </div>
            </div>
          ))}

        {!loading &&
          results.map((meal) => (
            <article
              key={meal.id}
              className="group overflow-hidden rounded-2xl bg-white border border-gray-100 shadow-sm hover:shadow-md transition"
            >
              {/* Imagen con aspect ratio unificado */}
              <div
                onClick={() => handleOpenDetail(meal)}
                className="relative w-full aspect-[4/3] bg-gray-100 overflow-hidden cursor-pointer"
              >
                {meal.image ? (
                  <img
                    src={meal.image}
                    alt={meal.label}
                    className="absolute inset-0 h-full w-full object-cover group-hover:scale-105 transition duration-300"
                    loading="lazy"
                  />
                ) : (
                  <div className="absolute inset-0 grid place-items-center text-gray-400 bg-gray-50 text-sm font-medium">
                    Sin foto
                  </div>
                )}
              </div>

              {/* Contenido unificado */}
              <div className="p-4 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-full bg-emerald-700 overflow-hidden text-white text-xs font-bold grid place-items-center">
                    TM
                  </div>
                  <span className="text-xs font-medium text-gray-700">
                    @TheMealDB
                  </span>
                  <span className="text-xs text-gray-400">•</span>
                  <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded">
                    {meal.area ? `Cocina ${meal.area}` : "Internacional"}
                  </span>
                </div>

                <div
                  onClick={() => handleOpenDetail(meal)}
                  className="cursor-pointer"
                >
                  <h2 className="font-semibold text-gray-900 line-clamp-1 group-hover:text-emerald-700 transition">
                    {meal.label}
                  </h2>
                  <p className="text-xs text-gray-600 line-clamp-2 mt-1">
                    {meal.category ? `Categoría: ${meal.category}. ` : ""}
                    {meal.description || "Receta internacional tradicional con ingredientes e instrucciones paso a paso."}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-gray-50 text-xs text-gray-500">
                  <span className="text-gray-600">
                    {meal.ingredients && meal.ingredients.length > 0
                      ? `${meal.ingredients.length} ingredientes`
                      : "Ver ingredientes"}
                  </span>
                  <button
                    onClick={() => handleOpenDetail(meal)}
                    disabled={loadingMealDetail}
                    className="text-emerald-600 font-medium hover:underline text-xs cursor-pointer"
                  >
                    Ver receta →
                  </button>
                </div>
              </div>
            </article>
          ))}
      </div>

      {/* Vista Detallada de Receta de TheMealDB (Estilo Unificado RecipeDetailPage) */}
      {selectedMeal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl overflow-hidden max-h-[92vh] flex flex-col my-auto border border-gray-200">
            {/* Barra superior con botón cerrar */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                  Receta Internacional
                </span>
                {selectedMeal.area && (
                  <span className="text-xs text-gray-500 font-medium">
                    Cocina {selectedMeal.area}
                  </span>
                )}
              </div>
              <button
                onClick={() => setSelectedMeal(null)}
                className="rounded-full bg-gray-200 hover:bg-gray-300 text-gray-700 w-8 h-8 grid place-items-center transition cursor-pointer font-bold text-sm"
              >
                ✕
              </button>
            </div>

            {/* Contenido scrolleable exactamente con el estilo de RecipeDetailPage */}
            <div className="p-6 overflow-y-auto space-y-6">
              {/* Encabezado */}
              <header className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <h1 className="text-2xl font-bold text-gray-900">{selectedMeal.label}</h1>

                <div className="mt-3 flex items-center gap-3 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 overflow-hidden rounded-full bg-emerald-700 text-white text-xs font-bold grid place-items-center">
                      TM
                    </div>
                    <span className="font-medium">@TheMealDB</span>
                  </div>
                  <span>•</span>
                  <span>Receta Internacional</span>
                  {selectedMeal.category && (
                    <>
                      <span>•</span>
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs text-emerald-800 font-semibold border border-emerald-100">
                        {selectedMeal.category}
                      </span>
                    </>
                  )}
                </div>

                {/* Tags */}
                {selectedMeal.tags && selectedMeal.tags.length > 0 && (
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {selectedMeal.tags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 border border-emerald-100"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </header>

              {/* Imagen con aspecto idéntico a RecipeDetailPage */}
              <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
                <div className="relative aspect-[16/9] sm:aspect-[2/1] w-full bg-gray-100">
                  {selectedMeal.image ? (
                    <img
                      src={selectedMeal.image}
                      alt={selectedMeal.label}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  ) : (
                    <div className="absolute inset-0 grid place-items-center text-gray-400">
                      Sin foto disponible
                    </div>
                  )}
                </div>
              </div>

              {/* Descripción */}
              {selectedMeal.description && (
                <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                  <h2 className="mb-2 text-base font-bold text-gray-900">Descripción</h2>
                  <p className="whitespace-pre-line text-sm text-gray-700 leading-relaxed">
                    {selectedMeal.description}
                  </p>
                </section>
              )}

              {/* Ingredientes con el mismo diseño */}
              {selectedMeal.ingredients && selectedMeal.ingredients.length > 0 && (
                <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                  <h2 className="mb-3 text-base font-bold text-gray-900">Ingredientes</h2>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-700">
                    {selectedMeal.ingredients.map((ing, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between gap-2 bg-gray-50/80 p-2.5 rounded-xl border border-gray-100"
                      >
                        <div className="flex items-center gap-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                          <span className="font-semibold text-gray-800">{ing.name}</span>
                        </div>
                        {ing.measure && (
                          <span className="text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded text-xs font-semibold border border-emerald-100">
                            {ing.measure}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Instrucciones de preparación en español */}
              {selectedMeal.instructions && (
                <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                  <h2 className="mb-2 text-base font-bold text-gray-900">Instrucciones de preparación</h2>
                  <p className="whitespace-pre-line text-sm text-gray-700 leading-relaxed bg-gray-50/70 p-4 rounded-xl border border-gray-100">
                    {selectedMeal.instructions}
                  </p>
                </section>
              )}

              {/* Enlaces de origen / YouTube */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {selectedMeal.youtube_url && (
                  <a
                    href={selectedMeal.youtube_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-700 hover:bg-red-800 text-white px-4 py-2 text-xs font-semibold transition"
                  >
                    <span>Ver vídeo receta en YouTube</span>
                  </a>
                )}
                {selectedMeal.source_url && (
                  <a
                    href={selectedMeal.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 text-xs font-semibold transition"
                  >
                    <span>Fuente original</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
