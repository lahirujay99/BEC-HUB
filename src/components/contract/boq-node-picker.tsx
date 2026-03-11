"use client"

import * as React from "react"
import { Check, ChevronsUpDown, Info } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"

export interface BOQNode {
    id: string;
    cesmm3_code?: string | null;
    description: string;
    uom?: string | null;
    baseline_qty?: number | null;
    baseline_rate_lkr?: number | null;
    is_header: boolean;
    is_provisional: boolean;
    depth: number;
    provisional_amount?: number | null;
    // We can pass consumptions if available, or just ignore it for now
}

interface BOQNodePickerProps {
    nodes: BOQNode[];
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
}

export function BOQNodePicker({
    nodes,
    value,
    onChange,
    placeholder = "Select BOQ item...",
    disabled = false
}: BOQNodePickerProps) {
    const [open, setOpen] = React.useState(false)

    // Filter out top-level only items or group them
    const headerNodes = nodes.filter(n => n.is_header && n.depth === 0)
    
    // Simple hierarchy logic: just show them flat, but apply padding based on depth
    // The Command component doesn't inherently build trees, but we can visually simulate it
    
    const selectedNode = React.useMemo(() => {
        return nodes.find(n => n.id === value)
    }, [nodes, value])

    return (
        <div className="flex flex-col gap-2">
            <Popover open={open} onOpenChange={setOpen} modal={true}>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        disabled={disabled}
                        className="w-full justify-between font-normal hover:bg-slate-50 relative overflow-hidden h-12"
                    >
                        <span className="truncate max-w-[90%] text-left">
                            {selectedNode 
                                ? `${selectedNode.cesmm3_code ? selectedNode.cesmm3_code + ' - ' : ''}${selectedNode.description}` 
                                : <span className="text-slate-500">{placeholder}</span>}
                        </span>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50 absolute right-3 top-4" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[500px] p-0 shadow-xl pointer-events-auto" align="start" side="top" sideOffset={8} collisionPadding={16}>
                    <Command className="border border-slate-200" shouldFilter={false}>
                        <CommandInput placeholder="Search by code, description..." className="border-none" />
                        <CommandList className="max-h-[250px] overflow-y-auto overscroll-contain">
                            <CommandEmpty className="py-6 text-center text-sm text-slate-500">
                                No BOQ items found.
                            </CommandEmpty>
                            {/* We just list everything sequentially. We could group by headers if needed, 
                                but flat with depth padding works great and preserves WBS order. */}
                            <CommandGroup className="p-1">
                                {nodes.map((node) => {
                                    if (node.is_header && node.depth === 0) {
                                        return (
                                            <div key={node.id} className="px-2 py-2 mt-2 mb-1 text-xs font-semibold text-slate-500 uppercase tracking-wider bg-slate-50 border-y">
                                                {node.cesmm3_code ? `${node.cesmm3_code} ` : ''}{node.description}
                                            </div>
                                        )
                                    }

                                    const isSelectable = !node.is_header;

                                    return (
                                        <CommandItem
                                            key={node.id}
                                            value={`${node.cesmm3_code || ''} ${node.description}`}
                                            onSelect={() => {
                                                if (isSelectable) {
                                                    onChange(node.id)
                                                    setOpen(false)
                                                }
                                            }}
                                            className={cn(
                                                "flex items-start justify-between py-2 transition-colors",
                                                isSelectable ? "cursor-pointer" : "cursor-default opacity-80",
                                                value === node.id ? "bg-indigo-50" : "",
                                                node.is_header && node.depth > 0 ? "font-medium" : ""
                                            )}
                                            style={{ paddingLeft: `${Math.max(0.5, node.depth * 1.5)}rem` }}
                                            disabled={!isSelectable}
                                        >
                                            <div className="flex flex-col gap-0.5 max-w-[70%]">
                                                <div className="flex items-center gap-2">
                                                    {isSelectable && (
                                                        <Badge variant="outline" className={cn(
                                                            "text-[9px] px-1.5 py-0 h-4 flex-none border-transparent",
                                                            node.is_provisional ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"
                                                        )}>
                                                            {node.is_provisional ? 'P.SUM' : 'ITEM'}
                                                        </Badge>
                                                    )}
                                                    <span className={cn(
                                                        "text-sm leading-tight text-slate-700",
                                                        value === node.id && "font-medium text-indigo-900"
                                                    )}>
                                                        {node.cesmm3_code && <span className="font-mono text-slate-500 mr-1.5">{node.cesmm3_code}</span>}
                                                        {node.description}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Financial / Qty preview on the right */}
                                            {isSelectable && (
                                                <div className="flex flex-col items-end text-xs text-slate-500">
                                                    <span className="font-medium">
                                                        {node.is_provisional 
                                                            ? `Amt: LKR ${node.provisional_amount?.toLocaleString() || '0'}` 
                                                            : `${node.baseline_qty?.toLocaleString()} ${node.uom || ''}`}
                                                    </span>
                                                    {!node.is_provisional && (
                                                        <span className="text-[10px] opacity-70">
                                                            LKR {node.baseline_rate_lkr?.toLocaleString()}/u
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </CommandItem>
                                    )
                                })}
                            </CommandGroup>
                        </CommandList>
                        <div className="border-t border-slate-100 bg-slate-50 px-3 py-2 flex items-center justify-between text-[11px] text-slate-500">
                            <span>{nodes.filter(n => !n.is_header).length} items • {nodes.filter(n => n.is_provisional).length} provisional sums</span>
                        </div>
                    </Command>
                </PopoverContent>
            </Popover>

            {/* Context Card for Selected Item */}
            {selectedNode && (
                <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3 shadow-sm flex flex-col gap-3 transition-all animate-in fade-in zoom-in-95">
                    <div className="flex items-start gap-2">
                        <Info className="h-4 w-4 text-slate-400 mt-0.5 flex-none" />
                        <div>
                            <div className="text-sm font-medium text-slate-800 leading-tight">
                                {selectedNode.cesmm3_code && <span className="text-slate-500 mr-2">{selectedNode.cesmm3_code}</span>}
                                {selectedNode.description}
                            </div>
                            {selectedNode.is_provisional && (
                                <Badge variant="outline" className="mt-1 bg-amber-50 text-amber-700 border-amber-200">Provisional Sum</Badge>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs border-t border-slate-200 pt-3">
                        <div className="flex flex-col gap-0.5">
                            <span className="text-slate-500">Base {selectedNode.is_provisional ? 'Amount' : 'Qty'}</span>
                            <span className="font-medium text-slate-900">
                                {selectedNode.is_provisional 
                                    ? `LKR ${selectedNode.provisional_amount?.toLocaleString() || '0'}`
                                    : `${selectedNode.baseline_qty?.toLocaleString() || '0'} ${selectedNode.uom || ''}`}
                            </span>
                        </div>
                        {!selectedNode.is_provisional && (
                            <div className="flex flex-col gap-0.5">
                                <span className="text-slate-500">Base Rate</span>
                                <span className="font-medium text-slate-900">
                                    LKR {selectedNode.baseline_rate_lkr?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
                                </span>
                            </div>
                        )}
                        {!selectedNode.is_provisional && (
                            <div className="flex flex-col gap-0.5">
                                <span className="text-slate-500">Total Value</span>
                                <span className="font-medium text-slate-900">
                                    LKR {((selectedNode.baseline_qty || 0) * (selectedNode.baseline_rate_lkr || 0)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                            </div>
                        )}
                    </div>
                    {/* We can add progress bar here if we fetch 'consumed' amounts, but for now we only have the baseline context which is 90% of the value */}
                </div>
            )}
        </div>
    )
}
