import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";

// Pages
import LoginPage from "./pages/LoginPage";
import AuthCallback from "./pages/AuthCallback";
import Dashboard from "./pages/Dashboard";
import Library from "./pages/Library";
import Friends from "./pages/Friends";
import Compare from "./pages/Compare";
import Achievements from "./pages/Achievements";
import CrossplayPage from "./pages/CrossplayPage";
import Suggestions from "./pages/Suggestions";
import ShareProfile from "./pages/ShareProfile";
import Wishlist from "./pages/Wishlist";
import Deals from "./pages/Deals";
import Settings from "./pages/Settings";

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-retro-black flex items-center justify-center">
        <div className="bg-win-grey p-8 border-t-2 border-l-2 border-win-border-light border-b-2 border-r-2 border-b-win-border-dark border-r-win-border-dark">
          <div className="font-vt text-xl text-black">
            Loading...
            <span className="animate-blink inline-block ml-2">▌</span>
          </div>
        </div>
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/" replace />;
  }
  
  return children;
};

// Public Route (redirect to dashboard if already logged in)
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-retro-black flex items-center justify-center">
        <div className="bg-win-grey p-8 border-t-2 border-l-2 border-win-border-light border-b-2 border-r-2 border-b-win-border-dark border-r-win-border-dark">
          <div className="font-vt text-xl text-black">
            Loading...
            <span className="animate-blink inline-block ml-2">▌</span>
          </div>
        </div>
      </div>
    );
  }
  
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return children;
};

function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={
        <PublicRoute>
          <LoginPage />
        </PublicRoute>
      } />
      <Route path="/auth/callback" element={<AuthCallback />} />
      
      {/* Protected Routes */}
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      } />
      <Route path="/library" element={
        <ProtectedRoute>
          <Library />
        </ProtectedRoute>
      } />
      <Route path="/friends" element={
        <ProtectedRoute>
          <Friends />
        </ProtectedRoute>
      } />
      <Route path="/compare" element={
        <ProtectedRoute>
          <Compare />
        </ProtectedRoute>
      } />
      <Route path="/compare/:steamid" element={
        <ProtectedRoute>
          <Compare />
        </ProtectedRoute>
      } />
      <Route path="/achievements/:appid" element={
        <ProtectedRoute>
          <Achievements />
        </ProtectedRoute>
      } />
      <Route path="/crossplay" element={
        <ProtectedRoute>
          <CrossplayPage />
        </ProtectedRoute>
      } />
      <Route path="/suggestions" element={
        <ProtectedRoute>
          <Suggestions />
        </ProtectedRoute>
      } />
      <Route path="/wishlist" element={
        <ProtectedRoute>
          <Wishlist />
        </ProtectedRoute>
      } />
      <Route path="/deals" element={
        <ProtectedRoute>
          <Deals />
        </ProtectedRoute>
      } />
      <Route path="/settings" element={
        <ProtectedRoute>
          <Settings />
        </ProtectedRoute>
      } />
      
      {/* Public shared profile route */}
      <Route path="/share/:shareCode" element={<ShareProfile />} />
      
      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;
