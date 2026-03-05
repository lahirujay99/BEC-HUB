"use client"

import { useState } from "react"
import { BOQRow } from "@/lib/schemas/boq-extraction"
import { AlertCircle, ArrowRight, Table } from "lucide-react"
import { ColumnMapping, applyMappingToRows } from "@/lib/utils/boq-spreadsheet-parser"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export interface BOQColumnMapperProps {
    rawRows: any[]
    headers: string[]
    initialMapping: ColumnMapping
    onConfirm: (boqRows: BOQRow[]) => void
    onCancel: () => void
}

export function BOQColumnMapper({ rawRows, headers, initialMapping, onConfirm, onCancel }: BOQColumnMapperProps) {
    const [mapping, setMapping] = useState<ColumnMapping>(initialMapping)

    const handleConfirm = () => {
        // Apply the chosen mapping to raw json
        const finalRows = applyMappingToRows(rawRows, mapping)
        onConfirm(finalRows)
    }

    const previewRows = rawRows.slice(0, 5) // Show top 5 for preview

    const getMappedHeader = (field: keyof ColumnMapping) => {
        return mapping[field] || "— Not Mapped —"
    }

    return (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
            <div className="flex justify-between items-start">
                <div>
                    <h2 className="text-xl font-bold flex items-center gap-2 text-slate-800">
                        <Table className="h-5 w-5 text-indigo-600" />
                        Map Spreadsheet Columns
                    </h2>
                    <p className="text-sm text-slate-500 mt-1">
                        We auto-detected your columns. Please verify the matching below before loading the data into the staging grid.
                    </p>
                </div>
                <div className="flex gap-3">
                    <button onClick={onCancel} className="px-4 py-2 text-sm font-medium border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600">
                        Cancel
                    </button>
                    <button onClick={handleConfirm} className="px-4 py-2 text-sm font-medium bg-indigo-600 rounded-lg shadow-sm hover:bg-indigo-700 text-white flex items-center gap-2">
                        Load to Grid <ArrowRight className="h-4 w-4" />
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
                <MappingSelect label="Item Code (Optional)" field="cesmm3_code" mapping={mapping} setMapping={setMapping} headers={headers} />
                <MappingSelect label="Description" field="description" mapping={mapping} setMapping={setMapping} headers={headers} required />
                <MappingSelect label="Unit (UOM)" field="uom" mapping={mapping} setMapping={setMapping} headers={headers} />
                <MappingSelect label="Quantity" field="qty" mapping={mapping} setMapping={setMapping} headers={headers} required />
                <MappingSelect label="Rate (Price)" field="rate" mapping={mapping} setMapping={setMapping} headers={headers} required />
            </div>

            {(!mapping.description || !mapping.qty || !mapping.rate) && (
                <div className="flex items-center gap-2 bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-lg text-sm">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    You must select columns for Description, Quantity, and Rate to proceed.
                </div>
            )}

            <div>
                <h3 className="text-sm font-semibold text-slate-700 mb-3 block">Data Preview (First 5 Rows)</h3>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                            <tr>
                                <th className="p-3 font-medium">Auto Mapped ➔</th>
                                <th className="p-3 font-semibold">{getMappedHeader("cesmm3_code")}</th>
                                <th className="p-3 font-semibold">{getMappedHeader("description")}</th>
                                <th className="p-3 font-semibold">{getMappedHeader("uom")}</th>
                                <th className="p-3 font-semibold">{getMappedHeader("qty")}</th>
                                <th className="p-3 font-semibold">{getMappedHeader("rate")}</th>
                            </tr>
                            <tr className="bg-slate-100/50 border-b border-slate-200 text-xs text-slate-400">
                                <th className="p-2 font-normal">Target Field ➔</th>
                                <th className="p-2 font-normal">Code</th>
                                <th className="p-2 font-normal">Description</th>
                                <th className="p-2 font-normal">UOM</th>
                                <th className="p-2 font-normal">Qty</th>
                                <th className="p-2 font-normal">Rate</th>
                            </tr>
                        </thead>
                        <tbody>
                            {previewRows.map((row, i) => (
                                <tr key={i} className="border-b border-slate-100 hover:bg-slate-50 last:border-0">
                                    <td className="p-3 text-slate-400 font-mono text-xs">{i + 1}</td>
                                    <td className="p-3">{mapping.cesmm3_code ? row[mapping.cesmm3_code] : "-"}</td>
                                    <td className="p-3 font-medium">{mapping.description ? row[mapping.description] : "-"}</td>
                                    <td className="p-3">{mapping.uom ? row[mapping.uom] : "-"}</td>
                                    <td className="p-3">{mapping.qty ? row[mapping.qty] : "-"}</td>
                                    <td className="p-3">{mapping.rate ? row[mapping.rate] : "-"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="text-xs text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-200">
                <strong>Smart Headers:</strong> Rows with empty/zero Qty & Rate will automatically be converted to Section Headers in the next step.
            </div>
        </div>
    )
}

function MappingSelect({
    label,
    field,
    mapping,
    setMapping,
    headers,
    required = false
}: {
    label: string,
    field: keyof ColumnMapping,
    mapping: ColumnMapping,
    setMapping: any,
    headers: string[],
    required?: boolean
}) {
    const value = mapping[field] || "none"

    return (
        <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 block">
                {label} {required && <span className="text-rose-500">*</span>}
            </label>
            <Select
                value={value}
                onValueChange={(val) => setMapping({ ...mapping, [field]: val === "none" ? null : val })}
            >
                <SelectTrigger className={`w-full bg-white h-9 ${value === "none" && required ? "border-rose-300 ring-rose-300" : ""}`}>
                    <SelectValue placeholder="Select column" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="none" className="text-slate-400 italic">-- Ignore --</SelectItem>
                    {headers.map(h => (
                        <SelectItem key={h} value={h}>{h}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    )
}
