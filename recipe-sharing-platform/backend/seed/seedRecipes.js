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
    await connectDB();

    console.log("🧹 Clearing existing recipes, reviews, and demo users...");
    const demoEmails = DEMO_USERS.map((u) => u.email);
    await User.deleteMany({ email: { $in: demoEmails } });

    const createdUsers = [];
    for (const userData of DEMO_USERS) {
      const user = await User.create({
        ...userData,
        password: process.env.DEMO_USER_PASSWORD || "RecipeHub123!",
      });
      createdUsers.push(user);
    }

    const recipeCount = await Recipe.countDocuments();
    if (recipeCount === 0) {
      const createdRecipes = [];
      for (const item of SEED_RECIPES) {
        const { authorIndex, ...recipeFields } = item;
        const recipe = await Recipe.create({
          ...recipeFields,
          author: createdUsers[authorIndex % createdUsers.length]._id,
        });
        createdRecipes.push(recipe);
      }

      for (const rev of SEED_REVIEWS) {
        const recipe = createdRecipes[rev.recipeIndex];
        const user = createdUsers[rev.userIndex % createdUsers.length];
        if (recipe && user) {
          await Review.findOneAndUpdate(
            { recipe: recipe._id, user: user._id },
            { rating: rev.rating, comment: rev.comment },
            { upsert: true, new: true }
          );
        }
      }

      console.log(`✅ Seeded ${createdUsers.length} users, ${createdRecipes.length} recipes, and ${SEED_REVIEWS.length} reviews.`);
    } else {
      console.log(`ℹ️ Database already has ${recipeCount} recipes. Skipped overwriting recipes.`);
    }
  } catch (error) {
    console.error("❌ Seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

runSeed();
