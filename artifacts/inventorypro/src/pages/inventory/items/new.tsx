import React from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronLeft, ImageIcon, X, RefreshCw } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Label } from "@/components/ui/label";
import { useCreateInventoryItem, useListDepartments, getListDepartmentsQueryKey } from "@workspace/api-client-react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const INVENTORY_CATEGORIES = [
  "Stationery", "Cleaning", "Sports", "Lab", "Kitchen", "IT Equipment",
  "Medical", "Furniture", "Electrical", "Tools", "Safety", "Other"
];

function generateItemCode() {
  const yr = new Date().getFullYear().toString().slice(2);
  const rnd = String(Math.floor(Math.random() * 900) + 100);
  return `INV-${yr}${rnd}`;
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
  itemName: z.string().min(1, "Name is required"),
  itemCode: z.string().min(1, "Code is required"),
  category: z.string().min(1, "Category is required"),
  itemType: z.string().min(1, "Type is required"),
  unit: z.string().min(1, "Unit is required"),
  openingStock: z.coerce.number().min(0),
  minimumStockLevel: z.coerce.number().min(0),
  reorderLevel: z.coerce.number().min(0),
  departmentId: z.coerce.number().min(1, "Department is required"),
  description: z.string().optional(),
  usedFor: z.string().optional(),
  itemPhoto: z.string().optional(),
});

export default function NewItem() {
  const [, setLocation] = useLocation();
  const mutation = useCreateInventoryItem();
  const [photoPreview, setPhotoPreview] = React.useState<string | null>(null);
  const [categoryInput, setCategoryInput] = React.useState("Lab");

  const { data: deptData } = useListDepartments({ limit: 100 } as any, {
    query: { queryKey: getListDepartmentsQueryKey({ limit: 100 }) }
  });

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      itemName: "",
      itemCode: generateItemCode(),
      category: "Lab",
      itemType: "Consumable",
      unit: "pcs",
      openingStock: 0,
      minimumStockLevel: 5,
      reorderLevel: 10,
      departmentId: undefined as any,
      description: "",
      usedFor: "",
      itemPhoto: "",
    }
  });

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be under 2MB");
      return;
    }
    const b64 = await fileToBase64(file);
    setPhotoPreview(b64);
    form.setValue("itemPhoto", b64);
  };

  const removeImage = () => {
    setPhotoPreview(null);
    form.setValue("itemPhoto", "");
  };

  const onSubmit = (values: z.infer<typeof schema>) => {
    mutation.mutate({ data: { ...values, category: categoryInput || values.category } as any }, {
      onSuccess: (data) => {
        toast.success("Item created successfully");
        setLocation(`/inventory/items/${(data as any).id}`);
      },
      onError: () => {
        toast.error("Failed to create item");
      }
    });
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => window.history.back()}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Add New Item</h1>
          <p className="text-muted-foreground mt-1">Create a new inventory record.</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField control={form.control} name="itemName" render={({ field }) => (
                <FormItem><FormLabel>Item Name *</FormLabel><FormControl><Input placeholder="e.g. Hydrochloric Acid" {...field} /></FormControl><FormMessage /></FormItem>
              )} />

              <FormField control={form.control} name="itemCode" render={({ field }) => (
                <FormItem>
                  <FormLabel>Item Code *</FormLabel>
                  <div className="flex gap-2 items-center">
                    <FormControl><Input {...field} /></FormControl>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => form.setValue("itemCode", generateItemCode())}
                      title="Generate new code"
                    >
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
                  list="inv-categories"
                  value={categoryInput}
                  onChange={e => {
                    setCategoryInput(e.target.value);
                    form.setValue("category", e.target.value);
                  }}
                  placeholder="Select or type a new category"
                />
                <datalist id="inv-categories">
                  {INVENTORY_CATEGORIES.map(c => <option key={c} value={c} />)}
                </datalist>
                <p className="text-xs text-muted-foreground">Choose from list or type a new custom category.</p>
              </div>

              <FormField control={form.control} name="itemType" render={({ field }) => (
                <FormItem>
                  <FormLabel>Type *</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="Consumable">Consumable</SelectItem>
                      <SelectItem value="Non-Consumable">Non-Consumable</SelectItem>
                      <SelectItem value="Tool">Tool</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />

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

              <FormField control={form.control} name="usedFor" render={({ field }) => (
                <FormItem><FormLabel>Used For</FormLabel><FormControl><Input placeholder="e.g. Science experiments" {...field} /></FormControl><FormMessage /></FormItem>
              )} />

              <div className="md:col-span-2">
                <FormField control={form.control} name="description" render={({ field }) => (
                  <FormItem><FormLabel>Description</FormLabel><FormControl><Textarea rows={2} {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Stock Control</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <FormField control={form.control} name="unit" render={({ field }) => (
                <FormItem>
                  <FormLabel>Unit *</FormLabel>
                  <Input list="units-list" {...field} />
                  <datalist id="units-list">
                    {["pcs", "kg", "litre", "ml", "boxes", "reams", "sets", "pairs", "rolls", "nos"].map(u => <option key={u} value={u} />)}
                  </datalist>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="openingStock" render={({ field }) => (
                <FormItem><FormLabel>Opening Stock</FormLabel><FormControl><Input type="number" min={0} {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="minimumStockLevel" render={({ field }) => (
                <FormItem><FormLabel>Min Stock Level</FormLabel><FormControl><Input type="number" min={0} {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="reorderLevel" render={({ field }) => (
                <FormItem><FormLabel>Reorder Level</FormLabel><FormControl><Input type="number" min={0} {...field} /></FormControl><FormMessage /></FormItem>
              )} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Item Photo</CardTitle>
            </CardHeader>
            <CardContent>
              {photoPreview ? (
                <div className="relative inline-block">
                  <img src={photoPreview} alt="Preview" className="max-h-48 rounded-lg border object-contain" />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2 h-6 w-6"
                    onClick={removeImage}
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-muted-foreground/30 rounded-lg p-8 cursor-pointer hover:border-primary/50 transition-colors">
                  <ImageIcon className="w-8 h-8 text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">Click to upload item photo</p>
                  <p className="text-xs text-muted-foreground mt-1">JPG, PNG, WebP — max 2MB</p>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={handleImageChange}
                  />
                </label>
              )}
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button variant="outline" type="button" onClick={() => window.history.back()}>Cancel</Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving..." : "Save Item"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
