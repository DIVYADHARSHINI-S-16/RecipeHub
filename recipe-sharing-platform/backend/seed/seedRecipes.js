import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.model.js";
import Recipe from "../models/Recipe.model.js";
import Review from "../models/Review.model.js";
import { DEMO_USERS, SEED_RECIPES, SEED_REVIEWS } from "../data/seedData.js";

dotenv.config();

const runSeed = async () => {
  try {
    await connectDB({ force: true });

    const demoUsers = [];
    for (const userData of DEMO_USERS) {
      let user = await User.findOne({ email: userData.email });
      if (!user) {
        user = await User.create({
          ...userData,
          password: process.env.DEMO_USER_PASSWORD || "RecipeHub123!",
        });
      }
      demoUsers.push(user);
    }

    const existingTitles = new Set(
      (await Recipe.find({}, "title").lean()).map((r) => r.title.toLowerCase())
    );

    const createdRecipesByIndex = new Map();
    let insertedCount = 0;

    for (let i = 0; i < SEED_RECIPES.length; i += 1) {
      const { authorIndex, ...recipeFields } = SEED_RECIPES[i];
      if (existingTitles.has(recipeFields.title.toLowerCase())) {
        const existing = await Recipe.findOne({ title: recipeFields.title });
        if (existing) createdRecipesByIndex.set(i, existing);
        continue;
      }

      const recipe = await Recipe.create({
        ...recipeFields,
        author: demoUsers[authorIndex % demoUsers.length]._id,
      });
      createdRecipesByIndex.set(i, recipe);
      insertedCount += 1;
    }

    let reviewUpserts = 0;
    for (const rev of SEED_REVIEWS) {
      const recipe = createdRecipesByIndex.get(rev.recipeIndex);
      const user = demoUsers[rev.userIndex % demoUsers.length];
      if (recipe && user) {
        await Review.findOneAndUpdate(
          { recipe: recipe._id, user: user._id },
          { rating: rev.rating, comment: rev.comment },
          { upsert: true, new: true }
        );
        reviewUpserts += 1;
      }
    }

    console.log(
      `✅ Seed complete: ${demoUsers.length} demo users ready, ${insertedCount} new recipes added (${SEED_RECIPES.length} total seed recipes), ${reviewUpserts} reviews synced.`
    );
  } catch (error) {
    console.error("❌ Seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

runSeed();
