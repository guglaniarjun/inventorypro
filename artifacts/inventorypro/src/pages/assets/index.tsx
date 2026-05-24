import React from "react";
import { useListAssets, getListAssetsQueryKey, useListDepartments, getListDepartmentsQueryKey, useListAssetCategories, getListAssetCategoriesQueryKey } from "@workspace/api-client-react";
import { Link, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Filter, Download, ArrowUpDown, ArrowUp, ArrowDown, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { exportToExcel, exportToPDF } from "@/lib/export";


type SortField = "assetName" | "assetCategory" | "departmentName" | "condition" | "status";
type SortDir = "asc" | "desc";

export default function AssetsList() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);

  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [condition, setCondition] = React.useState(params.get("condition") || "all");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [departmentFilter, setDepartmentFilter] = React.useState("all");
  const [showFilters, setShowFilters] = React.useState(false);
  const [sortField, setSortField] = React.useState<SortField>("assetName");
  const [sortDir, setSortDir] = React.useState<SortDir>("asc");

  const queryCondition = condition !== "all" ? condition : undefined;

  const { data, isLoading } = useListAssets({
    page,
    limit: 50,
    search: search || undefined,
    condition: queryCondition,
    departmentId: departmentFilter !== "all" ? Number(departmentFilter) : undefined,
    category: categoryFilter !== "all" ? categoryFilter : undefined,
  } as any, {
    query: {
      queryKey: getListAssetsQueryKey({ page, limit: 50, search: search || undefined, condition: queryCondition })
    }
  });

  const { data: deptData } = useListDepartments({ limit: 100 } as any, {
    query: { queryKey: getListDepartmentsQueryKey({ limit: 100 }) }
  });

  const { data: categoriesData } = useListAssetCategories({
    query: { queryKey: getListAssetCategoriesQueryKey() }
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
      const valA = String((a as any)[sortField] ?? "").toLowerCase();
      const valB = String((b as any)[sortField] ?? "").toLowerCase();
      return sortDir === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
    });
  }, [data?.data, sortField, sortDir]);

  const handleExportExcel = () => {
    if (!sortedData.length) return;
    exportToExcel(sortedData.map(asset => ({
      'Asset Name': asset.assetName,
      'Asset Code': asset.assetCode,
      'Category': asset.assetCategory,
      'Department': asset.departmentName,
      'Condition': asset.condition,
      'Status': asset.status
    })), 'Asset_Report');
  };

  const handleExportPDF = () => {
    if (!sortedData.length) return;
    exportToPDF(
      ['Asset Name', 'Code', 'Category', 'Department', 'Condition', 'Status'],
      sortedData.map(asset => [asset.assetName, asset.assetCode, asset.assetCategory, asset.departmentName, asset.condition, asset.status]),
      'Asset Register', 'Asset_Report'
    );
  };

  const hasActiveFilters = categoryFilter !== "all" || departmentFilter !== "all";

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Fixed Assets</h1>
          <p className="text-muted-foreground mt-1">Manage capital assets, IT equipment, and furniture.</p>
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
          <Link href="/assets/new">
            <Button className="flex-1 sm:flex-none">
              <Plus className="w-4 h-4 mr-2" />
              Add Asset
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
                placeholder="Search assets by name, code..."
                className="pl-8"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>
            <div className="flex gap-2">
              <Select value={condition} onValueChange={(v) => { setCondition(v); setPage(1); }}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Condition" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Conditions</SelectItem>
                  <SelectItem value="Excellent">Excellent</SelectItem>
                  <SelectItem value="Good">Good</SelectItem>
                  <SelectItem value="Average">Average</SelectItem>
                  <SelectItem value="Repair Needed">Repair Needed</SelectItem>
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
              <p>No assets found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/50 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">
                      <button className="flex items-center hover:text-foreground" onClick={() => handleSort("assetName")}>
                        Asset <SortIcon field="assetName" />
                      </button>
                    </th>
                    <th className="px-4 py-3 font-medium">
                      <button className="flex items-center hover:text-foreground" onClick={() => handleSort("assetCategory")}>
                        Category <SortIcon field="assetCategory" />
                      </button>
                    </th>
                    <th className="px-4 py-3 font-medium">
                      <button className="flex items-center hover:text-foreground" onClick={() => handleSort("departmentName")}>
                        Department <SortIcon field="departmentName" />
                      </button>
                    </th>
                    <th className="px-4 py-3 font-medium">
                      <button className="flex items-center hover:text-foreground" onClick={() => handleSort("condition")}>
                        Condition <SortIcon field="condition" />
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
                  {sortedData.map((asset) => (
                    <tr key={asset.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <Link href={`/assets/${asset.id}`} className="font-medium text-primary hover:underline">
                          {asset.assetName}
                        </Link>
                        <div className="text-xs text-muted-foreground">{asset.assetCode}</div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{asset.assetCategory}</td>
                      <td className="px-4 py-3 text-muted-foreground">{asset.departmentName}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          asset.condition === 'Excellent' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' :
                          asset.condition === 'Good' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                          asset.condition === 'Average' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' :
                          asset.condition === 'Repair Needed' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400' :
                          'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                        }`}>
                          {asset.condition}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
                          {asset.status}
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
              Page {data.meta.page} of {data.meta.totalPages} ({data.meta.total} assets)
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
