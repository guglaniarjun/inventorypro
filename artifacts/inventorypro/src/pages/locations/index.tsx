import React from "react";
import { useListLocations, getListLocationsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, MapPin } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function LocationsList() {
  const [page, setPage] = React.useState(1);

  const { data, isLoading } = useListLocations({
    page,
    limit: 50,
  }, {
    query: {
      queryKey: getListLocationsQueryKey({ page, limit: 50 })
    }
  });

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Locations</h1>
          <p className="text-muted-foreground mt-1">Hierarchical stock locations (Campus &gt; Building &gt; Room &gt; Rack)</p>
        </div>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Add Location
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
             <div className="p-8 space-y-4">
               {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
             </div>
          ) : !data?.data.length ? (
            <div className="p-8 text-center text-muted-foreground">
              <MapPin className="mx-auto h-12 w-12 opacity-20 mb-4" />
              <p>No locations found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Path</th>
                    <th className="px-4 py-3 font-medium">Campus / Building</th>
                    <th className="px-4 py-3 font-medium">Room / Area</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.data.map((loc) => (
                    <tr key={loc.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs">{loc.fullPath}</td>
                      <td className="px-4 py-3 font-medium">
                        {loc.campusName} {loc.buildingName ? `/ ${loc.buildingName}` : ''}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {loc.roomName || loc.floorName || '-'}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          loc.status === 'Active' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                        }`}>
                          {loc.status}
                        </span>
                      </td>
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
