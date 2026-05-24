import React from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ClipboardCheck, Package, Box, AlertTriangle, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export default function AuditDashboard() {
  const { user } = useAuth();

  return (
    <div className="p-6 space-y-8 max-w-5xl mx-auto pb-24 md:pb-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Audit Dashboard</h1>
          <p className="text-muted-foreground mt-1">Welcome back, {user?.fullName}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="hover-elevate cursor-pointer border-primary/20 hover:border-primary/50 transition-colors">
          <CardHeader>
            <div className="w-12 h-12 bg-primary/10 text-primary rounded-lg flex items-center justify-center mb-4">
              <Package className="w-6 h-6" />
            </div>
            <CardTitle>Inventory Audits</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-6">Conduct physical verification of consumable and non-consumable stock items against system records.</p>
            <Link href="/audit-inventory">
              <Button className="w-full">Start Inventory Audit</Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="hover-elevate cursor-pointer border-chart-2/20 hover:border-chart-2/50 transition-colors">
          <CardHeader>
            <div className="w-12 h-12 bg-chart-2/10 text-chart-2 rounded-lg flex items-center justify-center mb-4">
              <Box className="w-6 h-6" />
            </div>
            <CardTitle>Asset Audits</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-6">Verify physical presence, condition, and location of fixed assets across all departments.</p>
            <Link href="/audit-assets">
              <Button className="w-full" variant="secondary">Start Asset Audit</Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
        <Card>
          <CardContent className="p-6 flex flex-col items-center justify-center text-center space-y-2">
            <ClipboardCheck className="w-8 h-8 text-primary" />
            <span className="text-3xl font-bold">12</span>
            <span className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Completed This Month</span>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 flex flex-col items-center justify-center text-center space-y-2">
            <FileText className="w-8 h-8 text-amber-500" />
            <span className="text-3xl font-bold">3</span>
            <span className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Draft Audits</span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex flex-col items-center justify-center text-center space-y-2">
            <AlertTriangle className="w-8 h-8 text-red-500" />
            <span className="text-3xl font-bold">47</span>
            <span className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Mismatches Found</span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex flex-col items-center justify-center text-center space-y-2">
            <Package className="w-8 h-8 text-chart-5" />
            <span className="text-3xl font-bold">1,204</span>
            <span className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Items Scanned</span>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
