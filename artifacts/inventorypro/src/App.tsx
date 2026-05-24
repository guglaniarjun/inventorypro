import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Layout } from "@/components/layout";

import NotFound from "@/pages/not-found";
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import PlatformDashboard from "@/pages/platform-dashboard";
import MyDashboard from "@/pages/my-dashboard";
import AuditDashboard from "@/pages/audit-dashboard";
import InventoryItemsList from "@/pages/inventory/items/index";
import ItemDetail from "@/pages/inventory/items/detail";
import NewItem from "@/pages/inventory/items/new";
import AssetsList from "@/pages/assets/index";
import AssetDetail from "@/pages/assets/detail";
import NewAsset from "@/pages/assets/new";
import AssetMovementsList from "@/pages/assets/movements/index";
import DepartmentsList from "@/pages/departments/index";
import DepartmentDetail from "@/pages/departments/detail";
import UsersList from "@/pages/users/index";
import Search from "@/pages/search";
import TenantsList from "@/pages/platform/tenants/index";
import TenantDetail from "@/pages/platform/tenants/detail";
import LocationsList from "@/pages/locations/index";
import TransactionsList from "@/pages/inventory/transactions/index";
import AuditsList from "@/pages/audits/index";
import AuditDetail from "@/pages/audits/detail";
import NewAudit from "@/pages/audits/new";
import ApprovalsList from "@/pages/approvals/index";
import ReportsList from "@/pages/reports/index";
import ActivityLogs from "@/pages/activity-logs/index";
import StockActions from "@/pages/my-inventory/stock-actions";
import ReportDamage from "@/pages/my-inventory/damage";
import AuditInventory from "@/pages/audit-inventory";
import AuditAssets from "@/pages/audit-assets";
import Settings from "@/pages/settings/index";

const queryClient = new QueryClient();

function RootRedirect() {
  const { user, isLoading } = useAuth();
  
  if (isLoading) return null;
  if (!user) return <Redirect to="/login" />;
  
  if (user.role === 'platform_super_admin') return <Redirect to="/platform/dashboard" />;
  if (user.role === 'auditor') return <Redirect to="/audit-dashboard" />;
  if (user.role === 'department_incharge' || user.role === 'staff') return <Redirect to="/my-dashboard" />;
  
  return <Redirect to="/dashboard" />;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      
      <Route path="/">
        <RootRedirect />
      </Route>

      <Route>
        <Layout>
          <Switch>
            <Route path="/platform/dashboard">
              <ProtectedRoute allowedRoles={['platform_super_admin']}><PlatformDashboard /></ProtectedRoute>
            </Route>
            <Route path="/platform/tenants">
              <ProtectedRoute allowedRoles={['platform_super_admin']}><TenantsList /></ProtectedRoute>
            </Route>
            <Route path="/platform/tenants/:id">
              <ProtectedRoute allowedRoles={['platform_super_admin']}><TenantDetail /></ProtectedRoute>
            </Route>

            <Route path="/dashboard">
              <ProtectedRoute allowedRoles={['tenant_super_admin', 'admin']}><Dashboard /></ProtectedRoute>
            </Route>

            <Route path="/my-dashboard">
              <ProtectedRoute allowedRoles={['department_incharge', 'staff']}><MyDashboard /></ProtectedRoute>
            </Route>

            <Route path="/audit-dashboard">
              <ProtectedRoute allowedRoles={['auditor']}><AuditDashboard /></ProtectedRoute>
            </Route>

            <Route path="/inventory/items/new">
              <ProtectedRoute allowedRoles={['tenant_super_admin', 'admin', 'department_incharge']}><NewItem /></ProtectedRoute>
            </Route>
            <Route path="/inventory/items/:id">
              <ProtectedRoute allowedRoles={['tenant_super_admin', 'admin', 'department_incharge', 'staff']}><ItemDetail /></ProtectedRoute>
            </Route>
            <Route path="/inventory/items">
              <ProtectedRoute allowedRoles={['tenant_super_admin', 'admin', 'department_incharge', 'staff']}><InventoryItemsList /></ProtectedRoute>
            </Route>
            <Route path="/my-inventory">
              <ProtectedRoute allowedRoles={['department_incharge', 'staff']}><InventoryItemsList /></ProtectedRoute>
            </Route>
            <Route path="/my-inventory/stock-actions">
              <ProtectedRoute allowedRoles={['department_incharge', 'staff']}><StockActions /></ProtectedRoute>
            </Route>
            <Route path="/my-inventory/damage">
              <ProtectedRoute allowedRoles={['department_incharge', 'staff']}><ReportDamage /></ProtectedRoute>
            </Route>
            <Route path="/inventory/transactions">
              <ProtectedRoute allowedRoles={['tenant_super_admin', 'admin', 'department_incharge', 'staff']}><TransactionsList /></ProtectedRoute>
            </Route>

            <Route path="/assets/new">
              <ProtectedRoute allowedRoles={['tenant_super_admin', 'admin', 'department_incharge']}><NewAsset /></ProtectedRoute>
            </Route>
            <Route path="/assets/movements">
              <ProtectedRoute allowedRoles={['tenant_super_admin', 'admin', 'department_incharge', 'staff']}><AssetMovementsList /></ProtectedRoute>
            </Route>
            <Route path="/assets/:id">
              <ProtectedRoute allowedRoles={['tenant_super_admin', 'admin', 'department_incharge', 'staff']}><AssetDetail /></ProtectedRoute>
            </Route>
            <Route path="/assets">
              <ProtectedRoute allowedRoles={['tenant_super_admin', 'admin', 'department_incharge', 'staff']}><AssetsList /></ProtectedRoute>
            </Route>
            <Route path="/my-assets">
              <ProtectedRoute allowedRoles={['department_incharge', 'staff']}><AssetsList /></ProtectedRoute>
            </Route>

            <Route path="/departments/:id">
              <ProtectedRoute allowedRoles={['tenant_super_admin', 'admin']}><DepartmentDetail /></ProtectedRoute>
            </Route>
            <Route path="/departments">
              <ProtectedRoute allowedRoles={['tenant_super_admin', 'admin']}><DepartmentsList /></ProtectedRoute>
            </Route>

            <Route path="/users">
              <ProtectedRoute allowedRoles={['tenant_super_admin', 'admin']}><UsersList /></ProtectedRoute>
            </Route>

            <Route path="/locations">
              <ProtectedRoute allowedRoles={['tenant_super_admin', 'admin']}><LocationsList /></ProtectedRoute>
            </Route>

            <Route path="/approvals">
              <ProtectedRoute allowedRoles={['tenant_super_admin', 'admin', 'department_incharge']}><ApprovalsList /></ProtectedRoute>
            </Route>

            <Route path="/audits/new">
              <ProtectedRoute allowedRoles={['tenant_super_admin', 'admin', 'auditor']}><NewAudit /></ProtectedRoute>
            </Route>
            <Route path="/audits/:id">
              <ProtectedRoute allowedRoles={['tenant_super_admin', 'admin', 'auditor']}><AuditDetail /></ProtectedRoute>
            </Route>
            <Route path="/audits">
              <ProtectedRoute allowedRoles={['tenant_super_admin', 'admin', 'auditor']}><AuditsList /></ProtectedRoute>
            </Route>

            <Route path="/reports">
              <ProtectedRoute allowedRoles={['tenant_super_admin', 'admin']}><ReportsList /></ProtectedRoute>
            </Route>
            
            <Route path="/activity-logs">
              <ProtectedRoute allowedRoles={['tenant_super_admin', 'admin']}><ActivityLogs /></ProtectedRoute>
            </Route>

            <Route path="/settings">
              <ProtectedRoute allowedRoles={['tenant_super_admin', 'admin']}><Settings /></ProtectedRoute>
            </Route>

            <Route path="/audit-inventory">
              <ProtectedRoute allowedRoles={['auditor']}><AuditInventory /></ProtectedRoute>
            </Route>
            
            <Route path="/audit-assets">
              <ProtectedRoute allowedRoles={['auditor']}><AuditAssets /></ProtectedRoute>
            </Route>

            <Route path="/search">
              <ProtectedRoute><Search /></ProtectedRoute>
            </Route>

            <Route component={NotFound} />
          </Switch>
        </Layout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
