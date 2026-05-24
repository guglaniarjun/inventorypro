import React from "react";
import { useParams, Link } from "wouter";
import {
  useGetInventoryItem, getGetInventoryItemQueryKey,
  useCreateTransaction,
  useListDepartments, getListDepartmentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronLeft, MapPin, TrendingUp, TrendingDown, ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

const TX_TYPES_IN = ["Purchase/Stock In", "Return", "Transfer"];
const TX_TYPES_OUT = ["Usage/Stock Out", "Issue to Staff", "Damage", "Discard/Scrap"];
const ALL_TX_TYPES = [...TX_TYPES_IN, ...TX_TYPES_OUT];

export default function ItemDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);
  const queryClient = useQueryClient();

  const { data: item, isLoading } = useGetInventoryItem(id, {
    query: {
      enabled: !!id,
      queryKey: getGetInventoryItemQueryKey(id)
    }
  });

  const [stockOpen, setStockOpen] = React.useState(false);
  const [txType, setTxType] = React.useState("Purchase/Stock In");
  const [quantity, setQuantity] = React.useState(1);
  const [txDate, setTxDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [txRemarks, setTxRemarks] = React.useState("");
  const [fromDeptId, setFromDeptId] = React.useState("");
  const [toDeptId, setToDeptId] = React.useState("");
  const [fromText, setFromText] = React.useState("");
  const [toText, setToText] = React.useState("");

  const { data: deptData } = useListDepartments({ limit: 100 } as any, {
    query: { queryKey: getListDepartmentsQueryKey({ limit: 100 }) }
  });

  const transactionMutation = useCreateTransaction();

  const isTransfer = txType === "Transfer";
  const isStockIn = ["Purchase/Stock In", "Return"].includes(txType);
  const isStockOut = ["Usage/Stock Out", "Issue to Staff"].includes(txType);

  const resetForm = () => {
    setTxRemarks(""); setQuantity(1);
    setFromDeptId(""); setToDeptId("");
    setFromText(""); setToText("");
  };

  const handleStockAction = () => {
    if (!item) return;

    // Build remarks with from/to context for non-transfer types
    let finalRemarks = txRemarks;
    if (isStockIn && fromText) {
      finalRemarks = `From: ${fromText}${txRemarks ? ` | ${txRemarks}` : ""}`;
    } else if (isStockOut && toText) {
      finalRemarks = `To: ${toText}${txRemarks ? ` | ${txRemarks}` : ""}`;
    }

    transactionMutation.mutate({
      data: {
        itemId: item.id,
        transactionType: txType,
        quantity,
        transactionDate: txDate,
        remarks: finalRemarks || undefined,
        fromDepartmentId: isTransfer && fromDeptId ? Number(fromDeptId) : undefined,
        toDepartmentId: isTransfer && toDeptId ? Number(toDeptId) : undefined,
      } as any
    }, {
      onSuccess: () => {
        toast.success(`Stock ${TX_TYPES_IN.includes(txType) ? "added" : "removed"} successfully`);
        setStockOpen(false);
        resetForm();
        queryClient.invalidateQueries({ queryKey: getGetInventoryItemQueryKey(id) });
      },
      onError: () => {
        toast.error("Failed to record stock transaction");
      }
    });
  };

  if (isLoading) return <div className="p-6"><Skeleton className="h-32 w-full" /></div>;
  if (!item) return <div className="p-6 text-center">Item not found.</div>;

  const photoSrc = (item as any).itemPhoto as string | null | undefined;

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
            {photoSrc && (
              <div className="rounded-lg overflow-hidden border bg-muted/20 max-h-56 flex items-center justify-center">
                <img src={photoSrc} alt={item.itemName} className="max-h-56 object-contain w-full" />
              </div>
            )}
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
                <Link href={`/departments/${item.departmentId}`} className="text-primary hover:underline">
                  {item.departmentName}
                </Link>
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
               <Button className="w-full" onClick={() => setStockOpen(true)}>
                 <ArrowLeftRight className="w-4 h-4 mr-2" />
                 Stock Action
               </Button>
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

      <Dialog open={stockOpen} onOpenChange={(o) => { if (!o) resetForm(); setStockOpen(o); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Stock Action — {item.itemName}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">

            {/* Transaction Type */}
            <div>
              <Label>Transaction Type</Label>
              <Select value={txType} onValueChange={(v) => { setTxType(v); setFromDeptId(""); setToDeptId(""); setFromText(""); setToText(""); }}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <div className="px-2 py-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Stock In</div>
                  {TX_TYPES_IN.map(t => (
                    <SelectItem key={t} value={t}>
                      <span className="flex items-center gap-2">
                        <TrendingUp className="w-3 h-3 text-green-600" />{t}
                      </span>
                    </SelectItem>
                  ))}
                  <div className="px-2 py-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide mt-1 border-t pt-2">Stock Out</div>
                  {TX_TYPES_OUT.map(t => (
                    <SelectItem key={t} value={t}>
                      <span className="flex items-center gap-2">
                        <TrendingDown className="w-3 h-3 text-red-600" />{t}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* From / To — Transfer: department dropdowns */}
            {isTransfer && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>From Department</Label>
                  <Select value={fromDeptId} onValueChange={setFromDeptId}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select dept" />
                    </SelectTrigger>
                    <SelectContent>
                      {deptData?.data.map(d => (
                        <SelectItem key={d.id} value={String(d.id)}>{d.departmentName}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>To Department</Label>
                  <Select value={toDeptId} onValueChange={setToDeptId}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select dept" />
                    </SelectTrigger>
                    <SelectContent>
                      {deptData?.data.map(d => (
                        <SelectItem key={d.id} value={String(d.id)}>{d.departmentName}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* From — Purchase/Stock In, Return: supplier/source text */}
            {isStockIn && (
              <div>
                <Label>Received From <span className="text-muted-foreground font-normal">(supplier / source)</span></Label>
                <Input
                  className="mt-1"
                  placeholder="e.g. ABC Supplies Pvt. Ltd."
                  value={fromText}
                  onChange={e => setFromText(e.target.value)}
                />
              </div>
            )}

            {/* To — Usage/Stock Out, Issue to Staff: recipient text */}
            {isStockOut && (
              <div>
                <Label>
                  {txType === "Issue to Staff" ? "Issued To" : "Used By / For"}
                  <span className="text-muted-foreground font-normal"> (person or department)</span>
                </Label>
                <Input
                  className="mt-1"
                  placeholder={txType === "Issue to Staff" ? "e.g. Dr. Sharma" : "e.g. Physics Lab experiment"}
                  value={toText}
                  onChange={e => setToText(e.target.value)}
                />
              </div>
            )}

            {/* Quantity + Date */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Quantity ({item.unit})</Label>
                <Input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={e => setQuantity(Number(e.target.value))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Date</Label>
                <Input
                  type="date"
                  value={txDate}
                  onChange={e => setTxDate(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>

            {/* Remarks */}
            <div>
              <Label>Remarks</Label>
              <Textarea
                value={txRemarks}
                onChange={e => setTxRemarks(e.target.value)}
                placeholder="Optional notes..."
                className="mt-1"
                rows={2}
              />
            </div>

            {/* Stock preview */}
            <div className="rounded-lg bg-muted/50 p-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Current Stock</span>
                <span className="font-mono font-medium">{item.currentStock} {item.unit}</span>
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-muted-foreground">After Transaction</span>
                <span className={`font-mono font-medium ${
                  TX_TYPES_IN.includes(txType)
                    ? 'text-green-600'
                    : Math.max(0, item.currentStock - quantity) <= item.minimumStockLevel
                    ? 'text-amber-600'
                    : ''
                }`}>
                  {TX_TYPES_IN.includes(txType)
                    ? item.currentStock + quantity
                    : Math.max(0, item.currentStock - quantity)
                  } {item.unit}
                </span>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => { resetForm(); setStockOpen(false); }}>Cancel</Button>
            <Button
              onClick={handleStockAction}
              disabled={transactionMutation.isPending || quantity < 1}
            >
              {transactionMutation.isPending ? "Saving..." : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
