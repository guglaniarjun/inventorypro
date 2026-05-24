import React from "react";
import { useListInventoryItems, getListInventoryItemsQueryKey, useListDepartments, getListDepartmentsQueryKey, useListInventoryCategories, getListInventoryCategoriesQueryKey } from "@workspace/api-client-react";
import { Link, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Filter, Download, ArrowUpDown, ArrowUp, ArrowDown, X, Package } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { exportToExcel, exportToPDF } from "@/lib/export";


type SortField = "itemName" | "category" | "departmentName" | "currentStock" | "status";
type SortDir = "asc" | "desc";

export default function InventoryItemsList() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);

  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState(params.get("status") || "all");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [departmentFilter, setDepartmentFilter] = React.useState("all");
  const [showFilters, setShowFilters] = React.useState(false);
  const [sortField, setSortField] = React.useState<SortField>("itemName");
  const [sortDir, setSortDir] = React.useState<SortDir>("asc");

  const queryStatus = status !== "all" ? status : undefined;

  const { data, isLoading } = useListInventoryItems({
    page,
    limit: 50,
    search: search || undefined,
    status: queryStatus,
    departmentId: departmentFilter !== "all" ? Number(departmentFilter) : undefined,
    category: categoryFilter !== "all" ? categoryFilter : undefined,
  } as any, {
    query: {
      queryKey: getListInventoryItemsQueryKey({ page, limit: 50, search: search || undefined, status: queryStatus })
    }
  });

  const { data: deptData } = useListDepartments({ limit: 100 } as any, {
    query: { queryKey: getListDepartmentsQueryKey({ limit: 100 }) }
  });

  const { data: categoriesData } = useListInventoryCategories({
    query: { queryKey: getListInventoryCategoriesQueryKey() }
  });

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(d => d === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3 ml-1 opacity-40" />;
    return sortDir === "asc"
      ? <ArrowUp className="w-3 h-3 ml-1 text-primary" />
      : <ArrowDown className="w-3 h-3 ml-1 text-primary" />;
  };

  const sortedData = React.useMemo(() => {
    if (!data?.data) return [];
    return [...data.data].sort((a, b) => {
      let valA: any = a[sortField];
      let valB: any = b[sortField];
      if (sortField === "currentStock") {
        valA = Number(valA ?? 0);
        valB = Number(valB ?? 0);
        return sortDir === "asc" ? valA - valB : valB - valA;
      }
      valA = String(valA ?? "").toLowerCase();
      valB = String(valB ?? "").toLowerCase();
      return sortDir === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
    });
  }, [data?.data, sortField, sortDir]);

  const handleExportExcel = () => {
    if (!sortedData.length) return;
    const exportData = sortedData.map(item => ({
      'Item Name': item.itemName,
      'Item Code': item.itemCode,
      'Category': item.category,
      'Department': item.departmentName,
      'Stock': `${item.currentStock} ${item.unit}`,
      'Status': item.status
    }));
    exportToExcel(exportData, 'Inventory_Report');
  };

  const handleExportPDF = () => {
    if (!sortedData.length) return;
    const headers = ['Item Name', 'Code', 'Category', 'Department', 'Stock', 'Status'];
    const rows = sortedData.map(item => [
      item.itemName,
      item.itemCode,
      item.category,
      item.departmentName,
      `${item.currentStock} ${item.unit}`,
      item.status
    ]);
    exportToPDF(headers, rows, 'Inventory Report', 'Inventory_Report');
  };

  const hasActiveFilters = categoryFilter !== "all" || departmentFilter !== "all";

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Inventory</h1>
          <p className="text-muted-foreground mt-1">Manage all consumable and non-consumable stock items.</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="flex-1 sm:flex-none">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleExportExcel}>Export as Excel</DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportPDF}>Export as PDF</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Link href="/inventory/items/new">
            <Button className="flex-1 sm:flex-none">
              <Plus className="w-4 h-4 mr-2" />
              Add Item
            </Button>
          </Link>
        </div>
      </div>

      <Card>
        <CardContent className="p-4 border-b space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, code..."
                className="pl-8"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>
            <div className="flex gap-2">
              <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Low Stock">Low Stock</SelectItem>
                  <SelectItem value="Damaged">Damaged</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant={showFilters || hasActiveFilters ? "default" : "outline"}
                size="icon"
                onClick={() => setShowFilters(v => !v)}
                title="More filters"
              >
                <Filter className="h-4 w-4" />
              </Button>
            </div>
          </div>
          {showFilters && (
            <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t">
              <div className="flex-1">
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Category</label>
                <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setPage(1); }}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {(categoriesData?.data ?? []).map(c => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1">
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Department</label>
                <Select value={departmentFilter} onValueChange={(v) => { setDepartmentFilter(v); setPage(1); }}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Departments" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Departments</SelectItem>
                    {deptData?.data.map(d => (
                      <SelectItem key={d.id} value={String(d.id)}>{d.departmentName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {hasActiveFilters && (
                <div className="flex items-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => { setCategoryFilter("all"); setDepartmentFilter("all"); }}
                    className="text-muted-foreground"
                  >
                    <X className="w-4 h-4 mr-1" />
                    Clear
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 space-y-4">
              {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : !sortedData.length ? (
            <div className="p-8 text-center text-muted-foreground">
              <Package className="mx-auto h-12 w-12 opacity-20 mb-4" />
              <p>No inventory items found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">
                      <button className="flex items-center hover:text-foreground" onClick={() => handleSort("itemName")}>
                        Item <SortIcon field="itemName" />
                      </button>
                    </th>
                    <th className="px-4 py-3 font-medium">
                      <button className="flex items-center hover:text-foreground" onClick={() => handleSort("category")}>
                        Category <SortIcon field="category" />
                      </button>
                    </th>
                    <th className="px-4 py-3 font-medium">
                      <button className="flex items-center hover:text-foreground" onClick={() => handleSort("departmentName")}>
                        Department <SortIcon field="departmentName" />
                      </button>
                    </th>
                    <th className="px-4 py-3 font-medium text-right">
                      <button className="flex items-center ml-auto hover:text-foreground" onClick={() => handleSort("currentStock")}>
                        Stock <SortIcon field="currentStock" />
                      </button>
                    </th>
                    <th className="px-4 py-3 font-medium">
                      <button className="flex items-center hover:text-foreground" onClick={() => handleSort("status")}>
                        Status <SortIcon field="status" />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sortedData.map((item) => (
                    <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <Link href={`/inventory/items/${item.id}`} className="font-medium text-primary hover:underline">
                          {item.itemName}
                        </Link>
                        <div className="text-xs text-muted-foreground">{item.itemCode}</div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{item.category}</td>
                      <td className="px-4 py-3 text-muted-foreground">{item.departmentName}</td>
                      <td className="px-4 py-3 text-right">
                        <span className="font-mono font-medium">{item.currentStock}</span>
                        <span className="text-xs text-muted-foreground ml-1">{item.unit}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          item.status === 'Active' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                          item.status === 'Low Stock' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' :
                          'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                        }`}>
                          {item.status}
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
              Page {data.meta.page} of {data.meta.totalPages} ({data.meta.total} items)
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => Math.max(1, p - 1))}>
                Previous
              </Button>
              <Button variant="outline" size="sm" disabled={page === data.meta.totalPages} onClick={() => setPage(p => Math.min(data.meta.totalPages, p + 1))}>
                Next
              </Button>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
