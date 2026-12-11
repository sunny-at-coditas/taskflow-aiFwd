import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router";
import Logo from "../Shared/Logo.jsx";
import Sidebar, { navItems } from "./Sidebar.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

const Topbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setIsMenuOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMenuOpen]);

  return (
    <>
      <header className="relative z-50 flex h-12 w-full items-center justify-between border-b border-border-subtle bg-surface-card pr-3">
        <Logo collapsed={false} />

        <nav className="topbar-nav" aria-label="Primary">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              aria-label={item.label}
              className={({ isActive }) =>
                `topbar-nav-link${isActive ? " active" : ""}`
              }
            >
              {item.icon}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-600 text-sm font-bold text-white">
              {user?.name?.[0]?.toUpperCase() || "U"}
            </div>
            <span className="hidden max-w-[10rem] truncate text-sm font-medium text-white sm:inline">
              {user?.name}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-text-secondary hover:bg-red-400/10 hover:text-red-400"
            >
              Logout
            </button>
          </div>

          <button
            type="button"
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            className="topbar-menu-toggle inline-flex h-10 w-10 items-center justify-center rounded-lg
              text-text-secondary hover:text-white hover:bg-surface-raised"
          >
            {isMenuOpen ? (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                className="h-6 w-6"
                aria-hidden="true"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                className="h-6 w-6"
                aria-hidden="true"
              >
                <path d="M4 6h16" />
                <path d="M4 12h16" />
                <path d="M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </header>

      {isMenuOpen && (
        <div
          id="mobile-navigation"
          className="topbar-mobile-menu fixed left-0 top-12 bottom-0 right-0 z-40 overflow-y-auto bg-black/60 backdrop-blur-xs"
          onClick={(e) => e.target === e.currentTarget && setIsMenuOpen(false)}
        >
          <Sidebar mobileOpen />
        </div>
      )}
    </>
  );
};

export default Topbar;
