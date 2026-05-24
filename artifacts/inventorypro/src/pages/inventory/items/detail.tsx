import React from "react";
import { useParams, Link } from "wouter";
import { useGetInventoryItem, getGetInventoryItemQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, ChevronLeft, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ItemDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);

  const { data: item, isLoading } = useGetInventoryItem(id, {
    query: {
      enabled: !!id,
      queryKey: getGetInventoryItemQueryKey(id)
    }
  });

  if (isLoading) return <div className="p-6"><Skeleton className="h-32 w-full" /></div>;
  if (!item) return <div className="p-6 text-center">Item not found.</div>;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => window.history.back()}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold tracking-tight">{item.itemName}</h1>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-muted-foreground font-mono">{item.itemCode}</span>
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
              item.status === 'Active' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
              item.status === 'Low Stock' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' :
              'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
            }`}>
              {item.status}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Category</p>
                <p>{item.category}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Type</p>
                <p>{item.itemType}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Department</p>
                <p>{item.departmentName}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Used For</p>
                <p>{item.usedFor || '-'}</p>
              </div>
            </div>
            {item.description && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Description</p>
                <p className="text-sm mt-1">{item.description}</p>
              </div>
            )}
            
            <div className="pt-4 border-t">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-muted-foreground" />
                Location
              </h3>
              <p className="text-sm">{item.locationPath || 'No primary location set'}</p>
              {(item.rackNo || item.shelfNo) && (
                <p className="text-sm text-muted-foreground mt-1">
                  {item.rackNo ? `Rack: ${item.rackNo}` : ''} {item.shelfNo ? `Shelf: ${item.shelfNo}` : ''}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Stock Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
             <div className="text-center p-4 bg-muted/50 rounded-lg">
               <p className="text-sm font-medium text-muted-foreground mb-1">Current Stock</p>
               <div className="flex items-end justify-center gap-2">
                 <span className={`text-4xl font-bold ${item.isLowStock ? 'text-amber-600 dark:text-amber-500' : ''}`}>
                   {item.currentStock}
                 </span>
                 <span className="text-lg text-muted-foreground mb-1">{item.unit}</span>
               </div>
             </div>

             <div className="space-y-3 text-sm">
               <div className="flex justify-between">
                 <span className="text-muted-foreground">Opening Stock</span>
                 <span className="font-mono">{item.openingStock} {item.unit}</span>
               </div>
               <div className="flex justify-between">
                 <span className="text-muted-foreground">Minimum Level</span>
                 <span className="font-mono">{item.minimumStockLevel} {item.unit}</span>
               </div>
               <div className="flex justify-between">
                 <span className="text-muted-foreground">Reorder Level</span>
                 <span className="font-mono">{item.reorderLevel} {item.unit}</span>
               </div>
             </div>
             
             <div className="pt-4 space-y-2">
               <Button className="w-full">Stock Action</Button>
             </div>
          </CardContent>
        </Card>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          {item.recentTransactions && item.recentTransactions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium">From/To</th>
                    <th className="px-4 py-3 font-medium text-right">Qty</th>
                    <th className="px-4 py-3 font-medium text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {item.recentTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">{new Date(tx.transactionDate).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
                          {tx.transactionType}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground truncate max-w-[120px]">
                        {tx.toDepartmentName || tx.fromDepartmentName || '-'}
                      </td>
                      <td className={`px-4 py-3 text-right font-mono font-medium ${tx.quantity > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {tx.quantity > 0 ? '+' : ''}{tx.quantity}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-muted-foreground">{tx.afterStock}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center p-8 text-muted-foreground">
              No transactions recorded for this item.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
