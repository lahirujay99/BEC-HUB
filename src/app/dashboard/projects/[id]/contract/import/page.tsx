"use client"

import { useState, useRef } from "react"
import { useParams, useRouter } from "next/navigation"
import { Upload, FileText, Loader2, AlertCircle, Camera } from "lucide-react"
import { BOQStagingGrid } from "@/components/contract/boq-staging-grid"
import { BOQRow } from "@/lib/schemas/boq-extraction"
import { extractMultipleBOQPagesAction } from "@/lib/actions/boq-import"
import { commitBOQAction } from "@/lib/actions/boq-management"
import { toast } from "sonner"

export default function BOQImportPage() {
  const params = useParams()
  const router = useRouter()
  const projectId = params.id as string

  const [extractedRows, setExtractedRows] = useState<BOQRow[] | null>(null)
  const [isExtracting, setIsExtracting] = useState(false)
  const [uploadProgress, setUploadProgress] = useState("")

  const fileInputRef = useRef<HTMLInputElement>(null)

  // Convert File to Base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        // Split off the generic prefix to get strict base64
        resolve(result.split(',')[1]);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    setIsExtracting(true)
    setExtractedRows(null)

    try {
      const pagesToProcess: { base64Image: string; mimeType: string }[] = []

      for (let i = 0; i < files.length; i++) {
        setUploadProgress(`Preparing page ${i + 1} of ${files.length}...`)
        const file = files[i]

        // We ensure only images are processed right now since Gemini requires it
        // A full feature would convert PDF -> Images here or send PDF to Gemini
        if (!file.type.startsWith('image/')) {
          toast.error(`File ${file.name} is not an image. Please upload screenshots/scans.`)
          continue
        }

        const base64 = await fileToBase64(file)
        pagesToProcess.push({ base64Image: base64, mimeType: file.type })
      }

      setUploadProgress(`AI analyzing ${pagesToProcess.length} pages.This may take a minute...`)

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

  const handleCommit = async (data: any[]) => {
    try {
      const result = await commitBOQAction(projectId, data)
      if (result.success) {
        toast.success("BOQ successfully imported!")
        // Navigate back to the main contract page
        router.push(`/ dashboard / projects / ${projectId}/contract?tab=boq`)
      } else {
        toast.error(result.error)
      }
    } catch (err) {
      toast.error("An unexpected error occurred.")
    }
  }

  return (
    <div className="space-y-6">

      {!extractedRows && (
        <div className="bg-white p-8 rounded-xl border border-dashed border-slate-300 text-center flex flex-col items-center max-w-2xl mx-auto mt-12">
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
              onChange={handleFileUpload}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isExtracting}
              className="flex items-center justify-center gap-2 bg-indigo-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-indigo-700 transition disabled:opacity-70"
            >
              {isExtracting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
              {isExtracting ? "Extracting..." : "Select Images/Photos"}
            </button>
          </div>

          {isExtracting && (
            <div className="mt-6 flex flex-col items-center gap-2 text-indigo-600 font-medium">
              <span className="animate-pulse">{uploadProgress}</span>
              <p className="text-xs text-slate-400 font-normal max-w-xs leading-relaxed">
                We are processing sequentially to stay within the free tier rate limits (15 pages/minute).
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

      {extractedRows && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex gap-4 items-center">
              <div className="p-3 bg-green-50 rounded-lg text-green-600">
                <FileText className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800">Extraction Successful</h3>
                <p className="text-sm text-slate-500 flex gap-2">
                  Found {extractedRows.length} items across the uploaded pages.
                </p>
              </div>
            </div>
            <button
              onClick={() => setExtractedRows(null)}
              className="text-sm text-slate-500 hover:text-slate-800 px-4 py-2 bg-slate-100 font-medium rounded-lg"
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
