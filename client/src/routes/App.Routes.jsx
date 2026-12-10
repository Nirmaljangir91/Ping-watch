import { Routes, Route, Navigate } from "react-router-dom";

import Login from "../pages/Login.page.jsx";
import Register from "../pages/Register.page.jsx";
import LandingPage from "../pages/Landing.page.jsx";
import Dashboard from "../pages/Dashboard.jsx";
import MonitorsPage from "../pages/Monitors.page.jsx";
import MonitorFormPage from "../pages/MonitorForm.page.jsx";
import MonitorDetailPage from "../pages/MonitorDetail.page.jsx";
import IncidentsPage from "../pages/Incidents.page.jsx";
import StatusPagesPage from "../pages/StatusPages.page.jsx";
import StatusPageFormPage from "../pages/StatusPageForm.page.jsx";
import PublicStatusPage from "../pages/PublicStatus.page.jsx";
import SettingsPage from "../pages/Settings.page.jsx";
import NotFoundPage from "../pages/NotFound.page.jsx";

import ProtectedRoute from "./Proctect.Route.jsx";
import { useAuth } from "../context/AuthContext";

const AppRoutes = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-[#4F46E5]" />
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route
        path="/login"
        element={
          isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />
        }
      />

      <Route
        path="/register"
        element={
          isAuthenticated ? <Navigate to="/dashboard" replace /> : <Register />
        }
      />

      {/* Public Status Page */}
      <Route path="/s/:slug" element={<PublicStatusPage />} />

      {/* Protected Workspace Routes */}
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/monitors" element={<MonitorsPage />} />
        <Route path="/monitors/new" element={<MonitorFormPage />} />
        <Route path="/monitors/:id" element={<MonitorDetailPage />} />
        <Route path="/monitors/:id/edit" element={<MonitorFormPage />} />
        <Route path="/incidents" element={<IncidentsPage />} />
        <Route path="/status-pages" element={<StatusPagesPage />} />
        <Route path="/status-pages/new" element={<StatusPageFormPage />} />
        <Route path="/status-pages/:id" element={<StatusPageFormPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/profile" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};

export default AppRoutes;
