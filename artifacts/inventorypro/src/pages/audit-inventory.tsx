import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, Search, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function AuditInventory() {
  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto pb-24 md:pb-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Inventory Audit</h1>
        <p className="text-muted-foreground mt-1">Select a department or location to begin scanning.</p>
      </div>

      <Card>
        <CardContent className="p-12 text-center text-muted-foreground">
          <Package className="mx-auto h-16 w-16 opacity-20 mb-4" />
          <h2 className="text-xl font-semibold text-foreground mb-2">Ready to Audit</h2>
          <p className="mb-6">Please select a target scope to load expected items.</p>
          <div className="flex justify-center gap-4 max-w-sm mx-auto">
            <Button className="w-full">Select Department</Button>
            <Button className="w-full" variant="outline">Select Location</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
