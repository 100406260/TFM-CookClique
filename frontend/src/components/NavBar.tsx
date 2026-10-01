import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const baseLink =
    "px-3 py-2 rounded-lg text-sm font-medium transition hover:bg-white/10";
  const active =
    "bg-white/20 shadow";
  const inactive = "bg-transparent";

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur border-b border-white/10 bg-emerald-700/70 text-white">
      <div className="mx-auto max-w-6xl px-4 h-14 flex items-center justify-between">
        {/* Brand */}
        <NavLink to="/" className="font-bold tracking-wide">
          CookClique
        </NavLink>

        {/* Links */}
        {user ? (
          <nav className="hidden md:flex items-center gap-2">
            <NavLink
              to="/"
              className={({ isActive }) =>
                `${baseLink} ${isActive ? active : inactive}`
              }
              end
            >
              Feed
            </NavLink>

            <NavLink
              to="/search"
              className={({ isActive }) =>
                `${baseLink} ${isActive ? active : inactive}`
              }
            >
              Buscar recetas
            </NavLink>

            <NavLink
              to="/search/edamam"
              className={({ isActive }) =>
                `${baseLink} ${isActive ? active : inactive}`
              }
            >
              TheMealDB (Mundial)
            </NavLink>

            <NavLink
              to="/recipes/new"
              className={({ isActive }) =>
                `${baseLink} ${isActive ? active : inactive}`
              }
            >
              Crear receta
            </NavLink>
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `${baseLink} ${isActive ? active : inactive}`
              }
            >
              Mi perfil
            </NavLink>
          </nav>
        ) : null}

        {/* Right side */}
        <div className="flex items-center gap-2">
          {!user ? (
            <>
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `${baseLink} ${isActive ? active : inactive}`
                }
              >
                Login
              </NavLink>
              <NavLink
                to="/register"
                className={({ isActive }) =>
                  `${baseLink} ${isActive ? active : inactive}`
                }
              >
                Registro
              </NavLink>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <NavLink
                to="/profile"
                className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-white/10"
                title={user.username}
              >
                {user.profile_picture_url ? (
                  <img
                    src={user.profile_picture_url}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <div className="h-8 w-8 rounded-full bg-white/20 grid place-items-center text-xs font-bold">
                    {user.username?.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <span className="hidden sm:inline text-sm font-medium">{user.username}</span>
              </NavLink>

              <button
                onClick={handleLogout}
                className="px-3 py-2 rounded-lg text-sm font-medium bg-white/10 hover:bg-white/20 transition cursor-pointer"
              >
                Salir
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile nav */}
      {user ? (
        <nav className="md:hidden border-t border-white/10">
          <div className="mx-auto max-w-6xl px-4 py-2 flex gap-2 overflow-x-auto">
            <NavLink
              to="/"
              className={({ isActive }) =>
                `${baseLink} ${isActive ? active : inactive}`
              }
              end
            >
              Feed
            </NavLink>
            <NavLink
              to="/search"
              className={({ isActive }) =>
                `${baseLink} ${isActive ? active : inactive}`
              }
            >
              Buscar
            </NavLink>
            <NavLink
              to="/search/edamam"
              className={({ isActive }) =>
                `${baseLink} ${isActive ? active : inactive}`
              }
            >
              TheMealDB
            </NavLink>
            <NavLink
              to="/recipes/new"
              className={({ isActive }) =>
                `${baseLink} ${isActive ? active : inactive}`
              }
            >
              Crear
            </NavLink>
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `${baseLink} ${isActive ? active : inactive}`
              }
            >
              Perfil
            </NavLink>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
