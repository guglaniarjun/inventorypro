import React from "react";
import { useListDepartments, getListDepartmentsQueryKey, useCreateDepartment } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Building2, Package, Box } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export default function DepartmentsList() {
  const [page, setPage] = React.useState(1);
  const [open, setOpen] = React.useState(false);
  const queryClient = useQueryClient();

  const [form, setForm] = React.useState({
    departmentName: "",
    departmentCode: "",
    inchargeName: "",
    location: "",
    phone: "",
  });

  const { data, isLoading } = useListDepartments({
    page,
    limit: 50,
  } as any, {
    query: {
      queryKey: getListDepartmentsQueryKey({ page, limit: 50 })
    }
  });

  const createMutation = useCreateDepartment();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.departmentName.trim()) {
      toast.error("Department name is required");
      return;
    }
    createMutation.mutate({ data: form as any }, {
      onSuccess: () => {
        toast.success("Department created successfully");
        setOpen(false);
        setForm({ departmentName: "", departmentCode: "", inchargeName: "", location: "", phone: "" });
        queryClient.invalidateQueries({ queryKey: getListDepartmentsQueryKey({ page, limit: 50 }) });
      },
      onError: () => {
        toast.error("Failed to create department");
      }
    });
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Departments</h1>
          <p className="text-muted-foreground mt-1">Manage organizational units and their stock locations.</p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Department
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
              <Building2 className="mx-auto h-12 w-12 opacity-20 mb-4" />
              <p>No departments found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Department</th>
                    <th className="px-4 py-3 font-medium">In-Charge</th>
                    <th className="px-4 py-3 font-medium">Location</th>
                    <th className="px-4 py-3 font-medium text-right">Items</th>
                    <th className="px-4 py-3 font-medium text-right">Assets</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.data.map((dept) => (
                    <tr key={dept.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <Link href={`/departments/${dept.id}`} className="font-medium text-primary hover:underline">
                          {dept.departmentName}
                        </Link>
                        <div className="text-xs text-muted-foreground">{dept.departmentCode}</div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{dept.inchargeName || '-'}</td>
                      <td className="px-4 py-3 text-muted-foreground">{dept.location || '-'}</td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/inventory/items?departmentId=${dept.id}`} className="flex justify-end items-center gap-1 hover:text-primary">
                          <span className="font-mono">{dept.itemCount}</span>
                          <Package className="w-3 h-3 text-muted-foreground" />
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/assets?departmentId=${dept.id}`} className="flex justify-end items-center gap-1 hover:text-primary">
                          <span className="font-mono">{dept.assetCount}</span>
                          <Box className="w-3 h-3 text-muted-foreground" />
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          dept.status === 'Active' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                        }`}>
                          {dept.status}
                        </span>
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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Department</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 py-2">
              <div>
                <Label htmlFor="deptName">Department Name *</Label>
                <Input
                  id="deptName"
                  className="mt-1"
                  placeholder="e.g. Physics Laboratory"
                  value={form.departmentName}
                  onChange={e => setForm(f => ({ ...f, departmentName: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="deptCode">Department Code</Label>
                <Input
                  id="deptCode"
                  className="mt-1"
                  placeholder="e.g. PHY-LAB"
                  value={form.departmentCode}
                  onChange={e => setForm(f => ({ ...f, departmentCode: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="deptIncharge">In-Charge Name</Label>
                <Input
                  id="deptIncharge"
                  className="mt-1"
                  placeholder="Full name"
                  value={form.inchargeName}
                  onChange={e => setForm(f => ({ ...f, inchargeName: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="deptLocation">Location</Label>
                <Input
                  id="deptLocation"
                  className="mt-1"
                  placeholder="e.g. Block A, Room 102"
                  value={form.location}
                  onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="deptPhone">Phone</Label>
                <Input
                  id="deptPhone"
                  className="mt-1"
                  placeholder="Contact number"
                  value={form.phone}
                  onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter className="mt-4">
              <Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Creating..." : "Create Department"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
