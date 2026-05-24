import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Package, Box, Activity, AlertTriangle, TrendingDown } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ReportsList() {
  const reports = [
    {
      title: "Inventory Report",
      description: "Current stock levels and valuation of all consumable items.",
      icon: Package,
      color: "text-primary",
      bg: "bg-primary/10"
    },
    {
      title: "Asset Register",
      description: "Complete list of fixed assets with current condition and assignment.",
      icon: Box,
      color: "text-chart-2",
      bg: "bg-chart-2/10"
    },
    {
      title: "Transaction History",
      description: "Detailed log of all stock movements (in, out, adjustments).",
      icon: Activity,
      color: "text-chart-3",
      bg: "bg-chart-3/10"
    },
    {
      title: "Low Stock Alert",
      description: "Items currently below their minimum required threshold.",
      icon: TrendingDown,
      color: "text-amber-500",
      bg: "bg-amber-500/10"
    },
    {
      title: "Damage & Scrap",
      description: "Log of all items marked as damaged or discarded.",
      icon: AlertTriangle,
      color: "text-red-500",
      bg: "bg-red-500/10"
    },
    {
      title: "Audit Summary",
      description: "Results of recent physical verification campaigns.",
      icon: FileText,
      color: "text-chart-5",
      bg: "bg-chart-5/10"
    }
  ];

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
        <p className="text-muted-foreground mt-1">Generate and export system data.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {reports.map((report, i) => (
          <Card key={i} className="hover-elevate cursor-pointer transition-colors hover:border-primary/50">
            <CardHeader className="flex flex-row items-center gap-4 pb-2">
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${report.bg} ${report.color}`}>
                <report.icon className="w-6 h-6" />
              </div>
              <CardTitle className="text-xl">{report.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-6 h-10">{report.description}</p>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1">Generate</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
