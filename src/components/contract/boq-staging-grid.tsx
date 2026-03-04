"use client"

import { useState } from "react"
import { BOQRow } from "@/lib/schemas/boq-extraction"
import { StagingRow, initializeStagingRows, generatePaths } from "@/lib/utils/boq-hierarchy"
import { Trash2, Plus, ArrowRight, ArrowLeft } from "lucide-react"

interface BOQStagingGridProps {
    initialRows: BOQRow[];
    onCommit: (data: any[]) => Promise<void>;
}

export function BOQStagingGrid({ initialRows, onCommit }: BOQStagingGridProps) {
    const [rows, setRows] = useState<StagingRow[]>(() => initializeStagingRows(initialRows))
    const [isCommitting, setIsCommitting] = useState(false)

    const updateRow = (index: number, field: keyof StagingRow, value: any) => {
        const newRows = [...rows]
        newRows[index] = { ...newRows[index], [field]: value }
        setRows(newRows)
    }

    const deleteRow = (index: number) => {
        setRows(rows.filter((_, i) => i !== index))
    }

    const addRow = (index: number) => {
        const newRows = [...rows]
        newRows.splice(index + 1, 0, {
            id: crypto.randomUUID(),
            cesmm3_code: "",
            description: "New Item",
            uom: "",
            qty: 0,
            rate: 0,
            is_header: false,
            confidence_score: 1.0,
            depth: rows[index]?.depth || 0
        })
        setRows(newRows)
    }

    const changeDepth = (index: number, delta: number) => {
        const newRows = [...rows]
        const newDepth = Math.max(0, newRows[index].depth + delta)
        newRows[index].depth = newDepth
        setRows(newRows)
    }

    const toggleHeader = (index: number) => {
        const newRows = [...rows]
        newRows[index].is_header = !newRows[index].is_header
        setRows(newRows)
    }

    const handleCommit = async () => {
        setIsCommitting(true)
        try {
            // Generate paths before committing
            const structuredData = generatePaths(rows)
            await onCommit(structuredData)
        } finally {
            setIsCommitting(false)
        }
    }

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center bg-white p-4 rounded-lg border border-slate-200">
                <div>
                    <h3 className="font-semibold text-slate-800">Review Extracted BOQ</h3>
                    <p className="text-sm text-slate-500">Correct any OCR mistakes and adjust indentations before committing.</p>
                </div>
                <button
                    onClick={handleCommit}
                    disabled={isCommitting || rows.length === 0}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-md font-medium hover:bg-indigo-700 disabled:opacity-50"
                >
                    {isCommitting ? "Saving to Database..." : "Commit Validated BOQ"}
                </button>
            </div>

            <div className="bg-white border text-sm border-slate-200 rounded-lg shadow-sm overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                            <th className="p-3 w-16 text-center">AI</th>
                            <th className="p-3 w-40">Code</th>
                            <th className="p-3">Description / Header</th>
                            <th className="p-3 w-24">Type</th>
                            <th className="p-3 w-24">UOM</th>
                            <th className="p-3 w-32">Qty</th>
                            <th className="p-3 w-32">Rate (LKR)</th>
                            <th className="p-3 w-32 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, index) => (
                            <tr
                                key={row.id}
                                className={`border-b border-slate-100 hover:bg-slate-50 ${row.is_header ? 'bg-indigo-50/30' : ''}`}
                            >
                                {/* Confidence Badge */}
                                <td className="p-3 text-center">
                                    <div className={`w-3 h-3 rounded-full mx-auto ${row.confidence_score >= 0.9 ? 'bg-green-500' :
                                        row.confidence_score >= 0.7 ? 'bg-yellow-500' : 'bg-red-500'
                                        }`} title={`Confidence: ${(row.confidence_score * 100).toFixed(0)}%`} />
                                </td>

                                {/* Code */}
                                <td className="p-2">
                                    <input
                                        type="text"
                                        value={row.cesmm3_code || ""}
                                        onChange={(e) => updateRow(index, "cesmm3_code", e.target.value)}
                                        className="w-full p-1 border border-transparent hover:border-slate-300 focus:border-indigo-500 rounded bg-transparent"
                                    />
                                </td>

                                {/* Description with Indentation */}
                                <td className="p-2 flex items-center">
                                    <div className="flex gap-1 mr-2 opacity-50 hover:opacity-100 flex-none text-slate-400">
                                        <button onClick={() => changeDepth(index, -1)} disabled={row.depth === 0} className="hover:text-slate-800 disabled:opacity-30"><ArrowLeft size={14} /></button>
                                        <button onClick={() => changeDepth(index, 1)} className="hover:text-slate-800"><ArrowRight size={14} /></button>
                                    </div>
                                    <div style={{ paddingLeft: `${row.depth * 20}px` }} className="w-full">
                                        <input
                                            type="text"
                                            value={row.description}
                                            onChange={(e) => updateRow(index, "description", e.target.value)}
                                            className={`w-full p-1 border border-transparent hover:border-slate-300 focus:border-indigo-500 rounded bg-transparent ${row.is_header ? 'font-bold' : ''}`}
                                        />
                                    </div>
                                </td>

                                {/* Type Toggle */}
                                <td className="p-2">
                                    <button
                                        onClick={() => toggleHeader(index)}
                                        className={`text-xs px-2 py-1 rounded ${row.is_header ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-700'}`}
                                    >
                                        {row.is_header ? 'Header' : 'Item'}
                                    </button>
                                </td>

                                {/* UOM */}
                                <td className="p-2">
                                    {!row.is_header && (
                                        <input
                                            type="text"
                                            value={row.uom || ""}
                                            onChange={(e) => updateRow(index, "uom", e.target.value)}
                                            className="w-full p-1 border border-transparent hover:border-slate-300 focus:border-indigo-500 rounded bg-transparent"
                                        />
                                    )}
                                </td>

                                {/* Qty */}
                                <td className="p-2">
                                    {!row.is_header && (
                                        <input
                                            type="number"
                                            value={row.qty || ""}
                                            onChange={(e) => updateRow(index, "qty", parseFloat(e.target.value))}
                                            className="w-full p-1 border border-transparent hover:border-slate-300 focus:border-indigo-500 rounded bg-transparent"
                                        />
                                    )}
                                </td>

                                {/* Rate */}
                                <td className="p-2">
                                    {!row.is_header && (
                                        <input
                                            type="number"
                                            value={row.rate || ""}
                                            onChange={(e) => updateRow(index, "rate", parseFloat(e.target.value))}
                                            className="w-full p-1 border border-transparent hover:border-slate-300 focus:border-indigo-500 rounded bg-transparent"
                                        />
                                    )}
                                </td>

                                {/* Actions */}
                                <td className="p-2 text-right">
                                    <div className="flex justify-end gap-1 text-slate-400">
                                        <button onClick={() => addRow(index)} className="p-1 hover:text-indigo-600 rounded bg-slate-50"><Plus size={16} /></button>
                                        <button onClick={() => deleteRow(index)} className="p-1 hover:text-red-600 rounded bg-slate-50"><Trash2 size={16} /></button>
                                    </div>
                                </td>

                            </tr>
                        ))}
                    </tbody>
                </table >
            </div >
        </div >
    )
}
