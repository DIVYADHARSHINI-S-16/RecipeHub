import axiosInstance from "./axiosInstance";

export const fetchRecipes = async ({
  search = "",
  category = "All",
  difficulty = "All",
  foodStyle = "All",
  chef = "All",
  maxTime = "",
  sort = "newest",
  page = 1,
  limit = 9,
} = {}) => {
  const params = {};

  if (search.trim()) params.search = search.trim();
  if (category && category !== "All") params.category = category;
  if (difficulty && difficulty !== "All") params.difficulty = difficulty;
  if (foodStyle && foodStyle !== "All") params.foodStyle = foodStyle;
  if (chef && chef !== "All") params.chef = chef;
  if (maxTime) params.maxTime = maxTime;
  if (sort) params.sort = sort;
  params.page = page;
  params.limit = limit;

  const { data } = await axiosInstance.get("/recipes", { params });
  return data;
};

export const fetchChefs = async () => {
  const { data } = await axiosInstance.get("/recipes/chefs");
  return data;
};

export const fetchRecipeById = async (id, accessCode = "") => {
  const params = accessCode ? { access: accessCode } : {};
  const { data } = await axiosInstance.get(`/recipes/${id}`, { params });
  return data;
};

export const createRecipeRequest = async (payload) => {
  const { data } = await axiosInstance.post("/recipes", payload);
  return data;
};

export const updateRecipeRequest = async (id, payload) => {
  const { data } = await axiosInstance.put(`/recipes/${id}`, payload);
  return data;
};

export const deleteRecipeRequest = async (id) => {
  const { data } = await axiosInstance.delete(`/recipes/${id}`);
  return data;
};

export const matchRecipesByFridge = async (ingredients, limit = 12) => {
  const { data } = await axiosInstance.post("/recipes/match-ingredients", {
    ingredients,
    limit,
  });
  return data;
};
