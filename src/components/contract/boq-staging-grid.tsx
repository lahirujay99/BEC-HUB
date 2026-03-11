"use client"

import React, { useState, useMemo, useCallback } from "react"
import { useVirtualizer } from "@tanstack/react-virtual"
import { BOQRow } from "@/lib/schemas/boq-extraction"
import { StagingRow, inferDepthFromRows, generateLtreePaths, validateStagingData, ValidationReport } from "@/lib/utils/boq-hierarchy"
import { Trash2, Plus, ArrowRight, ArrowLeft, FolderOpen, FolderClosed, FileText, Coins, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

interface BOQStagingGridProps {
    initialRows: BOQRow[];
    onCommit: (data: any[]) => Promise<void>;
}

export function BOQStagingGrid({ initialRows, onCommit }: BOQStagingGridProps) {
    const [rows, setRows] = useState<StagingRow[]>(() => inferDepthFromRows(initialRows))
    const [isCommitting, setIsCommitting] = useState(false)

    const parentRef = React.useRef<HTMLDivElement>(null)

    const rowVirtualizer = useVirtualizer({
        count: rows.length,
        getScrollElement: () => parentRef.current,
        estimateSize: () => 65, // typical row height
        overscan: 10,
    })

    // Run validation on every rows change
    const report = useMemo<ValidationReport>(() => validateStagingData(rows), [rows]);

    const updateRow = useCallback((index: number, field: keyof StagingRow, value: any) => {
        setRows(current => {
            const newRows = [...current];
            newRows[index] = { ...newRows[index], [field]: value };
            return newRows;
        });
    }, []);

    const deleteRow = useCallback((index: number) => {
        setRows(current => current.filter((_, i) => i !== index));
    }, []);

    const addRow = useCallback((index: number) => {
        setRows(current => {
            const newRows = [...current];
            const prevRow = current[index];
            newRows.splice(index + 1, 0, {
                id: crypto.randomUUID(),
                cesmm3_code: "",
                description: "New Item",
                uom: "",
                qty: 0,
                rate: 0,
                amount: 0,
                is_header: false,
                is_provisional: false,
                confidence_score: 1.0,
                depth: prevRow?.depth || 0,
                validationErrors: [],
                validationWarnings: []
            });
            return newRows;
        });
    }, []);

    const changeDepth = useCallback((index: number, delta: number) => {
        setRows(current => {
            const newRows = [...current];
            const maxDepth = index > 0 ? newRows[index - 1].depth + 1 : 0;
            const newDepth = Math.max(0, Math.min(newRows[index].depth + delta, maxDepth));

            if (newRows[index].depth !== newDepth) {
                newRows[index] = { ...newRows[index], depth: newDepth };
            }
            return newRows;
        });
    }, []);

    const toggleHeader = useCallback((index: number) => {
        setRows(current => {
            const newRows = [...current];
            const isHeader = !newRows[index].is_header;
            newRows[index] = {
                ...newRows[index],
                is_header: isHeader,
                // Clear fields that don't belong on headers
                ...(isHeader ? { qty: null, rate: null, uom: "", amount: null, is_provisional: false } : {})
            };
            return newRows;
        });
    }, []);

    const toggleProvisional = useCallback((index: number) => {
        setRows(current => {
            const newRows = [...current];
            if (newRows[index].is_header) return current; // Headers can't be provisional

            const isProv = !newRows[index].is_provisional;
            newRows[index] = {
                ...newRows[index],
                is_provisional: isProv,
                // Clear qty/rate if becoming provisional
                ...(isProv ? { qty: null, rate: null } : { amount: null })
            };
            return newRows;
        });
    }, []);

    const handleCommit = async () => {
        if (report.stats.errorCount > 0) return;
        setIsCommitting(true);
        try {
            const pathData = generateLtreePaths(rows);
            await onCommit(pathData);
        } finally {
            setIsCommitting(false);
        }
    };

    return (
        <div className="space-y-4">
            {/* Header / Stats Bar */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm gap-4">
                <div>
                    <h3 className="text-lg font-semibold text-slate-800">Review Extracted Data</h3>
                    <p className="text-sm text-slate-500 mb-2">Resolve all errors to unlock the commit button.</p>
                    <div className="flex flex-wrap gap-2">
                        <Badge variant="outline" className="bg-slate-50 text-slate-600 border-slate-200">
                            {report.stats.headerCount} Headers
                        </Badge>
                        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                            {report.stats.leafCount} Items
                        </Badge>
                        {report.stats.provisionalCount > 0 && (
                            <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                                {report.stats.provisionalCount} Provisional
                            </Badge>
                        )}
                        <Badge variant="outline" className={report.stats.errorCount > 0 ? "bg-red-50 text-red-700 border-red-200 font-bold" : "bg-emerald-50 text-emerald-700 border-emerald-200"}>
                            {report.stats.errorCount} Errors
                        </Badge>
                        {report.stats.warningCount > 0 && (
                            <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                                {report.stats.warningCount} Warnings
                            </Badge>
                        )}
                    </div>
                </div>

                <Button
                    onClick={handleCommit}
                    disabled={isCommitting || rows.length === 0 || report.stats.errorCount > 0}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white w-full sm:w-auto"
                >
                    {isCommitting ? "Committing to Database..." :
                        report.stats.errorCount > 0 ? `Fix ${report.stats.errorCount} Errors to Commit` :
                            "Commit Validated BOQ"}
                </Button>
            </div>

            {/* Grid */}
            <div className="bg-white border text-sm border-slate-200 rounded-xl shadow-sm overflow-hidden">
                <div ref={parentRef} className="max-h-[70vh] overflow-auto">
                    <Table>
                        <TableHeader className="bg-slate-50 sticky top-0 z-10 shadow-sm">
                            <TableRow>
                                <TableHead className="w-[60px] text-center">Depth</TableHead>
                                <TableHead className="w-[120px]">Code</TableHead>
                                <TableHead className="min-w-[300px]">Description</TableHead>
                                <TableHead className="w-[100px]">Type</TableHead>
                                <TableHead className="w-[80px]">UOM</TableHead>
                                <TableHead className="w-[100px]">Qty</TableHead>
                                <TableHead className="w-[120px]">Rate</TableHead>
                                <TableHead className="w-[120px]">Amount (Prov)</TableHead>
                                <TableHead className="w-[100px] text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {rowVirtualizer.getVirtualItems().length > 0 && (
                                <TableRow style={{ height: `${rowVirtualizer.getVirtualItems()[0].start}px` }}>
                                    <TableCell colSpan={9} className="p-0 border-0" />
                                </TableRow>
                            )}
                            {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                                const index = virtualRow.index;
                                const row = rows[index];
                                const isError = row.validationErrors.length > 0;
                                const isWarning = row.validationWarnings.length > 0;
                                const maxDepth = index > 0 ? rows[index - 1].depth + 1 : 0;

                                // Visual styling
                                let rowClass = "";
                                if (isError) rowClass = "bg-red-50/40 border-l-[3px] border-l-red-500 hover:bg-red-50/60";
                                else if (row.is_header && row.depth === 0) rowClass = "bg-slate-100 hover:bg-slate-200/60 border-y border-slate-200";
                                else if (row.is_header) rowClass = "bg-slate-50 hover:bg-slate-100/80";
                                else if (row.is_provisional) rowClass = "bg-amber-50/30 hover:bg-amber-50/60";

                                const getInputClass = (field: string) => {
                                    const hasErr = row.validationErrors.includes(field);
                                    const hasWarn = row.validationWarnings.includes(field);
                                    if (hasErr) return "border-red-400 bg-red-50 focus-visible:ring-red-500 text-red-900 placeholder:text-red-300";
                                    if (hasWarn) return "border-yellow-400 bg-yellow-50 focus-visible:ring-yellow-500 text-yellow-900";
                                    return "h-8 bg-transparent border-transparent hover:border-slate-300 focus-visible:bg-white";
                                };

                                return (
                                    <TableRow 
                                        key={row.id} 
                                        ref={rowVirtualizer.measureElement}
                                        data-index={virtualRow.index}
                                        className={`${rowClass} group transition-colors content-visibility-auto`}
                                    >

                                        {/* Depth Controls */}
                                        <TableCell className="p-2 text-center select-none">
                                            <div className="flex flex-col items-center opacity-40 group-hover:opacity-100 transition-opacity">
                                                <button onClick={() => changeDepth(index, 1)} disabled={row.depth >= maxDepth} className="p-0.5 hover:text-indigo-600 disabled:opacity-30 disabled:hover:text-inherit">
                                                    <ArrowRight size={14} />
                                                </button>
                                                <span className="text-xs font-mono font-medium text-slate-500" title={`Validation Errors: ${row.validationErrors.join(', ')}`}>
                                                    {isError ? <AlertTriangle className="h-3 w-3 text-red-500" /> : row.depth}
                                                </span>
                                                <button onClick={() => changeDepth(index, -1)} disabled={row.depth === 0} className="p-0.5 hover:text-indigo-600 disabled:opacity-30 disabled:hover:text-inherit">
                                                    <ArrowLeft size={14} />
                                                </button>
                                            </div>
                                        </TableCell>

                                        {/* Code */}
                                        <TableCell className="p-2">
                                            <Input
                                                value={row.cesmm3_code || ""}
                                                onChange={(e) => updateRow(index, "cesmm3_code", e.target.value)}
                                                className={getInputClass("cesmm3_code")}
                                                placeholder="Code"
                                            />
                                        </TableCell>

                                        {/* Description */}
                                        <TableCell className="p-2">
                                            <div className="flex items-start" style={{ paddingLeft: `${row.depth * 24}px` }}>
                                                <div className="mt-2 mr-2 opacity-50 flex-none">
                                                    {row.is_header && row.depth === 0 ? <FolderOpen size={16} className="text-slate-600" /> :
                                                        row.is_header ? <FolderClosed size={16} className="text-slate-500" /> :
                                                            row.is_provisional ? <Coins size={16} className="text-amber-500" /> :
                                                                <FileText size={16} className="text-slate-400" />}
                                                </div>
                                                <div className="w-full relative">
                                                    <Input
                                                        value={row.description}
                                                        onChange={(e) => updateRow(index, "description", e.target.value)}
                                                        className={`${getInputClass("description")} ${row.is_header ? (row.depth === 0 ? 'font-bold text-base' : 'font-semibold') : ''}`}
                                                        placeholder="Description"
                                                    />
                                                    {row.validationErrors.includes("description") && (
                                                        <span className="absolute -bottom-4 left-3 text-[10px] text-red-500">Required</span>
                                                    )}
                                                </div>
                                            </div>
                                        </TableCell>

                                        {/* Type Toggle */}
                                        <TableCell className="p-2">
                                            <div className="flex flex-col gap-1">
                                                <button
                                                    onClick={() => toggleHeader(index)}
                                                    className={`text-[10px] px-2 py-0.5 rounded font-medium transition-colors ${row.is_header ? 'bg-slate-700 text-white' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'}`}
                                                >
                                                    {row.is_header ? 'HEADER' : 'ITEM'}
                                                </button>
                                                {!row.is_header && (
                                                    <button
                                                        onClick={() => toggleProvisional(index)}
                                                        className={`text-[10px] px-2 py-0.5 rounded transition-colors ${row.is_provisional ? 'bg-amber-100 text-amber-800 font-medium' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}
                                                    >
                                                        {row.is_provisional ? 'p.sum' : 'std'}
                                                    </button>
                                                )}
                                            </div>
                                        </TableCell>

                                        {/* UOM */}
                                        <TableCell className="p-2">
                                            {!row.is_header && (
                                                <Input
                                                    value={row.uom || ""}
                                                    onChange={(e) => updateRow(index, "uom", e.target.value)}
                                                    className={getInputClass("uom")}
                                                    placeholder="UOM"
                                                />
                                            )}
                                        </TableCell>

                                        {/* Qty */}
                                        <TableCell className="p-2">
                                            {!row.is_header && !row.is_provisional && (
                                                <Input
                                                    type="number"
                                                    value={row.qty ?? ""}
                                                    onChange={(e) => updateRow(index, "qty", e.target.value === "" ? null : parseFloat(e.target.value))}
                                                    className={getInputClass("qty")}
                                                    placeholder="Qty"
                                                />
                                            )}
                                        </TableCell>

                                        {/* Rate */}
                                        <TableCell className="p-2">
                                            {!row.is_header && !row.is_provisional && (
                                                <Input
                                                    type="number"
                                                    value={row.rate ?? ""}
                                                    onChange={(e) => updateRow(index, "rate", e.target.value === "" ? null : parseFloat(e.target.value))}
                                                    className={getInputClass("rate")}
                                                    placeholder="Rate"
                                                />
                                            )}
                                        </TableCell>

                                        {/* Amount (Provisional sum only) */}
                                        <TableCell className="p-2">
                                            {!row.is_header && row.is_provisional && (
                                                <div className="relative">
                                                    <span className="absolute left-2 top-1.5 text-xs text-slate-400 font-medium tracking-tighter">Rs</span>
                                                    <Input
                                                        type="number"
                                                        value={row.amount ?? ""}
                                                        onChange={(e) => updateRow(index, "amount", e.target.value === "" ? null : parseFloat(e.target.value))}
                                                        className={`${getInputClass("amount")} pl-6 font-medium text-amber-900 bg-amber-50/50`}
                                                        placeholder="Lump Sum"
                                                    />
                                                </div>
                                            )}
                                        </TableCell>

                                        {/* Actions */}
                                        <TableCell className="p-2">
                                            <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Button variant="ghost" size="icon" className="h-7 w-7 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50" onClick={() => addRow(index)}>
                                                    <Plus className="h-4 w-4" />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => deleteRow(index)}>
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                            {rowVirtualizer.getVirtualItems().length > 0 && (
                                <TableRow style={{ height: `${rowVirtualizer.getTotalSize() - rowVirtualizer.getVirtualItems()[rowVirtualizer.getVirtualItems().length - 1].end}px` }}>
                                    <TableCell colSpan={9} className="p-0 border-0" />
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* CSS for Virtualization Performance */}
            <style jsx global>{`
                .content-visibility-auto {
                    content-visibility: auto;
                    contain-intrinsic-size: 56px; /* Approx row height */
                }
            `}</style>
        </div>
    )
}
