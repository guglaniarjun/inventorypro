import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Box, ScanLine } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AuditAssets() {
  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto pb-24 md:pb-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Asset Audit</h1>
        <p className="text-muted-foreground mt-1">Scan asset tags or select a location.</p>
      </div>

      <Card>
        <CardContent className="p-12 text-center text-muted-foreground">
          <Box className="mx-auto h-16 w-16 opacity-20 mb-4" />
          <h2 className="text-xl font-semibold text-foreground mb-2">Ready to Scan</h2>
          <p className="mb-6">Use the device camera to scan asset QR codes or barcodes.</p>
          <div className="flex justify-center gap-4 max-w-sm mx-auto">
            <Button className="w-full" size="lg">
              <ScanLine className="w-5 h-5 mr-2" />
              Open Camera
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
