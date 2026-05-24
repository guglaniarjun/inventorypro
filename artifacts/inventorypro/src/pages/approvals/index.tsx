import React from "react";
import { useListApprovals, getListApprovalsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckSquare, Check, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function ApprovalsList() {
  const [page, setPage] = React.useState(1);

  const { data, isLoading } = useListApprovals({
    page,
    limit: 20,
    status: 'Pending'
  }, {
    query: {
      queryKey: getListApprovalsQueryKey({ page, limit: 20, status: 'Pending' })
    }
  });

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Approvals Inbox</h1>
          <p className="text-muted-foreground mt-1">Review and process pending requests.</p>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
             <div className="p-8 space-y-4">
               {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
             </div>
          ) : !data?.data.length ? (
            <div className="p-8 text-center text-muted-foreground">
              <CheckSquare className="mx-auto h-12 w-12 opacity-20 mb-4" />
              <p>No pending approvals. You're all caught up!</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Requested At</th>
                    <th className="px-4 py-3 font-medium">Module</th>
                    <th className="px-4 py-3 font-medium">Description</th>
                    <th className="px-4 py-3 font-medium">By</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.data.map((approval) => (
                    <tr key={approval.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">{new Date(approval.requestedAt).toLocaleString()}</td>
                      <td className="px-4 py-3 capitalize">
                        <span className="bg-secondary px-2 py-1 rounded text-xs">{approval.module}</span>
                      </td>
                      <td className="px-4 py-3 font-medium">{approval.description}</td>
                      <td className="px-4 py-3 text-muted-foreground">{approval.requestedByName}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" className="text-green-600 hover:text-green-700 hover:bg-green-50 dark:hover:bg-green-900/20">
                            <Check className="w-4 h-4 mr-1" /> Approve
                          </Button>
                          <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20">
                            <X className="w-4 h-4 mr-1" /> Reject
                          </Button>
                        </div>
                      </td>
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
