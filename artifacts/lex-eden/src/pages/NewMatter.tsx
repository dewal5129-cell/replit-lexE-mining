import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCreateMatter, useListClients, useListTeamMembers } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Scale, Pickaxe, Gavel } from "lucide-react";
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
  clientId:         z.string().min(1, "Client is required"),
  title:            z.string().min(5, "Title must be at least 5 characters"),
  description:      z.string().optional(),
  matterCategory:   z.enum(["mining", "mediation", "arbitration", "general"]).default("mining"),
  matterType:       z.string().min(1),
  priority:         z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  leadAttorneyId:   z.string().optional(),
  // Mining-specific
  mineralType:      z.string().optional(),
  licenseType:      z.string().optional(),
  state:            z.string().optional(),
  localGovernment:  z.string().optional(),
  coordinateArea:   z.string().optional(),
  // ADR-specific
  claimantName:     z.string().optional(),
  respondentName:   z.string().optional(),
  disputeValue:     z.string().optional(),
  disputeCurrency:  z.string().optional(),
  seat:             z.string().optional(),
  governingLaw:     z.string().optional(),
  adrInstitution:   z.string().optional(),
  adrRules:         z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

// Category descriptors shown in the picker
const CATEGORIES = [
  {
    value: "mining",
    label: "Mining & Minerals",
    sub: "Licensing, compliance, regulatory filings",
    icon: Pickaxe,
  },
  {
    value: "mediation",
    label: "Mediation",
    sub: "Facilitated settlement, neutral mediator",
    icon: Scale,
  },
  {
    value: "arbitration",
    label: "Arbitration",
    sub: "Binding arbitral proceedings, award",
    icon: Gavel,
  },
  {
    value: "general",
    label: "General Advisory",
    sub: "Consultancy, due diligence, opinion",
    icon: Scale,
  },
];

export default function NewMatter() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createMatter = useCreateMatter();

  const { data: clients, isLoading: isLoadingClients } = useListClients();
  const { data: teamMembers, isLoading: isLoadingTeam } = useListTeamMembers();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      clientId:        "",
      title:           "",
      description:     "",
      matterCategory:  "mining",
      matterType:      "licensing",
      priority:        "medium",
      leadAttorneyId:  "",
      mineralType:     "gold",
      licenseType:     "exploration_license",
      state:           "",
      localGovernment: "",
      coordinateArea:  "",
      claimantName:    "",
      respondentName:  "",
      disputeValue:    "",
      disputeCurrency: "NGN",
      seat:            "Lagos",
      governingLaw:    "Nigerian Law",
      adrInstitution:  "",
      adrRules:        "",
    },
  });

  const matterCategory = useWatch({ control: form.control, name: "matterCategory" });
  const isMining       = matterCategory === "mining";
  const isADR          = matterCategory === "mediation" || matterCategory === "arbitration";

  // Sync matterType default when category changes
  const handleCategoryChange = (value: string) => {
    form.setValue("matterCategory", value as FormValues["matterCategory"]);
    if (value === "mining")       form.setValue("matterType", "licensing");
    if (value === "mediation")    form.setValue("matterType", "mediation");
    if (value === "arbitration")  form.setValue("matterType", "arbitration");
    if (value === "general")      form.setValue("matterType", "advisory");
  };

  const onSubmit = (values: FormValues) => {
    const payload: Record<string, unknown> = {
      clientId:       Number(values.clientId),
      title:          values.title,
      description:    values.description || undefined,
      matterCategory: values.matterCategory,
      matterType:     values.matterType,
      priority:       values.priority,
      leadAttorneyId: values.leadAttorneyId ? Number(values.leadAttorneyId) : undefined,
    };

    if (isMining) {
      payload.mineralType     = values.mineralType;
      payload.licenseType     = values.licenseType;
      payload.state           = values.state || undefined;
      payload.localGovernment = values.localGovernment || undefined;
      payload.coordinateArea  = values.coordinateArea || undefined;
    }

    if (isADR) {
      payload.claimantName    = values.claimantName   || undefined;
      payload.respondentName  = values.respondentName || undefined;
      payload.disputeValue    = values.disputeValue   || undefined;
      payload.disputeCurrency = values.disputeCurrency;
      payload.seat            = values.seat           || undefined;
      payload.governingLaw    = values.governingLaw   || undefined;
      payload.adrInstitution  = values.adrInstitution || undefined;
      payload.adrRules        = values.adrRules       || undefined;
    }

    createMatter.mutate(
      { data: payload as unknown as Parameters<typeof createMatter.mutate>[0]["data"] },
      {
        onSuccess: (matter) => {
          toast({
            title: "Matter opened successfully",
            description: `Pipeline initiated in Intake stage.`,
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
          <p className="text-muted-foreground mt-1 text-sm">Open a new matter pipeline for Lex Eden Solicitors</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">

          {/* ── Practice Category picker ──────────────────────────────── */}
          <Card className="shadow-sm">
            <CardHeader className="bg-muted/30 border-b pb-4">
              <CardTitle className="text-lg font-serif">Practice Area</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <FormField
                control={form.control}
                name="matterCategory"
                render={() => (
                  <FormItem>
                    <FormLabel className="sr-only">Practice Category</FormLabel>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {CATEGORIES.map((cat) => {
                        const Icon = cat.icon;
                        const selected = matterCategory === cat.value;
                        return (
                          <button
                            key={cat.value}
                            type="button"
                            onClick={() => handleCategoryChange(cat.value)}
                            className={`text-left rounded-lg border-2 p-4 transition-all ${
                              selected
                                ? "border-primary bg-primary/5 text-primary"
                                : "border-border hover:border-primary/40 hover:bg-muted/30"
                            }`}
                          >
                            <Icon className={`w-5 h-5 mb-2 ${selected ? "text-primary" : "text-muted-foreground"}`} />
                            <p className="text-sm font-semibold leading-snug">{cat.label}</p>
                            <p className="text-[11px] text-muted-foreground mt-1 leading-snug">{cat.sub}</p>
                          </button>
                        );
                      })}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* ── Core Information ──────────────────────────────────────── */}
          <Card className="shadow-sm">
            <CardHeader className="bg-muted/30 border-b pb-4">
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
                          <SelectValue placeholder={isLoadingClients ? "Loading clients…" : "Select a client"} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {clients?.map((client) => (
                          <SelectItem key={client.id} value={client.id.toString()}>
                            {client.name} {client.clientType === "corporate" ? "(Corporate)" : "(Individual)"}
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
                      <Input
                        placeholder={
                          matterCategory === "mediation"   ? "e.g. GoldReach v. Plateau Resources – Commercial Mediation" :
                          matterCategory === "arbitration" ? "e.g. Obiageli Uchenna v. Contractor – ICAMA Arbitration" :
                          "e.g. Application for Small Scale Mining Lease – Kogi Site"
                        }
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Matter sub-type — only show for mining & general */}
              {(isMining || matterCategory === "general") && (
                <FormField
                  control={form.control}
                  name="matterType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Matter Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {isMining ? (
                            <>
                              <SelectItem value="licensing">Licensing & Permits</SelectItem>
                              <SelectItem value="compliance">Regulatory Compliance</SelectItem>
                              <SelectItem value="advisory">Advisory & Consultancy</SelectItem>
                              <SelectItem value="litigation">Litigation & Dispute</SelectItem>
                              <SelectItem value="title_registration">Title Registration</SelectItem>
                            </>
                          ) : (
                            <>
                              <SelectItem value="advisory">Advisory & Consultancy</SelectItem>
                              <SelectItem value="due_diligence">Due Diligence</SelectItem>
                              <SelectItem value="litigation">Litigation Support</SelectItem>
                            </>
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority Level</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select priority" /></SelectTrigger>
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
                      <Textarea
                        placeholder="Brief overview of the engagement scope…"
                        className="resize-none"
                        rows={4}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* ── Mining specifics ─────────────────────────────────────── */}
          {isMining && (
            <Card className="shadow-sm">
              <CardHeader className="bg-muted/30 border-b pb-4">
                <CardTitle className="text-lg font-serif">Mineral & Licence Specifics</CardTitle>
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
                          <SelectTrigger><SelectValue placeholder="Select mineral" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="gold">Gold</SelectItem>
                          <SelectItem value="coal">Coal</SelectItem>
                          <SelectItem value="limestone">Limestone</SelectItem>
                          <SelectItem value="bitumen">Bitumen</SelectItem>
                          <SelectItem value="iron_ore">Iron Ore</SelectItem>
                          <SelectItem value="tin">Tin</SelectItem>
                          <SelectItem value="columbite">Columbite</SelectItem>
                          <SelectItem value="lead_zinc">Lead / Zinc</SelectItem>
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
                      <FormLabel>Licence / Permit Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger><SelectValue placeholder="Select licence type" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="reconnaissance_permit">Reconnaissance Permit (RP)</SelectItem>
                          <SelectItem value="exploration_license">Exploration Licence (EL)</SelectItem>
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
                  <FormField control={form.control} name="state" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nigerian State</FormLabel>
                      <FormControl><Input placeholder="e.g. Kogi" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="localGovernment" render={({ field }) => (
                    <FormItem>
                      <FormLabel>LGA</FormLabel>
                      <FormControl><Input placeholder="e.g. Okene" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="coordinateArea" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cadastral Coordinates (C.U.)</FormLabel>
                      <FormControl><Input placeholder="e.g. 15 C.U." {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              </CardContent>
            </Card>
          )}

          {/* ── ADR specifics ─────────────────────────────────────────── */}
          {isADR && (
            <>
              <Card className="shadow-sm">
                <CardHeader className="bg-muted/30 border-b pb-4">
                  <CardTitle className="text-lg font-serif">Parties to the Dispute</CardTitle>
                </CardHeader>
                <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">

                  <FormField control={form.control} name="claimantName" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Claimant / Applicant</FormLabel>
                      <FormControl>
                        <Input placeholder="Full legal name of claimant" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name="respondentName" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Respondent / Defendant</FormLabel>
                      <FormControl>
                        <Input placeholder="Full legal name of respondent" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name="disputeValue" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Dispute Value</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. 250000000" type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name="disputeCurrency" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Currency</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger><SelectValue placeholder="Currency" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="NGN">NGN — Nigerian Naira</SelectItem>
                          <SelectItem value="USD">USD — US Dollar</SelectItem>
                          <SelectItem value="GBP">GBP — Pound Sterling</SelectItem>
                          <SelectItem value="EUR">EUR — Euro</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </CardContent>
              </Card>

              <Card className="shadow-sm">
                <CardHeader className="bg-muted/30 border-b pb-4">
                  <CardTitle className="text-lg font-serif">
                    {matterCategory === "arbitration" ? "Arbitration Details" : "Mediation Details"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">

                  <FormField control={form.control} name="adrInstitution" render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {matterCategory === "arbitration" ? "Arbitral Institution" : "Mediation Centre / Body"}
                      </FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger><SelectValue placeholder="Select institution" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="ICAMA">ICAMA — Institute of Chartered Mediators & Arbitrators</SelectItem>
                          <SelectItem value="LCA">LCA — Lagos Court of Arbitration</SelectItem>
                          <SelectItem value="NCIA">NCIA — Nigerian Council for Arbitration</SelectItem>
                          <SelectItem value="ICC">ICC — International Chamber of Commerce</SelectItem>
                          <SelectItem value="LCIA">LCIA — London Court of International Arbitration</SelectItem>
                          <SelectItem value="UNCITRAL">UNCITRAL (ad hoc)</SelectItem>
                          <SelectItem value="ad_hoc">Ad Hoc (no institution)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name="adrRules" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Applicable Rules</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. ICAMA Arbitration Rules 2020" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name="seat" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Seat / Venue</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Lagos, Abuja, London" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name="governingLaw" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Governing Law</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Nigerian Law" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </CardContent>
              </Card>
            </>
          )}

          {/* ── Staffing ──────────────────────────────────────────────── */}
          <Card className="shadow-sm">
            <CardHeader className="bg-muted/30 border-b pb-4">
              <CardTitle className="text-lg font-serif">Staffing</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <FormField
                control={form.control}
                name="leadAttorneyId"
                render={({ field }) => (
                  <FormItem className="max-w-md">
                    <FormLabel>
                      {isADR
                        ? matterCategory === "arbitration" ? "Lead Arbitrator / Counsel" : "Lead Mediator / Counsel"
                        : "Lead Attorney"}
                    </FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={isLoadingTeam ? "Loading team…" : "Assign lead attorney"} />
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
              {createMatter.isPending ? "Creating…" : "Open Matter"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
