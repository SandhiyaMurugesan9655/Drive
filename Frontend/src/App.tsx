// App.tsx (adding storage context)
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { DriveLayout } from "@/components/DriveLayout";
import NotFound from "./pages/NotFound";
import MyDrive from "./pages/MyDrive";
import Shared from "./pages/Shared";
import Recent from "./pages/Recent";
import Starred from "./pages/Starred";
import Trash from "./pages/Trash";
import Settings from "./pages/Settings";
import Profile from "./pages/Profile";
import Login from "./pages/Login";
import Register from "./pages/Register";
import { FilesProvider } from "@/context/FilesContext";
import { useState, useEffect } from "react";
import { StorageProvider } from "@/context/StorageContext"; // Add this import

const queryClient = new QueryClient();

// Add authentication context or hook
const useAuth = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    setIsAuthenticated(!!token);
    setLoading(false);
  }, []);

  return { isAuthenticated, loading };
};

// Protected Route component
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <FilesProvider>
        <StorageProvider> {/* Add StorageProvider */}
          <BrowserRouter>
            <Routes>
              {/* Public routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              
              {/* Protected routes */}
              <Route path="/" element={
                <ProtectedRoute>
                  <DriveLayout />
                </ProtectedRoute>
              }>
                <Route index element={<MyDrive />} />
                <Route path="shared" element={<Shared />} />
                <Route path="recent" element={<Recent />} />
                <Route path="starred" element={<Starred />} />
                <Route path="trash" element={<Trash />} />
                <Route path="settings" element={<Settings />} />
                <Route path="profile" element={<Profile />} />
              </Route>
              
              {/* 404 route */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </StorageProvider>
      </FilesProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
