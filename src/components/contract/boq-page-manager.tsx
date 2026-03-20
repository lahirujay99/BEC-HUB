"use client"

import { useState, useRef, useEffect } from "react"
import { Upload, X, Loader2, AlertCircle, FileImage, Image as ImageIcon, Eye, RefreshCw, CheckCircle2, ChevronLeft, ChevronRight, ChevronDown, Play } from "lucide-react"
import { BOQRow } from "@/lib/schemas/boq-extraction"
import { extractBOQPageAction } from "@/lib/actions/boq-extraction"
import { toast } from "sonner"

const compressImage = async (file: File): Promise<File> => {
    return new Promise((resolve) => {
        const img = new Image();
        const url = URL.createObjectURL(file);
        
        img.onload = () => {
            URL.revokeObjectURL(url);
            const canvas = document.createElement('canvas');
            
            // Limit max dimensions to maintain < 4.5MB while preserving enough detail for OCR
            const MAX_WIDTH = 1600;
            const MAX_HEIGHT = 1600;
            let width = img.width;
            let height = img.height;

            if (width > height) {
                if (width > MAX_WIDTH) {
                    height *= MAX_WIDTH / width;
                    width = MAX_WIDTH;
                }
            } else {
                if (height > MAX_HEIGHT) {
                    width *= MAX_HEIGHT / height;
                    height = MAX_HEIGHT;
                }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            
            if (!ctx) return resolve(file); // Fallback to original if canvas fails
            
            // Draw scaled image
            ctx.drawImage(img, 0, 0, width, height);
            
            // Convert to JPEG at 85% quality to save space
            canvas.toBlob((blob) => {
                if (blob) {
                    // Create new file with .jpg extension
                    const newName = file.name.replace(/\.[^/.]+$/, "") + "_compressed.jpg";
                    resolve(new File([blob], newName, { type: 'image/jpeg' }));
                } else {
                    resolve(file); // Fallback to original
                }
            }, 'image/jpeg', 0.85);
        };
        
        img.onerror = () => {
            URL.revokeObjectURL(url);
            resolve(file); // Fallback to original if image fails to load
        };
        
        img.src = url;
    });
};

export type PageStatus = 'empty' | 'ready' | 'processing' | 'done' | 'error'

export interface PageSlot {
    pageNumber: number
    file: File | null
    previewUrl: string | null
    status: PageStatus
    extractedRows: BOQRow[]
    rowCount: number
    confidence: number
    error: string | null
    progressMessage?: string
    progressPercent?: number
}

const CONFIDENCE_THRESHOLD = 0.80

export const getConfidenceBadge = (confidence: number) => {
    if (confidence === 0) return null
    if (confidence === 1.0) return { color: 'bg-indigo-100 text-indigo-700 border-indigo-200', icon: '✅', label: 'Verified' }
    if (confidence >= 0.90) return { color: 'bg-green-100 text-green-700 border-green-200', icon: '🟢', label: 'High' }
    if (confidence >= CONFIDENCE_THRESHOLD) return { color: 'bg-emerald-50 text-emerald-600 border-emerald-200', icon: '🟢', label: 'Good' }
    if (confidence >= 0.60) return { color: 'bg-amber-50 text-amber-700 border-amber-300', icon: '🟡', label: 'Needs Review' }
    return { color: 'bg-red-50 text-red-700 border-red-300', icon: '🔴', label: 'Low — Review Required' }
}

interface BOQPageManagerProps {
    onComplete: (rows: BOQRow[]) => void
}

export function BOQPageManager({ onComplete }: BOQPageManagerProps) {
    // 1. Setup State
    const [pageCount, setPageCount] = useState<number>(0)
    const [pages, setPages] = useState<PageSlot[]>([])
    const [isSetup, setIsSetup] = useState(false)

    // 2. Extraction State
    const [isExtractingGlobal, setIsExtractingGlobal] = useState(false)
    const [extractedCount, setExtractedCount] = useState(0)
    const abortControllerRef = useRef<AbortController | null>(null)

    // 3. Review State
    const [reviewingPage, setReviewingPage] = useState<number | null>(null)

    // 4. Grouping State
    const PAGE_GROUP_SIZE = 25
    const [expandedGroup, setExpandedGroup] = useState<number>(0)

    const bulkInputRef = useRef<HTMLInputElement>(null)

    const pagesRef = useRef(pages)
    useEffect(() => {
        pagesRef.current = pages
    }, [pages])

    // Cleanup object URLs on unmount to prevent memory leaks
    useEffect(() => {
        return () => {
            pagesRef.current.forEach(p => {
                if (p.previewUrl) URL.revokeObjectURL(p.previewUrl)
            })
        }
    }, [])

    // Keyboard shortcuts (Escape to cancel/close)
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                if (reviewingPage !== null) {
                    setReviewingPage(null)
                } else if (isExtractingGlobal && abortControllerRef.current) {
                    abortControllerRef.current.abort()
                    setIsExtractingGlobal(false)
                }
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [reviewingPage, isExtractingGlobal])

    // --- STEP 1: SETUP --- //
    const handleSetupPages = (e: React.FormEvent) => {
        e.preventDefault()
        if (pageCount < 1 || pageCount > 500) {
            toast.error("Please enter a valid page count (1-500)")
            return
        }

        const slots: PageSlot[] = Array.from({ length: pageCount }, (_, i) => ({
            pageNumber: i + 1,
            file: null,
            previewUrl: null,
            status: 'empty',
            extractedRows: [],
            rowCount: 0,
            confidence: 0,
            error: null,
            progressMessage: '',
            progressPercent: 0
        }))
        setPages(slots)
        setIsSetup(true)
    }

    // --- STEP 2: ASSIGNMENT --- //
    const assignFileToSlot = (pageIndex: number, file: File) => {
        if (!file.type.startsWith('image/')) {
            toast.error(`File ${file.name} is not an image.`)
            return
        }

        const url = URL.createObjectURL(file)
        setPages(prev => prev.map((slot, i) =>
            i === pageIndex
                ? { ...slot, file, previewUrl: url, status: 'ready', error: null, extractedRows: [], rowCount: 0, confidence: 0, progressMessage: '', progressPercent: 0 }
                : slot
        ))
    }

    const handleBulkAssign = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []).filter(f => f.type.startsWith('image/'))
        if (files.length === 0) return

        setPages(prev => {
            const updated = [...prev]
            let fileIndex = 0
            for (let i = 0; i < updated.length && fileIndex < files.length; i++) {
                if (updated[i].status === 'empty') {
                    const file = files[fileIndex++]
                    // Cleanup old URL if it somehow existed
                    if (updated[i].previewUrl) URL.revokeObjectURL(updated[i].previewUrl!)

                    updated[i] = {
                        ...updated[i],
                        file,
                        previewUrl: URL.createObjectURL(file),
                        status: 'ready'
                    }
                }
            }
            return updated
        })

        if (bulkInputRef.current) bulkInputRef.current.value = ""
        toast.success(`Assigned ${files.length} images to empty slots.`)
    }

    const removeSlotImage = (pageIndex: number) => {
        setPages(prev => prev.map((slot, i) => {
            if (i === pageIndex) {
                if (slot.previewUrl) URL.revokeObjectURL(slot.previewUrl)
                return { ...slot, file: null, previewUrl: null, status: 'empty', error: null, extractedRows: [], rowCount: 0, confidence: 0 }
            }
            return slot
        }))
    }

    // --- STEP 3: EXTRACTION --- //

    const startExtraction = async (targetIndices?: number[]) => {
        setIsExtractingGlobal(true)
        abortControllerRef.current = new AbortController()

        // If specific indices passed, just run those. Else run all ready/error ones.
        const targets = targetIndices !== undefined
            ? pages.filter((_, i) => targetIndices.includes(i))
            : pages.filter(p => p.status === 'ready' || p.status === 'error')

        for (const page of targets) {
            const index = page.pageNumber - 1

            // Check if cancelled before starting this page
            if (abortControllerRef.current?.signal.aborted) {
                break;
            }

            // Mark as processing
            setPages(prev => prev.map((s, i) =>
                i === index ? { ...s, status: 'processing', error: null } : s
            ))

            // Setup SSE for progress tracking BEFORE triggering the POST
            // In a real system, we'd pass an extractionJobId.
            const sse = new EventSource('/api/ai-extract/progress?jobId=' + Date.now())
            sse.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data)
                    setPages(prev => prev.map((s, i) =>
                        i === index ? { ...s, progressMessage: data.message, progressPercent: data.progressPercent } : s
                    ))
                } catch (e) {
                    // ignore malformed SSE
                }
            }

            try {
                // Compress image to ensure it stays well under Vercel's 4.5MB Serverless Function payload limit
                const compressedFile = await compressImage(page.file!);

                // Prepare FormData instead of dealing with base64 client-side
                const formData = new FormData()
                formData.append('file', compressedFile);

                const response = await fetch('/api/boq-extract', {
                    method: 'POST',
                    body: formData,
                    signal: abortControllerRef.current.signal,
                    // No Content-Type header needed - fetch sets it automatically for FormData with proper boundaries
                })

                if (!response.ok) {
                    const errorData = await response.json()
                    throw new Error(errorData.error || `Server responded with ${response.status}`)
                }

                const result = await response.json()

                if (result.success && result.data) {
                    const rows = result.data.rows
                    const avgConfidence = rows.length > 0
                        ? rows.reduce((sum: number, r: BOQRow) => sum + r.confidence_score, 0) / rows.length
                        : 0

                    setPages(prev => prev.map((s, i) =>
                        i === index ? {
                            ...s,
                            status: 'done',
                            extractedRows: rows,
                            rowCount: rows.length,
                            confidence: avgConfidence,
                            progressMessage: 'Completed',
                            progressPercent: 100
                        } : s
                    ))
                    setExtractedCount(prev => prev + 1)
                } else {
                    setPages(prev => prev.map((s, i) =>
                        i === index ? { ...s, status: 'error', error: result.error || 'Unknown error from pipeline', progressMessage: 'Failed' } : s
                    ))
                }
            } catch (err: any) {
                if (err.name === 'AbortError') {
                    // Revert to ready if cancelled mid-flight
                    setPages(prev => prev.map((s, i) =>
                        i === index ? { ...s, status: 'ready', error: null, progressMessage: '', progressPercent: 0 } : s
                    ))
                } else {
                    setPages(prev => prev.map((s, i) =>
                        i === index ? { ...s, status: 'error', error: err.message, progressMessage: 'Failed' } : s
                    ))
                }
            } finally {
                // Always close the SSE connection
                sse.close()
            }

            // Check again if cancelled during the delay
            if (abortControllerRef.current?.signal.aborted) {
                break;
            }

            // 4-second delay ONLY if processing multiple (free-tier safety)
            if (targets.length > 1 && page.pageNumber !== targets[targets.length - 1].pageNumber) {
                await new Promise(r => setTimeout(r, 4000))
            }
        }

        setIsExtractingGlobal(false)
        abortControllerRef.current = null
    }

    const cancelExtraction = () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort()
        }
        setIsExtractingGlobal(false)
    }

    // --- STEP 4: REVIEW & MERGE --- //

    // Updates a row during per-page review
    const updatePageRow = (pageIndex: number, rowIndex: number, field: string, value: any) => {
        setPages(prev => prev.map((slot, i) => {
            if (i !== pageIndex) return slot
            const updatedRows = [...slot.extractedRows]
            updatedRows[rowIndex] = { ...updatedRows[rowIndex], [field]: value }
            return { ...slot, extractedRows: updatedRows }
        }))
    }

    // Approves the page (sets confidence to 100%)
    const markAsReviewed = (pageIndex: number) => {
        setPages(prev => prev.map((s, i) =>
            i === pageIndex ? { ...s, confidence: 1.0 } : s
        ))
        setReviewingPage(null)
        toast.success(`Page ${pageIndex + 1} marked as human-verified.`)
    }

    const handleLoadToGrid = () => {
        // Only load pages that are 'done'
        const allRows: BOQRow[] = pages
            .filter(p => p.status === 'done')
            .sort((a, b) => a.pageNumber - b.pageNumber)
            .flatMap(p => p.extractedRows)

        onComplete(allRows)
    }

    // --- RENDERERS --- //

    // 1. Initial Setup Screen
    if (!isSetup) {
        return (
            <div className="bg-white p-8 rounded-xl border border-slate-200 text-center flex flex-col items-center max-w-lg mx-auto mt-8 shadow-sm">
                <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center mb-4">
                    <FileImage className="h-8 w-8 text-indigo-600" />
                </div>
                <h2 className="text-xl font-bold text-slate-800 mb-2">Scan & Extract BOQ</h2>
                <p className="text-slate-500 mb-6 text-sm">
                    How many pages are in the BOQ you want to upload? We process them page-by-page to ensure perfect order and high accuracy.
                </p>

                <form onSubmit={handleSetupPages} className="flex flex-col gap-4 w-full">
                    <div>
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 block">
                            Total Page Count
                        </label>
                        <input
                            type="number"
                            min="1"
                            max="500"
                            value={pageCount || ""}
                            onChange={(e) => setPageCount(parseInt(e.target.value) || 0)}
                            className="w-full text-center text-2xl font-bold p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                            placeholder="e.g. 14"
                            autoFocus
                            required
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={pageCount < 1}
                        className="w-full bg-indigo-600 text-white font-medium py-3 rounded-lg hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Set Up Page Slots
                    </button>
                </form>
            </div>
        )
    }

    // 2. Per-Page Review View (Overlay)
    if (reviewingPage !== null) {
        const page = pages[reviewingPage]
        if (!page) return null

        return (
            <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-xl w-full max-w-7xl h-[90vh] flex flex-col overflow-hidden">
                    {/* Header */}
                    <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                        <div className="flex items-center">
                            <div>
                                <h2 className="text-lg font-bold text-slate-800">Reviewing Page {page.pageNumber}</h2>
                                <p className="text-sm text-amber-600 font-medium hidden sm:block">Original extraction confidence: {(page.confidence * 100).toFixed(1)}%</p>
                            </div>

                            {/* Page Navigation */}
                            <div className="flex items-center gap-1 ml-6 pl-6 border-l border-slate-200">
                                <button
                                    onClick={() => setReviewingPage(prev => {
                                        if (prev === null) return null;
                                        let curr = prev - 1;
                                        while (curr >= 0 && pages[curr].status !== 'done') curr--;
                                        return curr >= 0 ? curr : prev;
                                    })}
                                    disabled={!pages.slice(0, reviewingPage).some(p => p.status === 'done')}
                                    className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded-md disabled:opacity-30 transition-colors"
                                    title="Previous Extracted Page"
                                >
                                    <ChevronLeft className="w-5 h-5" />
                                </button>
                                <button
                                    onClick={() => setReviewingPage(prev => {
                                        if (prev === null) return null;
                                        let curr = prev + 1;
                                        while (curr < pages.length && pages[curr].status !== 'done') curr++;
                                        return curr < pages.length ? curr : prev;
                                    })}
                                    disabled={!pages.slice(reviewingPage + 1).some(p => p.status === 'done')}
                                    className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded-md disabled:opacity-30 transition-colors"
                                    title="Next Extracted Page"
                                >
                                    <ChevronRight className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={() => setReviewingPage(null)}
                                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => markAsReviewed(reviewingPage)}
                                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 flex items-center gap-2 shadow-sm"
                            >
                                <CheckCircle2 className="w-4 h-4" /> Approve & Mark Verified
                            </button>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-hidden flex divide-x divide-slate-100">
                        {/* Left: Image Viewer */}
                        <div className="flex-1 bg-slate-100 overflow-auto relative flex items-center justify-center p-4">
                            {page.previewUrl && (
                                <img
                                    src={page.previewUrl}
                                    alt={`Page ${page.pageNumber}`}
                                    className="max-w-full h-auto object-contain bg-white shadow-sm border border-slate-200"
                                />
                            )}
                        </div>

                        {/* Right: Data Editor */}
                        <div className="flex-[1.2] flex flex-col h-full bg-white overflow-hidden">
                            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 text-xs font-medium text-slate-500 uppercase flex gap-4">
                                <span className="w-16">Item No</span>
                                <span className="flex-1">Description</span>
                                <span className="w-16 text-center">Unit</span>
                                <span className="w-24 text-right">Qty</span>
                                <span className="w-28 text-right">Rate</span>
                            </div>
                            <div className="flex-1 overflow-auto p-4 space-y-2">
                                {page.extractedRows.map((row, rIdx) => (
                                    <div key={rIdx} className={`flex gap-3 p-2 rounded-lg border focus-within:ring-1 focus-within:ring-indigo-500 ${row.confidence_score < 0.8 ? 'bg-amber-50 border-amber-200' : 'bg-white border-slate-200'} transition-all`}>
                                        <input
                                            value={row.cesmm3_code || ''}
                                            onChange={e => updatePageRow(reviewingPage, rIdx, 'cesmm3_code', e.target.value)}
                                            className="w-16 text-sm bg-transparent border-none focus:ring-0 p-1 font-mono"
                                            placeholder="Code"
                                        />
                                        <textarea
                                            rows={2}
                                            value={row.description}
                                            onChange={e => updatePageRow(reviewingPage, rIdx, 'description', e.target.value)}
                                            className={`flex-1 text-sm bg-transparent border-none focus:ring-0 p-1 resize-none ${row.is_header ? 'font-bold' : ''}`}
                                            placeholder="Description"
                                        />
                                        <input
                                            value={row.uom || ''}
                                            onChange={e => updatePageRow(reviewingPage, rIdx, 'uom', e.target.value)}
                                            className="w-16 text-sm text-center bg-transparent border-none focus:ring-0 p-1"
                                            placeholder="Unit"
                                        />
                                        <input
                                            type="number"
                                            value={row.qty || ''}
                                            onChange={e => updatePageRow(reviewingPage, rIdx, 'qty', parseFloat(e.target.value) || 0)}
                                            className="w-24 text-sm text-right bg-transparent border-none focus:ring-0 p-1 font-medium"
                                            placeholder="Qty"
                                        />
                                        <input
                                            type="number"
                                            value={row.rate || ''}
                                            onChange={e => updatePageRow(reviewingPage, rIdx, 'rate', parseFloat(e.target.value) || 0)}
                                            className="w-28 text-sm text-right bg-transparent border-none focus:ring-0 p-1 font-medium"
                                            placeholder="Rate"
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    // 3. Main Slot Manager View

    const assignedCount = pages.filter(p => p.file !== null).length
    const readyCount = pages.filter(p => p.status === 'ready' || p.status === 'error').length
    const needsReviewPages = pages.filter(p => p.status === 'done' && p.confidence < CONFIDENCE_THRESHOLD)

    return (
        <div className="space-y-6 animate-in fade-in duration-500">

            {/* Top Bar: Progress & Bulk Actions */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4 sticky top-4 z-20">
                <div>
                    <h2 className="text-xl font-bold text-slate-800">BOQ Page Processor</h2>
                    <div className="flex items-center gap-3 mt-1 text-sm">
                        <span className="text-slate-500">{assignedCount} of {pageCount} pages assigned</span>
                        <div className="w-32 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-slate-800 transition-all duration-500"
                                style={{ width: `${(assignedCount / pageCount) * 100}%` }}
                            />
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto">
                    <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        ref={bulkInputRef}
                        onChange={handleBulkAssign}
                    />

                    {!isExtractingGlobal && (
                        <button
                            onClick={() => bulkInputRef.current?.click()}
                            disabled={assignedCount === pageCount}
                            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors flex-1 md:flex-initial justify-center shadow-sm"
                        >
                            <ImageIcon className="w-4 h-4" /> Bulk Assign Images
                        </button>
                    )}

                    {isExtractingGlobal ? (
                        <button
                            onClick={cancelExtraction}
                            className="flex items-center gap-2 px-6 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors flex-1 md:flex-initial justify-center shadow-sm"
                        >
                            <X className="w-4 h-4" /> Stop Extraction
                        </button>
                    ) : (
                        <button
                            onClick={() => startExtraction()}
                            disabled={readyCount === 0}
                            className="flex items-center gap-2 px-6 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors flex-1 md:flex-initial justify-center shadow-sm"
                        >
                            <RefreshCw className="w-4 h-4" /> Extract {readyCount || ''} Pages
                        </button>
                    )}
                </div>
            </div>

            {/* Warnings Area */}
            {needsReviewPages.length > 0 && !isExtractingGlobal && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 animate-in slide-in-from-top-2">
                    <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                        <h4 className="font-bold text-amber-800">Human Review Recommended</h4>
                        <p className="text-sm text-amber-700 mt-1">
                            {needsReviewPages.length} {needsReviewPages.length === 1 ? 'page has' : 'pages have'} low extraction confidence.
                            We recommend clicking the "Review" button on these pages to verify the numbers before continuing.
                        </p>
                    </div>
                </div>
            )}

            {/* Grouped Slots */}
            <div className="space-y-4">
                {Array.from({ length: Math.ceil(pages.length / PAGE_GROUP_SIZE) }).map((_, groupIndex) => {
                    const groupStart = groupIndex * PAGE_GROUP_SIZE;
                    const groupPages = pages.slice(groupStart, groupStart + PAGE_GROUP_SIZE);

                    const gAssigned = groupPages.filter(p => p.file !== null).length;
                    const gDone = groupPages.filter(p => p.status === 'done').length;
                    const gReady = groupPages.filter(p => p.status === 'ready' || p.status === 'error').length;
                    const isExpanded = expandedGroup === groupIndex;

                    return (
                        <div key={groupIndex} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                            {/* Group Header */}
                            <div
                                className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer select-none"
                                onClick={() => setExpandedGroup(isExpanded ? -1 : groupIndex)}
                            >
                                <div className="flex items-center gap-6">
                                    <div className="flex flex-col gap-1.5">
                                        <h3 className="font-bold text-slate-800">
                                            Pages {groupStart + 1} – {Math.min(groupStart + PAGE_GROUP_SIZE, pages.length)}
                                        </h3>
                                        <div className="w-32 h-1.5 bg-slate-200 rounded-full overflow-hidden opacity-80">
                                            <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${(gDone / groupPages.length) * 100}%` }} />
                                        </div>
                                    </div>
                                    <div className="flex gap-2 hidden sm:flex">
                                        <span className="text-xs font-medium bg-white border px-2 py-0.5 rounded-full text-slate-600 shadow-sm">
                                            {gAssigned}/{groupPages.length} Assigned
                                        </span>
                                        <span className={`text-xs font-medium border px-2 py-0.5 rounded-full shadow-sm ${gDone === groupPages.length ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-white text-slate-500'}`}>
                                            {gDone}/{groupPages.length} Extracted
                                        </span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    {gReady > 0 && !isExtractingGlobal && (
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setExpandedGroup(groupIndex);
                                                const groupReadyIndices = groupPages
                                                    .map((p, i) => (p.status === 'ready' || p.status === 'error' ? groupStart + i : -1))
                                                    .filter(i => i !== -1);

                                                if (groupReadyIndices.length > 0) {
                                                    startExtraction(groupReadyIndices);
                                                }
                                            }}
                                            className="px-3 py-1.5 text-xs font-medium bg-indigo-100 text-indigo-700 hover:bg-indigo-200 rounded-lg flex items-center gap-1.5 transition-colors shadow-sm"
                                        >
                                            <Play className="w-3.5 h-3.5" /> Extract Group
                                        </button>
                                    )}
                                    <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                </div>
                            </div>

                            {/* Group Body */}
                            {isExpanded && (
                                <div className="p-4 border-t border-slate-100 bg-slate-50/50">
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                        {groupPages.map((slot, localIndex) => {
                                            const index = groupStart + localIndex;
                                            const badge = getConfidenceBadge(slot.confidence)

                                            return (
                                                <div
                                                    key={index}
                                                    className={`
                                                        relative bg-white rounded-xl border-2 transition-all p-4 flex flex-col h-64
                                                        ${slot.status === 'processing' ? 'border-indigo-400 bg-indigo-50/10' : ''}
                                                        ${slot.status === 'error' ? 'border-red-300 bg-red-50/10' : ''}
                                                        ${slot.status === 'done' ? 'border-slate-200 shadow-sm' : ''}
                                                        ${slot.status === 'empty' ? 'border-dashed border-slate-300 hover:border-indigo-300 cursor-pointer' : ''}
                                                        ${slot.status === 'ready' ? 'border-slate-200 hover:border-indigo-300 shadow-sm' : ''}
                                                    `}
                                                    onClick={() => {
                                                        if (slot.status === 'empty') {
                                                            const input = document.createElement('input')
                                                            input.type = 'file'
                                                            input.accept = 'image/*'
                                                            input.onchange = (e) => {
                                                                const file = (e.target as HTMLInputElement).files?.[0]
                                                                if (file) assignFileToSlot(index, file)
                                                            }
                                                            input.click()
                                                        }
                                                    }}
                                                >
                                                    {/* Header */}
                                                    <div className="flex justify-between items-start mb-3">
                                                        <span className={`font-bold text-lg ${slot.status === 'empty' ? 'text-slate-300' : 'text-slate-700'}`}>
                                                            Page {slot.pageNumber}
                                                        </span>

                                                        {slot.status === 'empty' && (
                                                            <span className="text-xs font-medium bg-slate-100 text-slate-500 px-2 py-1 rounded">Empty</span>
                                                        )}
                                                        {slot.status === 'ready' && (
                                                            <span className="text-xs font-medium bg-slate-100 text-slate-600 px-2 py-1 rounded">Ready</span>
                                                        )}
                                                        {slot.status === 'processing' && (
                                                            <div className="flex bg-indigo-100 text-indigo-700 px-2 py-1 rounded items-center gap-1.5 min-w-0 max-w-[150px]">
                                                                <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                                                                <div className="flex flex-col min-w-0">
                                                                    <span className="text-[10px] font-bold leading-none truncate">{slot.progressPercent}%</span>
                                                                </div>
                                                            </div>
                                                        )}
                                                        {slot.status === 'error' && (
                                                            <span className="text-xs font-medium bg-red-100 text-red-700 px-2 py-1 rounded">Failed</span>
                                                        )}
                                                        {slot.status === 'done' && badge && (
                                                            <span className={`text-xs font-medium px-2 py-1 rounded flex items-center gap-1 border ${badge.color}`}>
                                                                {badge.icon} {badge.label}
                                                            </span>
                                                        )}
                                                    </div>

                                                    {/* Image Preview Area */}
                                                    <div className="flex-1 bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-center overflow-hidden relative group">
                                                        {slot.previewUrl ? (
                                                            <>
                                                                <img src={slot.previewUrl} alt={`Page ${slot.pageNumber}`} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />

                                                                {/* Overlay Actions */}
                                                                {(slot.status === 'ready' || slot.status === 'error') && !isExtractingGlobal && (
                                                                    <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 backdrop-blur-sm">
                                                                        <button
                                                                            onClick={(e) => { e.stopPropagation(); removeSlotImage(index); }}
                                                                            className="p-2 bg-red-500 hover:bg-red-600 text-white rounded-full shadow-sm tooltip"
                                                                            title="Remove image"
                                                                        >
                                                                            <X className="w-4 h-4" />
                                                                        </button>
                                                                        {slot.status === 'error' && (
                                                                            <button
                                                                                onClick={(e) => { e.stopPropagation(); startExtraction([index]); }}
                                                                                className="p-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-full shadow-sm"
                                                                                title="Retry extraction"
                                                                            >
                                                                                <RefreshCw className="w-4 h-4" />
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                )}

                                                                {/* Processing overlay text label */}
                                                                {slot.status === 'processing' && (
                                                                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-indigo-900/90 to-transparent p-3 pt-8 pb-4 z-10">
                                                                        <p className="text-white text-[11px] font-medium truncate drop-shadow-md text-center">
                                                                            {slot.progressMessage || "Extracting data..."}
                                                                        </p>
                                                                        <div className="w-full bg-indigo-950/50 h-1.5 rounded-full mt-2 overflow-hidden border border-indigo-500/30">
                                                                            <div className="bg-indigo-400 h-full rounded-full transition-all duration-300" style={{ width: `${slot.progressPercent || 0}%` }} />
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </>
                                                        ) : (
                                                            <div className="text-center flex flex-col items-center justify-center text-slate-400 group-hover:text-indigo-500 transition-colors p-4">
                                                                <Upload className="w-6 h-6 mb-2" />
                                                                <span className="text-xs font-medium mb-1">Click to assign photo</span>
                                                                <span className="text-[10px]/tight text-slate-400 max-w-[120px]">
                                                                    Or use Bulk Assign button above
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Footer Status Area */}
                                                    {slot.status === 'done' && (
                                                        <div className="mt-3 text-xs flex justify-between items-center text-slate-500 bg-emerald-50/50 p-2 rounded border border-emerald-100">
                                                            <span className="font-semibold text-emerald-700">{slot.rowCount} rows extracted</span>
                                                            <span className="font-medium">{(slot.confidence * 100).toFixed(0)}% conf.</span>
                                                        </div>
                                                    )}

                                                    {slot.status === 'error' && (
                                                        <div className="mt-3 text-[10px] leading-tight text-red-600 bg-red-50 p-2 rounded border border-red-100 truncate">
                                                            {slot.error}
                                                        </div>
                                                    )}

                                                    {/* Review Button Overlay for ALL Done Pages */}
                                                    {slot.status === 'done' && (
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); setReviewingPage(index); }}
                                                            className={`absolute bottom-3 left-1/2 -translate-x-1/2 text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-md flex items-center gap-1.5 z-10 border transition-all duration-300 ${slot.confidence < CONFIDENCE_THRESHOLD
                                                                ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/20 animate-pulse hover:animate-none border-amber-600'
                                                                : 'bg-indigo-500 hover:bg-indigo-600 shadow-indigo-500/20 border-indigo-600 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0'
                                                                }`}
                                                        >
                                                            <Eye className="w-3.5 h-3.5" />
                                                            {slot.confidence < CONFIDENCE_THRESHOLD ? 'Review Page' : 'View / Edit'}
                                                        </button>
                                                    )}
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            )
                            }
                        </div>
                    )
                })}
            </div>

            {/* Bottom Continue Bar */}
            {
                pages.filter(p => p.status === 'done').length > 0 && (
                    <div className="bg-slate-800 p-6 rounded-xl flex flex-col sm:flex-row justify-between items-center gap-4 text-white shadow-xl mt-12 animate-in slide-in-from-bottom-4 zoom-in-95">
                        <div>
                            <h3 className="font-bold text-lg">Extraction Summary</h3>
                            <p className="text-slate-300 text-sm mt-1">
                                {pages.filter(p => p.status === 'done').reduce((sum, p) => sum + p.rowCount, 0)} total rows extracted across {pages.filter(p => p.status === 'done').length} successful pages.
                            </p>
                        </div>

                        <button
                            onClick={handleLoadToGrid}
                            disabled={isExtractingGlobal}
                            className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-900 font-bold rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shadow-sm"
                        >
                            Review Data in Staging Grid →
                        </button>
                    </div>
                )
            }
        </div>
    )
}
