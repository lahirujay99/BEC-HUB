import { BOQRow } from "@/lib/schemas/boq-extraction";

export interface StagingRow extends BOQRow {
    id: string;      // Temporary unique ID
    depth: number;   // Nesting depth for UI indentation
    validationErrors: string[];  // Per-row errors (blocking)
    validationWarnings: string[]; // Per-row warnings (non-blocking)
}

export interface ValidationReport {
    errors: { rowId: string; field: string; message: string }[];
    warnings: { rowId: string; field: string; message: string }[];
    stats: {
        totalRows: number;
        headerCount: number;
        leafCount: number;
        provisionalCount: number;
        errorCount: number;
        warningCount: number;
    };
}

/**
 * Intelligently infers WBS depth using AI hints and formatting heuristics.
 * NWSDB BOQs often go 3-4 levels deep before a leaf item.
 */
export function inferDepthFromRows(rows: BOQRow[]): StagingRow[] {
    let currentHeaderDepth = 0;

    return rows.map((row) => {
        let calculatedDepth = 0;

        if (row.is_header) {
            if (row.depth_hint !== undefined) {
                // Trust the AI if it provided a hint
                calculatedDepth = row.depth_hint;
                currentHeaderDepth = calculatedDepth;
            } else {
                // Heuristic Fallback for headers:
                // ALL CAPS = Bill Title (0)
                // Title Case = Class Header (1)
                // Sentence case = Sub-section (2+)
                const desc = row.description || "";
                if (desc === desc.toUpperCase() && desc.length > 3) {
                    calculatedDepth = 0;
                } else if (/^[A-Z0-9]/.test(desc)) {
                    // Check if CESMM3 code starts with a single letter (Class level)
                    if (row.cesmm3_code && /^[A-Z]$/.test(row.cesmm3_code.trim())) {
                        calculatedDepth = 1;
                    } else if (currentHeaderDepth === 0) {
                        calculatedDepth = 1;
                    } else {
                        calculatedDepth = Math.min(currentHeaderDepth + 1, 3);
                    }
                } else {
                    calculatedDepth = Math.min(currentHeaderDepth + 1, 3);
                }
                currentHeaderDepth = calculatedDepth;
            }
        } else {
            // Leaf items are always one level deeper than the current header
            if (row.depth_hint !== undefined) {
                calculatedDepth = row.depth_hint;
            } else {
                calculatedDepth = currentHeaderDepth + 1;
            }
        }

        return {
            ...row,
            id: crypto.randomUUID(),
            depth: calculatedDepth,
            validationErrors: [],
            validationWarnings: [],
        };
    });
}

/**
 * Generates valid ltree paths based on the depth of the rows.
 * ltree paths strictly permit [a-zA-Z0-9_]. Spaces and special characters are stripped.
 */
export function generateLtreePaths(rows: StagingRow[]): (StagingRow & { path: string; sort_order: number })[] {
    const pathCounters: Record<string, number> = {};
    const currentPathStack: string[] = [];
    const usedPaths = new Set<string>();

    return rows.map((row, index) => {
        // Ensure the stack is exactly the size of our current depth
        // If we jump up a level (e.g. from depth 3 to depth 1), we pop the deeper paths
        while (currentPathStack.length > row.depth) {
            currentPathStack.pop();
        }

        // Determine the base path (parent)
        const parentPath = currentPathStack.length > 0 ? currentPathStack[currentPathStack.length - 1] : "";

        // Generate a safe alphanumeric ID for this node
        let nodeKey = "";

        if (row.cesmm3_code) {
            // Clean CESMM3 code to valid ltree characters only (alphanumeric + underscore)
            nodeKey = row.cesmm3_code.replace(/[^a-zA-Z0-9_]/g, "");
        }

        if (!nodeKey) {
            // Create a sequential fallback if no code exists (e.g., 'H01', 'I001')
            const prefix = row.is_header ? 'H' : 'I';
            pathCounters[parentPath] = (pathCounters[parentPath] || 0) + 1;
            nodeKey = `${prefix}${pathCounters[parentPath].toString().padStart(3, '0')}`;
        }

        let newPath = parentPath ? `${parentPath}.${nodeKey}` : nodeKey;

        // Ensure this exact path string is unique in the local set to prevent ltree unique constraint violations
        let suffix = 2;
        const originalPath = newPath;
        while (usedPaths.has(newPath)) {
            newPath = `${originalPath}_${suffix}`; // e.g. B01.001_2
            suffix++;
        }

        usedPaths.add(newPath);

        // Update the stack for the CURRENT depth
        currentPathStack[row.depth] = newPath;

        return {
            ...row,
            path: newPath,
            sort_order: index * 10, // increments of 10 allow for manual UI insertion later
        };
    });
}

/**
 * Validates a finalized set of staging rows and builds an actionable report.
 * UI will use this to block commits and highlight specific inputs.
 */
export function validateStagingData(rows: StagingRow[]): ValidationReport {
    const report: ValidationReport = {
        errors: [],
        warnings: [],
        stats: {
            totalRows: rows.length,
            headerCount: 0,
            leafCount: 0,
            provisionalCount: 0,
            errorCount: 0,
            warningCount: 0,
        }
    };

    let prevDepth = -1;

    rows.forEach((row, i) => {
        row.validationErrors = [];
        row.validationWarnings = [];

        // Statistics
        if (row.is_header) report.stats.headerCount++;
        else report.stats.leafCount++;

        if (row.is_provisional) report.stats.provisionalCount++;

        // 1. Core Rule Validations
        if (!row.description || row.description.trim() === "") {
            const msg = "Description is required";
            row.validationErrors.push("description");
            report.errors.push({ rowId: row.id, field: "description", message: msg });
        }

        if (row.is_header) {
            if (row.qty != null || row.rate != null || row.amount != null) {
                const msg = "Headers cannot have pricing values";
                row.validationErrors.push("rate");
                report.errors.push({ rowId: row.id, field: "rate", message: msg });
            }
        } else {
            // Leaf items
            if (row.is_provisional) {
                if (row.amount == null || row.amount <= 0) {
                    const msg = "Provisional sums require an amount";
                    row.validationErrors.push("amount");
                    report.errors.push({ rowId: row.id, field: "amount", message: msg });
                }
            } else {
                if (row.qty == null || row.rate == null) {
                    const msg = "Missing Quantity or Rate";
                    row.validationErrors.push("qty");
                    report.errors.push({ rowId: row.id, field: "qty", message: msg });
                } else if (row.qty === 0) {
                    const msg = "Quantity is zero (verify if intentional)";
                    row.validationWarnings.push("qty");
                    report.warnings.push({ rowId: row.id, field: "qty", message: msg });
                }

                if (!row.uom || row.uom.trim() === "") {
                    const msg = "Missing UoM";
                    row.validationErrors.push("uom");
                    report.errors.push({ rowId: row.id, field: "uom", message: msg });
                }
            }
        }

        // 2. Hierarchy Validity Checks
        // Depth cannot jump down by more than 1 (e.g. going from depth 0 immediately to depth 2)
        if (row.depth > prevDepth + 1 && prevDepth !== -1) {
            const msg = `Invalid nesting jump (from ${prevDepth} to ${row.depth})`;
            row.validationErrors.push("depth");
            report.errors.push({ rowId: row.id, field: "depth", message: msg });
        }

        // 3. AI Confidence Checks
        if (row.confidence_score < 0.8) {
            row.validationWarnings.push("confidence");
            report.warnings.push({ rowId: row.id, field: "confidence", message: "Low extraction confidence" });
        }

        prevDepth = row.depth;
    });

    report.stats.errorCount = report.errors.length;
    report.stats.warningCount = report.warnings.length;

    return report;
}
