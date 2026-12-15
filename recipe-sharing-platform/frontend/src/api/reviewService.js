import axiosInstance from "./axiosInstance";

export const getReviewsForRecipe = async (recipeId, accessCode = "") => {
  const params = accessCode ? { access: accessCode } : {};
  const { data } = await axiosInstance.get(`/reviews/${recipeId}`, { params });
  return data;
};

export const submitReview = async (recipeId, payload, accessCode = "") => {
  const body = accessCode ? { ...payload, access: accessCode } : payload;
  const { data } = await axiosInstance.post(`/reviews/${recipeId}`, body);
  return data;
};

export const deleteReviewRequest = async (reviewId) => {
  const { data } = await axiosInstance.delete(`/reviews/${reviewId}`);
  return data;
};
