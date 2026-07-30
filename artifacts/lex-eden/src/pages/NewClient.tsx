import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCreateClient } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Building2, User } from "lucide-react";
import { Link } from "wouter";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const formSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  clientType: z.enum(["individual", "corporate"]),
  email: z.string().email("Invalid email address"),
  phone: z.string().optional(),
  rcNumber: z.string().optional(),
  contactPerson: z.string().optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
});

export default function NewClient() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createClient = useCreateClient();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      clientType: "corporate",
      email: "",
      phone: "",
      rcNumber: "",
      contactPerson: "",
      address: "",
      notes: "",
    },
  });

  const clientType = form.watch("clientType");

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    createClient.mutate(
      { data: values },
      {
        onSuccess: (client) => {
          toast({
            title: "Client created successfully",
            description: `${client.name} has been added to the system.`,
          });
          setLocation(`/clients/${client.id}`);
        },
        onError: () => {
          toast({
            title: "Failed to create client",
            description: "Please check your inputs and try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex items-center gap-4">
        <Link href="/clients">
          <Button variant="ghost" size="icon" className="rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">New Client</h1>
          <p className="text-muted-foreground mt-1 text-sm">Add a new individual or corporate client</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          
          <Card className="shadow-sm border-slate-200">
            <CardHeader className="bg-slate-50/50 border-b pb-4">
              <CardTitle className="text-lg font-serif">Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <FormField
                control={form.control}
                name="clientType"
                render={({ field }) => (
                  <FormItem className="col-span-1 md:col-span-2">
                    <FormLabel>Client Type</FormLabel>
                    <div className="flex gap-4">
                      <button
                        type="button"
                        onClick={() => field.onChange("corporate")}
                        className={`flex-1 flex items-center justify-center gap-3 p-4 rounded-lg border-2 transition-all ${
                          field.value === "corporate" 
                            ? "border-primary bg-primary/5 text-primary" 
                            : "border-slate-200 hover:border-slate-300 text-slate-600"
                        }`}
                      >
                        <Building2 className="w-5 h-5" />
                        <span className="font-medium">Corporate Entity</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => field.onChange("individual")}
                        className={`flex-1 flex items-center justify-center gap-3 p-4 rounded-lg border-2 transition-all ${
                          field.value === "individual" 
                            ? "border-primary bg-primary/5 text-primary" 
                            : "border-slate-200 hover:border-slate-300 text-slate-600"
                        }`}
                      >
                        <User className="w-5 h-5" />
                        <span className="font-medium">Individual</span>
                      </button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem className={clientType === "corporate" ? "col-span-1 md:col-span-2" : "col-span-1 md:col-span-2"}>
                    <FormLabel>{clientType === "corporate" ? "Company Name" : "Full Name"}</FormLabel>
                    <FormControl>
                      <Input placeholder={clientType === "corporate" ? "e.g. Zenith Minerals Ltd." : "e.g. Adebayo Ojo"} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {clientType === "corporate" && (
                <>
                  <FormField
                    control={form.control}
                    name="rcNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>RC Number (CAC)</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. RC 123456" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="contactPerson"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contact Person</FormLabel>
                        <FormControl>
                          <Input placeholder="Primary point of contact" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-sm border-slate-200">
            <CardHeader className="bg-slate-50/50 border-b pb-4">
              <CardTitle className="text-lg font-serif">Contact Details</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email Address</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="contact@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <Input placeholder="+234..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem className="col-span-1 md:col-span-2">
                    <FormLabel>Registered Address</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Full office or residential address" className="resize-none" rows={3} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card className="shadow-sm border-slate-200">
            <CardHeader className="bg-slate-50/50 border-b pb-4">
              <CardTitle className="text-lg font-serif">Internal Notes</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea placeholder="Background information, referral source, etc." className="resize-none" rows={4} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Link href="/clients">
              <Button type="button" variant="outline">Cancel</Button>
            </Link>
            <Button 
              type="submit" 
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              disabled={createClient.isPending}
            >
              {createClient.isPending ? "Creating..." : "Save Client"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
