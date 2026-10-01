import axios from "axios";
import type { RecipeDetail, FeedItem } from "./types";
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { "Content-Type": "application/json" },
});

//Token
export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem("token", token);
    api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
  } else {
    localStorage.removeItem("token");
    delete api.defaults.headers.common["Authorization"];
  }
}

export function getAuthToken(): string | null {
  return localStorage.getItem("token");
}

const saved = getAuthToken();
if (saved) {
  api.defaults.headers.common["Authorization"] = `Bearer ${saved}`;
}

//Auth endpoints
export async function register(username: string, email: string, password: string) {
  const { data } = await api.post("/auth/register", { username, email, password });
  return data;
}

export async function login(email: string, password: string) {
  const { data } = await api.post<{ access_token: string }>("/auth/login", {
    email,
    password,
  });
  const token = data.access_token;
  setAuthToken(token);
  return token;
}

export async function fetchMe() {
  const { data } = await api.get("/auth/me");
  return data;
}

// ------------------- Comentarios -------------------
export async function fetchComments(recipeId: string) {
  const { data } = await api.get(`/comments/by-recipe/${recipeId}`);
  return data as import("./types").Comment[];
}

export async function createComment(
  recipeId: string,
  content: string,
  token: string,
  userId: string
) {
  const { data } = await api.post(
    "/comments/",
    { recipe_id: recipeId, user_id: userId, content },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return data as import("./types").Comment;
}




export async function fetchRecipeDetail(recipeId: string, viewerId?: string) {
  const { data } = await api.get(`/recipes/${recipeId}/detail`, {
    params: viewerId ? { viewer_id: viewerId } : {},
  });
  return data as RecipeDetail;
}

// ------------------- Likes (fallbacks inteligentes) -------------------
// ----- LIKE / UNLIKE con toggle -----
export async function toggleLike(recipeId: string, userId: string, token: string) {
  const { data } = await api.post(
    "/likes/toggle",
    { recipe_id: recipeId, user_id: userId },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  // data: { recipe_id, is_liked, likes_count }
  return data as { recipe_id: string; is_liked: boolean; likes_count: number };
}


export async function searchLocalRecipes(
  q: string,
  filterBy: string = "all",
  viewerId?: string
) {
  const { data } = await api.get("/recipes/search", {
    params: { q, filter_by: filterBy, viewer_id: viewerId },
  });
  return data as FeedItem[];
}

// --- api.ts (añade al final) ---
export type NewIngredient = {
  name: string;
  quantity?: string | null;
  unit?: string | null;
};

export type NewRecipePayload = {
  title: string;
  description?: string | null;
  instructions?: string | null;
  image_url?: string | null;
  is_public?: boolean;
  tags?: string[];
  ingredients?: NewIngredient[];
};

export async function uploadImage(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await api.post<{ filename: string; image_url: string }>(
    "/upload/image",
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
    }
  );
  return data;
}

export async function createRecipe(payload: NewRecipePayload, token: string) {
  const { data } = await api.post("/recipes/", payload, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data as import("./types").RecipeDetail;
}

export async function updateRecipe(
  recipeId: string,
  payload: NewRecipePayload,
  token: string
) {
  const { data } = await api.put(`/recipes/${recipeId}`, payload, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data as import("./types").RecipeDetail;
}

export async function deleteRecipe(recipeId: string, token: string) {
  await api.delete(`/recipes/${recipeId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function toggleSaveRecipe(recipeId: string, token: string) {
  const { data } = await api.post(
    `/recipes/${recipeId}/save`,
    {},
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  return data as { recipe_id: string; is_saved: boolean };
}

export async function fetchSavedRecipes(token: string) {
  const { data } = await api.get("/recipes/saved", {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data as RecipeDetail[];
}

export async function createIngredient(
  recipe_id: string,
  ing: NewIngredient,
  token: string
) {
  const body = { recipe_id, ...ing };
  const { data } = await api.post("/ingredients/", body, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data;
}

export async function fetchFeed(userId: string, limit = 20, offset = 0) {
  const { data } = await api.get(`/feed/${userId}`, {
    params: { limit, offset },
  });
  return data as FeedItem[];
}

export async function fetchUserProfile(userId: string, viewerId?: string) {
  const { data } = await api.get(`/users/${userId}`, {
    params: viewerId ? { viewer_id: viewerId } : {},
  });
  return data as import("./types").UserProfile;
}

export async function fetchUserRecipes(userId: string, viewerId?: string) {
  const { data } = await api.get(`/recipes/user/${userId}`, {
    params: viewerId ? { viewer_id: viewerId } : {},
  });
  return data as RecipeDetail[];
}

export async function fetchFollowers(userId: string, viewerId?: string) {
  const { data } = await api.get(`/users/${userId}/followers`, {
    params: viewerId ? { viewer_id: viewerId } : {},
  });
  return data as import("./types").UserProfile[];
}

export async function fetchFollowing(userId: string, viewerId?: string) {
  const { data } = await api.get(`/users/${userId}/following`, {
    params: viewerId ? { viewer_id: viewerId } : {},
  });
  return data as import("./types").UserProfile[];
}

export async function updateProfile(
  payload: { bio?: string; profile_picture_url?: string },
  token: string
) {
  const { data } = await api.put("/users/me", payload, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data as import("./types").UserProfile;
}

export async function toggleFollow(userId: string, token: string) {
  const { data } = await api.post(
    `/users/${userId}/follow`,
    {},
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  return data as { user_id: string; is_following: boolean; followers_count: number };
}

export async function searchTheMealDB(q: string, filterBy: string = "meal") {
  const { data } = await api.get("/themealdb/search", {
    params: { q, filter_by: filterBy },
  });
  return data as {
    q: string;
    translated_q?: string;
    filter_by?: string;
    count: number;
    hits: import("./types").TheMealDBRecipe[];
  };
}

export async function lookupTheMealDB(mealId: string) {
  const { data } = await api.get(`/themealdb/lookup/${mealId}`);
  return data as import("./types").TheMealDBRecipe;
}

export async function fetchRandomMeal() {
  const { data } = await api.get("/themealdb/random");
  return data as { count: number; hits: import("./types").TheMealDBRecipe[] };
}

export async function searchEdamam(q: string, filterBy: string = "meal") {
  // Para compatibilidad total, reutilizamos TheMealDB
  return searchTheMealDB(q, filterBy);
}

export default api;
