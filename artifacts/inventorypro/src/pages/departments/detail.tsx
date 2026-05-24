import React from "react";
import { useParams, Link } from "wouter";
import { useGetDepartment, getGetDepartmentQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, Box, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DepartmentDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);

  const { data: dept, isLoading } = useGetDepartment(id, {
    query: {
      enabled: !!id,
      queryKey: getGetDepartmentQueryKey(id)
    }
  });

  if (isLoading) return <div className="p-6"><Skeleton className="h-32 w-full" /></div>;
  if (!dept) return <div className="p-6 text-center">Department not found.</div>;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/departments">
          <Button variant="outline" size="icon">
            <ChevronLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{dept.departmentName}</h1>
          <p className="text-muted-foreground font-mono">{dept.departmentCode}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">In-Charge</p>
              <p>{dept.inchargeName || 'Not Assigned'}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Location</p>
              <p>{dept.location || 'Not Specified'}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Phone</p>
              <p>{dept.phone || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Status</p>
              <p className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                dept.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}>
                {dept.status}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Inventory & Assets</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
             <div className="p-4 bg-muted rounded-lg flex items-center justify-between">
               <div>
                 <p className="text-sm font-medium text-muted-foreground">Total Items</p>
                 <p className="text-3xl font-bold">{dept.itemCount}</p>
               </div>
               <Package className="w-8 h-8 opacity-20" />
             </div>
             <div className="p-4 bg-muted rounded-lg flex items-center justify-between">
               <div>
                 <p className="text-sm font-medium text-muted-foreground">Total Assets</p>
                 <p className="text-3xl font-bold">{dept.assetCount}</p>
               </div>
               <Box className="w-8 h-8 opacity-20" />
             </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
