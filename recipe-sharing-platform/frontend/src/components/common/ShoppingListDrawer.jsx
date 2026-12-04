import { FiX, FiCheck, FiTrash2, FiCopy, FiShoppingBag } from "react-icons/fi";
import toast from "react-hot-toast";
import { useShoppingList } from "../../context/ShoppingListContext";

const ShoppingListDrawer = () => {
  const { items, drawerOpen, setDrawerOpen, toggleItem, removeItem, clearChecked, clearAll } =
    useShoppingList();

  if (!drawerOpen) return null;

  const uncheckedCount = items.filter((i) => !i.checked).length;

  const handleCopy = async () => {
    const lines = items
      .filter((i) => !i.checked)
      .map((i) => `- ${i.text} (${i.recipeTitle})`);
    if (!lines.length) {
      toast.error("No unchecked items to copy");
      return;
    }
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      toast.success("Shopping list copied to clipboard");
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };

  return (
    <div className="print:hidden fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white dark:bg-gray-900 h-full shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-2">
            <FiShoppingBag className="text-primary-600" size={20} />
            <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100">
              Shopping List
            </h2>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600">
              {uncheckedCount} left
            </span>
          </div>
          <button
            onClick={() => setDrawerOpen(false)}
            className="p-2 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition"
            aria-label="Close shopping list"
          >
            <FiX size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-4xl mb-3">🛒</p>
              <p className="text-gray-600 dark:text-gray-300 font-medium">Your shopping list is empty</p>
              <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                Open any recipe and click "Add to Shopping List" to collect ingredients.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {items.map((item) => (
                <li
                  key={item.id}
                  className={`flex items-start gap-3 p-3 rounded-xl border transition ${
                    item.checked
                      ? "bg-gray-50 dark:bg-gray-800/50 border-gray-100 dark:border-gray-800 opacity-60"
                      : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700"
                  }`}
                >
                  <button
                    onClick={() => toggleItem(item.id)}
                    className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                      item.checked
                        ? "bg-primary-600 border-primary-600 text-white"
                        : "border-gray-300 dark:border-gray-600 hover:border-primary-500"
                    }`}
                    aria-label="Toggle item"
                  >
                    {item.checked && <FiCheck size={12} />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm ${
                        item.checked
                          ? "line-through text-gray-400 dark:text-gray-500"
                          : "text-gray-800 dark:text-gray-100"
                      }`}
                    >
                      {item.text}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 truncate mt-0.5">
                      {item.recipeTitle}
                    </p>
                  </div>
                  <button
                    onClick={() => removeItem(item.id)}
                    className="text-gray-400 hover:text-red-500 transition p-1"
                    aria-label="Remove item"
                  >
                    <FiTrash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="p-4 border-t border-gray-100 dark:border-gray-800 flex flex-wrap gap-2">
            <button
              onClick={handleCopy}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium transition"
            >
              <FiCopy size={14} /> Copy Unchecked
            </button>
            <button
              onClick={clearChecked}
              className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-sm hover:border-primary-500 transition"
            >
              Clear Done
            </button>
            <button
              onClick={clearAll}
              className="px-3 py-2 rounded-lg border border-red-200 dark:border-red-900 text-red-500 text-sm hover:bg-red-50 dark:hover:bg-red-900/20 transition"
            >
              Clear All
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ShoppingListDrawer;
