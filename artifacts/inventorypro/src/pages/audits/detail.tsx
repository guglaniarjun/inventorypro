import React from "react";
import { useParams, Link } from "wouter";
import { useGetAudit, getGetAuditQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ClipboardCheck, ChevronLeft, Check, AlertTriangle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AuditDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);

  const { data: audit, isLoading } = useGetAudit(id, {
    query: {
      enabled: !!id,
      queryKey: getGetAuditQueryKey(id)
    }
  });

  if (isLoading) return <div className="p-6"><Skeleton className="h-32 w-full" /></div>;
  if (!audit) return <div className="p-6 text-center">Audit not found.</div>;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/audits">
          <Button variant="outline" size="icon">
            <ChevronLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-3xl font-bold tracking-tight">{audit.auditTitle}</h1>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-muted-foreground">Department: {audit.departmentName}</span>
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
              audit.status === 'Completed' ? 'bg-green-100 text-green-800' : 
              audit.status === 'In Progress' ? 'bg-blue-100 text-blue-800' :
              'bg-secondary text-secondary-foreground'
            }`}>
              {audit.status}
            </span>
          </div>
        </div>
        {audit.status === 'In Progress' && (
          <Button>Complete Audit</Button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="bg-primary text-primary-foreground border-0">
          <CardContent className="p-4 flex flex-col justify-center items-center text-center h-full">
            <span className="text-3xl font-bold">{audit.totalItems}</span>
            <span className="text-xs uppercase tracking-wider font-medium opacity-80 mt-1">Total Scanned</span>
          </CardContent>
        </Card>
        
        <Card className="border-green-200 bg-green-50 dark:bg-green-950/20">
          <CardContent className="p-4 flex flex-col justify-center items-center text-center h-full text-green-700 dark:text-green-500">
            <Check className="w-6 h-6 mb-1 opacity-50" />
            <span className="text-2xl font-bold">{audit.totalItems - audit.shortageCount - audit.excessCount - audit.missingCount}</span>
            <span className="text-xs uppercase tracking-wider font-medium opacity-80 mt-1">Matched</span>
          </CardContent>
        </Card>

        <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20">
          <CardContent className="p-4 flex flex-col justify-center items-center text-center h-full text-amber-700 dark:text-amber-500">
            <span className="text-2xl font-bold">{audit.shortageCount} / {audit.excessCount}</span>
            <span className="text-xs uppercase tracking-wider font-medium opacity-80 mt-1">Short / Excess</span>
          </CardContent>
        </Card>

        <Card className="border-red-200 bg-red-50 dark:bg-red-950/20">
          <CardContent className="p-4 flex flex-col justify-center items-center text-center h-full text-red-700 dark:text-red-500">
            <AlertCircle className="w-6 h-6 mb-1 opacity-50" />
            <span className="text-2xl font-bold">{audit.missingCount}</span>
            <span className="text-xs uppercase tracking-wider font-medium opacity-80 mt-1">Missing</span>
          </CardContent>
        </Card>
        
        <Card className="border-orange-200 bg-orange-50 dark:bg-orange-950/20">
          <CardContent className="p-4 flex flex-col justify-center items-center text-center h-full text-orange-700 dark:text-orange-500">
            <AlertTriangle className="w-6 h-6 mb-1 opacity-50" />
            <span className="text-2xl font-bold">{audit.damagedCount}</span>
            <span className="text-xs uppercase tracking-wider font-medium opacity-80 mt-1">Damaged</span>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Audit Entries</CardTitle>
          {audit.status === 'In Progress' && (
            <Button size="sm" variant="outline">Add Entry</Button>
          )}
        </CardHeader>
        <CardContent className="p-0">
          {audit.items && audit.items.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Item/Asset</th>
                    <th className="px-4 py-3 font-medium text-right">System Qty</th>
                    <th className="px-4 py-3 font-medium text-right">Physical Qty</th>
                    <th className="px-4 py-3 font-medium text-right">Diff</th>
                    <th className="px-4 py-3 font-medium">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {audit.items.map((entry) => (
                    <tr key={entry.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-medium">{entry.referenceName}</div>
                        <div className="text-xs text-muted-foreground font-mono">{entry.referenceCode}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-muted-foreground">{entry.expectedQuantity}</td>
                      <td className="px-4 py-3 text-right font-mono font-medium">{entry.physicalQuantity}</td>
                      <td className={`px-4 py-3 text-right font-mono font-bold ${entry.difference === 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {entry.difference > 0 ? '+' : ''}{entry.difference}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">{entry.remarks || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center text-muted-foreground">
              <ClipboardCheck className="mx-auto h-12 w-12 opacity-20 mb-4" />
              <p>No entries recorded yet.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
