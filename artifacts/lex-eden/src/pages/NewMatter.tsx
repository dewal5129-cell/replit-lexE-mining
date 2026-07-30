import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCreateMatter, useListClients, useListTeamMembers } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const formSchema = z.object({
  clientId: z.string().min(1, "Client is required"),
  title: z.string().min(5, "Title must be at least 5 characters"),
  description: z.string().optional(),
  matterType: z.enum(["licensing", "compliance", "litigation", "advisory", "title_registration"]),
  mineralType: z.enum(["gold", "coal", "limestone", "bitumen", "iron_ore", "tin", "columbite", "lead_zinc", "other"]),
  licenseType: z.enum(["reconnaissance_permit", "exploration_license", "mining_lease", "quarry_lease", "small_scale_mining_lease", "water_use_permit"]),
  state: z.string().optional(),
  localGovernment: z.string().optional(),
  coordinateArea: z.string().optional(),
  leadAttorneyId: z.string().optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
});

export default function NewMatter() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createMatter = useCreateMatter();
  
  const { data: clients, isLoading: isLoadingClients } = useListClients();
  const { data: teamMembers, isLoading: isLoadingTeam } = useListTeamMembers();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      clientId: "",
      title: "",
      description: "",
      matterType: "licensing",
      mineralType: "gold",
      licenseType: "exploration_license",
      state: "",
      localGovernment: "",
      coordinateArea: "",
      leadAttorneyId: "",
      priority: "medium",
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    // API expects numbers for IDs
    const payload = {
      ...values,
      clientId: Number(values.clientId),
      leadAttorneyId: values.leadAttorneyId ? Number(values.leadAttorneyId) : undefined,
    };

    createMatter.mutate(
      { data: payload },
      {
        onSuccess: (matter) => {
          toast({
            title: "Matter opened successfully",
            description: `Matter pipeline initiated in Intake stage.`,
          });
          setLocation(`/matters/${matter.id}`);
        },
        onError: () => {
          toast({
            title: "Failed to open matter",
            description: "Please check your inputs and try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex items-center gap-4">
        <Link href="/matters">
          <Button variant="ghost" size="icon" className="rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">New Matter Intake</h1>
          <p className="text-muted-foreground mt-1 text-sm">Open a new regulatory or licensing pipeline</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          
          <Card className="shadow-sm border-slate-200">
            <CardHeader className="bg-slate-50/50 border-b pb-4">
              <CardTitle className="text-lg font-serif">Core Information</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <FormField
                control={form.control}
                name="clientId"
                render={({ field }) => (
                  <FormItem className="col-span-1 md:col-span-2">
                    <FormLabel>Client</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={isLoadingClients ? "Loading clients..." : "Select a client"} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {clients?.map((client) => (
                          <SelectItem key={client.id} value={client.id.toString()}>
                            {client.name} {client.clientType === 'corporate' ? '(Corporate)' : '(Individual)'}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem className="col-span-1 md:col-span-2">
                    <FormLabel>Matter Title</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Application for Small Scale Mining Lease - Kogi Site" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="matterType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Matter Category</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="licensing">Licensing & Permits</SelectItem>
                        <SelectItem value="compliance">Regulatory Compliance</SelectItem>
                        <SelectItem value="advisory">Advisory & Consultancy</SelectItem>
                        <SelectItem value="litigation">Litigation & Dispute</SelectItem>
                        <SelectItem value="title_registration">Title Registration</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority Level</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem className="col-span-1 md:col-span-2">
                    <FormLabel>Scope & Description</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Brief overview of the engagement scope..." className="resize-none" rows={4} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card className="shadow-sm border-slate-200">
            <CardHeader className="bg-slate-50/50 border-b pb-4">
              <CardTitle className="text-lg font-serif">Mineral & License Specifics</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <FormField
                control={form.control}
                name="mineralType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Target Mineral</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select mineral" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="gold">Gold</SelectItem>
                        <SelectItem value="coal">Coal</SelectItem>
                        <SelectItem value="limestone">Limestone</SelectItem>
                        <SelectItem value="bitumen">Bitumen</SelectItem>
                        <SelectItem value="iron_ore">Iron Ore</SelectItem>
                        <SelectItem value="tin">Tin</SelectItem>
                        <SelectItem value="columbite">Columbite</SelectItem>
                        <SelectItem value="lead_zinc">Lead/Zinc</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="licenseType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>License/Permit Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select license type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="reconnaissance_permit">Reconnaissance Permit (RP)</SelectItem>
                        <SelectItem value="exploration_license">Exploration License (EL)</SelectItem>
                        <SelectItem value="small_scale_mining_lease">Small Scale Mining Lease (SSML)</SelectItem>
                        <SelectItem value="mining_lease">Mining Lease (ML)</SelectItem>
                        <SelectItem value="quarry_lease">Quarry Lease (QL)</SelectItem>
                        <SelectItem value="water_use_permit">Water Use Permit (WUP)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="col-span-1 md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="state"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nigerian State</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Kogi" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="localGovernment"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>LGA</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Okene" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="coordinateArea"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cadastral Coordinates (C.U.)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. 15 C.U." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-slate-200">
            <CardHeader className="bg-slate-50/50 border-b pb-4">
              <CardTitle className="text-lg font-serif">Staffing</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <FormField
                control={form.control}
                name="leadAttorneyId"
                render={({ field }) => (
                  <FormItem className="max-w-md">
                    <FormLabel>Lead Attorney</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={isLoadingTeam ? "Loading team..." : "Assign lead attorney"} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {teamMembers?.map((member) => (
                          <SelectItem key={member.id} value={member.id.toString()}>
                            {member.name} ({member.role})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4 border-t pt-6">
            <Link href="/matters">
              <Button type="button" variant="outline" className="w-32">Cancel</Button>
            </Link>
            <Button 
              type="submit" 
              className="bg-primary text-primary-foreground hover:bg-primary/90 w-48 shadow-sm"
              disabled={createMatter.isPending}
            >
              {createMatter.isPending ? "Creating..." : "Open Matter"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
