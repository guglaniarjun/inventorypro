import React from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronLeft } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useCreateAudit } from "@workspace/api-client-react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const schema = z.object({
  auditTitle: z.string().min(1, "Title is required"),
  auditType: z.string().min(1, "Type is required"),
  departmentId: z.coerce.number().min(1, "Department is required"),
  auditDate: z.string().min(1, "Date is required"),
  remarks: z.string().optional(),
});

export default function NewAudit() {
  const [, setLocation] = useLocation();
  const mutation = useCreateAudit();

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      auditTitle: `Quarterly Audit - ${new Date().toLocaleString('default', { month: 'short', year: 'numeric' })}`,
      auditType: "inventory",
      departmentId: 1,
      auditDate: new Date().toISOString().split('T')[0],
      remarks: ""
    }
  });

  const onSubmit = (values: z.infer<typeof schema>) => {
    mutation.mutate({ data: values }, {
      onSuccess: (data) => {
        toast.success("Audit initialized successfully");
        setLocation(`/audits/${data.id}`);
      },
      onError: () => {
        toast.error("Failed to initialize audit");
      }
    });
  };

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => window.history.back()}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">New Audit</h1>
          <p className="text-muted-foreground mt-1">Initialize a new physical verification campaign.</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Audit Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField control={form.control} name="auditTitle" render={({ field }) => (
                <FormItem><FormLabel>Audit Title</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="auditType" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="inventory">Inventory (Consumables)</SelectItem>
                        <SelectItem value="asset">Fixed Assets</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="auditDate" render={({ field }) => (
                  <FormItem><FormLabel>Scheduled Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
              
              <FormField control={form.control} name="departmentId" render={({ field }) => (
                <FormItem><FormLabel>Department ID (Target)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
              )} />

              <FormField control={form.control} name="remarks" render={({ field }) => (
                <FormItem><FormLabel>Instructions / Remarks</FormLabel><FormControl><Textarea {...field} /></FormControl><FormMessage /></FormItem>
              )} />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button variant="outline" type="button" onClick={() => window.history.back()}>Cancel</Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Initializing..." : "Start Audit"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
