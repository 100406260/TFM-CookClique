import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  fetchRecipeDetail,
  fetchComments,
  createComment,
  toggleLike,
  toggleSaveRecipe,
} from "../api";
import type { RecipeDetail, Comment } from "../types";
import { useAuth } from "../context/AuthContext";

export default function RecipeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const viewerId = user?.id;
  const [recipe, setRecipe] = useState<RecipeDetail | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingLike, setPendingLike] = useState(false);
  const [pendingSave, setPendingSave] = useState(false);

  // formulario de comentarios
  const [commentBusy, setCommentBusy] = useState(false);
  const [newComment, setNewComment] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!id) return;
      setLoading(true);
      try {
        const detail = await fetchRecipeDetail(id, viewerId);
        const commsRaw = await fetchComments(id);

        const comms = (Array.isArray(commsRaw) ? commsRaw : []).map(
          (c: any) => {
            const author = c.author ?? {
              id: "unknown",
              username: c.author_username ?? "usuario",
              profile_picture_url: c.author_profile_picture_url ?? null,
            };
            return {
              id: c.id ?? c.comment_id ?? crypto.randomUUID(),
              content: c.content ?? "",
              created_at: c.created_at ?? new Date().toISOString(),
              author: {
                id: author.id ?? "unknown",
                username: author.username ?? "usuario",
                profile_picture_url: author.profile_picture_url ?? null,
              },
            } as Comment;
          }
        );

        if (!mounted) return;
        setRecipe(detail);
        setComments(comms);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [id, viewerId]);

  async function onToggleLike() {
    if (!recipe || !user || !token || pendingLike) return;
    setPendingLike(true);
    try {
      // Optimista
      setRecipe((prev) =>
        prev
          ? {
              ...prev,
              is_liked_by_me: !prev.is_liked_by_me,
              likes_count: prev.is_liked_by_me
                ? Math.max(0, prev.likes_count - 1)
                : prev.likes_count + 1,
            }
          : prev
      );

      const res = await toggleLike(recipe.id, user.id, token);
      setRecipe((prev) =>
        prev
          ? {
              ...prev,
              is_liked_by_me: res.is_liked,
              likes_count: res.likes_count,
            }
          : prev
      );
    } finally {
      setPendingLike(false);
    }
  }

  async function onToggleSave() {
    if (!recipe || !user || !token || pendingSave) return;
    setPendingSave(true);
    try {
      // Optimista
      setRecipe((prev) =>
        prev
          ? {
              ...prev,
              is_saved_by_me: !prev.is_saved_by_me,
            }
          : prev
      );

      const res = await toggleSaveRecipe(recipe.id, token);
      setRecipe((prev) =>
        prev
          ? {
              ...prev,
              is_saved_by_me: res.is_saved,
            }
          : prev
      );
    } finally {
      setPendingSave(false);
    }
  }

  async function onSubmitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !recipe || !newComment.trim() || commentBusy) return;

    setCommentBusy(true);

    const tempId = `temp-${Date.now()}`;
    const optimistic: Comment = {
      id: tempId as any,
      content: newComment.trim(),
      created_at: new Date().toISOString(),
      author: {
        id: user!.id,
        username: user!.username,
        profile_picture_url: user!.profile_picture_url ?? null,
      } as any,
    };

    setComments((prev) => [optimistic, ...prev]);
    setNewComment("");

    try {
      const created = await createComment(
        recipe.id,
        optimistic.content,
        token,
        user!.id
      );

      setComments((prev) =>
        prev.map((c) => ((c as any).id === tempId ? created : c))
      );

      setRecipe((prev) =>
        prev ? { ...prev, comments_count: prev.comments_count + 1 } : prev
      );
    } catch {
      setComments((prev) => prev.filter((c) => (c as any).id !== tempId));
      setNewComment(optimistic.content);
    } finally {
      setCommentBusy(false);
    }
  }

  if (loading) {
    return (
      <article className="mx-auto max-w-3xl space-y-6">
        <div className="h-72 w-full animate-pulse rounded-2xl bg-gray-200" />
        <div className="h-6 w-2/3 animate-pulse rounded bg-gray-200" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-gray-200" />
      </article>
    );
  }

  if (!recipe) {
    return (
      <article className="mx-auto max-w-3xl">
        <div className="rounded-2xl border bg-white p-6 text-gray-600">
          No se encontró la receta.
        </div>
      </article>
    );
  }

  const isAuthor = user && recipe.author && user.id === recipe.author.id;

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      {/* Encabezado */}
      <header className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-gray-900">{recipe.title}</h1>
          
          {isAuthor && (
            <button
              onClick={() => navigate(`/recipe/${recipe.id}/edit`)}
              className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition cursor-pointer"
            >
              Editar receta
            </button>
          )}
        </div>

        {recipe.author && (
          <div className="mt-3 flex items-center gap-3 text-sm text-gray-600">
            <Link
              to={`/user/${recipe.author.id}`}
              className="flex items-center gap-2 hover:underline"
            >
              <div className="h-8 w-8 overflow-hidden rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold grid place-items-center">
                {recipe.author.profile_picture_url ? (
                  <img
                    className="h-full w-full object-cover"
                    src={recipe.author.profile_picture_url}
                    alt={recipe.author.username}
                  />
                ) : (
                  recipe.author.username.slice(0, 2).toUpperCase()
                )}
              </div>
              <span className="font-medium">@{recipe.author.username}</span>
            </Link>
            <span>•</span>
            <span>{new Date(recipe.created_at).toLocaleDateString()}</span>
            {!recipe.is_public && (
              <span className="rounded-md bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                Privada
              </span>
            )}
          </div>
        )}

        {/* Tags */}
        {recipe.tags && recipe.tags.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {recipe.tags.map((tag, idx) => {
              const tagName = typeof tag === "string" ? tag : tag.name;
              return (
                <span
                  key={typeof tag === "string" ? idx : tag.id}
                  className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 border border-emerald-100"
                >
                  #{tagName}
                </span>
              );
            })}
          </div>
        )}
      </header>

      {/* Imagen */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="relative aspect-[16/9] sm:aspect-[2/1] w-full bg-gray-100">
          {recipe.image_url ? (
            <img
              src={recipe.image_url}
              alt={recipe.title}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 grid place-items-center text-gray-400 text-sm font-medium">
              Sin foto disponible
            </div>
          )}
        </div>
      </div>

      {/* Botones de Acción (Like, Guardar, Comentarios) */}
      <section className="flex flex-wrap items-center gap-3">
        <button
          onClick={onToggleLike}
          disabled={pendingLike || !user}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition cursor-pointer ${
            recipe.is_liked_by_me
              ? "bg-rose-50 text-rose-600 border border-rose-200"
              : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
          }`}
          title={user ? "Dar like" : "Inicia sesión para dar like"}
        >
          <span>{recipe.is_liked_by_me ? "❤️" : "🤍"}</span>
          <span>{recipe.likes_count ?? 0}</span>
        </button>

        <button
          onClick={onToggleSave}
          disabled={pendingSave || !user}
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition cursor-pointer ${
            recipe.is_saved_by_me
              ? "bg-emerald-50 text-emerald-700 border border-emerald-300"
              : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
          }`}
          title={user ? (recipe.is_saved_by_me ? "Quitar de guardados" : "Guardar en tu colección") : "Inicia sesión para guardar"}
        >
          <span>{recipe.is_saved_by_me ? "🔖 Guardada" : "Guardar"}</span>
        </button>

        <div className="rounded-xl bg-white border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600">
          💬 {comments.length} comentarios
        </div>
      </section>

      {/* Descripción */}
      {recipe.description && (
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="mb-2 text-base font-bold text-gray-900">Descripción</h2>
          <p className="whitespace-pre-line text-sm text-gray-700 leading-relaxed">
            {recipe.description}
          </p>
        </section>
      )}

      {/* Ingredientes */}
      {recipe.ingredients && recipe.ingredients.length > 0 && (
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-base font-bold text-gray-900">Ingredientes</h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-700">
            {recipe.ingredients.map((ing) => (
              <li key={ing.id} className="flex items-center gap-2 bg-gray-50/80 p-2.5 rounded-xl border border-gray-100">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                <span className="font-semibold text-gray-800">{ing.name}</span>
                {(ing.quantity || ing.unit) && (
                  <span className="text-gray-500 text-xs ml-auto">
                    {ing.quantity || ""} {ing.unit || ""}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Instrucciones / Pasos */}
      {recipe.instructions && (
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="mb-2 text-base font-bold text-gray-900">Instrucciones de preparación</h2>
          <p className="whitespace-pre-line text-sm text-gray-700 leading-relaxed">
            {recipe.instructions}
          </p>
        </section>
      )}

      {/* Comentarios */}
      <section className="space-y-4 pt-2">
        <h3 className="text-lg font-bold text-gray-900">
          Comentarios ({comments.length})
        </h3>
        
        {/* Formulario para crear comentario */}
        {user && token ? (
          <form
            onSubmit={onSubmitComment}
            className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"
          >
            <div className="flex gap-2">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Escribe un comentario sobre esta receta..."
                className="min-h-[70px] flex-1 resize-y rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
              />
            </div>
            <div className="mt-2.5 flex justify-end">
              <button
                type="submit"
                disabled={commentBusy || !newComment.trim()}
                className="rounded-xl bg-emerald-700 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 transition cursor-pointer shadow-sm"
              >
                {commentBusy ? "Publicando..." : "Publicar comentario"}
              </button>
            </div>
          </form>
        ) : (
          <div className="rounded-2xl border bg-white p-4 text-sm text-gray-600">
            <span>Debes iniciar sesión para dejar un comentario. </span>
            <Link to="/login" className="font-semibold text-emerald-700 underline">
              Iniciar sesión
            </Link>
          </div>
        )}

        {/* Lista de comentarios */}
        {comments.length === 0 && (
          <p className="text-sm text-gray-500">Sé el primero en comentar esta receta.</p>
        )}

        <ul className="space-y-3">
          {comments.map((c) => {
            const a = c.author ?? {
              username: "usuario",
              profile_picture_url: null,
            };
            const initial = (a.username?.charAt(0) || "?").toUpperCase();
            const when = c.created_at
              ? new Date(c.created_at).toLocaleDateString()
              : "";
            return (
              <li
                key={c.id}
                className="flex gap-3 rounded-xl border border-gray-100 bg-white p-3.5 shadow-sm"
              >
                <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold grid place-items-center">
                  {a.profile_picture_url ? (
                    <img
                      src={a.profile_picture_url}
                      alt={a.username || "usuario"}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    initial
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/user/${a.id}`}
                      className="text-xs font-bold text-gray-800 hover:underline"
                    >
                      @{a.username || "usuario"}
                    </Link>
                    <span className="text-[11px] text-gray-400">• {when}</span>
                  </div>
                  <p className="mt-1 break-words text-sm text-gray-700">
                    {c.content}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </article>
  );
}
