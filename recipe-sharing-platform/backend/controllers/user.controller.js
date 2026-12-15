import mongoose from "mongoose";
import User from "../models/User.model.js";
import Recipe from "../models/Recipe.model.js";
import { moderateText } from "../utils/contentModeration.js";
import { canUserAccessRecipe } from "../utils/recipeQuality.js";

export const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const recipeCount = await Recipe.countDocuments({ author: user._id });

    res.status(200).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      bio: user.bio,
      createdAt: user.createdAt,
      recipeCount,
      favoriteCount: user.favorites.length,
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const { name, bio, avatar } = req.body;

    if (name !== undefined) {
      const modName = moderateText(name, "Name");
      if (!modName.valid) return res.status(400).json({ message: modName.message });
      if (name.trim().length < 2) {
        return res.status(400).json({ message: "Name must be at least 2 characters" });
      }
      user.name = name.trim();
    }

    if (bio !== undefined) {
      const modBio = moderateText(bio, "Bio");
      if (!modBio.valid) return res.status(400).json({ message: modBio.message });
      if (bio.length > 200) {
        return res.status(400).json({ message: "Bio cannot exceed 200 characters" });
      }
      user.bio = bio;
    }

    if (avatar !== undefined) {
      user.avatar = avatar;
    }

    const updatedUser = await user.save();

    res.status(200).json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      avatar: updatedUser.avatar,
      bio: updatedUser.bio,
      favorites: updatedUser.favorites,
    });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current and new password are required" });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters" });
    }

    const user = await User.findById(req.user._id).select("+password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({ message: "Password updated successfully" });
  } catch (error) {
    next(error);
  }
};

export const toggleFavorite = async (req, res, next) => {
  try {
    const { recipeId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(recipeId)) {
      return res.status(404).json({ message: "Recipe not found" });
    }

    const [user, recipe] = await Promise.all([
      User.findById(req.user._id),
      Recipe.findById(recipeId),
    ]);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!recipe) {
      return res.status(404).json({ message: "Recipe not found" });
    }

    if (!canUserAccessRecipe(recipe, req.user, req.body?.access)) {
      return res.status(403).json({ message: "Not authorized to save this private recipe" });
    }

    const isFavorited = user.favorites.some((id) => id.toString() === recipeId);

    if (isFavorited) {
      user.favorites = user.favorites.filter((id) => id.toString() !== recipeId);
    } else {
      user.favorites.push(recipeId);
    }

    await user.save();

    res.status(200).json({
      favorites: user.favorites,
      isFavorited: !isFavorited,
    });
  } catch (error) {
    next(error);
  }
};

export const getFavorites = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: "favorites",
      populate: { path: "author", select: "name avatar" },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json(user.favorites.filter(Boolean));
  } catch (error) {
    next(error);
  }
};
