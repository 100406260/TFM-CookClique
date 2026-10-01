import { useState } from "react";
import { Link } from "react-router-dom";
import { searchLocalRecipes } from "../api";
import type { FeedItem } from "../types";
import { useAuth } from "../context/AuthContext";

export default function SearchLocalPage() {
  const [q, setQ] = useState("");
  const [filterBy, setFilterBy] = useState("all");
  const [results, setResults] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const { user } = useAuth();

  async function onSearch() {
    if (!q.trim()) return;
    setLoading(true);
    setErr(null);
    setSearched(true);
    try {
      const data = await searchLocalRecipes(q.trim(), filterBy, user?.id);
      setResults(data);
    } catch {
      setErr("No se pudo completar la búsqueda en las recetas de la comunidad.");
    } finally {
      setLoading(false);
    }
  }

  function getPlaceholder() {
    switch (filterBy) {
      case "title":
        return "Buscar por título de receta (ej. Tarta de queso, Paella)...";
      case "ingredient":
        return "Buscar por ingrediente (ej. Harina, Pollo, Chocolate)...";
      case "tag":
        return "Buscar por etiqueta o tag (ej. postre, fácil, vegano)...";
      case "author":
        return "Buscar por nombre de cocinero / usuario (ej. maria, carlos)...";
      default:
        return "Buscar por título, ingrediente, etiqueta o cocinero...";
    }
  }

  return (
    <div className="space-y-6">
      {/* Barra de Búsqueda sin emoticonos */}
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="mb-3">
          <h1 className="text-2xl font-bold text-gray-900">
            Buscar en CookClique
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Encuentra recetas publicadas por la comunidad filtrando por nombre, ingredientes, etiquetas o cocineros.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <select
            value={filterBy}
            onChange={(e) => setFilterBy(e.target.value)}
            className="rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2.5 text-sm font-semibold text-gray-700 outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 cursor-pointer"
          >
            <option value="all">Buscar en todo</option>
            <option value="title">Nombre de la receta</option>
            <option value="ingredient">Ingrediente</option>
            <option value="tag">Etiqueta / Tag</option>
            <option value="author">Cocinero / Usuario</option>
          </select>

          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={getPlaceholder()}
            className="flex-1 rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
            onKeyDown={(e) => e.key === "Enter" && onSearch()}
          />

          <button
            onClick={onSearch}
            className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition cursor-pointer shadow-sm disabled:opacity-50"
            disabled={loading || !q.trim()}
          >
            {loading ? "Buscando..." : "Buscar"}
          </button>
        </div>
      </div>

      {err && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {err}
        </div>
      )}

      {!loading && searched && results.length === 0 && (
        <div className="rounded-2xl border bg-white p-8 text-center text-gray-600 shadow-sm">
          <p className="text-base font-semibold text-gray-800">
            Sin resultados para &ldquo;{q}&rdquo; con el filtro seleccionado.
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Prueba a cambiar el filtro a &ldquo;Buscar en todo&rdquo; o utiliza términos más generales.
          </p>
        </div>
      )}

      {/* Grid de Resultados */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {loading &&
          [...Array(6)].map((_, i) => (
            <div key={i} className="overflow-hidden rounded-2xl bg-white shadow-sm border border-gray-100">
              <div className="aspect-[4/3] w-full animate-pulse bg-gray-200" />
              <div className="p-4 space-y-2">
                <div className="h-4 w-2/3 animate-pulse rounded bg-gray-200" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-gray-200" />
              </div>
            </div>
          ))}

        {!loading &&
          results.map((item) => (
            <article
              key={item.id}
              className="group overflow-hidden rounded-2xl bg-white border border-gray-100 shadow-sm hover:shadow-md transition"
            >
              <Link to={`/recipe/${item.id}`} className="block">
                <div className="relative w-full aspect-[4/3] bg-gray-100 overflow-hidden">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.title}
                      className="absolute inset-0 h-full w-full object-cover group-hover:scale-105 transition duration-300"
                      loading="lazy"
                    />
                  ) : (
                    <div className="absolute inset-0 grid place-items-center text-gray-400 bg-gray-50 text-sm font-medium">
                      Sin foto
                    </div>
                  )}
                </div>
              </Link>

              <div className="p-4 space-y-3">
                <div className="flex items-center gap-2.5">
                  <Link
                    to={`/user/${item.author.id}`}
                    className="flex items-center gap-2 hover:opacity-80 transition"
                  >
                    <div className="h-7 w-7 rounded-full bg-emerald-100 overflow-hidden text-emerald-800 text-xs font-bold grid place-items-center">
                      {item.author.profile_picture_url ? (
                        <img
                          src={item.author.profile_picture_url}
                          alt={item.author.username}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        item.author.username.slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <span className="text-xs font-medium text-gray-700">
                      @{item.author.username}
                    </span>
                  </Link>
                  <span className="text-xs text-gray-400">•</span>
                  <span className="text-xs text-gray-400">
                    {new Date(item.created_at).toLocaleDateString()}
                  </span>
                </div>

                <Link to={`/recipe/${item.id}`} className="block">
                  <h2 className="font-semibold text-gray-900 line-clamp-1 group-hover:text-emerald-700 transition">
                    {item.title}
                  </h2>
                  {item.description && (
                    <p className="text-xs text-gray-600 line-clamp-2 mt-1">
                      {item.description}
                    </p>
                  )}
                </Link>

                <div className="flex items-center justify-between pt-2 border-t border-gray-50 text-xs text-gray-500">
                  <div className="flex items-center gap-3">
                    <span>{item.likes_count} likes</span>
                    <span>{item.comments_count} comentarios</span>
                  </div>
                  <Link
                    to={`/recipe/${item.id}`}
                    className="text-emerald-600 font-medium hover:underline text-xs"
                  >
                    Ver receta →
                  </Link>
                </div>
              </div>
            </article>
          ))}
      </div>
    </div>
  );
}
