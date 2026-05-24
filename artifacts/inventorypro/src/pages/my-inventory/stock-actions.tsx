import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PackagePlus, PackageMinus, RefreshCw, AlertTriangle, ArrowRightLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function StockActions() {
  const actions = [
    {
      title: "Stock In",
      description: "Receive new items from suppliers or central store.",
      icon: PackagePlus,
      color: "text-green-500",
      bg: "bg-green-500/10"
    },
    {
      title: "Issue to Staff",
      description: "Hand over items to department staff.",
      icon: ArrowRightLeft,
      color: "text-blue-500",
      bg: "bg-blue-500/10"
    },
    {
      title: "Return Item",
      description: "Accept items returned by staff.",
      icon: RefreshCw,
      color: "text-primary",
      bg: "bg-primary/10"
    },
    {
      title: "Report Damage",
      description: "Log damaged or unusable items.",
      icon: AlertTriangle,
      color: "text-red-500",
      bg: "bg-red-500/10"
    },
    {
      title: "Stock Out",
      description: "Record items consumed or discarded.",
      icon: PackageMinus,
      color: "text-orange-500",
      bg: "bg-orange-500/10"
    }
  ];

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto pb-24 md:pb-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Stock Actions</h1>
        <p className="text-muted-foreground mt-1">Quick actions to update inventory levels.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {actions.map((action, i) => (
          <Card key={i} className="hover-elevate cursor-pointer transition-colors hover:border-primary/50">
            <CardHeader className="flex flex-row items-center gap-4 pb-2">
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${action.bg} ${action.color}`}>
                <action.icon className="w-6 h-6" />
              </div>
              <CardTitle className="text-xl">{action.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-6 h-10">{action.description}</p>
              <Button className="w-full" variant="outline">Select</Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
