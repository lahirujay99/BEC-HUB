'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { requireWriteAccess } from '@/lib/auth-check'

// ------------------------------------------------------------------
// TYPES
// ------------------------------------------------------------------

export type ProjectTask = {
  id: string
  project_id: string
  task_name: string
  duration_days: number
  start_date: string
  end_date: string
  progress: number
  parent_task_id: string | null
  sort_order: number
  is_milestone: boolean
  notes: string | null
  created_at: string
  updated_at: string
}

export type TaskFormData = {
  task_name: string
  start_date: string
  end_date: string
  duration_days: number
  is_milestone: boolean
  progress: number
  parent_task_id?: string | null
  notes?: string
}

// ------------------------------------------------------------------
// GET ALL TASKS
// ------------------------------------------------------------------

export async function getTasks(projectId: string): Promise<ProjectTask[]> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('project_tasks')
    .select('*')
    .eq('project_id', projectId)
    .order('sort_order', { ascending: true })

  if (error) {
    console.error('TASKS FETCH ERROR:', error)
    return []
  }

  return data || []
}

// ------------------------------------------------------------------
// CREATE TASK
// ------------------------------------------------------------------

export async function createTask(projectId: string, taskData: TaskFormData) {
  try {
    await requireWriteAccess(projectId)
    const supabase = await createClient()

    // Get next sort order
    const { data: existing } = await supabase
      .from('project_tasks')
      .select('sort_order')
      .eq('project_id', projectId)
      .order('sort_order', { ascending: false })
      .limit(1)

    const nextOrder = existing && existing.length > 0
      ? (existing[0].sort_order || 0) + 1
      : 1

    const { error } = await supabase
      .from('project_tasks')
      .insert({
        project_id: projectId,
        task_name: taskData.task_name,
        start_date: taskData.start_date,
        end_date: taskData.end_date,
        duration_days: taskData.duration_days,
        is_milestone: taskData.is_milestone,
        progress: taskData.progress || 0,
        parent_task_id: taskData.parent_task_id || null,
        notes: taskData.notes || null,
        sort_order: nextOrder,
      })

    if (error) throw error

    revalidatePath(`/dashboard/projects/${projectId}/programme`)
    return { success: true, message: 'Task created successfully' }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to create task."
    return { success: false, message }
  }
}

// ------------------------------------------------------------------
// UPDATE TASK
// ------------------------------------------------------------------

export async function updateTask(
  taskId: string,
  projectId: string,
  taskData: Partial<TaskFormData>
) {
  try {
    await requireWriteAccess(projectId)
    const supabase = await createClient()

    const { error } = await supabase
      .from('project_tasks')
      .update({
        ...taskData,
        updated_at: new Date().toISOString(),
      })
      .eq('id', taskId)

    if (error) throw error

    revalidatePath(`/dashboard/projects/${projectId}/programme`)
    return { success: true, message: 'Task updated successfully' }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update task."
    return { success: false, message }
  }
}

// ------------------------------------------------------------------
// DELETE TASK
// ------------------------------------------------------------------

export async function deleteTask(taskId: string, projectId: string) {
  try {
    await requireWriteAccess(projectId)
    const supabase = await createClient()

    // Remove parent references from children first
    await supabase
      .from('project_tasks')
      .update({ parent_task_id: null })
      .eq('parent_task_id', taskId)

    const { error } = await supabase
      .from('project_tasks')
      .delete()
      .eq('id', taskId)

    if (error) throw error

    revalidatePath(`/dashboard/projects/${projectId}/programme`)
    return { success: true, message: 'Task deleted' }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to delete task."
    return { success: false, message }
  }
}

// ------------------------------------------------------------------
// UPDATE PROGRESS ONLY
// ------------------------------------------------------------------

export async function updateTaskProgress(
  taskId: string,
  projectId: string,
  progress: number
) {
  try {
    await requireWriteAccess(projectId)
    const supabase = await createClient()

    const { error } = await supabase
      .from('project_tasks')
      .update({
        progress: Math.min(100, Math.max(0, progress)),
        updated_at: new Date().toISOString(),
      })
      .eq('id', taskId)

    if (error) throw error

    revalidatePath(`/dashboard/projects/${projectId}/programme`)
    return { success: true }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update progress."
    return { success: false, message }
  }
}
