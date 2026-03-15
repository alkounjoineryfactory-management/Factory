"use client";

import React, { useState, useEffect } from "react";
import { format } from "date-fns";
import { Search, Plus, Calendar as CalendarIcon, Users, FileText, Bot, ArrowRight, ChevronDown, ChevronRight, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PremiumCard } from "@/components/admin/premium-card";
import { toast } from "sonner";
import { CreateMeetingDialog } from "./create-meeting-dialog";
import { getMeetings } from "@/app/actions/meetings";
import jsPDF from "jspdf";

export function MeetingSummaryClient() {
    const [meetings, setMeetings] = useState<any[]>([]);
    const [hasNextPage, setHasNextPage] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10; // Requested by User

    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

    const fetchMeetingData = async () => {
        setIsLoading(true);
        const res = await getMeetings({ page: currentPage, limit: itemsPerPage, search: searchTerm });
        if (res.success && res.meetings) {
            setMeetings(res.meetings);
            setHasNextPage(res.hasNextPage || false);
        } else {
            toast.error(res.error || "Failed to load meetings.");
            setMeetings([]);
            setHasNextPage(false);
        }
        setIsLoading(false);
    };

    useEffect(() => {
        const timeout = setTimeout(() => {
            fetchMeetingData();
        }, 300);
        return () => clearTimeout(timeout);
    }, [currentPage, searchTerm]);

    const toggleExpand = (id: string) => {
        setExpandedRows(prev => ({
            ...prev,
            [id]: !prev[id]
        }));
    };

    const handleDownloadPDF = (meeting: any) => {
        const doc = new jsPDF("p", "mm", "a4");
        const pageWidth = doc.internal.pageSize.width;

        const primaryColor: [number, number, number] = [15, 23, 42]; 

        // Header Background
        doc.setFillColor(...primaryColor);
        doc.rect(0, 0, pageWidth, 40, "F");

        doc.setFontSize(24);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(255, 255, 255);
        doc.text("MEETING SUMMARY", 14, 25);

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(200, 200, 200);
        doc.text(`Recorded On: ${format(new Date(meeting.createdAt), "dd MMM yyyy")}`, 14, 32);
        
        doc.setFillColor(248, 250, 252);
        doc.rect(14, 45, pageWidth - 28, 30, "F");
        doc.setDrawColor(226, 232, 240);
        doc.rect(14, 45, pageWidth - 28, 30, "S");

        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text("TITLE", 19, 53);
        doc.setTextColor(15, 23, 42);
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text(meeting.title, 19, 59);

        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.setFont("helvetica", "normal");
        doc.text("MEETING DATE", 19, 68);
        doc.setTextColor(30, 41, 59);
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.text(format(new Date(meeting.date), "dd MMM yyyy"), 19, 73);

        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.setFont("helvetica", "normal");
        doc.text("ATTENDEES", pageWidth / 2, 68);
        doc.setTextColor(30, 41, 59);
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.text(meeting.attendees || "Not specified", pageWidth / 2, 73);

        // Summary Text
        let pY = 90;
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        doc.setFont("helvetica", "bold");
        doc.text("Minutes & Key Points:", 14, pY);

        pY += 8;
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(51, 65, 85);

        const splitText = doc.splitTextToSize(meeting.summary, pageWidth - 28);
        doc.text(splitText, 14, pY);

        doc.save(`Meeting_${format(new Date(meeting.date), 'ddMMyyyy')}_${meeting.title.substring(0, 10)}.pdf`);
    };

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-card/60 backdrop-blur-xl border border-black/5 dark:border-white/5 p-4 rounded-2xl shadow-sm">
                <div className="relative w-full sm:max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search meetings by title, topic, or attendees..."
                        value={searchTerm}
                        onChange={(e) => {
                            setSearchTerm(e.target.value);
                            setCurrentPage(1);
                        }}
                        className="pl-9 w-full bg-background/50 border-black/5 dark:border-white/10"
                    />
                </div>
                
                <Button
                    onClick={() => setIsCreateOpen(true)}
                    className="w-full sm:w-auto bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-300"
                >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Summary
                </Button>
            </div>

            {/* List */}
            <PremiumCard>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-[10px] font-black uppercase tracking-widest text-muted-foreground bg-muted/50">
                            <tr>
                                <th className="px-5 py-4 rounded-tl-xl border-b border-border/50 w-10"></th>
                                <th className="px-5 py-4 border-b border-border/50 w-56">Date</th>
                                <th className="px-5 py-4 border-b border-border/50">Meeting Title</th>
                                <th className="px-5 py-4 border-b border-border/50">Attendees</th>
                                <th className="px-5 py-4 border-b border-border/50 text-right">Source</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-12 text-center text-muted-foreground">
                                        <div className="flex items-center justify-center gap-2">
                                            <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                                            <span>Loading meetings...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : meetings.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-12 text-center">
                                        <div className="mx-auto flex max-w-[420px] flex-col items-center justify-center text-center">
                                            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
                                                <FileText className="h-6 w-6 text-muted-foreground" />
                                            </div>
                                            <h3 className="mt-4 text-lg font-semibold">No meeting summaries</h3>
                                            <p className="mb-4 mt-2 text-sm text-muted-foreground">
                                                You haven't recorded any meetings yet. Add one manually or let our AI transcribe your audio.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                meetings.map((meeting) => {
                                    const isExpanded = expandedRows[meeting.id];
                                    return (
                                        <React.Fragment key={meeting.id}>
                                            <tr
                                                className={`hover:bg-muted/30 transition-colors group cursor-pointer ${isExpanded ? 'bg-muted/10' : ''}`}
                                                onClick={() => toggleExpand(meeting.id)}
                                            >
                                                <td className="px-5 py-4 w-10 text-muted-foreground">
                                                    {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                                                </td>
                                                <td className="px-5 py-4 text-muted-foreground whitespace-nowrap">
                                                    <div className="flex items-center gap-2">
                                                        <CalendarIcon className="w-3.5 h-3.5" />
                                                        {format(new Date(meeting.date), "dd MMM yyyy")}
                                                    </div>
                                                </td>
                                                <td className="px-5 py-4 font-semibold text-foreground">
                                                    {meeting.title}
                                                </td>
                                                <td className="px-5 py-4 text-muted-foreground truncate max-w-[200px]">
                                                    <div className="flex items-center gap-2">
                                                        <Users className="w-3.5 h-3.5 shrink-0" />
                                                        <span className="truncate">{meeting.attendees || "Not specified"}</span>
                                                    </div>
                                                </td>
                                                <td className="px-5 py-4 text-right">
                                                    {meeting.source === "AUDIO" ? (
                                                        <Badge variant="outline" className="bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/20 dark:border-indigo-900/50 dark:text-indigo-400">
                                                            <Bot className="w-3 h-3 mr-1" /> AI Generated
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-900/20 dark:border-slate-800 dark:text-slate-400">
                                                            Manual Entry
                                                        </Badge>
                                                    )}
                                                </td>
                                            </tr>
                                            {isExpanded && (
                                                <tr className="bg-muted/5">
                                                    <td colSpan={5} className="px-10 py-6">
                                                        <div className="bg-card/50 rounded-xl border border-white/5 p-6 shadow-sm">
                                                            <div className="flex items-center justify-between mb-4 border-b border-border/30 pb-4">
                                                                <h4 className="font-semibold text-lg">Meeting Minutes</h4>
                                                                <Button variant="outline" size="sm" onClick={() => handleDownloadPDF(meeting)}>
                                                                    <Download className="w-3.5 h-3.5 mr-1" /> Download PDF
                                                                </Button>
                                                            </div>
                                                            <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground leading-relaxed whitespace-pre-wrap">
                                                                {meeting.summary}
                                                            </div>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Controls */}
                <div className="flex items-center justify-between px-5 py-4 border-t border-border/50 bg-muted/10">
                    <div className="text-sm text-muted-foreground flex items-center gap-2">
                        Showing results for page <span className="font-medium text-foreground">{currentPage}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                            disabled={currentPage === 1}
                        >
                            Previous
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(prev => prev + 1)}
                            disabled={!hasNextPage}
                        >
                            Next
                        </Button>
                    </div>
                </div>
            </PremiumCard>

            <CreateMeetingDialog
                open={isCreateOpen}
                onOpenChange={(open: boolean) => {
                    setIsCreateOpen(open);
                    if (!open) fetchMeetingData();
                }}
            />
        </div>
    );
}
