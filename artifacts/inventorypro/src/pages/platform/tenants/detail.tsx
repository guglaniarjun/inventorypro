import React from "react";
import { useParams, Link } from "wouter";
import { useGetTenant, getGetTenantQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, Users, Package, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function TenantDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);

  const { data: tenant, isLoading } = useGetTenant(id, {
    query: {
      enabled: !!id,
      queryKey: getGetTenantQueryKey(id)
    }
  });

  if (isLoading) return <div className="p-6"><Skeleton className="h-32 w-full" /></div>;
  if (!tenant) return <div className="p-6 text-center">Tenant not found.</div>;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/platform/tenants">
          <Button variant="outline" size="icon">
            <ChevronLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{tenant.name}</h1>
          <p className="text-muted-foreground font-mono">{tenant.code}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Plan</p>
              <p className="capitalize">{tenant.subscriptionPlan}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Status</p>
              <p className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                tenant.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}>
                {tenant.status}
              </p>
            </div>
            {tenant.contactPerson && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Contact</p>
                <p>{tenant.contactPerson}</p>
                <p className="text-sm text-muted-foreground">{tenant.email} • {tenant.phone}</p>
              </div>
            )}
            {tenant.address && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Address</p>
                <p className="text-sm">{tenant.address}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Statistics</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
             <div className="p-4 bg-muted rounded-lg flex items-center justify-between">
               <div>
                 <p className="text-sm font-medium text-muted-foreground">Users</p>
                 <p className="text-2xl font-bold">{tenant.userCount}</p>
               </div>
               <Users className="w-8 h-8 opacity-20" />
             </div>
             <div className="p-4 bg-muted rounded-lg flex items-center justify-between">
               <div>
                 <p className="text-sm font-medium text-muted-foreground">Departments</p>
                 <p className="text-2xl font-bold">{tenant.departmentCount}</p>
               </div>
               <Building2 className="w-8 h-8 opacity-20" />
             </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
