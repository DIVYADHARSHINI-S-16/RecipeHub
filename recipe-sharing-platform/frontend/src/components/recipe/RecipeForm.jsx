import { useState } from "react";
import { FiPlus, FiX, FiUsers } from "react-icons/fi";
import ImageUpload from "../common/ImageUpload";
import { CATEGORIES, DIFFICULTIES, SUGGESTED_TAGS } from "../../utils/constants";
import { splitCookingTime, combineCookingTime } from "../../utils/formatTime";

const getEmptyForm = (initialData) => {
  const { hours, minutes } = splitCookingTime(initialData?.cookingTime);

  return {
    title: initialData?.title || "",
    description: initialData?.description || "",
    ingredients: initialData?.ingredients?.length ? initialData.ingredients : [""],
    steps: initialData?.steps?.length ? initialData.steps : [""],
    cookingHours: String(hours).padStart(2, "0"),
    cookingMinutes: String(minutes).padStart(2, "0"),
    servings: initialData?.servings ? String(initialData.servings) : "",
    category: initialData?.category || "",
    difficulty: initialData?.difficulty || "Medium",
    tags: initialData?.tags || [],
    image: initialData?.image || null,
  };
};

const RecipeForm = ({ initialData, onSubmit, submitLabel = "Publish Recipe", loading }) => {
  const [form, setForm] = useState(() => getEmptyForm(initialData));
  const [tagInput, setTagInput] = useState("");
  const [errors, setErrors] = useState({});

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleListChange = (field, index, value) => {
    const updated = [...form[field]];
    updated[index] = value;
    setForm((prev) => ({ ...prev, [field]: updated }));
  };

  const addListItem = (field) => {
    setForm((prev) => ({ ...prev, [field]: [...prev[field], ""] }));
  };

  const removeListItem = (field, index) => {
    if (form[field].length === 1) return;
    setForm((prev) => ({ ...prev, [field]: prev[field].filter((_, i) => i !== index) }));
  };

  const toggleTag = (tag) => {
    setForm((prev) => {
      const exists = prev.tags.some((t) => t.toLowerCase() === tag.toLowerCase());
      return {
        ...prev,
        tags: exists ? prev.tags.filter((t) => t.toLowerCase() !== tag.toLowerCase()) : [...prev.tags, tag],
      };
    });
  };

  const addCustomTag = (e) => {
    e.preventDefault();
    const trimmed = tagInput.trim();
    if (!trimmed) return;
    if (!form.tags.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      setForm((prev) => ({ ...prev, tags: [...prev.tags, trimmed] }));
    }
    setTagInput("");
  };

  const validate = () => {
    const newErrors = {};
    if (form.title.trim().length < 3) newErrors.title = "Title must be at least 3 characters";
    if (form.description.trim().length < 10) newErrors.description = "Description must be at least 10 characters";
    if (form.ingredients.filter((i) => i.trim()).length === 0)
      newErrors.ingredients = "Add at least one ingredient";
    if (form.steps.filter((s) => s.trim()).length === 0) newErrors.steps = "Add at least one step";

    const totalMinutes = combineCookingTime(form.cookingHours, form.cookingMinutes);
    if (totalMinutes <= 0) newErrors.cookingTime = "Enter a cooking time greater than 0";

    if (!form.servings || Number(form.servings) <= 0)
      newErrors.servings = "Enter a valid number of servings";
    if (!form.category) newErrors.category = "Select a category";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSubmit({
      title: form.title.trim(),
      description: form.description.trim(),
      ingredients: form.ingredients.map((i) => i.trim()).filter(Boolean),
      steps: form.steps.map((s) => s.trim()).filter(Boolean),
      cookingTime: combineCookingTime(form.cookingHours, form.cookingMinutes),
      servings: Number(form.servings),
      category: form.category,
      difficulty: form.difficulty,
      tags: form.tags,
      image: form.image || { url: "", publicId: "" },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div data-tour="form-image">
        <ImageUpload value={form.image} onChange={(val) => handleChange("image", val)} />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Recipe Title</label>
        <input
          type="text"
          value={form.title}
          onChange={(e) => handleChange("title", e.target.value)}
          placeholder="e.g. Creamy Garlic Butter Pasta"
          className="input-field"
        />
        {errors.title && <p className="text-red-500 text-sm mt-1">{errors.title}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Description</label>
        <textarea
          value={form.description}
          onChange={(e) => handleChange("description", e.target.value)}
          placeholder="A short, tasty description of your recipe..."
          rows={3}
          maxLength={500}
          className="input-field resize-none"
        />
        <div className="flex justify-between mt-1">
          {errors.description ? (
            <p className="text-red-500 text-sm">{errors.description}</p>
          ) : (
            <span />
          )}
          <p className="text-xs text-gray-400 dark:text-gray-500">{form.description.length}/500</p>
        </div>
      </div>

      <div data-tour="form-meta" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Category</label>
          <select
            value={form.category}
            onChange={(e) => handleChange("category", e.target.value)}
            className="input-field"
          >
            <option value="">Select category</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {errors.category && <p className="text-red-500 text-sm mt-1">{errors.category}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Difficulty</label>
          <select
            value={form.difficulty}
            onChange={(e) => handleChange("difficulty", e.target.value)}
            className="input-field"
          >
            {DIFFICULTIES.map((diff) => (
              <option key={diff} value={diff}>
                {diff}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Cooking Time</label>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <input
                type="number"
                min={0}
                value={form.cookingHours}
                onChange={(e) => handleChange("cookingHours", e.target.value)}
                placeholder="0"
                className="input-field text-center"
              />
              <p className="text-xs text-gray-400 dark:text-gray-500 text-center mt-1">hrs</p>
            </div>
            <span className="text-gray-400 dark:text-gray-500 pb-5 font-medium">:</span>
            <div className="flex-1">
              <input
                type="number"
                min={0}
                max={59}
                value={form.cookingMinutes}
                onChange={(e) => handleChange("cookingMinutes", e.target.value)}
                placeholder="00"
                className="input-field text-center"
              />
              <p className="text-xs text-gray-400 dark:text-gray-500 text-center mt-1">min</p>
            </div>
          </div>
          {errors.cookingTime && <p className="text-red-500 text-sm mt-1">{errors.cookingTime}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Servings</label>
          <div className="relative">
            <FiUsers className="absolute left-3 top-3.5 text-gray-400 dark:text-gray-500" />
            <input
              type="number"
              min={1}
              value={form.servings}
              onChange={(e) => handleChange("servings", e.target.value)}
              placeholder="e.g. 4"
              className="input-field pl-10"
            />
          </div>
          {errors.servings && <p className="text-red-500 text-sm mt-1">{errors.servings}</p>}
        </div>
      </div>

      {/* Dietary & Style Tags */}
      <div data-tour="form-tags">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          Tags <span className="text-xs text-gray-400 font-normal">(optional)</span>
        </label>
        <div className="flex flex-wrap gap-2 mb-2.5">
          {SUGGESTED_TAGS.map((tag) => {
            const active = form.tags.some((t) => t.toLowerCase() === tag.toLowerCase());
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`text-xs font-medium px-3 py-1 rounded-full border transition ${
                  active
                    ? "bg-primary-600 border-primary-600 text-white"
                    : "border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-primary-500"
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addCustomTag(e)}
            placeholder="Add custom tag (e.g. Spicy) and press Enter"
            className="input-field"
          />
          <button
            type="button"
            onClick={addCustomTag}
            className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-medium text-gray-600 dark:text-gray-300 hover:border-primary-500"
          >
            Add
          </button>
        </div>
        {form.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {form.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 text-xs bg-primary-50 dark:bg-primary-900/30 text-primary-600 px-2.5 py-1 rounded-full"
              >
                #{tag}
                <button type="button" onClick={() => toggleTag(tag)} aria-label={`Remove ${tag}`}>
                  <FiX size={12} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div data-tour="form-ingredients">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Ingredients</label>
        <div className="space-y-2">
          {form.ingredients.map((ingredient, index) => (
            <div key={index} className="flex gap-2">
              <input
                type="text"
                value={ingredient}
                onChange={(e) => handleListChange("ingredients", index, e.target.value)}
                placeholder={`Ingredient ${index + 1} (e.g. 2 cups flour)`}
                className="input-field"
              />
              <button
                type="button"
                onClick={() => removeListItem("ingredients", index)}
                className="shrink-0 w-11 h-11 flex items-center justify-center rounded-lg border border-gray-300 dark:border-gray-600 text-gray-400 dark:text-gray-500 hover:text-red-500 hover:border-red-300 transition"
              >
                <FiX />
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => addListItem("ingredients")}
          className="flex items-center gap-1.5 text-sm font-medium text-primary-600 hover:text-primary-700 mt-2"
        >
          <FiPlus size={16} /> Add Ingredient
        </button>
        {errors.ingredients && <p className="text-red-500 text-sm mt-1">{errors.ingredients}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Steps</label>
        <div className="space-y-2">
          {form.steps.map((step, index) => (
            <div key={index} className="flex gap-2">
              <span className="shrink-0 w-11 h-11 flex items-center justify-center rounded-lg bg-primary-50 dark:bg-primary-900/30 text-primary-600 font-semibold text-sm">
                {index + 1}
              </span>
              <textarea
                value={step}
                onChange={(e) => handleListChange("steps", index, e.target.value)}
                placeholder={`Describe step ${index + 1}...`}
                rows={2}
                className="input-field resize-none"
              />
              <button
                type="button"
                onClick={() => removeListItem("steps", index)}
                className="shrink-0 w-11 h-11 flex items-center justify-center rounded-lg border border-gray-300 dark:border-gray-600 text-gray-400 dark:text-gray-500 hover:text-red-500 hover:border-red-300 transition"
              >
                <FiX />
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => addListItem("steps")}
          className="flex items-center gap-1.5 text-sm font-medium text-primary-600 hover:text-primary-700 mt-2"
        >
          <FiPlus size={16} /> Add Step
        </button>
        {errors.steps && <p className="text-red-500 text-sm mt-1">{errors.steps}</p>}
      </div>

      <button type="submit" disabled={loading} className="btn-primary sm:w-auto px-8">
        {loading ? "Saving..." : submitLabel}
      </button>
    </form>
  );
};

export default RecipeForm;
