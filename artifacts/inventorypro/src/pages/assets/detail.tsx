import React from "react";
import { useParams } from "wouter";
import { useGetAsset, getGetAssetQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Box, ChevronLeft, MapPin, ShieldCheck, User } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AssetDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);

  const { data: asset, isLoading } = useGetAsset(id, {
    query: {
      enabled: !!id,
      queryKey: getGetAssetQueryKey(id)
    }
  });

  if (isLoading) return <div className="p-6"><Skeleton className="h-32 w-full" /></div>;
  if (!asset) return <div className="p-6 text-center">Asset not found.</div>;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => window.history.back()}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold tracking-tight">{asset.assetName}</h1>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-muted-foreground font-mono">{asset.assetCode}</span>
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
              asset.condition === 'Excellent' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' :
              asset.condition === 'Good' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
              asset.condition === 'Average' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' :
              asset.condition === 'Repair Needed' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400' :
              'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
            }`}>
              {asset.condition}
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
              {asset.status}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Asset Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Category</p>
                <p>{asset.assetCategory}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Department</p>
                <p>{asset.departmentName}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-1"><MapPin className="w-3 h-3"/> Location</p>
                <p>{asset.currentLocationPath || 'Not Assigned'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-1"><User className="w-3 h-3"/> Assigned To</p>
                <p>{asset.assignedToPersonName || 'Not Assigned'}</p>
              </div>
            </div>
            
            <div className="pt-4 border-t grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Purchase Date</p>
                <p>{asset.purchaseDate ? new Date(asset.purchaseDate).toLocaleDateString() : '-'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Purchase Value</p>
                <p>{asset.purchaseValue ? `$${asset.purchaseValue.toFixed(2)}` : '-'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Vendor</p>
                <p>{asset.vendorName || '-'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-1"><ShieldCheck className="w-3 h-3"/> Warranty Ends</p>
                <p>{asset.warrantyEndDate ? new Date(asset.warrantyEndDate).toLocaleDateString() : '-'}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
               <Button className="w-full justify-start" variant="outline">Assign Person</Button>
               <Button className="w-full justify-start" variant="outline">Transfer Location</Button>
               <Button className="w-full justify-start" variant="outline">Send for Repair</Button>
               <Button className="w-full justify-start" variant="outline">Update Condition</Button>
            </CardContent>
          </Card>
        </div>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>Movement History</CardTitle>
        </CardHeader>
        <CardContent>
          {asset.movementHistory && asset.movementHistory.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium">From</th>
                    <th className="px-4 py-3 font-medium">To</th>
                    <th className="px-4 py-3 font-medium">By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {asset.movementHistory.map((mv) => (
                    <tr key={mv.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">{new Date(mv.movementDate).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
                          {mv.movementType}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground truncate max-w-[150px]">
                        {mv.fromLocationPath || mv.fromDepartmentName || mv.fromPerson || '-'}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground truncate max-w-[150px]">
                        {mv.toLocationPath || mv.toDepartmentName || mv.toPerson || '-'}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{mv.movedByName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center p-8 text-muted-foreground">
              No movement history recorded.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
