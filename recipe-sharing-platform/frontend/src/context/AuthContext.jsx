import { createContext, useState, useEffect, useCallback } from "react";
import axiosInstance from "../api/axiosInstance";
import { toggleFavoriteRequest } from "../api/userService";
import toast from "react-hot-toast";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState([]);

  const syncLocalUser = useCallback((nextUser) => {
    setUser(nextUser);
    if (nextUser) {
      localStorage.setItem("user", JSON.stringify(nextUser));
      setFavorites(nextUser.favorites || []);
    } else {
      localStorage.removeItem("user");
      setFavorites([]);
    }
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      const storedUser = localStorage.getItem("user");
      const token = localStorage.getItem("token");

      if (storedUser && token) {
        try {
          const parsedUser = JSON.parse(storedUser);
          setUser(parsedUser);
          setFavorites(parsedUser.favorites || []);

          // Refresh user profile & favorites silently in the background
          const { data } = await axiosInstance.get("/auth/me");
          syncLocalUser(data);
        } catch (err) {
          if (err.response?.status === 401) {
            localStorage.removeItem("token");
            syncLocalUser(null);
          }
        }
      }
      setLoading(false);
    };

    initAuth();
  }, [syncLocalUser]);

  const saveUserSession = (data) => {
    const { token, ...userData } = data;
    localStorage.setItem("token", token);
    syncLocalUser(userData);
  };

  const register = async (formData) => {
    const { data } = await axiosInstance.post("/auth/register", formData);
    saveUserSession(data);
    toast.success(`Welcome, ${data.name}!`);
    return data;
  };

  const login = async (formData) => {
    const { data } = await axiosInstance.post("/auth/login", formData);
    saveUserSession(data);
    toast.success(`Welcome back, ${data.name}!`);
    return data;
  };

  const clearRecipeCache = () => {
    try {
      Object.keys(sessionStorage).forEach((key) => {
        if (key.startsWith("recipehub_cache::")) sessionStorage.removeItem(key);
      });
    } catch {
      // Ignore storage access errors
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    clearRecipeCache();
    syncLocalUser(null);
    toast.success("Logged out successfully");
  };

  const updateUser = (partial) => {
    setUser((prev) => {
      if (!prev) return prev;
      const merged = { ...prev, ...partial };
      localStorage.setItem("user", JSON.stringify(merged));
      if (partial.favorites) setFavorites(partial.favorites);
      return merged;
    });
  };

  const toggleFavorite = async (recipeId) => {
    try {
      const data = await toggleFavoriteRequest(recipeId);
      setFavorites(data.favorites);
      setUser((prev) => {
        if (!prev) return prev;
        const merged = { ...prev, favorites: data.favorites };
        localStorage.setItem("user", JSON.stringify(merged));
        return merged;
      });
      toast.success(data.isFavorited ? "Added to favorites" : "Removed from favorites");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update favorites");
    }
  };

  const isFavorited = (recipeId) => favorites.some((id) => id?.toString() === recipeId);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        register,
        login,
        logout,
        updateUser,
        isAuthenticated: !!user,
        favorites,
        toggleFavorite,
        isFavorited,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
