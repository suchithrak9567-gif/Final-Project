import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { ProtectedRoute } from '../components/layout/ProtectedRoute';
import { AdminDashboard } from '../pages/admin/AdminDashboard';
import { AdminReviewPage } from '../pages/admin/AdminReviewPage';
import { AdminUsersPage } from '../pages/admin/AdminUsersPage';
import { AiWorkflowMonitorPage } from '../pages/admin/AiWorkflowMonitorPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { AiAssistantPage } from '../pages/citizen/AiAssistantPage';
import { CitizenDashboard } from '../pages/citizen/CitizenDashboard';
import { NotificationsPage } from '../pages/citizen/NotificationsPage';
import { ProfilePage } from '../pages/citizen/ProfilePage';
import { ReportIssuePage } from '../pages/citizen/ReportIssuePage';
import { TrackComplaintsPage } from '../pages/citizen/TrackComplaintsPage';
import { OfficerDashboard } from '../pages/officer/OfficerDashboard';
import { LandingPage } from '../pages/public/LandingPage';
import { ROLES } from '../utils/constants';

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Authenticated Routes inside DashboardLayout */}
      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        {/* Citizen Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={[ROLES.CITIZEN]}>
              <CitizenDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/report-issue"
          element={
            <ProtectedRoute allowedRoles={[ROLES.CITIZEN]}>
              <ReportIssuePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/track-complaints"
          element={
            <ProtectedRoute allowedRoles={[ROLES.CITIZEN]}>
              <TrackComplaintsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ai-assistant"
          element={
            <ProtectedRoute allowedRoles={[ROLES.CITIZEN]}>
              <AiAssistantPage />
            </ProtectedRoute>
          }
        />

        {/* Officer Routes */}
        <Route
          path="/officer/dashboard"
          element={
            <ProtectedRoute allowedRoles={[ROLES.OFFICER]}>
              <OfficerDashboard />
            </ProtectedRoute>
          }
        />

        {/* Admin / Supervisor Routes */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/review"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
              <AdminReviewPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/ai-workflow"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
              <AiWorkflowMonitorPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
              <AdminUsersPage />
            </ProtectedRoute>
          }
        />

        {/* Shared Authenticated Routes */}
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<ProfilePage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
