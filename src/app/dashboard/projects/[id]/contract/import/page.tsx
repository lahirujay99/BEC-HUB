"use client"

import { useState, useRef } from "react"
import { useParams, useRouter } from "next/navigation"
import { Upload, FileText, Loader2, AlertCircle, Camera, FileSpreadsheet, ArrowLeft } from "lucide-react"
import { BOQStagingGrid } from "@/components/contract/boq-staging-grid"
import { BOQRow } from "@/lib/schemas/boq-extraction"
import { commitBOQAction } from "@/lib/actions/boq-management"
import { parseSpreadsheet, ColumnMapping } from "@/lib/utils/boq-spreadsheet-parser"
import { BOQColumnMapper } from "@/components/contract/boq-column-mapper"
import { BOQPageManager } from "@/components/contract/boq-page-manager"
import { toast } from "sonner"

export default function BOQImportPage() {
  const params = useParams()
  const router = useRouter()
  const projectId = params.id as string

  // UI States
  const [importMethod, setImportMethod] = useState<'camera' | 'spreadsheet' | null>(null)
  const [isExtracting, setIsExtracting] = useState(false)
  const [uploadProgress, setUploadProgress] = useState("")

  // Data States
  const [extractedRows, setExtractedRows] = useState<BOQRow[] | null>(null)
  const [spreadsheetData, setSpreadsheetData] = useState<{ rawRows: any[], headers: string[], initialMapping: ColumnMapping } | null>(null)

  const spreadsheetInputRef = useRef<HTMLInputElement>(null)

  // --- SPREADSHEET EXTRACTION --- //
  const handleSpreadsheetUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsExtracting(true)
    setUploadProgress("Parsing spreadsheet data...")

    try {
      const arrayBuffer = await file.arrayBuffer()
      const result = await parseSpreadsheet(arrayBuffer)

      setSpreadsheetData({
        rawRows: result.rows,
        headers: result.headers,
        initialMapping: result.suggestedMapping
      })

      toast.success("Spreadsheet parsed successfully! Please confirm column mapping.")
    } catch (err: any) {
      toast.error(err.message || "Failed to parse spreadsheet.")
      if (spreadsheetInputRef.current) spreadsheetInputRef.current.value = ""
    } finally {
      setIsExtracting(false)
      setUploadProgress("")
    }
  }

  const handleSpreadsheetConfirm = (boqRows: BOQRow[]) => {
    setExtractedRows(boqRows)
    setSpreadsheetData(null)
    if (spreadsheetInputRef.current) spreadsheetInputRef.current.value = ""
    toast.success(`Loaded ${boqRows.length} rows into the staging grid.`)
  }

  // --- COMMIT --- //
  const handleCommit = async (data: any[]) => {
    try {
      const result = await commitBOQAction(projectId, data)
      if (result.success) {
        toast.success("BOQ successfully imported!")
        router.push(`/dashboard/projects/${projectId}/contract?tab=boq`)
      } else {
        toast.error(result.error)
      }
    } catch (err) {
      toast.error("An unexpected error occurred.")
    }
  }

  const resetFlow = () => {
    setExtractedRows(null)
    setImportMethod(null)
    setSpreadsheetData(null)
  }

  // --- RENDER --- //
  if (!importMethod) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto mt-8">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-slate-800">Import Bill of Quantities</h2>
          <p className="text-slate-500 mt-2">How would you like to import your BOQ data?</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Camera / AI Option */}
          <button
            onClick={() => setImportMethod('camera')}
            className="group flex flex-col items-center p-8 bg-white rounded-2xl border-2 border-transparent hover:border-indigo-500 shadow-sm hover:shadow-md transition-all text-left w-full relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <Camera className="w-32 h-32" />
            </div>
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center mb-6 text-indigo-600 group-hover:scale-110 transition-transform">
              <Camera className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2 z-10">Scan printed BOQ</h3>
            <p className="text-slate-500 text-sm leading-relaxed z-10">
              Upload photos or scanned images. Our AI (Gemini 2.5) will automatically read the table structure and extract the quantities and rates.
            </p>
          </button>

          {/* Spreadsheet Option */}
          <button
            onClick={() => setImportMethod('spreadsheet')}
            className="group flex flex-col items-center p-8 bg-white rounded-2xl border-2 border-transparent hover:border-emerald-500 shadow-sm hover:shadow-md transition-all text-left w-full relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <FileSpreadsheet className="w-32 h-32" />
            </div>
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center mb-6 text-emerald-600 group-hover:scale-110 transition-transform">
              <FileSpreadsheet className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2 z-10">Import Spreadsheet</h3>
            <p className="text-slate-500 text-sm leading-relaxed z-10">
              Upload an existing Excel (.xlsx) or CSV file. We'll instantly parse it and let you map the columns to the correct fields.
            </p>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 relative">

      {/* Back Button */}
      {!extractedRows && !spreadsheetData && (
        <button
          onClick={resetFlow}
          className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Import Methods
        </button>
      )}

      {/* CAMERA METHOD UI - NEW PAGE MANAGER */}
      {importMethod === 'camera' && !extractedRows && (
        <BOQPageManager
          onComplete={(rows) => {
            setExtractedRows(rows)
            toast.success(`Loaded ${rows.length} rows into the staging grid.`)
          }}
        />
      )}

      {/* SPREADSHEET METHOD UI */}
      {importMethod === 'spreadsheet' && !extractedRows && !spreadsheetData && (
        <div className="bg-white p-8 rounded-xl border border-dashed border-slate-300 text-center flex flex-col items-center max-w-2xl mx-auto mt-8">
          <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mb-4">
            <FileSpreadsheet className="h-8 w-8 text-emerald-600" />
          </div>
          <h2 className="text-xl font-bold text-slate-800 mb-2">Import Spreadsheet</h2>
          <p className="text-slate-500 mb-6 max-w-md">
            Upload your existing BOQ data directly. We support .xlsx, .xls, and .csv files.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 w-full justify-center">
            <input
              type="file"
              accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
              className="hidden"
              ref={spreadsheetInputRef}
              onChange={handleSpreadsheetUpload}
            />
            <button
              onClick={() => spreadsheetInputRef.current?.click()}
              disabled={isExtracting}
              className="flex items-center justify-center gap-2 bg-emerald-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-emerald-700 transition disabled:opacity-70 shadow-sm"
            >
              {isExtracting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
              {isExtracting ? "Parsing..." : "Select Excel/CSV File"}
            </button>
          </div>
          {isExtracting && (
            <div className="mt-4 text-emerald-600 font-medium animate-pulse">{uploadProgress}</div>
          )}
        </div>
      )}

      {/* SPREADSHEET MAPPER PREVIEW */}
      {spreadsheetData && (
        <BOQColumnMapper
          rawRows={spreadsheetData.rawRows}
          headers={spreadsheetData.headers}
          initialMapping={spreadsheetData.initialMapping}
          onConfirm={handleSpreadsheetConfirm}
          onCancel={() => {
            setSpreadsheetData(null)
            if (spreadsheetInputRef.current) spreadsheetInputRef.current.value = ""
          }}
        />
      )}

      {/* STAGING GRID REVIEW (SHARED BY BOTH METHODS) */}
      {extractedRows && (
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex gap-4 items-center">
              <div className="p-3 bg-green-50 rounded-lg text-green-600">
                <FileText className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800">Extraction Successful</h3>
                <p className="text-sm text-slate-500 flex gap-2">
                  Found {extractedRows.length} items loaded into the staging grid.
                </p>
              </div>
            </div>
            <button
              onClick={resetFlow}
              className="text-sm text-slate-500 hover:text-slate-800 px-4 py-2 bg-slate-100 font-medium rounded-lg transition-colors"
            >
              Discard & Start Over
            </button>
          </div>

          <BOQStagingGrid initialRows={extractedRows} onCommit={handleCommit} />
        </div>
      )}

    </div>
  )
}
