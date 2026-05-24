import React from "react";
import { useListActivityLogs, getListActivityLogsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Activity } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

export default function ActivityLogs() {
  const [page, setPage] = React.useState(1);

  const { data, isLoading } = useListActivityLogs({
    page,
    limit: 50,
  }, {
    query: {
      queryKey: getListActivityLogsQueryKey({ page, limit: 50 })
    }
  });

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">System Activity</h1>
        <p className="text-muted-foreground mt-1">System-wide audit trail of user actions.</p>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
             <div className="p-8 space-y-4">
               {[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
             </div>
          ) : !data?.data.length ? (
            <div className="p-8 text-center text-muted-foreground">
              <Activity className="mx-auto h-12 w-12 opacity-20 mb-4" />
              <p>No activity logs found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Timestamp</th>
                    <th className="px-4 py-3 font-medium">User</th>
                    <th className="px-4 py-3 font-medium">Module</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                    <th className="px-4 py-3 font-medium">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.data.map((log) => (
                    <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{new Date(log.timestamp).toLocaleString()}</td>
                      <td className="px-4 py-3 font-medium">{log.userName}</td>
                      <td className="px-4 py-3 capitalize"><span className="bg-secondary px-2 py-0.5 rounded text-xs">{log.module}</span></td>
                      <td className="px-4 py-3 text-muted-foreground">{log.actionType}</td>
                      <td className="px-4 py-3">{log.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
        {data && data.meta.totalPages > 1 && (
          <CardContent className="p-4 border-t flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              Page {data.meta.page} of {data.meta.totalPages}
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => Math.max(1, p - 1))}>Previous</Button>
              <Button variant="outline" size="sm" disabled={page === data.meta.totalPages} onClick={() => setPage(p => Math.min(data.meta.totalPages, p + 1))}>Next</Button>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
