import * as XLSX from "xlsx"
import { BOQRow } from "@/lib/schemas/boq-extraction"

/**
 * Common column header keywords to auto-match spreadsheet columns to BOQRow fields
 */
const KEYWORD_MAP: Record<keyof Omit<BOQRow, "is_header" | "confidence_score">, string[]> = {
    cesmm3_code: ["code", "cesmm", "item code", "item no", "ref", "no.", "number"],
    description: ["description", "item description", "particulars", "work item", "item"],
    uom: ["uom", "unit", "unit of measure", "measure"],
    qty: ["qty", "quantity", "billed qty"],
    rate: ["rate", "unit rate", "price", "rate (lkr)", "lkr"],
    amount: ["amount", "total", "sum", "value", "lump sum"],
    is_provisional: ["provisional", "p.sum", "prov"],
    depth_hint: ["level", "depth", "indent"]
}

export type ColumnMapping = Record<keyof Omit<BOQRow, "is_header" | "confidence_score">, string | null>

export interface ParsedSpreadsheetResult {
    rows: any[] // Raw JSON objects from the sheet
    headers: string[] // All column headers found
    suggestedMapping: ColumnMapping // Auto-detected mapping based on keywords
}

/**
 * Extracts raw rows and headers from an ArrayBuffer using SheetJS.
 * It also suggests a column mapping based on header keywords.
 */
export async function parseSpreadsheet(arrayBuffer: ArrayBuffer): Promise<ParsedSpreadsheetResult> {
    const workbook = XLSX.read(arrayBuffer, { type: "array" })
    
    // Assume the first sheet is the target
    const sheetName = workbook.SheetNames[0]
    const worksheet = workbook.Sheets[sheetName]
    
    // Convert to array of arrays first to easily get headers
    const rawData = XLSX.utils.sheet_to_json<string[]>(worksheet, { header: 1 })
    
    if (!rawData || rawData.length === 0) {
        throw new Error("The spreadhseet appears to be empty.")
    }

    // Find the header row (assume it's within the first 10 rows and has the most columns with strings)
    let headerRowIndex = 0
    let maxCols = 0

    for (let i = 0; i < Math.min(10, rawData.length); i++) {
        const row = rawData[i]
        if (!row) continue
        const stringColsCount = row.filter(cell => typeof cell === "string" && cell.trim() !== "").length
        if (stringColsCount > maxCols) {
            maxCols = stringColsCount
            headerRowIndex = i
        }
    }

    if (maxCols === 0) {
        throw new Error("Could not detect any headers in the spreadsheet.")
    }

    // The headers
    const headers = rawData[headerRowIndex].map(h => String(h || "").trim())
    
    // Now get JSON objects using this specific row as the header
    const jsonData = XLSX.utils.sheet_to_json<any>(worksheet, { 
        range: headerRowIndex,
        defval: "" 
    })

    // Suggest mapping
    const suggestedMapping: ColumnMapping = {
        cesmm3_code: null,
        description: null,
        uom: null,
        qty: null,
        rate: null,
        amount: null,
        is_provisional: null,
        depth_hint: null
    }

    const availableHeaders = [...headers].filter(h => h.length > 0)

    for (const [field, keywords] of Object.entries(KEYWORD_MAP)) {
        for (const header of availableHeaders) {
            const lowerHeader = header.toLowerCase()
            if (keywords.some(kw => lowerHeader.includes(kw))) {
                suggestedMapping[field as keyof typeof suggestedMapping] = header
                // Remove header from available so it's not mapped twice
                const index = availableHeaders.indexOf(header)
                if (index > -1) availableHeaders.splice(index, 1)
                break
            }
        }
    }

    return {
        rows: jsonData,
        headers: headers.filter(h => h.length > 0), // Remove empty header strings
        suggestedMapping
    }
}

/**
 * Applies a specific mapping to the raw rows and returns valid BOQRows.
 * Smartly flags rows as headers if QTY and RATE are both blank/zero.
 */
export function applyMappingToRows(rawRows: any[], mapping: ColumnMapping): BOQRow[] {
    return rawRows.map(row => {
        // Extract mapped values safely
        const code = mapping.cesmm3_code ? row[mapping.cesmm3_code] : ""
        const rawDesc = mapping.description ? row[mapping.description] : ""
        const uom = mapping.uom ? row[mapping.uom] : ""
        const rawQty = mapping.qty ? row[mapping.qty] : ""
        const rawRate = mapping.rate ? row[mapping.rate] : ""

        // Skip rows with absolutely no description (like totally blank trailing rows)
        if (!rawDesc || String(rawDesc).trim() === "") {
            return null
        }

        // Clean values
        const description = String(rawDesc).trim()
        const cesmm3_code = code ? String(code).trim() : undefined
        const cleanUom = uom ? String(uom).trim() : undefined
        
        // Parse numerics
        const qty = parseFloat(String(rawQty).replace(/,/g, "")) || 0
        const rate = parseFloat(String(rawRate).replace(/,/g, "")) || 0

        // Header detection heuristic: if description exists but no qty or rate, it's usually a section header
        const is_header = (qty === 0 && rate === 0 && (!cleanUom || cleanUom === ""))

        return {
            cesmm3_code,
            description,
            uom: is_header ? undefined : cleanUom,
            qty: is_header ? undefined : qty,
            rate: is_header ? undefined : rate,
            is_header,
            confidence_score: 1.0 // Data from spreadsheet is 100% literal (no OCR guessing)
        } as BOQRow
    }).filter(row => row !== null) as BOQRow[]
}
