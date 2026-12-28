import { useListMatters, useListClients, useListTeamMembers } from "@workspace/api-client-react";
import { Link, useLocation } from "wouter";
import { format } from "date-fns";
import { Plus, Search, Filter, Briefcase, ChevronRight, FileSignature, Landmark, FileText, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";

export default function MattersList() {
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const { data: matters, isLoading } = useListMatters();

  const getStageColor = (stage: string) => {
    switch (stage) {
      case 'intake': return 'bg-slate-100 text-slate-800 border-slate-200';
      case 'due_diligence': return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'engagement': return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'regulatory_filing': return 'bg-indigo-50 text-indigo-800 border-indigo-200';
      case 'approval_tracking': return 'bg-purple-50 text-purple-800 border-purple-200';
      case 'fulfilment': return 'bg-teal-50 text-teal-800 border-teal-200';
      case 'closed': return 'bg-green-50 text-green-800 border-green-200';
      default: return 'bg-gray-50 text-gray-800 border-gray-200';
    }
  };

  const getStageIcon = (stage: string) => {
    switch (stage) {
      case 'intake': return <FileSignature className="w-3.5 h-3.5" />;
      case 'due_diligence': return <Search className="w-3.5 h-3.5" />;
      case 'engagement': return <Briefcase className="w-3.5 h-3.5" />;
      case 'regulatory_filing': return <Landmark className="w-3.5 h-3.5" />;
      case 'approval_tracking': return <FileText className="w-3.5 h-3.5" />;
      case 'fulfilment': return <CheckCircle2 className="w-3.5 h-3.5" />;
      default: return <Briefcase className="w-3.5 h-3.5" />;
    }
  };

  const filteredMatters = matters?.filter(matter => {
    const matchesSearch = 
      matter.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (matter.clientName && matter.clientName.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStage = stageFilter === "all" || matter.stage === stageFilter;
    const matchesType = typeFilter === "all" || matter.matterType === typeFilter;
    
    return matchesSearch && matchesStage && matchesType;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Matters Pipeline</h1>
          <p className="text-muted-foreground mt-1 text-sm">Track regulatory and licensing cases</p>
        </div>
        <Link href="/matters/new">
          <Button className="font-medium bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm">
            <Plus className="w-4 h-4 mr-2" />
            Open Matter
          </Button>
        </Link>
      </div>

      <div className="bg-card border rounded-lg shadow-sm overflow-hidden">
        <div className="p-4 border-b bg-slate-50/50 flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search matters by title or client..." 
              className="pl-9 bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2 w-full md:w-auto">
            <Select value={stageFilter} onValueChange={setStageFilter}>
              <SelectTrigger className="w-full md:w-[180px] bg-white">
                <Filter className="w-3.5 h-3.5 mr-2 text-muted-foreground" />
                <SelectValue placeholder="Stage" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Stages</SelectItem>
                <SelectItem value="intake">Intake</SelectItem>
                <SelectItem value="due_diligence">Due Diligence</SelectItem>
                <SelectItem value="engagement">Engagement</SelectItem>
                <SelectItem value="regulatory_filing">Regulatory Filing</SelectItem>
                <SelectItem value="approval_tracking">Approval Tracking</SelectItem>
                <SelectItem value="fulfilment">Fulfilment</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full md:w-[180px] bg-white">
                <SelectValue placeholder="Matter Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="licensing">Licensing</SelectItem>
                <SelectItem value="compliance">Compliance</SelectItem>
                <SelectItem value="advisory">Advisory</SelectItem>
                <SelectItem value="litigation">Litigation</SelectItem>
                <SelectItem value="title_registration">Title Reg.</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b text-muted-foreground text-xs uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-6 py-4">Matter / Client</th>
                <th className="px-6 py-4">Stage</th>
                <th className="px-6 py-4">Details</th>
                <th className="px-6 py-4">Lead Attorney</th>
                <th className="px-6 py-4">Opened</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {isLoading ? (
                Array(6).fill(0).map((_, i) => (
                  <tr key={i}>
                    <td className="px-6 py-4"><Skeleton className="h-10 w-full" /></td>
                    <td className="px-6 py-4"><Skeleton className="h-6 w-24" /></td>
                    <td className="px-6 py-4"><Skeleton className="h-8 w-32" /></td>
                    <td className="px-6 py-4"><Skeleton className="h-6 w-28" /></td>
                    <td className="px-6 py-4"><Skeleton className="h-6 w-24" /></td>
                  </tr>
                ))
              ) : filteredMatters?.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                    No matters found matching your filters.
                  </td>
                </tr>
              ) : (
                filteredMatters?.map((matter) => (
                  <tr key={matter.id} className="hover:bg-slate-50/50 transition-colors group relative cursor-pointer" onClick={() => setLocation(`/matters/${matter.id}`)}>
                    <td className="px-6 py-4">
                      <div>
                        <Link href={`/matters/${matter.id}`} className="font-semibold text-foreground hover:text-primary transition-colors block mb-1">
                          {matter.title}
                        </Link>
                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                          {matter.clientName}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant="outline" className={`flex w-max items-center gap-1.5 px-2.5 py-1 ${getStageColor(matter.stage)} font-medium`}>
                        {getStageIcon(matter.stage)}
                        <span className="uppercase text-[10px] tracking-wider">{matter.stage.replace(/_/g, ' ')}</span>
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1.5">
                        <div className="flex gap-2">
                          <Badge variant="secondary" className="text-[10px] uppercase font-semibold bg-slate-100">{matter.matterType.replace('_', ' ')}</Badge>
                          {matter.priority === 'urgent' && <Badge variant="destructive" className="text-[10px] uppercase">Urgent</Badge>}
                          {matter.priority === 'high' && <Badge variant="outline" className="text-[10px] uppercase text-orange-600 border-orange-200 bg-orange-50">High</Badge>}
                        </div>
                        <div className="text-xs text-muted-foreground flex items-center gap-2">
                          <span className="capitalize">{matter.mineralType?.replace('_', ' ')}</span>
                          <span className="text-slate-300">•</span>
                          <span className="truncate max-w-[120px]" title={matter.licenseType?.replace(/_/g, ' ')}>
                            {matter.licenseType?.replace(/_/g, ' ')}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-foreground">
                        {matter.leadAttorneyName || <span className="text-muted-foreground italic">Unassigned</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-xs">
                          {matter.openedAt ? format(new Date(matter.openedAt), 'MMM d, yyyy') : '-'}
                        </span>
                        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-primary transition-colors" />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
