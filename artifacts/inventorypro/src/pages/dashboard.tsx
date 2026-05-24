import React from "react";
import { useGetAdminDashboard, getGetAdminDashboardQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Package, 
  Box, 
  AlertTriangle, 
  Wrench, 
  CheckSquare, 
  Building2,
  TrendingDown
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";

export default function Dashboard() {
  const { data: dashboard, isLoading } = useGetAdminDashboard({
    query: {
      queryKey: getGetAdminDashboardQueryKey()
    }
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-10 w-48 mb-6" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map(i => <Skeleton key={i} className="h-28" />)}
        </div>
      </div>
    );
  }

  if (!dashboard) return null;

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto pb-24 md:pb-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Command Center</h1>
        <p className="text-muted-foreground mt-1">Overview of all operations across the organization.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
        <Link href="/departments">
          <Card className="bg-primary text-primary-foreground border-0 cursor-pointer hover:opacity-90 transition-opacity">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-xs font-medium uppercase tracking-wider opacity-80">Departments</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="flex items-end justify-between">
                <span className="text-3xl font-bold">{dashboard.totalDepartments}</span>
                <Building2 className="w-5 h-5 opacity-50 mb-1" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/inventory/items">
          <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Inventory Items</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="flex items-end justify-between">
                <span className="text-3xl font-bold">{dashboard.totalInventoryItems}</span>
                <Package className="w-5 h-5 text-muted-foreground mb-1" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/assets">
          <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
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
        </Link>

        <Link href="/inventory/items?status=Low+Stock">
          <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-950/20 dark:border-amber-900/50 cursor-pointer hover:opacity-90 transition-opacity">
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
        </Link>

        <Link href="/inventory/items?status=Damaged">
          <Card className="border-red-200 bg-red-50/50 dark:bg-red-950/20 dark:border-red-900/50 cursor-pointer hover:opacity-90 transition-opacity">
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
        </Link>

        <Link href="/assets?condition=Repair+Needed">
          <Card className="border-blue-200 bg-blue-50/50 dark:bg-blue-950/20 dark:border-blue-900/50 cursor-pointer hover:opacity-90 transition-opacity">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-blue-700 dark:text-blue-500">Under Repair</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="flex items-end justify-between">
                <span className="text-3xl font-bold text-blue-700 dark:text-blue-500">{dashboard.assetsUnderRepair}</span>
                <Wrench className="w-5 h-5 text-blue-600 mb-1" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/approvals">
          <Card className="border-purple-200 bg-purple-50/50 dark:bg-purple-950/20 dark:border-purple-900/50 cursor-pointer hover:opacity-90 transition-opacity">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-purple-700 dark:text-purple-500">Pending Approvals</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="flex items-end justify-between">
                <span className="text-3xl font-bold text-purple-700 dark:text-purple-500">{dashboard.pendingApprovals}</span>
                <CheckSquare className="w-5 h-5 text-purple-600 mb-1" />
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Inventory by Department</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboard.inventoryByDepartment} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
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
            <CardTitle>Assets by Department</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboard.assetsByDepartment} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} angle={-45} textAnchor="end" />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                <RechartsTooltip cursor={{ fill: 'hsl(var(--muted))' }} contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }} />
                <Bar dataKey="value" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Item</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Dept</th>
                  <th className="px-4 py-3 font-medium text-right">Qty</th>
                  <th className="px-4 py-3 font-medium">By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {dashboard.recentTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">{new Date(tx.transactionDate).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <Link href={`/inventory/items/${tx.itemId}`} className="font-medium text-foreground hover:text-primary hover:underline">
                        {tx.itemName}
                      </Link>
                      <div className="text-xs text-muted-foreground">{tx.itemCode}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
                        {tx.transactionType}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground truncate max-w-[120px]">{tx.departmentName}</td>
                    <td className="px-4 py-3 text-right font-mono font-medium">{tx.quantity}</td>
                    <td className="px-4 py-3 text-muted-foreground">{tx.enteredByName}</td>
                  </tr>
                ))}
                {dashboard.recentTransactions.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                      No recent transactions found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
