"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Clock, Save, Search, Trash2, ChevronDown, ChevronUp, FolderKanban, Eye, Pencil, BarChart2, User, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PremiumCard } from "@/components/admin/premium-card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import CreateDailyJobDialog from "./create-daily-job-dialog";
import CreateWeeklyTaskDialog from "./create-weekly-task-dialog";
import EditJobCardDialog from "./edit-job-card-dialog";
import ViewJobCardDialog from "./view-job-card-dialog";
import BatchCompleteDialog from "./batch-complete-dialog";
import { updateMesJobCardField, deleteMesJobCard, deleteMesWeeklyTask, markMesWeeklyTaskComplete, getWeeklyJobCards, completeMesJobCard } from "@/app/actions/mes";
import { format } from "date-fns";
import { CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import MesReportClient from "@/components/admin/reports/mes-report-client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function MesScheduleClient({ projects, sections, employees, machines, users, currentDate, weekNum, currentUserRole, employeesOnLeave = [], allApprovedLeaves = [], allApprovedMaintenances = [] }: any) {
    const [selectedDailyProject, setSelectedDailyProject] = useState<string | null>(null);
    const [selectedWeeklyProject, setSelectedWeeklyProject] = useState<string | null>(null);
    const [viewJobDetails, setViewJobDetails] = useState<any>(null);
    const router = useRouter();

    // Auto-refresh the page to fetch Kiosk updates (e.g., job completion, time logs)
    useEffect(() => {
        const interval = setInterval(() => {
            router.refresh();
        }, 60000); // 60 seconds polling

        return () => clearInterval(interval);
    }, [router]);

    // Batch Complete State
    const [batchCompleteJobs, setBatchCompleteJobs] = useState<any[]>([]);
    const [batchCompleteSection, setBatchCompleteSection] = useState<string>("");

    // Report Dialog State
    const [reportDialog, setReportDialog] = useState<'daily' | 'weekly' | null>(null);
    const [weeklyReportData, setWeeklyReportData] = useState<any[]>([]);
    const [isFetchingWeeklyData, setIsFetchingWeeklyData] = useState(false);

    const openWeeklyReport = async () => {
        setIsFetchingWeeklyData(true);
        setReportDialog('weekly');
        try {
            const data = await getWeeklyJobCards(currentDate);
            setWeeklyReportData(data);
        } catch (error) {
            console.error(error);
            alert("Failed to load weekly report data.");
        } finally {
            setIsFetchingWeeklyData(false);
        }
    };

    const handleJobCardUpdate = async (id: string, field: string, value: any) => {
        try {
            await updateMesJobCardField(id, field, value);
        } catch (e) {
            console.error(e);
            alert("Failed to update job card");
        }
    };

    const [expandedProjects, setExpandedProjects] = useState<string[]>([]);
    const [expandedJobCards, setExpandedJobCards] = useState<Record<string, boolean>>({});
    const [searchQuery, setSearchQuery] = useState("");
    const [editJobDetails, setEditJobDetails] = useState<any>(null);
    const [pendingTimeUpdates, setPendingTimeUpdates] = useState<Record<string, { startTime?: string | null; endTime?: string | null }>>({});

    const handleTimeChange = (jobId: string, field: 'startTime' | 'endTime', value: string | null) => {
        setPendingTimeUpdates(prev => ({
            ...prev,
            [jobId]: {
                ...(prev[jobId] || {}),
                [field]: value
            }
        }));
    };

    const savePendingTimes = async (job: any) => {
        const updates = pendingTimeUpdates[job.id];
        if (!updates) return;

        try {
            if (updates.startTime !== undefined) {
                await handleJobCardUpdate(job.id, 'startTime', updates.startTime);
            }
            if (updates.endTime !== undefined) {
                await handleJobCardUpdate(job.id, 'endTime', updates.endTime);
            }
            // Clear pending state for this job
            setPendingTimeUpdates(prev => {
                const next = { ...prev };
                delete next[job.id];
                return next;
            });
        } catch (e) {
            console.error(e);
            alert("Failed to save times.");
        }
    };

    const toggleProject = (projectId: string) => {
        setExpandedProjects(prev =>
            prev.includes(projectId) ? prev.filter(p => p !== projectId) : [...prev, projectId]
        );
    };

    const toggleJobCard = (jobId: string) => {
        setExpandedJobCards(prev => ({
            ...prev,
            [jobId]: !prev[jobId]
        }));
    };

    const filteredProjects = projects.filter((project: any) =>
        project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (project.projectNumber && project.projectNumber.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    return (
        <div className="space-y-6 pb-12">
            {/* SEARCH BAR */}
            <div className="relative w-full max-w-md group">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Input
                    type="text"
                    placeholder="Search projects by name or PO number..."
                    className="pl-10 h-11 bg-card/40 backdrop-blur-md border-black/5 dark:border-white/5 shadow-inner focus-visible:ring-primary/30 rounded-2xl w-full transition-all duration-300"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>

            {filteredProjects.map((project: any) => {
                const isExpanded = expandedProjects.includes(project.id);

                return (
                    <div key={project.id} className="space-y-4">
                        <PremiumCard className={`w-full shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.12)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.1)] transition-all duration-500 overflow-hidden bg-card/60 backdrop-blur-xl border ${isExpanded ? 'border-primary/30 shadow-xl shadow-primary/5 ring-1 ring-primary/20 scale-[1.002]' : 'border-black/5 dark:border-white/5 hover:border-primary/20 hover:shadow-lg hover:scale-[1.002]'}`}>
                            {/* CARD HEADER (Clickable to Expand) */}
                            <div
                                className="p-5 sm:p-6 cursor-pointer flex items-center justify-between bg-transparent hover:bg-primary/5 transition-colors relative"
                                onClick={() => toggleProject(project.id)}
                            >
                                <div className="absolute inset-0 bg-gradient-to-r from-primary/0 via-primary/0 to-primary/0 hover:from-primary/5 hover:to-transparent transition-colors duration-500 pointer-events-none"></div>
                                <div className="flex items-center gap-4 sm:gap-5 relative z-10 w-full">
                                    <div className={`p-3.5 rounded-2xl transition-all duration-500 ${isExpanded ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30 scale-110' : 'bg-background/50 text-muted-foreground border border-black/5 dark:border-white/5 shadow-sm'}`}>
                                        <FolderKanban className="w-6 h-6" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 className="font-black text-xl sm:text-2xl tracking-tight text-foreground truncate">{project.name}</h3>
                                        <div className="flex flex-wrap items-center gap-2 mt-1.5">
                                            {project.projectNumber ? (
                                                <Badge variant="outline" className="text-[10px] uppercase tracking-widest font-bold bg-primary/10 text-primary border-none shadow-sm">PO: {project.projectNumber}</Badge>
                                            ) : (
                                                <span className="text-[10px] uppercase tracking-widest text-muted-foreground/70 font-bold bg-muted/50 px-2 py-0.5 rounded-full">No Project Number</span>
                                            )}
                                            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground bg-background/50 px-2 py-0.5 rounded-md border border-black/5 dark:border-white/5">
                                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.6)]"></span> {project.jobCards?.length || 0} Daily Jobs
                                            </div>
                                            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground bg-background/50 px-2 py-0.5 rounded-md border border-black/5 dark:border-white/5">
                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]"></span> {project.weeklyPlans?.[0]?.tasks?.length || 0} Weekly Tasks
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <Button variant="ghost" size="icon" className={`rounded-full shrink-0 transition-all duration-500 relative z-10 h-10 w-10 ${isExpanded ? 'bg-primary/10 text-primary rotate-180 scale-110' : 'text-muted-foreground hover:bg-background/80 hover:text-foreground'}`}>
                                    <ChevronDown className="w-5 h-5" />
                                </Button>
                            </div>

                            {/* EXPANDABLE CONTENT */}
                            {isExpanded && (
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-6 pt-5 mt-0 border-t border-black/5 dark:border-white/5 bg-background/20 backdrop-blur-sm animate-in slide-in-from-top-4 duration-500">
                                    {/* LEFT COLUMN: DAILY SCHEDULE */}
                                    <div className="space-y-4 border border-black/5 dark:border-white/5 bg-card/40 backdrop-blur-md rounded-3xl p-5 shadow-inner relative overflow-hidden">
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-[50px] pointer-events-none -z-10"></div>
                                        <div className="flex items-center justify-between border-b border-border/50 pb-4 relative z-10">
                                            <div>
                                                <h3 className="font-black text-lg tracking-tight text-foreground">Daily Schedule</h3>
                                                <p className="text-xs font-medium text-muted-foreground mt-0.5">{format(new Date(currentDate), "EEEE, MMM d, yyyy")}</p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Button size="sm" variant="outline" onClick={() => setReportDialog('daily')} className="h-9 gap-1.5 text-xs font-semibold text-muted-foreground bg-background/50 hover:bg-background border-black/5 dark:border-white/5 hidden sm:flex transition-all">
                                                    <BarChart2 className="w-3.5 h-3.5" /> View Daily Report
                                                </Button>
                                                <Button size="sm" onClick={() => setSelectedDailyProject(project.id)} className="bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 text-white dark:hover:bg-indigo-600 shadow-lg shadow-indigo-500/20 transition-all transform hover:scale-105 gap-1.5 h-9 font-bold px-4 rounded-xl">
                                                    <Plus className="w-3.5 h-3.5" /> Create Daily Task
                                                </Button>
                                            </div>
                                        </div>

                                        <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                            {project.jobCards?.length > 0 ? (
                                                (Object.entries(
                                                    project.jobCards.reduce((acc: any, job: any) => {
                                                        const sectionName = job.section?.name || "No Section";
                                                        if (!acc[sectionName]) acc[sectionName] = [];
                                                        acc[sectionName].push(job);
                                                        return acc;
                                                    }, {} as Record<string, any[]>)
                                                ) as [string, any[]][]).map(([sectionName, jobs]) => (
                                                    <div key={sectionName} className="space-y-3 mb-6 last:mb-0">
                                                        <h4 className="font-black text-sm text-foreground uppercase tracking-[0.15em] sticky top-0 bg-gradient-to-r from-muted/80 via-background/80 to-transparent backdrop-blur-xl py-2 px-4 rounded-xl border border-border/50 shadow-sm z-10 flex items-center justify-between overflow-hidden">
                                                            <span className="relative z-10">{sectionName}</span>
                                                            <div className="flex items-center gap-2 relative z-10">
                                                                {jobs.some((job: any) => job.status !== 'COMPLETED') && (
                                                                    <Button
                                                                        size="sm"
                                                                        variant="ghost"
                                                                        className="h-5 px-1.5 text-[10px] bg-indigo-50 hover:bg-indigo-100 text-indigo-700 hover:text-indigo-800"
                                                                        onClick={() => {
                                                                            setBatchCompleteJobs(jobs.filter((j: any) => j.status !== 'COMPLETED'));
                                                                            setBatchCompleteSection(sectionName);
                                                                        }}
                                                                    >
                                                                        Batch Complete
                                                                    </Button>
                                                                )}
                                                                <Badge variant="secondary" className="text-[10px]">{jobs.length} Job{jobs.length !== 1 ? 's' : ''}</Badge>
                                                            </div>
                                                        </h4>
                                                        {jobs.map((job: any) => {
                                                            const isJobExpanded = !!expandedJobCards[job.id];
                                                            return (
                                                                <div key={job.id} className={cn("border bg-card/50 backdrop-blur-sm rounded-2xl shadow-sm relative group transition-all duration-300 overflow-hidden hover:shadow-md", job.status === 'COMPLETED' ? "border-emerald-500/30 bg-emerald-500/5 grayscale-[0.3]" : "border-black/5 dark:border-white/5 hover:border-primary/30 hover:bg-card/80")}>

                                                                    {/* Clickable Header for Expand/Collapse */}
                                                                    <div
                                                                        className="p-4 cursor-pointer hover:bg-primary/5 transition-colors flex justify-between items-start pr-8"
                                                                        onClick={() => toggleJobCard(job.id)}
                                                                    >
                                                                        <div className="space-y-1.5 w-full">
                                                                            {/* Phase Badge */}
                                                                            {job.weeklyPlan && (
                                                                                <Badge variant="outline" className="text-[9px] font-bold uppercase tracking-widest bg-background/50 text-muted-foreground mb-1 border-black/5 dark:border-white/5">
                                                                                    Phase {job.weeklyPlan.weekNumber}
                                                                                </Badge>
                                                                            )}

                                                                            {/* Assignee & Incharge display */}
                                                                            <div className="flex flex-col gap-1.5 items-start">
                                                                                {job.assignedTo && (
                                                                                    <Badge variant="outline" className="text-[9px] bg-indigo-50/50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-200/50 dark:border-indigo-500/30 font-bold tracking-wide px-2 py-0.5 flex items-center gap-1 backdrop-blur-sm shadow-sm">
                                                                                        Incharge: {job.assignedTo}
                                                                                    </Badge>
                                                                                )}
                                                                                {(job.employee?.name || job.machine?.name) && (
                                                                                        <div className="text-[11px] font-bold text-white bg-indigo-500/90 backdrop-blur-md pl-2 pr-2.5 py-0.5 rounded-lg flex items-center gap-1.5 w-fit shadow-md shadow-indigo-500/20 border border-indigo-400/30">
                                                                                            <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse shadow-[0_0_8px_rgba(255,255,255,0.8)]"></div>
                                                                                            {job.employee?.name || job.machine?.name}
                                                                                            {job.employee?.subSection?.name ? ` ↳ ${job.employee.subSection.name}` : job.machine?.subSection?.name ? ` ↳ ${job.machine.subSection.name}` : ''}
                                                                                        </div>
                                                                                )}
                                                                            </div>

                                                                            <div className="flex items-center gap-3 pt-1 w-full justify-between pr-2">
                                                                                <p className={cn("font-black text-sm leading-tight tracking-tight", job.status === 'COMPLETED' ? "text-emerald-700 dark:text-emerald-400 line-through opacity-80" : "text-foreground group-hover:text-primary transition-colors")}>{job.description}</p>
                                                                                <div className="flex z-10 relative items-center bg-background/50 backdrop-blur-md rounded-lg overflow-hidden border border-black/5 dark:border-white/5 shadow-sm opacity-50 group-hover:opacity-100 transition-opacity">
                                                                                    <button
                                                                                        onClick={(e) => { e.stopPropagation(); setViewJobDetails(job); }}
                                                                                        className="text-muted-foreground hover:text-indigo-600 hover:bg-indigo-50/50 dark:hover:bg-indigo-500/10 transition-colors p-2"
                                                                                        title="View Details"
                                                                                    >
                                                                                        <Eye className="w-3.5 h-3.5" />
                                                                                    </button>
                                                                                    <div className="w-px h-4 bg-white/10 dark:bg-white/5"></div>
                                                                                    <button
                                                                                        onClick={(e) => { e.stopPropagation(); setEditJobDetails(job); }}
                                                                                        className="text-muted-foreground hover:text-amber-600 hover:bg-amber-50/50 dark:hover:bg-amber-500/10 transition-colors p-2"
                                                                                        title="Edit Job"
                                                                                    >
                                                                                        <Pencil className="w-3.5 h-3.5" />
                                                                                    </button>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                        <div className="flex flex-col items-end gap-1.5">
                                                                            <Badge variant="outline" className="text-[9px] shrink-0 font-bold uppercase tracking-wider bg-background/30 text-muted-foreground border-black/5 dark:border-white/5">{job.itemCode || "N/A"}</Badge>
                                                                            {job.status === 'COMPLETED' && (
                                                                                <Badge className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-none shadow-none text-[9px] flex gap-1.5 items-center px-2 py-0.5 font-bold uppercase tracking-widest"><CheckCircle className="w-3.5 h-3.5" /> Done</Badge>
                                                                            )}

                                                                            {/* Chevron Icon for Expansion */}
                                                                            <div className="mt-2 text-muted-foreground/40 transition-transform group-hover:text-muted-foreground">
                                                                                {isJobExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                                                            </div>
                                                                        </div>
                                                                    </div>

                                                                    {/* Expandable Inputs Section */}
                                                                    {isJobExpanded && (
                                                                        <div className="p-3 pt-0 border-t border-border/50 bg-muted/5 space-y-3 animate-in fade-in zoom-in-95 duration-200">
                                                                            <div className="grid grid-cols-[1fr_1fr_auto] gap-2 text-xs mt-3 items-end">
                                                                                <div className="space-y-1">
                                                                                    <label className="text-[10px] uppercase font-bold text-muted-foreground block">Start Time</label>
                                                                                    <Input
                                                                                        type="datetime-local"
                                                                                        className="h-7 text-xs flex-1"
                                                                                        value={pendingTimeUpdates[job.id]?.startTime !== undefined 
                                                                                            ? (pendingTimeUpdates[job.id]?.startTime ? new Date(new Date(pendingTimeUpdates[job.id].startTime as string).getTime() - new Date(pendingTimeUpdates[job.id].startTime as string).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '') 
                                                                                            : (job.startTime ? new Date(new Date(job.startTime).getTime() - new Date(job.startTime).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '')}
                                                                                        onChange={(e) => handleTimeChange(job.id, 'startTime', e.target.value ? new Date(e.target.value).toISOString() : null)}
                                                                                        disabled={job.status === 'COMPLETED' && currentUserRole !== 'ADMIN'}
                                                                                    />
                                                                                </div>
                                                                                <div className="space-y-1">
                                                                                    <label className="text-[10px] uppercase font-bold text-muted-foreground block">End Time</label>
                                                                                    <Input
                                                                                        type="datetime-local"
                                                                                        className="h-7 text-xs flex-1"
                                                                                        value={pendingTimeUpdates[job.id]?.endTime !== undefined 
                                                                                            ? (pendingTimeUpdates[job.id]?.endTime ? new Date(new Date(pendingTimeUpdates[job.id].endTime as string).getTime() - new Date(pendingTimeUpdates[job.id].endTime as string).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '') 
                                                                                            : (job.endTime ? new Date(new Date(job.endTime).getTime() - new Date(job.endTime).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '')}
                                                                                        onChange={(e) => handleTimeChange(job.id, 'endTime', e.target.value ? new Date(e.target.value).toISOString() : null)}
                                                                                        disabled={job.status === 'COMPLETED' && currentUserRole !== 'ADMIN'}
                                                                                    />
                                                                                </div>
                                                                                {pendingTimeUpdates[job.id] && (
                                                                                    <Button 
                                                                                        size="sm" 
                                                                                        onClick={() => savePendingTimes(job)} 
                                                                                        className="h-7 px-3 bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
                                                                                    >
                                                                                        <Save className="w-3.5 h-3.5 mr-1" /> Save
                                                                                    </Button>
                                                                                )}
                                                                            </div>

                                                                            <div className="grid grid-cols-2 gap-2 text-xs items-center">
                                                                                <div className="flex flex-col gap-1">
                                                                                    <span className="text-[10px] uppercase font-bold text-muted-foreground">Actual Hrs</span>
                                                                                    <Badge variant="outline" className={cn("w-max px-2 py-0.5 font-medium text-foreground", job.status === 'COMPLETED' ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "border-border")}>{job.actualHrs ? Number(job.actualHrs).toFixed(1) : '0'} Hrs</Badge>
                                                                                </div>
                                                                                <div className="flex flex-col gap-1">
                                                                                    <span className="text-[10px] uppercase font-bold text-muted-foreground">Actual Qty ({job.unit})</span>
                                                                                    <Input type="number" defaultValue={job.actualQty} onBlur={(e) => handleJobCardUpdate(job.id, 'actualQty', parseInt(e.target.value))} className="h-7 text-xs w-full" disabled={job.status === 'COMPLETED'} />
                                                                                </div>
                                                                            </div>
                                                                            <div className="pt-2 border-t border-border/50 flex gap-2 items-center">
                                                                                <Input placeholder="Add remarks or update status..." defaultValue={job.remarks || ''} onBlur={(e) => handleJobCardUpdate(job.id, 'remarks', e.target.value)} className="h-7 text-xs bg-muted/30 border-none shadow-inner flex-1" disabled={job.status === 'COMPLETED'} />
                                                                                {job.status !== 'COMPLETED' && (
                                                                                    <Button size="sm" onClick={() => completeMesJobCard(job.id)} className="h-7 text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white px-2 gap-1 rounded-sm shadow-sm transition-transform active:scale-95">
                                                                                        <CheckCircle className="w-3 h-3" /> Complete
                                                                                    </Button>
                                                                                )}
                                                                            </div>

                                                                            <button onClick={async () => {
                                                                                if (confirm("Delete job card?")) {
                                                                                    try {
                                                                                        await deleteMesJobCard(job.id);
                                                                                        // Optional: could manually filter out from UI but server action revalidates path
                                                                                    } catch (e) {
                                                                                        console.error(e);
                                                                                        alert("Failed to delete job card. It may be linked to other records.");
                                                                                    }
                                                                                }
                                                                            }} className="absolute top-2 flex items-center justify-center right-2 p-1.5 bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground rounded-md opacity-0 group-hover:opacity-100 transition-all">
                                                                                <Trash2 className="w-3 h-3" />
                                                                            </button>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="text-center py-6 text-xs text-muted-foreground bg-background rounded-lg border border-dashed border-border flex flex-col items-center justify-center space-y-2">
                                                    <Clock className="w-5 h-5 opacity-20" />
                                                    <span>No daily jobs scheduled.</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* RIGHT COLUMN: WEEKLY SCHEDULE */}
                                    <div className="space-y-4 border border-black/5 dark:border-white/5 bg-card/40 backdrop-blur-md rounded-3xl p-5 shadow-inner relative overflow-hidden">
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-[50px] pointer-events-none -z-10"></div>
                                        <div className="flex items-center justify-between border-b border-border/50 pb-4 relative z-10">
                                            <div>
                                                <h3 className="font-black text-lg tracking-tight text-foreground">Weekly / Phase Schedule</h3>
                                                <p className="text-xs font-medium text-muted-foreground mt-0.5">Custom project timelines</p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Button size="sm" variant="outline" onClick={openWeeklyReport} disabled={isFetchingWeeklyData} className="h-9 gap-1.5 text-xs font-semibold text-muted-foreground bg-background/50 hover:bg-background border-black/5 dark:border-white/5 hidden sm:flex transition-all">
                                                    <BarChart2 className="w-3.5 h-3.5" /> {isFetchingWeeklyData ? 'Loading...' : 'View Phase Report'}
                                                </Button>
                                                <Button size="sm" onClick={() => setSelectedWeeklyProject(project.id)} className="bg-emerald-600 dark:bg-emerald-500 hover:bg-emerald-700 text-white dark:hover:bg-emerald-600 shadow-lg shadow-emerald-500/20 transition-all transform hover:scale-105 gap-1.5 h-9 font-bold px-4 rounded-xl">
                                                    <Plus className="w-3.5 h-3.5" /> Create Weekly Schedule
                                                </Button>
                                            </div>
                                        </div>

                                        <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar pb-2">
                                            {project.weeklyPlans?.length > 0 ? project.weeklyPlans.map((plan: any) => (
                                                <div key={plan.id} className="space-y-2">
                                                    <div className="sticky top-0 bg-muted/95 backdrop-blur z-10 py-1.5 px-3 rounded-md border border-border/50 flex justify-between items-center shadow-sm">
                                                        <span className="text-xs font-bold text-foreground">Week / Phase {plan.weekNumber}</span>
                                                        <Badge variant="secondary" className="text-[10px] bg-background/50">{plan.tasks?.length || 0} Tasks</Badge>
                                                    </div>

                                                    {plan.tasks?.length > 0 ? plan.tasks.map((task: any) => {
                                                        const jobCards = task.jobCards || [];
                                                        const totalJobs = jobCards.length;
                                                        const completedJobs = jobCards.filter((jc: any) => jc.status === "COMPLETED").length;
                                                        const ongoingJobs = jobCards.filter((jc: any) => jc.status === "IN_PROGRESS").length;

                                                        let computedStatus = task.status;
                                                        let statusColor = "bg-muted text-muted-foreground";

                                                        if (task.status === "COMPLETED") {
                                                            computedStatus = "Completed";
                                                            statusColor = "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800 border-emerald-200";
                                                        } else if (totalJobs > 0) {
                                                            if (completedJobs === totalJobs) {
                                                                computedStatus = "Completed";
                                                                statusColor = "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800 border-emerald-200";
                                                            } else if (completedJobs > 0 || ongoingJobs > 0) {
                                                                computedStatus = "Ongoing";
                                                                statusColor = "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800 border-blue-200";
                                                            } else {
                                                                computedStatus = "Not Started";
                                                                statusColor = "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800 border-amber-200";
                                                            }
                                                        } else {
                                                            if (task.status === "PENDING") {
                                                                computedStatus = "Not Started";
                                                                statusColor = "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800 border-amber-200";
                                                            } else if (task.status === "IN_PROGRESS") {
                                                                computedStatus = "Ongoing";
                                                                statusColor = "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800 border-blue-200";
                                                            }
                                                        }

                                                        const progressPercentage = totalJobs > 0 ? Math.round((completedJobs / totalJobs) * 100) : 0;

                                                        return (
                                                            <div key={task.id} className="p-4 border border-black/5 dark:border-white/5 bg-card/60 backdrop-blur-md rounded-2xl shadow-sm hover:shadow-md hover:border-primary/20 transition-all duration-300 space-y-3 relative group ml-2 mb-3">
                                                                <div className="flex justify-between items-start pr-6 w-full">
                                                                    <div className="flex flex-col gap-1 w-full max-w-[80%]">
                                                                        <p className="font-black text-sm leading-tight tracking-tight text-foreground group-hover:text-primary transition-colors">{task.description}</p>
                                                                        {task.section && <span className="text-[9px] uppercase font-bold text-muted-foreground/70 tracking-widest">{task.section.name}{task.subSection?.name ? ` / ${task.subSection.name}` : ''}</span>}
                                                                    </div>
                                                                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                                                                        <Badge variant="outline" className={cn("text-[9px] px-2 py-0.5 font-bold uppercase tracking-wider shadow-sm", statusColor)}>{computedStatus}</Badge>
                                                                        {computedStatus !== "Completed" && (
                                                                            <button
                                                                                onClick={async () => {
                                                                                    if (confirm("Mark this weekly task as Completed?")) {
                                                                                        try { await markMesWeeklyTaskComplete(task.id); }
                                                                                        catch (e) { alert("Failed to mark complete."); }
                                                                                    }
                                                                                }}
                                                                                className="text-[9px] font-bold text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1.5 transition-colors uppercase tracking-widest"
                                                                            >
                                                                                <CheckCircle className="w-3 h-3" /> Mark Complete
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                {totalJobs > 0 && (
                                                                    <div className="space-y-1.5 bg-background/30 p-2.5 rounded-xl border border-black/5 dark:border-white/5">
                                                                        <div className="flex justify-between text-[11px] font-black tracking-widest text-muted-foreground uppercase">
                                                                            <span>{completedJobs} / {totalJobs} Jobs</span>
                                                                            <span className={cn(progressPercentage === 100 && "text-emerald-600 dark:text-emerald-400")}>{progressPercentage}%</span>
                                                                        </div>
                                                                        <div className="w-full h-2.5 bg-black/5 dark:bg-white/5 rounded-full overflow-hidden shadow-inner">
                                                                            <div
                                                                                className={cn("h-full rounded-full transition-all duration-500", progressPercentage === 100 ? "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" : "bg-primary shadow-[0_0_10px_rgba(99,102,241,0.5)]")}
                                                                                style={{ width: `${progressPercentage}%` }}
                                                                            />
                                                                        </div>
                                                                    </div>
                                                                )}

                                                                <div className="text-xs font-semibold text-muted-foreground flex items-center justify-between pb-1 border-b border-border/40">
                                                                    <span className="flex items-center gap-1.5"><User className="w-3.5 h-3.5 text-primary/60" /> Assignee: <span className="text-foreground">{task.assignedTo || "None"}</span></span>
                                                                </div>
                                                                <div className="text-[9px] text-muted-foreground flex gap-4 uppercase font-bold tracking-widest pt-1">
                                                                    <span className="bg-muted/30 px-2 py-0.5 rounded flex items-center gap-1"><CalendarDays className="w-3 h-3" /> Starts: {task.startDate ? format(new Date(task.startDate), "MMM d") : "TBD"}</span>
                                                                    <span className="bg-muted/30 px-2 py-0.5 rounded flex items-center gap-1"><CalendarDays className="w-3 h-3" /> Ends: {task.endDate ? format(new Date(task.endDate), "MMM d") : "TBD"}</span>
                                                                </div>
                                                                <button onClick={async () => {
                                                                    if (confirm("Delete weekly task?")) {
                                                                        try {
                                                                            await deleteMesWeeklyTask(task.id);
                                                                        } catch (e) {
                                                                            console.error(e);
                                                                            alert("Failed to delete task.");
                                                                        }
                                                                    }
                                                                }} className="absolute flex top-2 right-2 p-1.5 bg-destructive/10 text-destructive justify-center items-center hover:bg-destructive hover:text-destructive-foreground rounded-lg opacity-0 group-hover:opacity-100 transition-all z-10 transform scale-90 hover:scale-100">
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                </button>
                                                            </div>
                                                        )
                                                    }) : (
                                                        <p className="text-xs text-muted-foreground italic pl-4 pb-2">No tasks in this phase.</p>
                                                    )}
                                                </div>
                                            )) : (
                                                <div className="text-center py-6 text-xs text-muted-foreground bg-background rounded-lg border border-dashed border-border flex flex-col items-center justify-center space-y-2 mt-2">
                                                    <Clock className="w-5 h-5 opacity-20" />
                                                    <span>No phases or tasks scheduled.</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </PremiumCard>
                        <CreateDailyJobDialog
                            open={selectedDailyProject === project.id}
                            onOpenChange={(v: boolean) => !v && setSelectedDailyProject(null)}
                            projectId={project.id}
                            sections={sections}
                            employees={employees}
                            machines={machines}
                            users={users}
                            weeklyPlans={project.weeklyPlans || []}
                            productionOrders={project.productionOrders || []}
                            currentDate={currentDate}
                            employeesOnLeave={employeesOnLeave}
                            allApprovedLeaves={allApprovedLeaves}
                            allApprovedMaintenances={allApprovedMaintenances}
                        />
                    </div>
                );
            })}

            <CreateWeeklyTaskDialog
                open={!!selectedWeeklyProject}
                onOpenChange={(open: boolean) => !open && setSelectedWeeklyProject(null)}
                projectId={selectedWeeklyProject}
                weekNum={weekNum}
                sections={sections}
                users={users}
            />

            <EditJobCardDialog
                open={!!editJobDetails}
                onOpenChange={(open: boolean) => !open && setEditJobDetails(null)}
                job={editJobDetails}
                sections={sections}
                employees={employees}
                machines={machines}
                users={users}
                weeklyPlans={projects.find((p: any) => p.id === editJobDetails?.projectId)?.weeklyPlans || []}
                productionOrders={projects.find((p: any) => p.id === editJobDetails?.projectId)?.productionOrders || []}
            />

            <ViewJobCardDialog
                job={viewJobDetails}
                open={!!viewJobDetails}
                onOpenChange={(open: boolean) => !open && setViewJobDetails(null)}
            />

            {/* Daily Report Dialog */}
            <Dialog open={reportDialog === 'daily'} onOpenChange={(open) => !open && setReportDialog(null)}>
                <DialogContent className="max-w-[95vw] sm:max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Daily Schedule Report ({format(new Date(currentDate), "dd MMM yyyy")})</DialogTitle>
                    </DialogHeader>
                    <div className="mt-4">
                        <MesReportClient data={projects.flatMap((p: any) => (p.jobCards || []).map((jc: any) => ({ ...jc, project: { name: p.name } })))} />
                    </div>
                </DialogContent>
            </Dialog>

            {/* Weekly Report Dialog */}
            <Dialog open={reportDialog === 'weekly'} onOpenChange={(open) => !open && setReportDialog(null)}>
                <DialogContent className="max-w-[95vw] sm:max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Weekly Phase Report (Week {weekNum})</DialogTitle>
                    </DialogHeader>
                    <div className="mt-4">
                        {isFetchingWeeklyData ? (
                            <div className="flex h-40 items-center justify-center text-muted-foreground animate-pulse">Loading data...</div>
                        ) : (
                            <MesReportClient data={weeklyReportData} />
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            <BatchCompleteDialog
                open={batchCompleteJobs.length > 0}
                onOpenChange={(open: boolean) => !open && setBatchCompleteJobs([])}
                jobs={batchCompleteJobs}
                sectionName={batchCompleteSection}
                onSuccess={() => setBatchCompleteJobs([])}
            />

        </div >
    );
}
