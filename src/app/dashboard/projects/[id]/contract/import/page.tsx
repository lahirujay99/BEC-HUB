"use client"

import { useState, useRef } from "react"
import { useParams, useRouter } from "next/navigation"
import { Upload, FileText, Loader2, AlertCircle, Camera, FileSpreadsheet, ArrowLeft } from "lucide-react"
import { BOQStagingGrid } from "@/components/contract/boq-staging-grid"
import { BOQRow } from "@/lib/schemas/boq-extraction"
import { extractMultipleBOQPagesAction } from "@/lib/actions/boq-import"
import { commitBOQAction } from "@/lib/actions/boq-management"
import { parseSpreadsheet, ColumnMapping } from "@/lib/utils/boq-spreadsheet-parser"
import { BOQColumnMapper } from "@/components/contract/boq-column-mapper"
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

  const fileInputRef = useRef<HTMLInputElement>(null)
  const spreadsheetInputRef = useRef<HTMLInputElement>(null)

  // --- CAMERA / AI EXTRACTION --- //
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result.split(',')[1]);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleCameraUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    setIsExtracting(true)
    setExtractedRows(null)

    try {
      const pagesToProcess: { base64Image: string; mimeType: string }[] = []

      for (let i = 0; i < files.length; i++) {
        setUploadProgress(`Preparing page ${i + 1} of ${files.length}...`)
        const file = files[i]

        if (!file.type.startsWith('image/')) {
          toast.error(`File ${file.name} is not an image. Please upload screenshots/scans.`)
          continue
        }

        const base64 = await fileToBase64(file)
        pagesToProcess.push({ base64Image: base64, mimeType: file.type })
      }

      setUploadProgress(`AI analyzing ${pagesToProcess.length} pages. This may take a minute...`)

      const result = await extractMultipleBOQPagesAction(pagesToProcess)

      if (!result.success && result.errors.length === pagesToProcess.length) {
        throw new Error(result.errors[0]?.error || "Failed entirely")
      }

      if (result.errors.length > 0) {
        toast.warning(`Processed with errors on ${result.errors.length} pages.`)
      } else {
        toast.success("AI Extraction Complete!")
      }

      setExtractedRows(result.data.rows)
    } catch (err: any) {
      toast.error(err.message || "Something went wrong during extraction.")
    } finally {
      setIsExtracting(false)
      setUploadProgress("")
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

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

      {/* CAMERA METHOD UI */}
      {importMethod === 'camera' && !extractedRows && (
        <div className="bg-white p-8 rounded-xl border border-dashed border-slate-300 text-center flex flex-col items-center max-w-2xl mx-auto mt-8">
          <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center mb-4">
            <Camera className="h-8 w-8 text-indigo-600" />
          </div>
          <h2 className="text-xl font-bold text-slate-800 mb-2">Scan & Extract BOQ</h2>
          <p className="text-slate-500 mb-6 max-w-md">
            Upload images or photos of the Bill of Quantities. Our AI (Gemini 2.5 Flash-Lite) will automatically extract the structure, line items, and rates.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 w-full justify-center">
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              ref={fileInputRef}
              onChange={handleCameraUpload}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isExtracting}
              className="flex items-center justify-center gap-2 bg-indigo-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-indigo-700 transition disabled:opacity-70 shadow-sm"
            >
              {isExtracting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
              {isExtracting ? "Extracting..." : "Select Images/Photos"}
            </button>
          </div>

          {isExtracting && (
            <div className="mt-6 flex flex-col items-center gap-2 text-indigo-600 font-medium">
              <span className="animate-pulse">{uploadProgress}</span>
              <p className="text-xs text-slate-400 font-normal max-w-xs leading-relaxed">
                Processing sequentially to stay within free tier rate limits (15 pages/min).
              </p>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-slate-100 flex items-start gap-3 text-left w-full text-sm text-slate-600">
            <AlertCircle className="h-5 w-5 text-amber-500 shrink-0" />
            <div>
              <p className="font-medium text-slate-800">For best accuracy:</p>
              <ul className="list-disc pl-4 mt-1 space-y-1 text-slate-500">
                <li>Ensure photos are well-lit and in focus.</li>
                <li>Capture the full width of the table.</li>
                <li>Upload pages in order from first to last.</li>
              </ul>
            </div>
          </div>
        </div>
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
