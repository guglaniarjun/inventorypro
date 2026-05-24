import React from "react";
import { useParams, Link } from "wouter";
import { useGetDepartment, getGetDepartmentQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, Box, ChevronLeft, MapPin, Phone, User, ChevronRight } from "lucide-react";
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
        <span className={`ml-auto inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
          dept.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
        }`}>
          {dept.status}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3">
              <User className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-medium text-muted-foreground">In-Charge</p>
                <p className="text-sm">{dept.inchargeName || 'Not Assigned'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-medium text-muted-foreground">Location</p>
                <p className="text-sm">{dept.location || 'Not Specified'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-medium text-muted-foreground">Phone</p>
                <p className="text-sm">{dept.phone || 'N/A'}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Inventory & Assets</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <Link href={`/inventory/items?departmentId=${dept.id}`}>
              <div className="p-4 bg-muted rounded-lg flex items-center justify-between group cursor-pointer hover:bg-muted/80 transition-colors border border-transparent hover:border-border">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Items</p>
                  <p className="text-3xl font-bold">{dept.itemCount}</p>
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1 group-hover:text-primary transition-colors">
                    View all items <ChevronRight className="w-3 h-3" />
                  </p>
                </div>
                <Package className="w-8 h-8 opacity-20 group-hover:opacity-40 transition-opacity" />
              </div>
            </Link>
            <Link href={`/assets?departmentId=${dept.id}`}>
              <div className="p-4 bg-muted rounded-lg flex items-center justify-between group cursor-pointer hover:bg-muted/80 transition-colors border border-transparent hover:border-border">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Assets</p>
                  <p className="text-3xl font-bold">{dept.assetCount}</p>
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1 group-hover:text-primary transition-colors">
                    View all assets <ChevronRight className="w-3 h-3" />
                  </p>
                </div>
                <Box className="w-8 h-8 opacity-20 group-hover:opacity-40 transition-opacity" />
              </div>
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Link href={`/inventory/items/new`}>
          <Button variant="outline" className="w-full">
            <Package className="w-4 h-4 mr-2" />
            Add Item to This Dept
          </Button>
        </Link>
        <Link href={`/assets/new`}>
          <Button variant="outline" className="w-full">
            <Box className="w-4 h-4 mr-2" />
            Add Asset to This Dept
          </Button>
        </Link>
      </div>
    </div>
  );
}
