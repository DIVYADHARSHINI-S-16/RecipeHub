import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { FiMenu, FiX, FiUser, FiLogOut, FiPlus, FiShoppingBag, FiHelpCircle } from "react-icons/fi";
import useAuth from "../../hooks/useAuth";
import { useShoppingList } from "../../context/ShoppingListContext";
import { useGuide } from "../../context/GuideContext";
import ThemeSwitcher from "./ThemeSwitcher";

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { items, setDrawerOpen } = useShoppingList();
  const { setGuideOpen } = useGuide();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const pendingCount = items.filter((i) => !i.checked).length;

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/");
  };

  const linkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? "text-primary-600" : "text-gray-600 dark:text-gray-300 hover:text-primary-600"
    }`;

  return (
    <header className="print:hidden sticky top-0 z-40 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border-b border-gray-100 dark:border-gray-800 shadow-sm">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2 text-xl font-bold text-gray-800 dark:text-gray-100">
            <span className="text-2xl">🍲</span>
            <span>
              Recipe<span className="text-primary-600">Hub</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-5">
            <NavLink to="/" className={linkClass} end>
              Home
            </NavLink>

            <button
              onClick={() => setDrawerOpen(true)}
              data-tour="shopping-list"
              className="relative p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:text-primary-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
              aria-label="Open shopping list"
              title="Shopping List"
            >
              <FiShoppingBag size={18} />
              {pendingCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-primary-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {pendingCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setGuideOpen(true)}
              data-tour="guide-button"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-gray-300 hover:text-primary-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
              aria-label="How to use this page"
              title="Page Guide & Tour"
            >
              <FiHelpCircle size={17} />
              <span>Guide</span>
            </button>

            <ThemeSwitcher />

            {isAuthenticated ? (
              <>
                <Link
                  to="/recipes/create"
                  className="flex items-center gap-1.5 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
                >
                  <FiPlus size={16} /> New Recipe
                </Link>
                <Link
                  to="/profile"
                  className="flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:text-primary-600 transition"
                >
                  <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-sm font-semibold text-primary-600 overflow-hidden">
                    {user?.avatar ? (
                      <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                    ) : (
                      user?.name?.charAt(0).toUpperCase()
                    )}
                  </div>
                  <span className="text-sm font-medium">{user?.name?.split(" ")[0]}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-red-600 transition"
                  title="Logout"
                >
                  <FiLogOut size={18} />
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={linkClass}>
                  Login
                </NavLink>
                <Link
                  to="/register"
                  className="bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <button
              onClick={() => setGuideOpen(true)}
              data-tour="guide-button"
              className="p-2 rounded-lg text-gray-600 dark:text-gray-300"
              aria-label="How to use this page"
              title="Page Guide & Tour"
            >
              <FiHelpCircle size={19} />
            </button>
            <button
              onClick={() => setDrawerOpen(true)}
              data-tour="shopping-list"
              className="relative p-2 rounded-lg text-gray-600 dark:text-gray-300"
              aria-label="Open shopping list"
            >
              <FiShoppingBag size={20} />
              {pendingCount > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-primary-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {pendingCount}
                </span>
              )}
            </button>
            <ThemeSwitcher />
            <button
              className="text-gray-600 dark:text-gray-300 text-2xl"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle menu"
            >
              {menuOpen ? <FiX /> : <FiMenu />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="md:hidden pb-4 flex flex-col gap-3 border-t border-gray-100 dark:border-gray-800 pt-4 animate-fadeIn">
            <NavLink to="/" className={linkClass} onClick={() => setMenuOpen(false)} end>
              Home
            </NavLink>

            {isAuthenticated ? (
              <>
                <Link
                  to="/recipes/create"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-1.5 text-sm font-medium text-primary-600"
                >
                  <FiPlus size={16} /> New Recipe
                </Link>
                <Link
                  to="/profile"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-1.5 text-sm font-medium text-gray-600 dark:text-gray-300"
                >
                  <FiUser size={16} /> Profile
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 text-sm font-medium text-red-600 text-left"
                >
                  <FiLogOut size={16} /> Logout
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={linkClass} onClick={() => setMenuOpen(false)}>
                  Login
                </NavLink>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="text-sm font-medium text-primary-600"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        )}
      </nav>
    </header>
  );
};

export default Navbar;
