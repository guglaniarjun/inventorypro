import React from "react";
import { useParams } from "wouter";
import {
  useGetAsset, getGetAssetQueryKey,
  useUpdateAsset,
  useCreateAssetMovement,
  useListDepartments, getListDepartmentsQueryKey,
} from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Box, ChevronLeft, MapPin, ShieldCheck, User, Wrench, ArrowRightLeft, UserCheck, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

type ActionModal = "assign" | "transfer" | "repair" | "condition" | null;

export default function AssetDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);
  const queryClient = useQueryClient();

  const { data: asset, isLoading } = useGetAsset(id, {
    query: { enabled: !!id, queryKey: getGetAssetQueryKey(id) }
  });

  const { data: deptData } = useListDepartments({ limit: 100 } as any, {
    query: { queryKey: getListDepartmentsQueryKey({ limit: 100 }) }
  });

  const updateMutation = useUpdateAsset();
  const movementMutation = useCreateAssetMovement();

  const [modal, setModal] = React.useState<ActionModal>(null);

  // — form states —
  const [assignPerson, setAssignPerson] = React.useState("");
  const [transferDeptId, setTransferDeptId] = React.useState("");
  const [transferRemarks, setTransferRemarks] = React.useState("");
  const [repairRemarks, setRepairRemarks] = React.useState("");
  const [newCondition, setNewCondition] = React.useState("");
  const [conditionRemarks, setConditionRemarks] = React.useState("");

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: getGetAssetQueryKey(id) });

  const openModal = (type: ActionModal) => {
    if (type === "assign") setAssignPerson(asset?.assignedToPersonName ?? "");
    if (type === "condition") setNewCondition(asset?.condition ?? "Good");
    setTransferDeptId("");
    setTransferRemarks("");
    setRepairRemarks("");
    setConditionRemarks("");
    setModal(type);
  };

  // ── Assign Person ────────────────────────────────────────────────────────────
  const handleAssign = () => {
    updateMutation.mutate(
      { id, data: { assignedToPersonName: assignPerson } as any },
      {
        onSuccess: () => {
          toast.success(`Asset assigned to ${assignPerson || "nobody"}`);
          invalidate();
          setModal(null);
        },
        onError: () => toast.error("Failed to update assignment"),
      }
    );
  };

  // ── Transfer Department ──────────────────────────────────────────────────────
  const handleTransfer = () => {
    if (!transferDeptId) { toast.error("Please select a department"); return; }
    const today = new Date().toISOString().split("T")[0];
    movementMutation.mutate(
      {
        data: {
          assetId: id,
          movementType: "Department Transfer",
          quantity: asset?.quantity ?? 1,
          movementDate: today,
          toDepartmentId: Number(transferDeptId),
          remarks: transferRemarks || undefined,
        } as any,
      },
      {
        onSuccess: () => {
          updateMutation.mutate(
            { id, data: { departmentId: Number(transferDeptId) } as any },
            {
              onSuccess: () => {
                toast.success("Asset transferred to new department");
                invalidate();
                setModal(null);
              },
              onError: () => toast.error("Movement recorded but dept update failed"),
            }
          );
        },
        onError: () => toast.error("Failed to record transfer"),
      }
    );
  };

  // ── Send for Repair ──────────────────────────────────────────────────────────
  const handleRepair = () => {
    const today = new Date().toISOString().split("T")[0];
    movementMutation.mutate(
      {
        data: {
          assetId: id,
          movementType: "Sent for Repair",
          quantity: asset?.quantity ?? 1,
          movementDate: today,
          remarks: repairRemarks || undefined,
        } as any,
      },
      {
        onSuccess: () => {
          updateMutation.mutate(
            { id, data: { condition: "Repair Needed", status: "Under Repair" } as any },
            {
              onSuccess: () => {
                toast.success("Asset marked as sent for repair");
                invalidate();
                setModal(null);
              },
              onError: () => toast.error("Movement recorded but status update failed"),
            }
          );
        },
        onError: () => toast.error("Failed to send for repair"),
      }
    );
  };

  // ── Update Condition ─────────────────────────────────────────────────────────
  const handleCondition = () => {
    if (!newCondition) { toast.error("Please select a condition"); return; }
    updateMutation.mutate(
      { id, data: { condition: newCondition, remarks: conditionRemarks || undefined } as any },
      {
        onSuccess: () => {
          toast.success(`Condition updated to ${newCondition}`);
          invalidate();
          setModal(null);
        },
        onError: () => toast.error("Failed to update condition"),
      }
    );
  };

  const isBusy = updateMutation.isPending || movementMutation.isPending;

  if (isLoading) return <div className="p-6"><Skeleton className="h-32 w-full" /></div>;
  if (!asset) return <div className="p-6 text-center">Asset not found.</div>;

  const conditionColor =
    asset.condition === "Excellent" ? "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400" :
    asset.condition === "Good" ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" :
    asset.condition === "Average" ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400" :
    asset.condition === "Repair Needed" ? "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400" :
    "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => window.history.back()}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold tracking-tight">{asset.assetName}</h1>
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            <span className="text-muted-foreground font-mono">{asset.assetCode}</span>
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${conditionColor}`}>
              {asset.condition}
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
              {asset.status}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* Info */}
        <Card className="md:col-span-2">
          <CardHeader><CardTitle>Asset Information</CardTitle></CardHeader>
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
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> Location
                </p>
                <p>{asset.currentLocationPath || "Not Assigned"}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <User className="w-3 h-3" /> Assigned To
                </p>
                <p>{asset.assignedToPersonName || "Not Assigned"}</p>
              </div>
            </div>

            <div className="pt-4 border-t grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Purchase Date</p>
                <p>{asset.purchaseDate ? new Date(asset.purchaseDate).toLocaleDateString() : "-"}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Purchase Value</p>
                <p>{asset.purchaseValue ? `$${Number(asset.purchaseValue).toFixed(2)}` : "-"}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Vendor</p>
                <p>{asset.vendorName || "-"}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> Warranty Ends
                </p>
                <p>{asset.warrantyEndDate ? new Date(asset.warrantyEndDate).toLocaleDateString() : "-"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Actions</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <Button className="w-full justify-start gap-2" variant="outline" onClick={() => openModal("assign")}>
                <UserCheck className="w-4 h-4" /> Assign Person
              </Button>
              <Button className="w-full justify-start gap-2" variant="outline" onClick={() => openModal("transfer")}>
                <ArrowRightLeft className="w-4 h-4" /> Transfer Department
              </Button>
              <Button className="w-full justify-start gap-2" variant="outline" onClick={() => openModal("repair")}>
                <Wrench className="w-4 h-4" /> Send for Repair
              </Button>
              <Button className="w-full justify-start gap-2" variant="outline" onClick={() => openModal("condition")}>
                <Activity className="w-4 h-4" /> Update Condition
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Movement History */}
      <Card>
        <CardHeader><CardTitle>Movement History</CardTitle></CardHeader>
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
                        {mv.fromLocationPath || mv.fromDepartmentName || mv.fromPerson || "-"}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground truncate max-w-[150px]">
                        {mv.toLocationPath || mv.toDepartmentName || mv.toPerson || "-"}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{mv.movedByName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center p-8 text-muted-foreground">No movement history recorded.</div>
          )}
        </CardContent>
      </Card>

      {/* ── Modal: Assign Person ─────────────────────────────────────────── */}
      <Dialog open={modal === "assign"} onOpenChange={o => !o && setModal(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><UserCheck className="w-4 h-4" /> Assign Person</DialogTitle>
            <DialogDescription>Set or change the person this asset is assigned to.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>Person Name</Label>
              <Input
                className="mt-1"
                placeholder="Full name (leave blank to unassign)"
                value={assignPerson}
                onChange={e => setAssignPerson(e.target.value)}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Currently: <strong>{asset.assignedToPersonName || "Unassigned"}</strong>
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModal(null)}>Cancel</Button>
            <Button onClick={handleAssign} disabled={isBusy}>
              {isBusy ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Modal: Transfer Department ───────────────────────────────────── */}
      <Dialog open={modal === "transfer"} onOpenChange={o => !o && setModal(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><ArrowRightLeft className="w-4 h-4" /> Transfer Department</DialogTitle>
            <DialogDescription>Move this asset to a different department. A movement record will be created.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-xs text-muted-foreground">
              Currently in: <strong>{asset.departmentName}</strong>
            </p>
            <div>
              <Label>Transfer To *</Label>
              <Select value={transferDeptId} onValueChange={setTransferDeptId}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select destination department" />
                </SelectTrigger>
                <SelectContent>
                  {deptData?.data
                    .filter(d => d.id !== (asset as any).departmentId)
                    .map(d => (
                      <SelectItem key={d.id} value={String(d.id)}>{d.departmentName}</SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Remarks</Label>
              <Textarea
                className="mt-1"
                rows={2}
                placeholder="Reason for transfer..."
                value={transferRemarks}
                onChange={e => setTransferRemarks(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModal(null)}>Cancel</Button>
            <Button onClick={handleTransfer} disabled={isBusy || !transferDeptId}>
              {isBusy ? "Transferring..." : "Transfer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Modal: Send for Repair ───────────────────────────────────────── */}
      <Dialog open={modal === "repair"} onOpenChange={o => !o && setModal(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Wrench className="w-4 h-4" /> Send for Repair</DialogTitle>
            <DialogDescription>
              Mark this asset as sent for repair. Condition will be set to "Repair Needed" and status to "Under Repair".
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>Remarks / Issue Description</Label>
              <Textarea
                className="mt-1"
                rows={3}
                placeholder="Describe the issue or repair needed..."
                value={repairRemarks}
                onChange={e => setRepairRemarks(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModal(null)}>Cancel</Button>
            <Button onClick={handleRepair} disabled={isBusy} variant="destructive">
              {isBusy ? "Saving..." : "Confirm — Send for Repair"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Modal: Update Condition ──────────────────────────────────────── */}
      <Dialog open={modal === "condition"} onOpenChange={o => !o && setModal(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Activity className="w-4 h-4" /> Update Condition</DialogTitle>
            <DialogDescription>Change the current physical condition of the asset.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-xs text-muted-foreground">
              Current condition: <strong>{asset.condition}</strong>
            </p>
            <div>
              <Label>New Condition *</Label>
              <Select value={newCondition} onValueChange={setNewCondition}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select condition" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Excellent">Excellent</SelectItem>
                  <SelectItem value="Good">Good</SelectItem>
                  <SelectItem value="Average">Average</SelectItem>
                  <SelectItem value="Repair Needed">Repair Needed</SelectItem>
                  <SelectItem value="Damaged">Damaged</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Remarks</Label>
              <Textarea
                className="mt-1"
                rows={2}
                placeholder="Optional notes..."
                value={conditionRemarks}
                onChange={e => setConditionRemarks(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModal(null)}>Cancel</Button>
            <Button onClick={handleCondition} disabled={isBusy || !newCondition}>
              {isBusy ? "Saving..." : "Update Condition"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
