import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ShoppingListProvider } from "./context/ShoppingListContext";
import ProtectedRoute from "./routes/ProtectedRoute";
import PageWrapper from "./components/common/PageWrapper";
import Navbar from "./components/common/Navbar";
import Footer from "./components/common/Footer";
import ShoppingListDrawer from "./components/common/ShoppingListDrawer";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import RecipeDetails from "./pages/RecipeDetails";
import CreateRecipe from "./pages/CreateRecipe";
import EditRecipe from "./pages/EditRecipe";
import NotFound from "./pages/NotFound";

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ShoppingListProvider>
          <BrowserRouter>
            <Toaster position="top-center" />
            <PageWrapper>
              <Navbar />
              <main className="flex-1">
                <Routes>
                  <Route
                    path="/"
                    element={
                      <ProtectedRoute>
                        <Home />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route
                    path="/recipes/:id"
                    element={
                      <ProtectedRoute>
                        <RecipeDetails />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <Profile />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/recipes/create"
                    element={
                      <ProtectedRoute>
                        <CreateRecipe />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/recipes/:id/edit"
                    element={
                      <ProtectedRoute>
                        <EditRecipe />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="*" element={<NotFound />} />
                </Routes>
              </main>
              <Footer />
              <ShoppingListDrawer />
            </PageWrapper>
          </BrowserRouter>
        </ShoppingListProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
