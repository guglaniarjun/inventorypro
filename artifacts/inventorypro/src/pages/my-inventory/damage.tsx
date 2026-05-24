import React from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronLeft } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";

// We use transaction endpoint conceptually here for damage reporting
// In a real app we might have a specific damage report endpoint

const schema = z.object({
  itemId: z.coerce.number().min(1, "Item ID is required"),
  quantity: z.coerce.number().min(1, "Quantity must be at least 1"),
  remarks: z.string().min(10, "Please provide detailed description of the damage"),
});

export default function ReportDamage() {
  const [, setLocation] = useLocation();

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      itemId: 0,
      quantity: 1,
      remarks: ""
    }
  });

  const onSubmit = (values: z.infer<typeof schema>) => {
    // Mocking the submit since we don't have a direct damage hook in api specs right now
    // It would usually be useCreateTransaction with transactionType = 'Damage'
    toast.success("Damage report submitted for approval");
    setLocation("/my-inventory");
  };

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6 pb-24 md:pb-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => window.history.back()}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Report Damage</h1>
          <p className="text-muted-foreground mt-1">Log damaged items to update stock levels.</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Damage Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="itemId" render={({ field }) => (
                  <FormItem><FormLabel>Item ID</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="quantity" render={({ field }) => (
                  <FormItem><FormLabel>Quantity Damaged</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
              <FormField control={form.control} name="remarks" render={({ field }) => (
                <FormItem><FormLabel>Description / Reason</FormLabel><FormControl><Textarea className="min-h-[100px]" placeholder="Explain how the item was damaged..." {...field} /></FormControl><FormMessage /></FormItem>
              )} />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button variant="outline" type="button" onClick={() => window.history.back()}>Cancel</Button>
            <Button type="submit" variant="destructive">
              Submit Report
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
