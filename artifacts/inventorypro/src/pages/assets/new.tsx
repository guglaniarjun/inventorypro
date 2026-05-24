import React from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronLeft, ImageIcon, X, RefreshCw, Plus, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Label } from "@/components/ui/label";
import { useCreateAsset, useListDepartments, getListDepartmentsQueryKey } from "@workspace/api-client-react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";

const ASSET_CATEGORIES = [
  "IT Equipment", "Furniture", "Vehicle", "Machinery", "Lab Equipment",
  "Kitchen Equipment", "Sports Equipment", "Medical Equipment", "Electrical", "Other"
];

function generateAssetCode() {
  const yr = new Date().getFullYear().toString().slice(2);
  const rnd = String(Math.floor(Math.random() * 900) + 100);
  return `AST-${yr}${rnd}`;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const schema = z.object({
  assetName: z.string().min(1, "Name is required"),
  assetCode: z.string().min(1, "Code is required"),
  assetCategory: z.string().min(1, "Category is required"),
  departmentId: z.coerce.number().min(1, "Department is required"),
  quantity: z.coerce.number().min(1),
  condition: z.string().min(1, "Condition is required"),
  isBulkAsset: z.boolean().default(false),
  assignedToPersonName: z.string().optional(),
  purchaseDate: z.string().optional(),
  purchaseValue: z.coerce.number().optional(),
  vendorName: z.string().optional(),
  warrantyEndDate: z.string().optional(),
  remarks: z.string().optional(),
  assetPhoto: z.string().optional(),
});

export default function NewAsset() {
  const [, setLocation] = useLocation();
  const mutation = useCreateAsset();
  const [photoPreview, setPhotoPreview] = React.useState<string | null>(null);
  const [categoryInput, setCategoryInput] = React.useState("IT Equipment");
  const [bulkRows, setBulkRows] = React.useState<{ code: string }[]>([]);

  const { data: deptData } = useListDepartments({ limit: 100 } as any, {
    query: { queryKey: getListDepartmentsQueryKey({ limit: 100 }) }
  });

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      assetName: "",
      assetCode: generateAssetCode(),
      assetCategory: "IT Equipment",
      departmentId: undefined as any,
      quantity: 1,
      condition: "Good",
      isBulkAsset: false,
      assignedToPersonName: "",
      purchaseDate: "",
      vendorName: "",
      warrantyEndDate: "",
      remarks: "",
      assetPhoto: "",
    }
  });

  const isBulk = form.watch("isBulkAsset");
  const qty = form.watch("quantity");
  const baseCode = form.watch("assetCode");

  React.useEffect(() => {
    if (isBulk && qty > 0) {
      const rows = Array.from({ length: Math.min(qty, 50) }, (_, i) => ({
        code: `${baseCode}-${String(i + 1).padStart(2, "0")}`
      }));
      setBulkRows(rows);
    } else {
      setBulkRows([]);
    }
  }, [isBulk, qty, baseCode]);

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error("Image must be under 2MB"); return; }
    const b64 = await fileToBase64(file);
    setPhotoPreview(b64);
    form.setValue("assetPhoto", b64);
  };

  const removeImage = () => { setPhotoPreview(null); form.setValue("assetPhoto", ""); };

  const updateBulkCode = (index: number, code: string) => {
    setBulkRows(rows => rows.map((r, i) => i === index ? { code } : r));
  };

  const onSubmit = async (values: z.infer<typeof schema>) => {
    const cat = categoryInput || values.assetCategory;

    if (isBulk && bulkRows.length > 0) {
      let successCount = 0;
      let failCount = 0;
      for (const row of bulkRows) {
        try {
          await new Promise<void>((resolve, reject) => {
            mutation.mutate({ data: { ...values, assetCategory: cat, assetCode: row.code, quantity: 1, isBulkAsset: true } as any }, {
              onSuccess: () => { successCount++; resolve(); },
              onError: () => { failCount++; resolve(); }
            });
          });
        } catch {}
      }
      if (failCount === 0) {
        toast.success(`${successCount} asset(s) registered successfully`);
        setLocation("/assets");
      } else {
        toast.error(`${failCount} asset(s) failed to register. ${successCount} succeeded.`);
      }
    } else {
      mutation.mutate({ data: { ...values, assetCategory: cat } as any }, {
        onSuccess: (data) => {
          toast.success("Asset registered successfully");
          setLocation(`/assets/${(data as any).id}`);
        },
        onError: () => toast.error("Failed to register asset")
      });
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => window.history.back()}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Add New Asset</h1>
          <p className="text-muted-foreground mt-1">Register a new fixed asset.</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Asset Details</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField control={form.control} name="assetName" render={({ field }) => (
                <FormItem><FormLabel>Asset Name *</FormLabel><FormControl><Input placeholder="e.g. Digital Oscilloscope" {...field} /></FormControl><FormMessage /></FormItem>
              )} />

              <FormField control={form.control} name="assetCode" render={({ field }) => (
                <FormItem>
                  <FormLabel>Asset Code / Tag *</FormLabel>
                  <div className="flex gap-2 items-center">
                    <FormControl><Input {...field} /></FormControl>
                    <Button type="button" variant="outline" size="icon" onClick={() => form.setValue("assetCode", generateAssetCode())} title="Generate new code">
                      <RefreshCw className="w-4 h-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">Auto-generated. Click refresh to regenerate.</p>
                  <FormMessage />
                </FormItem>
              )} />

              <div className="space-y-2">
                <Label>Category *</Label>
                <Input
                  list="asset-categories"
                  value={categoryInput}
                  onChange={e => { setCategoryInput(e.target.value); form.setValue("assetCategory", e.target.value); }}
                  placeholder="Select or type a new category"
                />
                <datalist id="asset-categories">
                  {ASSET_CATEGORIES.map(c => <option key={c} value={c} />)}
                </datalist>
                <p className="text-xs text-muted-foreground">Choose from list or type a new custom category.</p>
              </div>

              <FormField control={form.control} name="departmentId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Department *</FormLabel>
                  <Select onValueChange={v => field.onChange(Number(v))} value={field.value ? String(field.value) : ""}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger></FormControl>
                    <SelectContent>
                      {deptData?.data.map(d => (
                        <SelectItem key={d.id} value={String(d.id)}>{d.departmentName}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="condition" render={({ field }) => (
                <FormItem>
                  <FormLabel>Condition *</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="Excellent">Excellent</SelectItem>
                      <SelectItem value="Good">Good</SelectItem>
                      <SelectItem value="Average">Average</SelectItem>
                      <SelectItem value="Repair Needed">Repair Needed</SelectItem>
                      <SelectItem value="Damaged">Damaged</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="assignedToPersonName" render={({ field }) => (
                <FormItem><FormLabel>Assigned To (Person)</FormLabel><FormControl><Input placeholder="Full name" {...field} /></FormControl><FormMessage /></FormItem>
              )} />

              <FormField control={form.control} name="isBulkAsset" render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Bulk Asset Register</FormLabel>
                    <p className="text-sm text-muted-foreground">Register multiple identical assets with sequential codes.</p>
                  </div>
                </FormItem>
              )} />

              {isBulk && (
                <FormField control={form.control} name="quantity" render={({ field }) => (
                  <FormItem><FormLabel>Quantity (how many to register)</FormLabel><FormControl><Input type="number" min={1} max={50} {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              )}
            </CardContent>
          </Card>

          {isBulk && bulkRows.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Bulk Asset Codes</CardTitle>
                <p className="text-sm text-muted-foreground">Review and edit individual asset codes before registering.</p>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-64 overflow-y-auto pr-1">
                  {bulkRows.map((row, i) => (
                    <div key={i} className="flex items-center gap-1">
                      <span className="text-xs text-muted-foreground w-5">{i + 1}.</span>
                      <Input
                        value={row.code}
                        onChange={e => updateBulkCode(i, e.target.value)}
                        className="h-8 text-xs font-mono"
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle>Purchase Details</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField control={form.control} name="purchaseDate" render={({ field }) => (
                <FormItem><FormLabel>Purchase Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="purchaseValue" render={({ field }) => (
                <FormItem><FormLabel>Purchase Value</FormLabel><FormControl><Input type="number" min={0} step={0.01} placeholder="0.00" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="vendorName" render={({ field }) => (
                <FormItem><FormLabel>Vendor / Supplier</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="warrantyEndDate" render={({ field }) => (
                <FormItem><FormLabel>Warranty End Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <div className="md:col-span-2">
                <FormField control={form.control} name="remarks" render={({ field }) => (
                  <FormItem><FormLabel>Remarks</FormLabel><FormControl><Textarea rows={2} {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Asset Photo</CardTitle></CardHeader>
            <CardContent>
              {photoPreview ? (
                <div className="relative inline-block">
                  <img src={photoPreview} alt="Preview" className="max-h-48 rounded-lg border object-contain" />
                  <Button type="button" variant="destructive" size="icon" className="absolute top-2 right-2 h-6 w-6" onClick={removeImage}>
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-muted-foreground/30 rounded-lg p-8 cursor-pointer hover:border-primary/50 transition-colors">
                  <ImageIcon className="w-8 h-8 text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">Click to upload asset photo</p>
                  <p className="text-xs text-muted-foreground mt-1">JPG, PNG, WebP — max 2MB</p>
                  <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImageChange} />
                </label>
              )}
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button variant="outline" type="button" onClick={() => window.history.back()}>Cancel</Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving..." : isBulk ? `Register ${bulkRows.length} Assets` : "Save Asset"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
