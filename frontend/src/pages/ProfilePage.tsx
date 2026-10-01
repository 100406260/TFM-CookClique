import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  fetchUserProfile,
  fetchUserRecipes,
  fetchSavedRecipes,
  fetchFollowers,
  fetchFollowing,
  toggleFollow,
  updateProfile,
  uploadImage,
} from "../api";
import { useAuth } from "../context/AuthContext";
import type { UserProfile, RecipeDetail } from "../types";

export default function ProfilePage() {
  const { id: paramId } = useParams<{ id: string }>();
  const { user: currentUser, token } = useAuth();

  const targetUserId = paramId || currentUser?.id;
  const isMe = !paramId || paramId === currentUser?.id;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [recipes, setRecipes] = useState<RecipeDetail[]>([]);
  const [savedRecipes, setSavedRecipes] = useState<RecipeDetail[]>([]);
  const [activeTab, setActiveTab] = useState<"recipes" | "saved">("recipes");

  const [loading, setLoading] = useState(true);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Edición de perfil
  const [isEditing, setIsEditing] = useState(false);
  const [bioInput, setBioInput] = useState("");
  const [avatarInput, setAvatarInput] = useState("");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);

  // Follow
  const [followBusy, setFollowBusy] = useState(false);

  // Modales de Followers / Following
  const [modalType, setModalType] = useState<"followers" | "following" | null>(null);
  const [modalUsers, setModalUsers] = useState<UserProfile[]>([]);
  const [loadingModal, setLoadingModal] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function load() {
      if (!targetUserId) return;
      setLoading(true);
      setError(null);
      try {
        const [profData, recData] = await Promise.all([
          fetchUserProfile(targetUserId, currentUser?.id),
          fetchUserRecipes(targetUserId, currentUser?.id),
        ]);
        if (mounted) {
          setProfile(profData);
          setBioInput(profData.bio || "");
          setAvatarInput(profData.profile_picture_url || "");
          setRecipes(recData);
        }
      } catch {
        if (mounted) setError("No se pudo cargar el perfil del usuario.");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, [targetUserId, currentUser?.id]);

  // Carga bajo demanda de recetas guardadas
  useEffect(() => {
    let mounted = true;
    if (activeTab === "saved" && isMe && token) {
      setLoadingSaved(true);
      fetchSavedRecipes(token)
        .then((data) => {
          if (mounted) setSavedRecipes(data);
        })
        .catch(() => {})
        .finally(() => {
          if (mounted) setLoadingSaved(false);
        });
    }
    return () => {
      mounted = false;
    };
  }, [activeTab, isMe, token]);

  async function handleToggleFollow() {
    if (!token || !targetUserId || !profile || followBusy) return;
    setFollowBusy(true);
    try {
      const res = await toggleFollow(targetUserId, token);
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              is_following: res.is_following,
              followers_count: res.followers_count,
            }
          : prev
      );
    } catch {
      alert("Error al actualizar el seguimiento.");
    } finally {
      setFollowBusy(false);
    }
  }

  async function handleAvatarFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAvatar(true);
    try {
      const res = await uploadImage(file);
      setAvatarInput(res.image_url);
    } catch {
      alert("Error al subir la foto de perfil.");
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!token || saving) return;
    setSaving(true);
    try {
      const updated = await updateProfile(
        {
          bio: bioInput.trim() || undefined,
          profile_picture_url: avatarInput.trim() || undefined,
        },
        token
      );
      setProfile((prev) => (prev ? { ...prev, ...updated } : prev));
      setIsEditing(false);
    } catch {
      alert("No se pudo actualizar el perfil.");
    } finally {
      setSaving(false);
    }
  }

  async function openModal(type: "followers" | "following") {
    if (!targetUserId) return;
    setModalType(type);
    setLoadingModal(true);
    try {
      const list =
        type === "followers"
          ? await fetchFollowers(targetUserId, currentUser?.id)
          : await fetchFollowing(targetUserId, currentUser?.id);
      setModalUsers(list);
    } catch {
      setModalUsers([]);
    } finally {
      setLoadingModal(false);
    }
  }

  async function handleToggleModalUserFollow(uId: string) {
    if (!token) return;
    try {
      const res = await toggleFollow(uId, token);
      setModalUsers((prev) =>
        prev.map((u) => (u.id === uId ? { ...u, is_following: res.is_following } : u))
      );
      if (profile && uId === profile.id) {
        setProfile((prev) => prev ? { ...prev, is_following: res.is_following, followers_count: res.followers_count } : prev);
      }
    } catch {
      alert("Error al actualizar seguimiento.");
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-48 w-full animate-pulse rounded-2xl bg-white border" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="aspect-square animate-pulse rounded-2xl bg-white border" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="rounded-2xl border bg-white p-8 text-center">
        <p className="text-red-600">{error || "Usuario no encontrado"}</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Tarjeta de perfil */}
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 rounded-full bg-emerald-100 overflow-hidden text-emerald-800 text-2xl font-bold grid place-items-center border-2 border-emerald-500/20">
              {profile.profile_picture_url ? (
                <img
                  src={profile.profile_picture_url}
                  alt={profile.username}
                  className="h-full w-full object-cover"
                />
              ) : (
                profile.username.slice(0, 2).toUpperCase()
              )}
            </div>

            <div>
              <h1 className="text-2xl font-bold text-gray-900">@{profile.username}</h1>
              {profile.email && (
                <p className="text-xs text-gray-400">{profile.email}</p>
              )}
              {profile.bio ? (
                <p className="mt-1 text-sm text-gray-600 max-w-lg whitespace-pre-line">
                  {profile.bio}
                </p>
              ) : (
                <p className="mt-1 text-xs text-gray-400 italic">Sin biografía</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isMe ? (
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition cursor-pointer"
              >
                {isEditing ? "Cancelar" : "Editar perfil"}
              </button>
            ) : (
              <button
                onClick={handleToggleFollow}
                disabled={followBusy}
                className={`rounded-xl px-5 py-2 text-sm font-medium transition cursor-pointer ${
                  profile.is_following
                    ? "border border-gray-300 bg-white text-gray-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                    : "bg-emerald-600 text-white hover:bg-emerald-700"
                }`}
              >
                {profile.is_following ? "Siguiendo" : "Seguir"}
              </button>
            )}
          </div>
        </div>

        {/* Modal/Formulario de edición rápida */}
        {isEditing && (
          <form onSubmit={handleSaveProfile} className="mt-6 pt-6 border-t border-gray-100 space-y-4">
            <h3 className="text-sm font-semibold text-gray-900">Editar perfil</h3>
            
            {/* Foto de perfil */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Foto de perfil (subir desde ordenador o enlace)
              </label>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                <label className="cursor-pointer inline-flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 transition">
                  <span>{uploadingAvatar ? "Subiendo..." : "Subir foto local"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarFile}
                    disabled={uploadingAvatar}
                    className="hidden"
                  />
                </label>
                <input
                  type="text"
                  value={avatarInput}
                  onChange={(e) => setAvatarInput(e.target.value)}
                  placeholder="https://... o ruta local"
                  className="flex-1 w-full rounded-xl border border-gray-300 px-3 py-1.5 text-xs outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                />
              </div>
            </div>

            {/* Biografía */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Biografía
              </label>
              <textarea
                value={bioInput}
                onChange={(e) => setBioInput(e.target.value)}
                placeholder="Cuéntanos un poco sobre ti..."
                rows={3}
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
              />
            </div>

            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="rounded-xl border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving || uploadingAvatar}
                className="rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {saving ? "Guardando..." : "Guardar cambios"}
              </button>
            </div>
          </form>
        )}

        {/* Estadísticas con Click para Modales de Seguidores y Siguiendo */}
        <div className="mt-6 flex flex-wrap items-center gap-6 pt-6 border-t border-gray-100 text-sm">
          <div>
            <span className="font-bold text-gray-900">{profile.recipes_count}</span>{" "}
            <span className="text-gray-500">recetas</span>
          </div>

          <button
            onClick={() => openModal("followers")}
            className="hover:underline cursor-pointer transition text-left"
          >
            <span className="font-bold text-gray-900">{profile.followers_count}</span>{" "}
            <span className="text-gray-500">seguidores</span>
          </button>

          <button
            onClick={() => openModal("following")}
            className="hover:underline cursor-pointer transition text-left"
          >
            <span className="font-bold text-gray-900">{profile.following_count}</span>{" "}
            <span className="text-gray-500">siguiendo</span>
          </button>
        </div>
      </div>

      {/* Pestañas: Mis Recetas / Guardadas */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-gray-200">
          <div className="flex gap-4">
            <button
              onClick={() => setActiveTab("recipes")}
              className={`pb-3 text-base font-bold transition cursor-pointer border-b-2 ${
                activeTab === "recipes"
                  ? "border-emerald-600 text-emerald-700"
                  : "border-transparent text-gray-500 hover:text-gray-800"
              }`}
            >
              {isMe ? "Mis Recetas" : `Recetas de @${profile.username}`} ({recipes.length})
            </button>

            {isMe && (
              <button
                onClick={() => setActiveTab("saved")}
                className={`pb-3 text-base font-bold transition cursor-pointer border-b-2 flex items-center gap-1.5 ${
                  activeTab === "saved"
                    ? "border-emerald-600 text-emerald-700"
                    : "border-transparent text-gray-500 hover:text-gray-800"
                }`}
              >
                <span>🔖 Guardadas</span>
                {savedRecipes.length > 0 && (
                  <span className="rounded-full bg-emerald-100 text-emerald-800 text-xs px-2 py-0.5">
                    {savedRecipes.length}
                  </span>
                )}
              </button>
            )}
          </div>

          {isMe && activeTab === "recipes" && (
            <Link
              to="/recipes/new"
              className="text-sm font-semibold text-emerald-600 hover:underline"
            >
              + Crear receta
            </Link>
          )}
        </div>

        {/* Tab: Recetas */}
        {activeTab === "recipes" && (
          <>
            {recipes.length === 0 ? (
              <div className="rounded-2xl border bg-white p-8 text-center shadow-sm">
                <p className="text-gray-500 text-sm">
                  {isMe
                    ? "Aún no has publicado recetas. ¡Comparte tu primer plato con la comunidad!"
                    : "Este usuario aún no tiene recetas públicas."}
                </p>
                {isMe && (
                  <Link
                    to="/recipes/new"
                    className="mt-4 inline-block rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                  >
                    Publicar primera receta
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {recipes.map((recipe) => (
                  <article
                    key={recipe.id}
                    className="group overflow-hidden rounded-2xl bg-white border border-gray-100 shadow-sm hover:shadow-md transition"
                  >
                    <Link to={`/recipe/${recipe.id}`} className="block">
                      <div className="relative aspect-square w-full bg-gray-100 overflow-hidden">
                        {recipe.image_url ? (
                          <img
                            src={recipe.image_url}
                            alt={recipe.title}
                            className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                          />
                        ) : (
                          <div className="absolute inset-0 grid place-items-center text-gray-400 bg-gray-50 text-xs font-medium">
                            Sin foto
                          </div>
                        )}
                      </div>
                    </Link>

                    <div className="p-4 space-y-2">
                      <Link to={`/recipe/${recipe.id}`}>
                        <h3 className="font-semibold text-gray-900 line-clamp-1 group-hover:text-emerald-700 transition">
                          {recipe.title}
                        </h3>
                      </Link>
                      {recipe.description && (
                        <p className="text-xs text-gray-500 line-clamp-2">
                          {recipe.description}
                        </p>
                      )}
                      <div className="flex items-center justify-between pt-2 text-xs text-gray-400">
                        <div className="flex gap-3">
                          <span>❤️ {recipe.likes_count}</span>
                          <span>💬 {recipe.comments_count}</span>
                        </div>
                        <span>{new Date(recipe.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {/* Tab: Guardadas */}
        {activeTab === "saved" && isMe && (
          <>
            {loadingSaved ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="aspect-square animate-pulse rounded-2xl bg-white border" />
                ))}
              </div>
            ) : savedRecipes.length === 0 ? (
              <div className="rounded-2xl border bg-white p-8 text-center shadow-sm">
                <p className="text-gray-500 text-sm">
                  No tienes recetas guardadas todavía. Guarda tus recetas favoritas pulsando en el botón Guardar.
                </p>
                <Link
                  to="/feed"
                  className="mt-4 inline-block rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                >
                  Explorar recetas en el feed
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {savedRecipes.map((recipe) => (
                  <article
                    key={recipe.id}
                    className="group overflow-hidden rounded-2xl bg-white border border-gray-100 shadow-sm hover:shadow-md transition"
                  >
                    <Link to={`/recipe/${recipe.id}`} className="block">
                      <div className="relative aspect-square w-full bg-gray-100 overflow-hidden">
                        {recipe.image_url ? (
                          <img
                            src={recipe.image_url}
                            alt={recipe.title}
                            className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                          />
                        ) : (
                          <div className="absolute inset-0 grid place-items-center text-gray-400 bg-gray-50 text-xs font-medium">
                            Sin foto
                          </div>
                        )}
                      </div>
                    </Link>

                    <div className="p-4 space-y-2">
                      <Link to={`/recipe/${recipe.id}`}>
                        <h3 className="font-semibold text-gray-900 line-clamp-1 group-hover:text-emerald-700 transition">
                          {recipe.title}
                        </h3>
                      </Link>
                      {recipe.author && (
                        <p className="text-xs text-gray-500">
                          Por @{recipe.author.username}
                        </p>
                      )}
                      <div className="flex items-center justify-between pt-2 text-xs text-gray-400">
                        <div className="flex gap-3">
                          <span>❤️ {recipe.likes_count}</span>
                          <span>💬 {recipe.comments_count}</span>
                        </div>
                        <span className="text-emerald-700 font-medium">🔖 Guardada</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal de Seguidores / Siguiendo */}
      {modalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-bold text-gray-900">
                {modalType === "followers" ? "Seguidores" : "Siguiendo"}
              </h3>
              <button
                onClick={() => setModalType(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3">
              {loadingModal ? (
                <div className="space-y-3 p-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-12 w-full animate-pulse rounded-xl bg-gray-100" />
                  ))}
                </div>
              ) : modalUsers.length === 0 ? (
                <p className="p-6 text-center text-sm text-gray-500">
                  {modalType === "followers"
                    ? "Nadie sigue a este usuario todavía."
                    : "Este usuario no sigue a nadie todavía."}
                </p>
              ) : (
                modalUsers.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between gap-3 p-2 rounded-xl hover:bg-gray-50 transition"
                  >
                    <Link
                      to={`/user/${u.id}`}
                      onClick={() => setModalType(null)}
                      className="flex items-center gap-3 min-w-0"
                    >
                      <div className="h-10 w-10 shrink-0 rounded-full bg-emerald-100 overflow-hidden text-emerald-800 text-xs font-bold grid place-items-center">
                        {u.profile_picture_url ? (
                          <img
                            src={u.profile_picture_url}
                            alt={u.username}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          u.username.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-gray-900 truncate">
                          @{u.username}
                        </p>
                        {u.bio && (
                          <p className="text-xs text-gray-500 truncate">{u.bio}</p>
                        )}
                      </div>
                    </Link>

                    {currentUser && currentUser.id !== u.id && (
                      <button
                        onClick={() => handleToggleModalUserFollow(u.id)}
                        className={`rounded-xl px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                          u.is_following
                            ? "border border-gray-300 bg-white text-gray-700 hover:bg-red-50 hover:text-red-600"
                            : "bg-emerald-600 text-white hover:bg-emerald-700"
                        }`}
                      >
                        {u.is_following ? "Siguiendo" : "Seguir"}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
