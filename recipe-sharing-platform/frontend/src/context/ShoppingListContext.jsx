import { createContext, useContext, useState, useEffect } from "react";
import toast from "react-hot-toast";

const STORAGE_KEY = "recipehub_shopping_list";

const ShoppingListContext = createContext();

export const ShoppingListProvider = ({ children }) => {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const addIngredients = (recipeTitle, ingredients) => {
    if (!ingredients?.length) return;
    let addedCount = 0;

    setItems((prev) => {
      const existingSet = new Set(prev.map((i) => `${i.recipeTitle}::${i.text.toLowerCase()}`));
      const next = [...prev];

      ingredients.forEach((raw) => {
        const text = String(raw).trim();
        if (!text) return;
        const key = `${recipeTitle}::${text.toLowerCase()}`;
        if (!existingSet.has(key)) {
          existingSet.add(key);
          addedCount += 1;
          next.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            text,
            recipeTitle,
            checked: false,
          });
        }
      });

      return next;
    });

    if (addedCount > 0) {
      toast.success(`Added ${addedCount} ingredient${addedCount > 1 ? "s" : ""} to shopping list`);
    } else {
      toast("Ingredients from this recipe are already in your list");
    }
  };

  const toggleItem = (id) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item)));
  };

  const removeItem = (id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const clearChecked = () => {
    setItems((prev) => prev.filter((item) => !item.checked));
  };

  const clearAll = () => {
    setItems([]);
  };

  return (
    <ShoppingListContext.Provider
      value={{
        items,
        drawerOpen,
        setDrawerOpen,
        addIngredients,
        toggleItem,
        removeItem,
        clearChecked,
        clearAll,
      }}
    >
      {children}
    </ShoppingListContext.Provider>
  );
};

export const useShoppingList = () => useContext(ShoppingListContext);
