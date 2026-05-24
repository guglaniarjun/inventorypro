import React from "react";
import { useGetDepartmentDashboard, getGetDepartmentDashboardQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Package, Box, AlertTriangle, TrendingDown, ClipboardCheck, Clock } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";

export default function MyDashboard() {
  const { user } = useAuth();
  const departmentId = user?.departmentId;

  const { data: dashboard, isLoading } = useGetDepartmentDashboard(
    departmentId || 0,
    {
      query: { 
        enabled: !!departmentId,
        queryKey: getGetDepartmentDashboardQueryKey(departmentId || 0)
      }
    }
  );

  if (!departmentId) {
    return (
      <div className="p-6">
        <Card className="bg-destructive/10 text-destructive border-destructive/20">
          <CardContent className="p-6">
            <h3 className="font-bold mb-2">No Department Assigned</h3>
            <p>You have not been assigned to a department. Please contact your administrator.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-10 w-48 mb-6" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-28" />)}
        </div>
      </div>
    );
  }

  if (!dashboard) return null;

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto pb-24 md:pb-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{dashboard.departmentName}</h1>
        <p className="text-muted-foreground mt-1">Department Overview</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Inventory Items</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="flex items-end justify-between">
              <span className="text-3xl font-bold">{dashboard.totalItems}</span>
              <Package className="w-5 h-5 text-muted-foreground mb-1" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Fixed Assets</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="flex items-end justify-between">
              <span className="text-3xl font-bold">{dashboard.totalAssets}</span>
              <Box className="w-5 h-5 text-muted-foreground mb-1" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-950/20 dark:border-amber-900/50">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-amber-700 dark:text-amber-500">Low Stock</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="flex items-end justify-between">
              <span className="text-3xl font-bold text-amber-700 dark:text-amber-500">{dashboard.lowStockItems}</span>
              <TrendingDown className="w-5 h-5 text-amber-600 mb-1" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-red-200 bg-red-50/50 dark:bg-red-950/20 dark:border-red-900/50">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-red-700 dark:text-red-500">Damaged</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="flex items-end justify-between">
              <span className="text-3xl font-bold text-red-700 dark:text-red-500">{dashboard.damagedItems}</span>
              <AlertTriangle className="w-5 h-5 text-red-600 mb-1" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Top Items by Value/Quantity</CardTitle>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dashboard.topItems} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} angle={-45} textAnchor="end" />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                  <RechartsTooltip cursor={{ fill: 'hsl(var(--muted))' }} contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }} />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recently Used Items</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-muted/50 text-muted-foreground border-b border-border">
                    <tr>
                      <th className="px-4 py-3 font-medium">Item</th>
                      <th className="px-4 py-3 font-medium">Code</th>
                      <th className="px-4 py-3 font-medium text-right">Current Stock</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {dashboard.recentlyUsed.map((item) => (
                      <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 font-medium text-foreground">{item.itemName}</td>
                        <td className="px-4 py-3 text-muted-foreground font-mono text-xs">{item.itemCode}</td>
                        <td className="px-4 py-3 text-right font-mono font-medium">{item.currentStock} {item.unit}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                            item.status === 'Active' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                            item.status === 'Low Stock' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' :
                            'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                          }`}>
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {dashboard.recentlyUsed.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                          No items found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Action Items</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="bg-amber-100 text-amber-600 dark:bg-amber-900/30 p-2 rounded-md">
                    <ClipboardCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">Pending Audits</p>
                    <p className="text-xs text-muted-foreground">Requires attention</p>
                  </div>
                </div>
                <div className="font-bold text-lg">{dashboard.pendingAudit}</div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="bg-purple-100 text-purple-600 dark:bg-purple-900/30 p-2 rounded-md">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">Pending Approvals</p>
                    <p className="text-xs text-muted-foreground">Awaiting your review</p>
                  </div>
                </div>
                <div className="font-bold text-lg">{dashboard.pendingApprovals}</div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
