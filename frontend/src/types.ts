export type UUID = string;

export type Author = {
  id: UUID;
  username: string;
  profile_picture_url?: string | null;
};

export type FeedItem = {
  id: UUID;
  title: string;
  description: string | null;
  image_url: string | null;
  created_at: string;
  author: Author;
  likes_count: number;
  comments_count: number;
  is_liked_by_me: boolean;
  is_saved_by_me?: boolean;
};

export type Ingredient = {
  id: UUID;
  name: string;
  quantity: string | null;
  unit: string | null;
};

export type Tag = {
  id: UUID;
  name: string;
};

export type Comment = {
  id: UUID;
  content: string;
  created_at: string;
  author: Author;
};

export type RecipeDetail = {
  id: UUID;
  title: string;
  description: string | null;
  instructions?: string | null;
  image_url?: string | null;
  is_public?: boolean;
  created_at: string;
  author: Author;
  likes_count: number;
  comments_count: number;
  is_liked_by_me: boolean;
  is_saved_by_me?: boolean;
  ingredients: Ingredient[];
  tags: Tag[] | string[];
  comments: Comment[];
};

export type FeedResponse = {
  items: FeedItem[];
  total: number;
};

export type UserPublic = {
  id: UUID;
  username: string;
  email?: string;
  profile_picture_url?: string | null;
  bio?: string | null;
  created_at?: string;
  is_active?: boolean;
};

export type UserProfile = {
  id: UUID;
  username: string;
  email?: string | null;
  profile_picture_url?: string | null;
  bio?: string | null;
  created_at?: string | null;
  recipes_count: number;
  followers_count: number;
  following_count: number;
  is_following: boolean;
};

export type TheMealDBIngredient = {
  name: string;
  measure: string;
};

export type TheMealDBRecipe = {
  id: string;
  label: string;
  title?: string;
  description?: string;
  image?: string;
  image_url?: string;
  category?: string;
  area?: string;
  instructions?: string;
  tags?: string[];
  youtube_url?: string;
  source_url?: string;
  ingredients?: TheMealDBIngredient[];
  url?: string;
  source?: string;
  calories?: number;
  totalTime?: number;
  ingredientLines?: string[];
};

export type EdamamRecipe = TheMealDBRecipe;

export type TokenOut = {
  access_token: string;
  token_type?: "bearer";
};
