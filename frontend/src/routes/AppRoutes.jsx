import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from '../pages/LandingPage';
import PortalSelectionPage from '../pages/PortalSelectionPage';
import CustomerAuthPage from '../pages/CustomerAuthPage';
import HospitalAuthPage from '../pages/HospitalAuthPage';
import CustomerOnboardingPage from '../pages/CustomerOnboardingPage';
import CustomerDashboardPlaceholder from '../pages/CustomerDashboardPlaceholder';
import HospitalDashboardPlaceholder from '../pages/HospitalDashboardPlaceholder';
import ProtectedRoute from './ProtectedRoute';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Phase 1 Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/portal-selection" element={<PortalSelectionPage />} />
      <Route path="/customer/auth" element={<CustomerAuthPage />} />
      <Route path="/hospital/auth" element={<HospitalAuthPage />} />

      {/* Protected Customer Routes */}
      <Route element={<ProtectedRoute allowedUserType="customer" />}>
        <Route path="/customer/onboarding" element={<CustomerOnboardingPage />} />
        <Route path="/customer/dashboard" element={<CustomerDashboardPlaceholder />} />
      </Route>

      {/* Protected Hospital Routes */}
      <Route element={<ProtectedRoute allowedUserType="hospital" />}>
        <Route path="/hospital/dashboard" element={<HospitalDashboardPlaceholder />} />
      </Route>

      {/* Catch-all fallback redirect */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
