import { useGetClient, useGetClientMatters } from "@workspace/api-client-react";
import { useLocation, useParams } from "wouter";
import { ArrowLeft, Building2, User, Mail, Phone, MapPin, Briefcase, FileSignature, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Link } from "wouter";

export default function ClientDetail() {
  const { id } = useParams();
  const clientId = Number(id);
  
  const { data: client, isLoading: isLoadingClient } = useGetClient(clientId);
  const { data: matters, isLoading: isLoadingMatters } = useGetClientMatters(clientId);

  if (isLoadingClient) {
    return <div className="space-y-6"><Skeleton className="h-40 w-full" /><Skeleton className="h-64 w-full" /></div>;
  }

  if (!client) {
    return <div className="text-center py-12">Client not found</div>;
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      <div className="flex items-center gap-4">
        <Link href="/clients">
          <Button variant="ghost" size="icon" className="rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded bg-primary/10 text-primary flex items-center justify-center">
            {client.clientType === 'corporate' ? <Building2 className="w-5 h-5" /> : <User className="w-5 h-5" />}
          </div>
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">{client.name}</h1>
            <div className="flex gap-3 mt-1 items-center">
              <Badge variant="secondary" className="capitalize text-xs font-semibold">{client.clientType}</Badge>
              {client.rcNumber && (
                <span className="text-xs font-mono text-muted-foreground bg-slate-100 px-2 py-0.5 rounded">RC: {client.rcNumber}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-6">
          <div className="bg-card border rounded-lg shadow-sm p-6">
            <h3 className="font-serif font-semibold text-lg border-b pb-3 mb-4">Contact Information</h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-foreground">{client.email}</p>
                  <p className="text-xs text-muted-foreground">Primary Email</p>
                </div>
              </div>
              
              {client.phone && (
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-foreground">{client.phone}</p>
                    <p className="text-xs text-muted-foreground">Phone</p>
                  </div>
                </div>
              )}
              
              {client.address && (
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-foreground whitespace-pre-wrap">{client.address}</p>
                    <p className="text-xs text-muted-foreground">Registered Address</p>
                  </div>
                </div>
              )}

              {client.contactPerson && (
                <div className="flex items-start gap-3">
                  <User className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-foreground">{client.contactPerson}</p>
                    <p className="text-xs text-muted-foreground">Key Contact Person</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {client.notes && (
            <div className="bg-slate-50 border rounded-lg p-5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Internal Notes</h4>
              <p className="text-sm text-foreground whitespace-pre-wrap">{client.notes}</p>
            </div>
          )}
        </div>

        <div className="md:col-span-2 space-y-6">
          <div className="bg-card border rounded-lg shadow-sm overflow-hidden">
            <div className="p-5 border-b flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-primary" />
                <h3 className="font-serif font-semibold text-lg">Client Matters</h3>
              </div>
              <Link href={`/matters/new?clientId=${client.id}`}>
                <Button size="sm" variant="outline" className="font-medium bg-white">Open Matter</Button>
              </Link>
            </div>
            
            <div className="divide-y divide-border">
              {isLoadingMatters ? (
                <div className="p-5 space-y-4">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ) : matters?.length === 0 ? (
                <div className="p-12 text-center text-muted-foreground">
                  <FileSignature className="w-12 h-12 mx-auto text-slate-200 mb-3" />
                  <p>No matters found for this client.</p>
                </div>
              ) : (
                matters?.map((matter) => (
                  <Link key={matter.id} href={`/matters/${matter.id}`}>
                    <div className="p-5 hover:bg-slate-50/50 transition-colors cursor-pointer group flex items-center justify-between">
                      <div>
                        <h4 className="font-semibold text-foreground group-hover:text-primary transition-colors">{matter.title}</h4>
                        <div className="flex gap-3 mt-2 items-center">
                          <Badge variant="outline" className="text-[10px] uppercase font-semibold">{matter.stage.replace(/_/g, ' ')}</Badge>
                          <span className="text-xs text-muted-foreground">{matter.matterType.replace('_', ' ')}</span>
                          <span className="text-slate-300 text-xs">•</span>
                          <span className="text-xs text-muted-foreground capitalize">{matter.mineralType?.replace('_', ' ')}</span>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-primary transition-colors" />
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
