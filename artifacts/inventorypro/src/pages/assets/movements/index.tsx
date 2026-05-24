import React from "react";
import { useListAssetMovements, getListAssetMovementsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Repeat } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function AssetMovementsList() {
  const [page, setPage] = React.useState(1);

  const { data, isLoading } = useListAssetMovements({
    page,
    limit: 20,
  }, {
    query: {
      queryKey: getListAssetMovementsQueryKey({ page, limit: 20 })
    }
  });

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Asset Movements</h1>
        <p className="text-muted-foreground mt-1">Log of all asset transfers, assignments, and repairs.</p>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
             <div className="p-8 space-y-4">
               {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
             </div>
          ) : !data?.data.length ? (
            <div className="p-8 text-center text-muted-foreground">
              <Repeat className="mx-auto h-12 w-12 opacity-20 mb-4" />
              <p>No asset movements found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Asset</th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium">From</th>
                    <th className="px-4 py-3 font-medium">To</th>
                    <th className="px-4 py-3 font-medium">By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.data.map((mv) => (
                    <tr key={mv.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">{new Date(mv.movementDate).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{mv.assetName}</div>
                        <div className="text-xs text-muted-foreground font-mono">{mv.assetCode}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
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
          )}
        </CardContent>
      </Card>
    </div>
  );
}
