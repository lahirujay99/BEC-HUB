import { BOQRow } from "@/lib/schemas/boq-extraction";

export interface StagingRow extends BOQRow {
    id: string;      // Temporary unique ID
    depth: number;   // Nesting depth for UI indentation
}

/**
 * Basic heuristic to assign depths and parent hierarchy to flat BOQ rows.
 * Users will adjust depths manually in the staging grid if the heuristic is wrong.
 */
export function initializeStagingRows(rows: BOQRow[]): StagingRow[] {
    let currentHeaderDepth = 0;

    return rows.map((row) => {
        // Basic heuristic: 
        // Usually, real BOQs have multiple header levels. 
        // This simple logic puts headers at depth 0, and items at depth 1.
        // In a mature system, users will use "Indent/Outdent" buttons to fix misalignments.

        if (row.is_header) {
            return {
                ...row,
                id: crypto.randomUUID(),
                depth: 0,
            };
        } else {
            return {
                ...row,
                id: crypto.randomUUID(),
                depth: 1,
            };
        }
    });
}

/**
 * Generates valid ltree paths based on the depth of the rows.
 * For example:
 * depth 0 -> 'B01'
 * depth 1 -> 'B01.001'
 * depth 2 -> 'B01.001.001'
 */
export function generatePaths(rows: StagingRow[]): (StagingRow & { path: string; sort_order: number })[] {
    const pathCounters: Record<string, number> = {};
    const currentPathStack: string[] = [];
    const usedPaths = new Set<string>();

    return rows.map((row, index) => {
        // Ensure the stack is the right length for the current depth
        while (currentPathStack.length > row.depth) {
            currentPathStack.pop();
        }

        // Determine the base path (parent)
        const parentPath = currentPathStack.length > 0 ? currentPathStack[currentPathStack.length - 1] : "";

        // Generate a safe alphanumeric ID for this node
        // Replacing spaces and special chars, grabbing first word or using index
        let nodeKey = row.cesmm3_code?.replace(/[^a-zA-Z0-9]/g, "") || "";

        if (!nodeKey) {
            // Create a sequential fallback like 'H01', 'I001'
            const prefix = row.is_header ? 'H' : 'I';
            pathCounters[parentPath] = (pathCounters[parentPath] || 0) + 1;
            nodeKey = `${prefix}${pathCounters[parentPath].toString().padStart(3, '0')}`;
        }

        let newPath = parentPath ? `${parentPath}.${nodeKey}` : nodeKey;

        // Deduplicate path if we have seen it before in this transaction
        let suffix = 1;
        const originalPath = newPath;
        while (usedPaths.has(newPath)) {
            newPath = `${originalPath}_${suffix}`;
            suffix++;
        }

        usedPaths.add(newPath);

        // Push this path to the stack for subsequent children
        currentPathStack[row.depth] = newPath;

        return {
            ...row,
            path: newPath,
            sort_order: index * 10, // increments of 10 to allow easy insertion later
        };
    });
}
