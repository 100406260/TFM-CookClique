import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import "./index.css";

import { AuthProvider } from "./context/AuthContext";
import RequireAuth from "./context/RequiresAuth";

import Layout from "./components/Layout";
import FeedPage from "./pages/FeedPage";
import RecipeDetailPage from "./pages/RecipeDetailPage";
import SearchLocalPage from "./pages/SearchLocalPage";
import SearchEdamamPage from "./pages/SearchTheMealDBPage";
import CreateRecipePage from "./pages/CreateRecipePage";
import EditRecipePage from "./pages/EditRecipePage";
import ProfilePage from "./pages/ProfilePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";

const router = createBrowserRouter([
  // Públicas
  { path: "/login", element: <LoginPage /> },
  { path: "/register", element: <RegisterPage /> },

  // Protegidas
  {
    path: "/",
    element: (
      <RequireAuth>
        <Layout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <FeedPage /> },
      { path: "feed", element: <FeedPage /> },
      { path: "recipe/:id", element: <RecipeDetailPage /> },
      { path: "recipes/:id", element: <RecipeDetailPage /> },
      { path: "recipe/:id/edit", element: <EditRecipePage /> },
      { path: "recipes/:id/edit", element: <EditRecipePage /> },
      { path: "search", element: <SearchLocalPage /> },
      { path: "search/edamam", element: <SearchEdamamPage /> },
      { path: "search/themealdb", element: <SearchEdamamPage /> },
      { path: "recipes/new", element: <CreateRecipePage /> },
      { path: "recipe/new", element: <CreateRecipePage /> },
      { path: "profile", element: <ProfilePage /> },
      { path: "user/:id", element: <ProfilePage /> },
    ],
  },
]);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </React.StrictMode>
);
