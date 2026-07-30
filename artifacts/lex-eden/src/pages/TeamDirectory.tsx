import { useListTeamMembers } from "@workspace/api-client-react";
import { Mail, Phone, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export default function TeamDirectory() {
  const { data: team, isLoading } = useListTeamMembers();

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Team Directory</h1>
          <p className="text-muted-foreground mt-1 text-sm">Lex Eden Solicitors attorneys and staff</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          Array(6).fill(0).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-lg" />
          ))
        ) : team?.map((member) => (
          <div key={member.id} className="bg-card border rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
            {!member.isActive && (
              <div className="absolute top-4 right-4">
                <Badge variant="secondary" className="text-[10px] uppercase">Inactive</Badge>
              </div>
            )}
            
            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-serif font-bold text-xl shrink-0">
                {member.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
              </div>
              <div>
                <h3 className="font-semibold text-lg text-foreground">{member.name}</h3>
                <p className="text-sm font-medium text-primary capitalize">{member.role}</p>
              </div>
            </div>

            {member.specialization && (
              <div className="mb-4">
                <Badge variant="outline" className="bg-slate-50 text-slate-700 font-normal">
                  {member.specialization}
                </Badge>
              </div>
            )}

            <div className="space-y-2 pt-4 border-t border-slate-100">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Mail className="w-4 h-4 text-slate-400" />
                <a href={`mailto:${member.email}`} className="hover:text-primary transition-colors">{member.email}</a>
              </div>
              {member.phone && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Phone className="w-4 h-4 text-slate-400" />
                  {member.phone}
                </div>
              )}
            </div>
            
            {member.role === 'partner' && (
              <div className="absolute top-0 left-0 w-1 h-full bg-primary/80" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
