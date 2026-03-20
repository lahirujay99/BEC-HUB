'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { requireWriteAccess } from '@/lib/auth-check'

// ─── Types ───
export interface Category {
    id: string
    name: string
    parent_id: string | null
    project_id: string
    sort_order: number
    children?: Category[]
}

// ─── Get all categories for a project (flat list) ───
export async function getCategories(projectId: string): Promise<Category[]> {
    const supabase = await createClient()

    const { data, error } = await supabase
        .from('inventory_categories')
        .select('*')
        .eq('project_id', projectId)
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true })

    if (error) {
        console.error("CATEGORIES FETCH ERROR:", error)
        return []
    }

    return data || []
}

// ─── Get categories as a tree structure ───
export async function getCategoryTree(projectId: string): Promise<Category[]> {
    const flat = await getCategories(projectId)
    return buildTree(flat)
}

function buildTree(flat: Category[], parentId: string | null = null): Category[] {
    return flat
        .filter(c => c.parent_id === parentId)
        .map(c => ({
            ...c,
            children: buildTree(flat, c.id)
        }))
}

// ─── Create a category ───
export async function createCategory(
    projectId: string,
    name: string,
    parentId?: string | null
) {
    try {
        await requireWriteAccess(projectId)
        const supabase = await createClient()

        const { data, error } = await supabase
            .from('inventory_categories')
            .insert({
                project_id: projectId,
                name: name.trim(),
                parent_id: parentId || null,
            })
            .select()
            .single()

        if (error) throw error

        revalidatePath(`/dashboard/projects/${projectId}/inventory`)
        return { success: true, category: data }
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to create category."
        return { success: false, message }
    }
}

// ─── Delete a category ───
export async function deleteCategory(categoryId: string, projectId: string) {
    try {
        await requireWriteAccess(projectId)
        const supabase = await createClient()

        // Unlink items first (set category_id to null)
        await supabase
            .from('inventory')
            .update({ category_id: null })
            .eq('category_id', categoryId)

        const { error } = await supabase
            .from('inventory_categories')
            .delete()
            .eq('id', categoryId)

        if (error) throw error

        revalidatePath(`/dashboard/projects/${projectId}/inventory`)
        return { success: true }
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to delete category."
        return { success: false, message }
    }
}

// ─── Assign item to category ───
export async function assignItemCategory(
    inventoryId: string,
    categoryId: string | null,
    projectId: string
) {
    try {
        await requireWriteAccess(projectId)
        const supabase = await createClient()

        const { error } = await supabase
            .from('inventory')
            .update({ category_id: categoryId })
            .eq('id', inventoryId)

        if (error) throw error

        revalidatePath(`/dashboard/projects/${projectId}/inventory`)
        return { success: true }
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to assign category."
        return { success: false, message }
    }
}

// ─── Seed default NWSDB categories for a project ───
export async function seedDefaultCategories(projectId: string) {
    try {
        await requireWriteAccess(projectId)
        const supabase = await createClient()

        // Check if categories already exist
        const { count } = await supabase
            .from('inventory_categories')
            .select('*', { count: 'exact', head: true })
            .eq('project_id', projectId)

        if (count && count > 0) {
            return { success: false, message: "Categories already exist for this project" }
        }

        // Default NWSDB category structure
        const structure: Record<string, string[]> = {
            'Pipes': ['PVC Pipes', 'PE Pipes', 'DI Pipes', 'GI Pipes', 'uPVC Pipes'],
            'Fittings': ['PVC Fittings', 'PE Fittings', 'DI Fittings', 'GI Fittings'],
            'Valves': ['Gate Valves', 'Air Valves', 'NRVs', 'Butterfly Valves', 'Sluice Valves'],
            'Civil Materials': ['Cement', 'Aggregates', 'Sand', 'Steel', 'Bricks & Blocks'],
            'Chemicals': ['Treatment Chemicals', 'Testing Chemicals'],
            'Hardware': ['Bolts & Nuts', 'Clamps', 'Gaskets', 'Tools'],
            'Meters & Accessories': ['Water Meters', 'Meter Boxes', 'Meter Accessories'],
            'Electrical': ['Cables', 'Switches', 'Panels', 'Motors'],
            'Other': [],
        }

        for (const [parentName, children] of Object.entries(structure)) {
            const { data: parent } = await supabase
                .from('inventory_categories')
                .insert({ project_id: projectId, name: parentName, parent_id: null })
                .select()
                .single()

            if (parent) {
                for (const childName of children) {
                    await supabase
                        .from('inventory_categories')
                        .insert({ project_id: projectId, name: childName, parent_id: parent.id })
                }
            }
        }

        revalidatePath(`/dashboard/projects/${projectId}/inventory`)
        return { success: true, message: "Default categories created" }
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to seed categories."
        return { success: false, message }
    }
}
