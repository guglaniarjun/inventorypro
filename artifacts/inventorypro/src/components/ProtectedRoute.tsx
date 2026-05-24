import React from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Redirect, useLocation } from "wouter";

export function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode, allowedRoles?: string[] }) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const [location] = useLocation();

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Redirect to={`/login?redirect=${encodeURIComponent(location)}`} />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    // Redirect to default dashboard for their role
    if (user.role === 'platform_super_admin') return <Redirect to="/platform/dashboard" />;
    if (user.role === 'auditor') return <Redirect to="/audit-dashboard" />;
    if (user.role === 'department_incharge' || user.role === 'staff') return <Redirect to="/my-dashboard" />;
    return <Redirect to="/dashboard" />; // tenant admins
  }

  return <>{children}</>;
}
