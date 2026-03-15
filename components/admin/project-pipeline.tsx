"use client";

import { useState, useEffect } from "react";
import {
    createJobCard,
    toggleProjectStatus,
    getProjectPipeline,
    adminSubmitWorkLog,
    toggleJobStatus,
    markSectionComplete
} from "@/app/actions";
import { deleteProject } from "@/app/actions/projects";
import { Badge } from "@/components/ui/badge";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogDescription
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select";
import { CheckCircle2, Clock, Plus, Loader2, User, CalendarDays, Eye, Search, CheckCheck, X, Trash2 } from "lucide-react";
import { MultiSelect } from "@/components/ui/multi-select";
import { createMesDailyJob } from "@/app/actions/mes";
import { format, addWeeks, subWeeks, startOfWeek, endOfWeek } from "date-fns";
import { useRouter } from "next/navigation";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ProjectDetailsDialog } from "@/components/admin/projects/project-details-dialog";



// --- TYPES ---

interface StageData {
    status: "PENDING" | "IN_PROGRESS" | "COMPLETED";
    employees: string[]; // Deprecated, use workers
    workers: { name: string, hours: number }[];
    totalHours: number;
    dates?: string[];
    jobCardCount: number;
    jobs?: any[];
}

interface ProjectData {
    id: string;
    projectNumber?: string | null;
    name: string;
    client: string | null;
    amount?: number | null;
    startingDate?: Date | null;
    deadline: Date | null;
    location?: string | null;
    status: string;
    blankBoqUrl?: string | null;
    idDrawingUrl?: string | null;
    otherAttachmentUrl?: string | null;
    materialsDetailsUrl?: string | null;
    labourDetailsUrl?: string | null;
    productionOrdersUrl?: string | null;
    stages: Record<string, StageData>;
}

interface GanttProject {
    id: string;
    name: string;
    timeline: Record<string, string[]>;
}

// --- COMPONENT ---

const ProjectPipeline = ({ sections, employees, machines = [], users = [], productionOrders = [], weeklyPlans = [] }: { sections: any[], employees: any[], machines?: any[], users?: any[], productionOrders?: any[], weeklyPlans?: any[] }) => {
    const [pipelineData, setPipelineData] = useState<ProjectData[]>([]);
    const [loading, setLoading] = useState(true);

    // Detail Modal State
    const [selectedStage, setSelectedStage] = useState<{
        sectionName: string;
        sectionIds: string;
        projectName: string;
        projectId: string;
        jobs: any[];
    } | null>(null);

    const [selectedProject, setSelectedProject] = useState<ProjectData | null>(null);

    // Filter & Sort State
    const [searchQuery, setSearchQuery] = useState("");
    const [sortBy, setSortBy] = useState("latest"); // 'latest', 'due-asc', 'due-desc'

    // Delete Modal State
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [projectToDelete, setProjectToDelete] = useState<{ id: string, name: string } | null>(null);
    const [deleteConfirmationText, setDeleteConfirmationText] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);

    // Manual Log State
    const [isLogModalOpen, setIsLogModalOpen] = useState(false);
    const [logForm, setLogForm] = useState({
        jobCardId: "",
        employeeId: "",
        date: "",
        hoursSpent: "",
        outputQty: "0",
        completed: false
    });
    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [taskForm, setTaskForm] = useState({
        projectId: "",
        sectionId: "",
        employeeId: "", // Optional
        machineId: "", // Optional
        description: "",
        extraDetails: "",
        targetDate: format(new Date(), 'yyyy-MM-dd'),
        targetQty: "1",
        unit: "pcs",
        budgetedLabourHrs: "0",
        targetHours: "8"
    });
    const [selectedWeeklyTaskId, setSelectedWeeklyTaskId] = useState<string>("none");
    const [selectedItemCode, setSelectedItemCode] = useState<string>("");
    const [materialsList, setMaterialsList] = useState<string[]>([""]);
    const [selectedUsers, setSelectedUsers] = useState<string[]>([]);

    // Derived state for Add Job form
    const filteredProductionOrderItems = (productionOrders || [])
        .filter((po: any) => !taskForm.projectId || po.projectId === taskForm.projectId)
        .flatMap((po: any) => po.items || []);

    const allTasks = (weeklyPlans || []).flatMap((p: any) => p.tasks || []);
    const selectedTask = allTasks.find((t: any) => t.id === selectedWeeklyTaskId);
    const taskAssignees = selectedTask?.assignedTo ? selectedTask.assignedTo.split(",").map((s: string) => s.trim()) : [];

    const availableAdminUsers = selectedWeeklyTaskId !== "none" && taskAssignees.length > 0
        ? (users || []).filter((u: any) => taskAssignees.includes(u.name) || taskAssignees.includes(u.username))
        : (users || []);

    const addMaterialRow = () => setMaterialsList([...materialsList, ""]);
    const updateMaterialRow = (index: number, val: string) => {
        const newArr = [...materialsList];
        newArr[index] = val;
        setMaterialsList(newArr);
    };
    const removeMaterialRow = (index: number) => {
        setMaterialsList(materialsList.filter((_, i) => i !== index));
    };

    const router = useRouter();

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const data = await getProjectPipeline();
            setPipelineData(data);
        } catch (error) {
            console.error("Failed to fetch data", error);
        } finally {
            setLoading(false);
        }
    };

    // --- Actions ---

    // ... (keep handleAddTask, submitTask, handleProjectCompletion)

    const handleAddTask = (projectId: string, sectionId?: string) => {
        setTaskForm({
            projectId,
            sectionId: sectionId || "",
            employeeId: "",
            machineId: "",
            description: "",
            extraDetails: "",
            targetDate: format(new Date(), 'yyyy-MM-dd'),
            targetQty: "1",
            unit: "pcs",
            budgetedLabourHrs: "0",
            targetHours: "8"
        });
        setSelectedWeeklyTaskId("none");
        setSelectedItemCode("none");
        setMaterialsList([""]);

        // Auto-select section incharge
        const section = sections.find(s => s.id === sectionId);
        if (section && section.incharge) {
            const incharges = section.incharge.split(',').map((s: string) => s.trim()).filter(Boolean);
            setSelectedUsers(incharges);
        } else {
            setSelectedUsers([]);
        }

        setIsTaskModalOpen(true);
    };

    const submitTask = async (e?: React.FormEvent<HTMLFormElement>) => {
        if (e) e.preventDefault();

        if (!taskForm.projectId || !taskForm.sectionId || !taskForm.description || !taskForm.targetDate) {
            alert("Please fill in all required fields.");
            return;
        }

        const formData = new FormData();
        formData.append("projectId", taskForm.projectId);
        formData.append("sectionId", taskForm.sectionId);

        // Map common standard fields
        formData.append("description", taskForm.description);
        formData.append("day", taskForm.targetDate);
        formData.append("targetDate", taskForm.targetDate); // legacy just in case
        formData.append("targetQty", taskForm.targetQty);
        formData.append("unit", taskForm.unit);
        formData.append("budgetedLabourHrs", taskForm.budgetedLabourHrs);
        formData.append("targetHours", taskForm.targetHours);

        if (taskForm.extraDetails) formData.append("extraDetails", taskForm.extraDetails);
        if (selectedItemCode && selectedItemCode !== "none") formData.append("itemCode", selectedItemCode);
        if (selectedWeeklyTaskId !== "none") formData.append("weeklyTaskId", selectedWeeklyTaskId);

        if (selectedUsers.length > 0) {
            formData.append("assignedTo", selectedUsers.join(", "));
        }

        const validMaterials = materialsList.filter((m) => m.trim() !== "");
        if (validMaterials.length > 0) {
            formData.append("budgetedMaterialList", validMaterials.join(", "));
        }

        if (taskForm.employeeId && taskForm.employeeId !== "none") {
            formData.append("employeeIds", taskForm.employeeId);
            formData.append("employeeId", taskForm.employeeId);
        }

        if (taskForm.machineId && taskForm.machineId !== "none") {
            formData.append("machineIds", taskForm.machineId);
            formData.append("machineId", taskForm.machineId);
        }

        try {
            await createMesDailyJob(formData);

            setIsTaskModalOpen(false);
            fetchData(); // Refresh data
            router.refresh();
        } catch (e) {
            console.error(e);
            alert("Failed to create task");
        }
    };

    const handleProjectCompletion = async (projectId: string, currentStatus: string) => {
        const newStatus = currentStatus === "COMPLETED" ? "ACTIVE" : "COMPLETED";
        if (confirm(`Mark project as ${newStatus}?`)) {
            try {
                await toggleProjectStatus(projectId, newStatus);
                fetchData();
            } catch (e) {
                console.error(e);
                alert("Failed to update project status");
            }
        }
    };

    const handleDeleteProject = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!projectToDelete) return;

        if (deleteConfirmationText !== projectToDelete.name) {
            alert("Project name does not match. Please type the exact name to confirm deletion.");
            return;
        }

        setIsDeleting(true);
        try {
            await deleteProject(projectToDelete.id);
            setDeleteModalOpen(false);
            setProjectToDelete(null);
            setDeleteConfirmationText("");
            fetchData();
        } catch (e: any) {
            console.error(e);
            alert(e.message || "Failed to delete project. Ensure you have Admin permissions.");
        } finally {
            setIsDeleting(false);
        }
    };

    // --- Derived Data ---
    const filteredAndSortedData = pipelineData
        .filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.client?.toLowerCase().includes(searchQuery.toLowerCase()) || p.projectNumber?.toLowerCase().includes(searchQuery.toLowerCase()))
        .sort((a, b) => {
            // Always keep COMPLETED at the bottom
            if (a.status === "COMPLETED" && b.status !== "COMPLETED") return 1;
            if (a.status !== "COMPLETED" && b.status === "COMPLETED") return -1;

            // Apply sorting for ACTIVE projects
            if (sortBy === "due-asc") {
                if (!a.deadline) return 1;
                if (!b.deadline) return -1;
                return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
            }
            if (sortBy === "due-desc") {
                if (!a.deadline) return 1;
                if (!b.deadline) return -1;
                return new Date(b.deadline).getTime() - new Date(a.deadline).getTime();
            }
            // 'latest' is the default from the backend
            return 0;
        });


    return (
        <div className="space-y-4 h-[calc(100vh-140px)] flex flex-col">

            {loading ? (
                <div className="flex justify-center items-center h-full">
                    <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
                </div>
            ) : (
                <div className="relative flex-1 overflow-hidden flex flex-col">
                    <div className="flex flex-col sm:flex-row gap-6 p-6 border-b border-black/5 dark:border-white/5 bg-background/20 backdrop-blur-md items-start sm:items-center justify-between relative z-10">
                        <div className="relative w-full sm:w-[320px] group">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                            <Input
                                placeholder="Search projects, clients..."
                                className="pl-10 bg-card/50 backdrop-blur-sm border-black/5 dark:border-white/5 shadow-inner focus-visible:ring-primary/30 w-full rounded-2xl h-11 transition-all duration-300"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <Select value={sortBy} onValueChange={setSortBy}>
                            <SelectTrigger className="w-[200px] bg-card/50 backdrop-blur-sm border-black/5 dark:border-white/5 shadow-inner rounded-2xl h-11">
                                <SelectValue placeholder="Sort by" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="latest">Latest Added</SelectItem>
                                <SelectItem value="due-asc">Due Date (Earliest)</SelectItem>
                                <SelectItem value="due-desc">Due Date (Latest)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <ScrollArea className="w-full flex-1 pb-4">
                        <div className="w-max min-w-full p-4">
                            <Table>
                                <TableHeader className="bg-background/40 backdrop-blur-md sticky top-0 z-20 border-b border-black/5 dark:border-white/5 shadow-[0_4px_20px_rgb(0,0,0,0.02)]">
                                    <TableRow className="hover:bg-transparent border-none">
                                        <TableHead className="w-[250px] font-bold text-foreground pl-6 h-14 border-r border-black/5 dark:border-white/5 tracking-wider">Project</TableHead>
                                        {/* Dynamic Stage Headers from Sections */}
                                        {sections.map(section => (
                                            <TableHead key={section.id} className="text-center font-bold text-muted-foreground min-w-[250px] md:min-w-[200px] h-14 border-r border-black/5 dark:border-white/5 px-4 tracking-wider">
                                                <div className="flex items-center justify-between group cursor-default">
                                                    <span className="text-foreground/80 group-hover:text-foreground transition-colors">{section.name}</span>
                                                    <Badge className="text-[10px] h-5 px-1.5 font-bold bg-primary/10 text-primary hover:bg-primary/20 transition-colors shadow-none border-none">
                                                        {section.machines?.length || 0} M
                                                    </Badge>
                                                </div>
                                            </TableHead>
                                        ))}
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredAndSortedData.map((project) => (
                                        <TableRow key={project.id} className={cn("group hover:bg-primary/5 transition-all duration-300 border-b border-black/5 dark:border-white/5 align-top", project.status === "COMPLETED" && "opacity-60 bg-muted/30 grayscale-[0.5]")}>
                                            {/* Project Info Column */}
                                            <TableCell className="font-medium p-6 border-r border-black/5 dark:border-white/5 bg-background/20 backdrop-blur-md sticky left-0 z-10 transition-colors">
                                                <div className="flex flex-col gap-3 items-start w-full">
                                                    <div className="flex items-start justify-between w-full gap-2">
                                                        <div className="flex flex-col gap-1 w-[calc(100%-60px)]">
                                                            {project.projectNumber && (
                                                                <span className="text-[10px] text-primary font-mono tracking-widest font-bold bg-primary/10 px-2 py-0.5 rounded-full w-fit mb-0.5">
                                                                    {project.projectNumber}
                                                                </span>
                                                            )}
                                                            <span className={cn("text-base font-black leading-tight tracking-tight mt-0.5 truncate w-full", project.status === "COMPLETED" ? "text-muted-foreground line-through" : "text-foreground group-hover:text-primary transition-colors")}>
                                                                {project.name}
                                                            </span>
                                                            {project.client && (
                                                                <span className="text-xs text-muted-foreground font-semibold flex items-center gap-1.5 mt-1 truncate w-full">
                                                                    <User className="w-3.5 h-3.5 text-primary/70" /> {project.client}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="flex gap-1">
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-7 w-7 rounded-full text-muted-foreground hover:text-primary hover:bg-primary/10"
                                                                onClick={() => setSelectedProject(project)}
                                                                title="View Project Details"
                                                            >
                                                                <Eye className="w-4 h-4" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className={cn("h-7 w-7 rounded-full", project.status === "COMPLETED" ? "text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-500/20" : "text-muted-foreground hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-500/20")}
                                                                onClick={() => handleProjectCompletion(project.id, project.status)}
                                                                title={project.status === "COMPLETED" ? "Mark as Active" : "Mark as Completed"}
                                                            >
                                                                <CheckCircle2 className="w-4 h-4" />
                                                            </Button>
                                                            {/* Assuming only admins see this page or component, we can show delete for all here. If strict role check is needed explicitly in UI, pass role as prop. backend is secured. */}
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-7 w-7 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                                                onClick={() => {
                                                                    setProjectToDelete({ id: project.id, name: project.name });
                                                                    setDeleteConfirmationText("");
                                                                    setDeleteModalOpen(true);
                                                                }}
                                                                title="Delete Project"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </Button>
                                                        </div>
                                                    </div>

                                                    {project.deadline && (
                                                        <div className={cn("text-xs px-2 py-1 rounded-md flex items-center gap-1.5 w-fit border",
                                                            project.status === "COMPLETED" ? "bg-muted text-muted-foreground border-transparent" :
                                                                new Date(project.deadline) < new Date() ? "bg-destructive/5 text-destructive border-destructive/20" : "bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-500/10 dark:border-emerald-500/20")}>
                                                            <CalendarDays className="w-3.5 h-3.5" />
                                                            <span className="font-medium whitespace-nowrap">Due: {format(new Date(project.deadline), "MMM d, yyyy")}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </TableCell>

                                            {/* Dynamic Stage Columns */}
                                            {sections.map(section => {
                                                const data = project.stages[section.name];
                                                // data structure: { status, workers: {name, hours}[], totalHours, jobCardCount }

                                                const isCompleted = data?.status === "COMPLETED";
                                                const hasData = data && data.jobCardCount > 0;

                                                return (
                                                    <TableCell
                                                        key={section.id}
                                                        className="p-3 border-r border-black/5 dark:border-white/5 min-w-[200px] align-top bg-transparent hover:bg-primary/5 cursor-pointer transition-all duration-300 relative group/cell"
                                                        onClick={() => {
                                                            setSelectedStage({
                                                                sectionName: section.name,
                                                                sectionIds: section.id, // passing ID to use in Add Task
                                                                projectName: project.name,
                                                                projectId: project.id,
                                                                jobs: data?.jobs || []
                                                            });
                                                        }}
                                                    >
                                                        <div className="absolute inset-0 bg-gradient-to-br from-primary/0 to-primary/0 group-hover/cell:from-primary/5 group-hover/cell:to-transparent transition-colors duration-500 pointer-events-none"></div>
                                                        <div className="flex flex-col gap-2 min-h-[90px] relative z-10 w-full">
                                                            {hasData ? (
                                                                <div className="flex flex-col gap-2 h-full w-full">
                                                                    {/* Status Badge */}
                                                                    <div className="flex justify-between items-center w-full">
                                                                        <Badge
                                                                            variant="outline"
                                                                            className={cn(
                                                                                "text-[9px] uppercase tracking-widest h-5 px-2 font-bold shadow-sm border-none transition-colors",
                                                                                isCompleted
                                                                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 group-hover/cell:bg-emerald-500/20"
                                                                                    : "bg-blue-500/10 text-blue-600 dark:text-blue-400 group-hover/cell:bg-blue-500/20"
                                                                            )}
                                                                        >
                                                                            {isCompleted ? "COMPLETED" : "IN PROGRESS"}
                                                                        </Badge>
                                                                        <span className="text-[10px] font-mono font-bold text-muted-foreground/50 group-hover/cell:text-primary transition-colors">
                                                                            {data.totalHours}h
                                                                        </span>
                                                                    </div>

                                                                    {/* Workers List */}
                                                                    <div className="flex flex-col gap-1.5 mt-1.5 bg-card/40 backdrop-blur-md p-2.5 rounded-xl border border-black/5 dark:border-white/5 shadow-sm group-hover/cell:border-primary/20 transition-colors w-full">
                                                                        <span className="text-[9px] font-black text-muted-foreground/70 uppercase tracking-widest mb-0.5">Workforce</span>
                                                                        {data.workers.length > 0 ? (
                                                                            data.workers.map((w: any, idx: number) => (
                                                                                <div key={idx} className="flex justify-between items-center text-xs w-full">
                                                                                    <span className="text-foreground font-medium truncate w-[60%]">{w.name}</span>
                                                                                    <div className="h-[1px] flex-1 bg-border/40 mx-2 border-dashed"></div>
                                                                                    <span className="text-muted-foreground font-mono font-bold text-[10px] bg-background/50 px-1.5 py-0.5 rounded-md">{w.hours}h</span>
                                                                                </div>
                                                                            ))
                                                                        ) : (
                                                                            <div className="text-[10px] text-muted-foreground italic text-center py-1">No logs yet</div>
                                                                        )}
                                                                    </div>

                                                                    <div className="mt-auto pt-2 flex items-center justify-between text-[10px] font-bold tracking-wide text-muted-foreground w-full">
                                                                        <span className="group-hover/cell:text-foreground transition-colors">{data.jobCardCount} Jobs</span>
                                                                        <div className="flex items-center gap-1">
                                                                            {!isCompleted && (
                                                                                <Button
                                                                                    variant="ghost"
                                                                                    size="icon"
                                                                                    className="h-6 w-6 rounded-full text-muted-foreground opacity-0 group-hover/cell:opacity-100 hover:text-emerald-500 hover:bg-emerald-500/10 transition-all transform scale-90 hover:scale-100"
                                                                                    onClick={async (e) => {
                                                                                        e.stopPropagation();
                                                                                        if (confirm(`Mark all tasks in ${section.name} as completed?`)) {
                                                                                            try {
                                                                                                await markSectionComplete(project.id, section.id);
                                                                                                fetchData();
                                                                                            } catch (err) {
                                                                                                console.error(err);
                                                                                                alert("Failed to mark section as completed.");
                                                                                            }
                                                                                        }
                                                                                    }}
                                                                                    title="Mark Section Complete"
                                                                                >
                                                                                    <CheckCheck className="w-3 h-3" />
                                                                                </Button>
                                                                            )}
                                                                            <Button
                                                                                variant="ghost"
                                                                                size="icon"
                                                                                className="h-6 w-6 rounded-full text-muted-foreground opacity-50 group-hover/cell:opacity-100 group-hover/cell:bg-primary/10 group-hover/cell:text-primary transition-all transform scale-90 hover:scale-100"
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    handleAddTask(project.id, section.id);
                                                                                }}
                                                                                title="Add Task"
                                                                            >
                                                                                <Plus className="w-3 h-3" />
                                                                            </Button>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <div className="flex-1 w-full flex items-center justify-center min-h-[80px] border border-dashed border-black/5 dark:border-white/5 rounded-2xl group-hover/cell:border-primary/40 group-hover/cell:bg-primary/5 transition-all duration-300 opacity-40 hover:opacity-100 backdrop-blur-sm">
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="icon"
                                                                        className="h-10 w-10 rounded-full text-muted-foreground bg-background/50 hover:bg-primary hover:text-primary-foreground shadow-sm transform hover:scale-110 transition-all duration-300"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            handleAddTask(project.id, section.id);
                                                                        }}
                                                                    >
                                                                        <Plus className="w-5 h-5" />
                                                                    </Button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                );
                                            })}
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                        <ScrollBar orientation="horizontal" />
                    </ScrollArea>
                </div>
            )}

            <Dialog open={isTaskModalOpen} onOpenChange={setIsTaskModalOpen}>
                <DialogContent className="sm:max-w-[700px]">
                    <DialogHeader>
                        <DialogTitle>Add Job Card</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={submitTask} className="space-y-4 py-2 mt-2 max-h-[70vh] overflow-y-auto px-1">

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Date <span className="text-red-500">*</span></Label>
                                <Input type="date" value={taskForm.targetDate} onChange={(e) => setTaskForm({ ...taskForm, targetDate: e.target.value })} required />
                            </div>
                            <div className="space-y-2">
                                <Label>Link to Weekly Phase Task (Optional)</Label>
                                <Select
                                    value={selectedWeeklyTaskId}
                                    onValueChange={(val) => {
                                        setSelectedWeeklyTaskId(val);
                                        if (val !== "none") {
                                            const t = allTasks.find((x: any) => x.id === val);
                                            if (t) setTaskForm(prev => ({ ...prev, description: t.description }));
                                        }
                                    }}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Standalone Job (No Phase)" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">Standalone Job (No Phase)</SelectItem>
                                        {(weeklyPlans || [])
                                            .filter((plan: any) => plan.projectId === taskForm.projectId)
                                            .map((plan: any) => {
                                                const sectionTasks = plan.tasks?.filter((t: any) => !taskForm.sectionId || t.sectionId === taskForm.sectionId);
                                                if (!sectionTasks || sectionTasks.length === 0) return null;
                                                return (
                                                    <SelectGroup key={plan.id}>
                                                        <SelectLabel>Phase {plan.weekNumber}</SelectLabel>
                                                        {sectionTasks.map((t: any) => (
                                                            <SelectItem key={t.id} value={t.id}>{t.description}</SelectItem>
                                                        ))}
                                                    </SelectGroup>
                                                );
                                            })
                                        }
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Task Description / Title <span className="text-red-500">*</span></Label>
                            <Input value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} placeholder="e.g. Cut 5mm mirror boards" required />
                        </div>

                        <div className="space-y-2">
                            <Label>Extra Details / Instructions</Label>
                            <Input value={taskForm.extraDetails} onChange={(e) => setTaskForm({ ...taskForm, extraDetails: e.target.value })} placeholder="Add specific task requirements, links, or notes..." />
                        </div>

                        <div className="space-y-2">
                            <Label>Item Code</Label>
                            <Select
                                value={selectedItemCode}
                                onValueChange={(val) => {
                                    setSelectedItemCode(val);
                                    if (val !== "none") {
                                        const foundItem = filteredProductionOrderItems.find((i: any) => (i.itemCode || i.boqRef || "Unknown") === val);
                                        if (foundItem) {
                                            if (foundItem.unit) setTaskForm(prev => ({ ...prev, unit: foundItem.unit }));
                                        }
                                    }
                                }}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select Item Code..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">No Item Code</SelectItem>
                                    {filteredProductionOrderItems.map((item: any) => (
                                        <SelectItem key={`${item.itemCode}-${item.boqRef}`} value={item.itemCode || item.boqRef || "Unknown"}>
                                            {item.itemCode} {item.boqRef ? `(${item.boqRef})` : ""} - {item.itemDescription}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid grid-cols-2 gap-4 items-start">
                            <div className="space-y-2 p-3 bg-blue-50 border border-blue-100 rounded-md">
                                <Label className="text-blue-800">Assign Machine (Optional)</Label>
                                <Select value={taskForm.machineId || "none"} onValueChange={(v) => setTaskForm({ ...taskForm, machineId: v })}>
                                    <SelectTrigger className="bg-white border-blue-200">
                                        <SelectValue placeholder="Select Machine..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">Manual Task</SelectItem>
                                        {(machines || [])
                                            .filter((m: any) => m.sectionId === taskForm.sectionId)
                                            .map((m: any) => (
                                                <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                                            ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2 p-3 bg-amber-50 border border-amber-100 rounded-md">
                                <Label className="text-amber-800">
                                    {taskForm.machineId && taskForm.machineId !== "none" ? "Assign Operator" : "Assign Employee"} <span className="text-red-500">*</span>
                                </Label>
                                <Select value={taskForm.employeeId || "none"} onValueChange={(v) => setTaskForm({ ...taskForm, employeeId: v })}>
                                    <SelectTrigger className="bg-white border-amber-200">
                                        <SelectValue placeholder="Select Operator (Optional)" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">Unassigned</SelectItem>
                                        {employees
                                            .filter(e => e.sectionId === taskForm.sectionId && !['INCHARGE', 'FOREMAN'].includes((e.role || "").toUpperCase()))
                                            .map(e => (
                                                <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>
                                            ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Assign Admins (Multi-select)</Label>
                            <MultiSelect
                                options={(availableAdminUsers || []).map((u: any) => {
                                    const displayName = u.name || u.username || 'Unknown User';
                                    return { label: displayName, value: displayName };
                                })}
                                selected={selectedUsers}
                                onChange={setSelectedUsers}
                                placeholder="Select assigned admins..."
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Target Qty</Label>
                                <Input type="number" value={taskForm.targetQty} onChange={(e) => setTaskForm({ ...taskForm, targetQty: e.target.value })} required />
                            </div>
                            <div className="space-y-2">
                                <Label>Unit</Label>
                                <Input value={taskForm.unit} onChange={(e) => setTaskForm({ ...taskForm, unit: e.target.value })} required />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Budgeted Labour Hrs</Label>
                                <Input type="number" step="0.5" value={taskForm.budgetedLabourHrs} onChange={(e) => setTaskForm({ ...taskForm, budgetedLabourHrs: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <Label>Target (Allowed) Hrs</Label>
                                <Input type="number" step="0.5" value={taskForm.targetHours} onChange={(e) => setTaskForm({ ...taskForm, targetHours: e.target.value })} />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Budgeted Material List</Label>
                            {materialsList.map((mat, idx) => (
                                <div key={idx} className="flex gap-2 mb-2">
                                    <Input
                                        value={mat}
                                        onChange={(e) => updateMaterialRow(idx, e.target.value)}
                                        placeholder={idx === 0 ? "e.g. 2x Wood Panels" : "Add another material..."}
                                    />
                                    {materialsList.length > 1 && (
                                        <Button type="button" variant="outline" size="icon" onClick={() => removeMaterialRow(idx)} className="shrink-0 text-destructive hover:text-destructive">
                                            <X className="w-4 h-4" />
                                        </Button>
                                    )}
                                </div>
                            ))}
                            <Button type="button" variant="outline" size="sm" onClick={addMaterialRow} className="mt-1">
                                <Plus className="w-4 h-4 mr-2" /> Add Material
                            </Button>
                        </div>

                        {/* Assign Operator moved above to be more visible */}

                        <DialogFooter className="pt-4">
                            <Button type="button" variant="outline" onClick={() => setIsTaskModalOpen(false)}>Cancel</Button>
                            <Button type="submit" className="bg-indigo-600 dark:bg-indigo-500 text-white hover:bg-indigo-700 dark:hover:bg-indigo-600 shadow-sm font-medium">Create Job</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Admin Section Details Modal */}
            <Dialog open={!!selectedStage} onOpenChange={(open) => !open && setSelectedStage(null)}>
                <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Section Details: {selectedStage?.sectionName}</DialogTitle>
                        <DialogDescription>
                            Manage job cards for {selectedStage?.projectName}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div className="flex justify-end">
                            <Button
                                size="sm"
                                onClick={() => handleAddTask(selectedStage!.projectId, selectedStage!.sectionIds)} // Need sectionId here
                                className="bg-indigo-600 dark:bg-indigo-500 text-white hover:bg-indigo-700 dark:hover:bg-indigo-600 gap-1 shadow-sm font-medium"
                            >
                                <Plus className="w-4 h-4" /> Add New Job
                            </Button>
                        </div>

                        <div className="grid gap-2">
                            {selectedStage?.jobs.map((job: any) => (
                                <div key={job.id} className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between p-4 border border-border rounded-xl bg-muted/10 shadow-sm hover:bg-muted/20 transition-colors">
                                    <div className="flex-1 min-w-0 w-full">
                                        <div className="flex flex-wrap items-center gap-2 mb-2">
                                            <span className={cn("font-semibold text-sm", job.isFinished ? "line-through text-muted-foreground" : "text-foreground")}>
                                                {job.description}
                                            </span>
                                            <Badge variant="secondary" className="text-[10px] uppercase font-bold tracking-wider">
                                                {job.targetQty} pcs
                                            </Badge>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-muted-foreground">
                                            <span className="flex items-center gap-1.5 bg-background px-2 py-1 rounded-md border border-border">
                                                <User className="w-3.5 h-3.5" /> {job.employeeName || "Unassigned"}
                                            </span>
                                            <span className="flex items-center gap-1.5 bg-background px-2 py-1 rounded-md border border-border">
                                                <CalendarDays className="w-3.5 h-3.5" /> {job.targetDate}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 w-full sm:w-auto mt-2 sm:mt-0 pt-2 sm:pt-0 border-t sm:border-0 border-border">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="h-9 w-full sm:w-auto font-medium bg-background hover:bg-muted"
                                            onClick={() => {
                                                setLogForm({
                                                    jobCardId: job.id,
                                                    employeeId: job.employeeId || "",
                                                    date: format(new Date(), "yyyy-MM-dd"),
                                                    hoursSpent: "1",
                                                    outputQty: "0",
                                                    completed: false
                                                });
                                                setIsLogModalOpen(true);
                                            }}
                                        >
                                            <Clock className="w-4 h-4 mr-2 text-primary" /> Log Work
                                        </Button>

                                        <Button
                                            variant={job.isFinished ? "secondary" : "default"}
                                            size="icon"
                                            className={cn("h-9 w-9 shrink-0 shadow-sm", job.isFinished ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-400" : "bg-indigo-600 dark:bg-indigo-500 text-white hover:bg-indigo-700 dark:hover:bg-indigo-600")}
                                            onClick={async () => {
                                                await toggleJobStatus(job.id, !job.isFinished);
                                                fetchData();
                                                setSelectedStage(null);
                                            }}
                                            title={job.isFinished ? "Mark Pending" : "Mark Completed"}
                                        >
                                            <CheckCircle2 className={cn("w-4 h-4", job.isFinished ? "" : "text-white")} />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                            {(!selectedStage?.jobs || selectedStage.jobs.length === 0) && (
                                <div className="text-center py-8 text-muted-foreground italic">No job cards in this section.</div>
                            )}
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Admin Manual Log Modal */}
            <Dialog open={isLogModalOpen} onOpenChange={setIsLogModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Manual Work Log</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label className="text-right">Date</Label>
                            <Input type="date" value={logForm.date} onChange={e => setLogForm({ ...logForm, date: e.target.value })} className="col-span-3" />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label className="text-right">Employee</Label>
                            <Select value={logForm.employeeId} onValueChange={v => setLogForm({ ...logForm, employeeId: v })}>
                                <SelectTrigger className="col-span-3">
                                    <SelectValue placeholder="Select Employee" />
                                </SelectTrigger>
                                <SelectContent>
                                    {employees.map(e => (
                                        <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label className="text-right">Hours</Label>
                            <Input type="number" step="0.5" value={logForm.hoursSpent} onChange={e => setLogForm({ ...logForm, hoursSpent: e.target.value })} className="col-span-3" />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label className="text-right">Completed?</Label>
                            <div className="flex items-center space-x-2 col-span-3">
                                <input
                                    type="checkbox"
                                    id="completed"
                                    className="h-4 w-4 rounded border-gray-300"
                                    checked={logForm.completed}
                                    onChange={e => setLogForm({ ...logForm, completed: e.target.checked })}
                                />
                                <label htmlFor="completed" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                    Mark job as finished
                                </label>
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button onClick={async () => {
                            try {
                                const fd = new FormData();
                                fd.append("jobCardId", logForm.jobCardId);
                                fd.append("employeeId", logForm.employeeId);
                                fd.append("date", logForm.date);
                                fd.append("hoursSpent", logForm.hoursSpent);
                                fd.append("outputQty", logForm.outputQty);
                                fd.append("completed", String(logForm.completed));

                                await adminSubmitWorkLog(fd);
                                setIsLogModalOpen(false);
                                setSelectedStage(null); // Close parent too to refresh data
                                fetchData();
                            } catch (e) {
                                console.error(e);
                                alert("Failed to submit log");
                            }
                        }} className="bg-indigo-600 dark:bg-indigo-500 text-white hover:bg-indigo-700 dark:hover:bg-indigo-600 shadow-sm font-medium">
                            Save Log
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <ProjectDetailsDialog
                project={selectedProject}
                open={!!selectedProject}
                onOpenChange={(open) => {
                    if (!open) setSelectedProject(null);
                }}
            />

            {/* Admin Delete Project Modal */}
            <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
                <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                        <DialogTitle className="text-destructive flex items-center gap-2">
                            <Trash2 className="w-5 h-5" /> Delete Project
                        </DialogTitle>
                        <DialogDescription className="pt-2 text-foreground/80 leading-relaxed">
                            This action is <span className="font-bold text-destructive">irreversible</span>. It will permanently delete the project <span className="font-bold">"{projectToDelete?.name}"</span> and cascade delete ALL related data, including:
                            <ul className="list-disc leading-tight pl-5 space-y-1 mt-2 mb-4 text-xs font-mono text-muted-foreground">
                                <li>All Production Orders & Items</li>
                                <li>All Material Requisitions & Quotations</li>
                                <li>All Linked Purchase Orders</li>
                                <li>All Weekly Plans & Phases</li>
                                <li>All Job Cards and specific Work Logs</li>
                                <li>All associated Invoices</li>
                            </ul>
                            To confirm, please type the exact project name: <strong className="select-all block mt-1 py-1 px-2 bg-muted text-foreground text-center rounded-md border border-border tracking-wider">{projectToDelete?.name}</strong>
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleDeleteProject} className="space-y-4 pt-2">
                        <Input
                            placeholder="Type project name here..."
                            value={deleteConfirmationText}
                            onChange={(e) => setDeleteConfirmationText(e.target.value)}
                            className="w-full text-center border-destructive/20 focus-visible:ring-destructive/30"
                            autoComplete="off"
                        />
                        <DialogFooter className="pt-4 flex !justify-between gap-3 sm:gap-0 border-t border-border mt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    setDeleteModalOpen(false);
                                    setDeleteConfirmationText("");
                                }}
                                disabled={isDeleting}
                                className="w-full sm:w-auto"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                variant="destructive"
                                disabled={isDeleting || deleteConfirmationText !== projectToDelete?.name}
                                className="w-full sm:w-auto font-bold shadow-sm"
                            >
                                {isDeleting ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Deleting...
                                    </>
                                ) : (
                                    "Yes, DELETE Project"
                                )}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default ProjectPipeline;
