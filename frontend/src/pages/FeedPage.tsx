import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchFeed } from "../api";
import { useAuth } from "../context/AuthContext";
import type { FeedItem } from "../types";

export default function FeedPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function loadFeed() {
      if (!user?.id) return;
      setLoading(true);
      setError(null);
      try {
        const data = await fetchFeed(user.id);
        if (mounted) {
          setItems(data);
        }
      } catch (err: any) {
        if (mounted) {
          setError("No se pudo cargar el feed. Inténtalo de nuevo más tarde.");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadFeed();
    return () => {
      mounted = false;
    };
  }, [user?.id]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Feed de Recetas</h1>
          <p className="text-sm text-gray-500">
            Novedades de tus cocineros favoritos y tus propias recetas.
          </p>
        </div>
        <Link
          to="/recipes/new"
          className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-emerald-700 transition"
        >
          + Nueva receta
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="overflow-hidden rounded-2xl bg-white shadow-sm border">
              <div className="aspect-square w-full animate-pulse bg-gray-200" />
              <div className="p-4 space-y-3">
                <div className="h-4 w-1/3 animate-pulse rounded bg-gray-200" />
                <div className="h-5 w-3/4 animate-pulse rounded bg-gray-200" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-gray-200" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && items.length === 0 && (
        <div className="rounded-2xl border bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-800 text-lg font-bold">
            CC
          </div>
          <h2 className="mt-4 text-lg font-semibold text-gray-900">
            ¡Tu feed está tranquilo por ahora!
          </h2>
          <p className="mt-2 text-sm text-gray-600 max-w-md mx-auto">
            Sigue a otros creadores o crea tu primera receta para que aparezcan en tu muro principal.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/search"
              className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Explorar recetas
            </Link>
            <Link
              to="/recipes/new"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            >
              Crear receta
            </Link>
          </div>
        </div>
      )}

      {!loading && items.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((r) => (
            <RecipeCard key={r.id} item={r} />
          ))}
        </div>
      )}
    </div>
  );
}

function RecipeCard({ item }: { item: FeedItem }) {
  return (
    <article className="group overflow-hidden rounded-2xl bg-white border border-gray-100 shadow-sm hover:shadow-md transition-all">
      <Link to={`/recipe/${item.id}`} className="block">
        <div className="relative w-full aspect-square bg-gray-100 overflow-hidden">
          {item.image_url ? (
            <img
              src={item.image_url}
              alt={item.title}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="absolute inset-0 grid place-items-center text-gray-400 bg-gray-50 text-xs font-medium">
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
            <span className="flex items-center gap-1">
              {item.is_liked_by_me ? "❤️" : "🤍"} {item.likes_count}
            </span>
            <span className="flex items-center gap-1">
              💬 {item.comments_count}
            </span>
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
  );
}
