'use server'

import { createClient } from '@/utils/supabase/server'
import { endOfMonth, format, parse } from 'date-fns'
import { getProjectBOQProgressAction } from '@/lib/actions/boq-queries'

export type ProgressReportResult = {
    hasData: boolean;
    totalLogs: number;
    workingDays: number;
    totalPipeLaidMeters: number;
    weather: Record<string, number>;
    activitySummary: { name: string, entryCount: number, avgProgress: number, chainages: string }[];
    labourSummary: { category: string, totalManDays: number }[];
    equipmentSummary: { name: string, totalHours: number }[];
    highlights: { date: string, text: string }[];
    boqCertifiedThisMonth?: number;
    boqCumulativeProgress?: number;
    spi?: number;
}

export async function getMonthlyProgressReport(projectId: string, year: string, month: string): Promise<ProgressReportResult> {
    const supabase = await createClient()

    // 1. Calculate Start and End Dates
    const startDateStr = `${year}-${month.padStart(2, '0')}-01`
    const startDate = parse(startDateStr, 'yyyy-MM-dd', new Date())
    const endDateStr = format(endOfMonth(startDate), 'yyyy-MM-dd')

    // 2. Fetch Daily Logs for the Month
    const { data: logs } = await supabase
        .from('daily_logs')
        .select('*')
        .eq('project_id', projectId)
        .gte('date', startDateStr)
        .lte('date', endDateStr)

    if (!logs || logs.length === 0) {
        return {
            hasData: false,
            totalLogs: 0,
            workingDays: 0,
            totalPipeLaidMeters: 0,
            weather: {} as Record<string, number>,
            activitySummary: [] as { name: string, entryCount: number, avgProgress: number, chainages: string }[],
            labourSummary: [] as { category: string, totalManDays: number }[],
            equipmentSummary: [] as { name: string, totalHours: number }[],
            highlights: [] as { date: string, text: string }[]
        }
    }

    // Extract log IDs to fetch sub-tables
    const logIds = logs.map(l => l.id)

    // 3. Fetch related Labour, Equipment, and Material Usage
    const [
        { data: labourData },
        { data: equipmentData },
        { data: materialData }
    ] = await Promise.all([
        supabase.from('daily_labour').select('*').in('log_id', logIds),
        supabase.from('daily_equipment').select('*').in('log_id', logIds),
        supabase.from('daily_material_usage').select('*, inventory:inventory_id(item_name, unit)').in('log_id', logIds)
    ])

    // 4. Process Activity Types & Pipe Laying
    const activities: Record<string, { count: number, progressSum: number, chainages: Set<string> }> = {}

    // Calculate precise pipe laying metrics via consumed materials
    let totalPipeLaidMeters = 0

    if (materialData) {
        materialData.forEach(mat => {
            const inv = mat.inventory as any
            if (!inv || !inv.item_name) return

            const itemName = inv.item_name.toLowerCase()
            const unit = (inv.unit || '').toLowerCase().trim()

            // Check if item is a pipe
            if (itemName.includes('pipe') || itemName.includes('pe 100') || itemName.includes('pvc')) {
                let lengthPerUnit = 0
                if (unit === 'm' || unit === 'meter' || unit === 'meters' || unit === 'lm') {
                    lengthPerUnit = 1 // Already in meters
                } else {
                    // Parse length from name, e.g., "DI Pipe 250mm x 12m" matches "12"
                    const match = inv.item_name.match(/(?:^|\s|x|-|_|X)(\d+(?:\.\d+)?)\s*(?:m|mtr|meter|meters)\b/i)
                    if (match) {
                        lengthPerUnit = Number(match[1])
                    } else if (unit.startsWith('no') || unit === 'pcs' || unit === 'pieces' || unit === 'lengths') {
                        lengthPerUnit = 0 // Needs manual checking or fallback
                    }
                }
                totalPipeLaidMeters += (Number(mat.quantity_used) * lengthPerUnit)
            }
        })
    }

    logs.forEach(log => {
        const actType = log.activity_type?.trim() || 'Uncategorized'

        if (!activities[actType]) {
            activities[actType] = { count: 0, progressSum: 0, chainages: new Set() }
        }

        activities[actType].count++
        if (log.progress_percentage) {
            activities[actType].progressSum += Number(log.progress_percentage)
        }
        if (log.section_chainage) {
            // Split by comma in case multiple are recorded
            log.section_chainage.split(',').forEach((c: string) => {
                if (c.trim()) activities[actType].chainages.add(c.trim())
            })
        }
    })

    // Format activity summary for UI
    const activitySummary = Object.entries(activities).map(([name, data]) => ({
        name,
        entryCount: data.count,
        avgProgress: data.count > 0 ? Math.round(data.progressSum / data.count) : 0,
        chainages: Array.from(data.chainages).join(', ')
    })).sort((a, b) => b.entryCount - a.entryCount)

    // 5. Working Days & Weather
    const uniqueDates = new Set(logs.map(l => l.date))
    const workingDays = uniqueDates.size

    const weatherCount = logs.reduce((acc, log) => {
        const w = log.weather_condition || 'sunny'
        acc[w] = (acc[w] || 0) + 1
        return acc
    }, {} as Record<string, number>)

    // 6. Labour Summary
    const labourSummary = (labourData || []).reduce((acc, curr) => {
        const cat = curr.category || 'General'
        acc[cat] = (acc[cat] || 0) + (Number(curr.count) || 0)
        return acc
    }, {} as Record<string, number>)

    // 7. Equipment Summary
    const equipmentSummary = (equipmentData || []).reduce((acc, curr) => {
        const name = curr.equipment_name || 'Unknown'
        acc[name] = (acc[name] || 0) + (Number(curr.hours_worked) || 0)
        return acc
    }, {} as Record<string, number>)

    // 8. Work Description Highlights (random sample or longest ones)
    const highlights = logs
        .filter(l => l.work_description && l.work_description.length > 20)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 8)
        .map(l => ({ date: l.date, text: l.work_description }))

    // 9. Extra Enterprise Metrics (BOQ)
    const { data: monthIpcs } = await supabase
        .from('ipc_headers')
        .select('net_payment_due')
        .eq('project_id', projectId)
        .gte('period_end', startDateStr)
        .lte('period_end', endDateStr + 'T23:59:59')
        .in('status', ['Certified', 'Paid'])

    const boqCertifiedThisMonth = (monthIpcs || []).reduce((sum, ipc) => sum + (Number(ipc.net_payment_due) || 0), 0)

    const boqRes = await getProjectBOQProgressAction(projectId)
    const boqCumulativeProgress = boqRes.data?.physicalProgress || 0
    const spi = boqRes.data?.spi || 0

    return {
        hasData: true,
        totalLogs: logs.length,
        workingDays,
        totalPipeLaidMeters,
        weather: weatherCount,
        activitySummary,
        labourSummary: (Object.entries(labourSummary).map(([category, count]) => ({ category, totalManDays: Number(count) })))
            .sort((a, b) => b.totalManDays - a.totalManDays),
        equipmentSummary: (Object.entries(equipmentSummary).map(([name, hours]) => ({ name, totalHours: Number(hours) })))
            .sort((a, b) => b.totalHours - a.totalHours),
        highlights,
        boqCertifiedThisMonth,
        boqCumulativeProgress,
        spi
    }
}

export type InventoryReportResult = {
    hasData: boolean;
    totalConsumedValue: number;
    totalReceivedValue: number;
    totalItemsWithMovement: number;
    categorySummary: { name: string, value: number }[];
    topConsumed: any[];
    items: any[];
}

export async function getMonthlyInventoryReport(projectId: string, year: string, month: string): Promise<InventoryReportResult> {
    const supabase = await createClient()

    // 1. Calculate Start and End Dates
    const startDateStr = `${year}-${month.padStart(2, '0')}-01`
    const startDate = parse(startDateStr, 'yyyy-MM-dd', new Date())
    const endDateStr = format(endOfMonth(startDate), 'yyyy-MM-dd')

    const emptyInventoryReturn = {
        hasData: false,
        totalConsumedValue: 0,
        totalReceivedValue: 0,
        totalItemsWithMovement: 0,
        categorySummary: [] as { name: string, value: number }[],
        topConsumed: [] as any[],
        items: [] as any[]
    }

    // 2. Fetch All Items
    const { data: items } = await supabase
        .from('inventory')
        .select('*')
        .eq('project_id', projectId)

    if (!items || items.length === 0) return emptyInventoryReturn

    // 3. Fetch All Transactions
    const { data: transactions } = await supabase
        .from('inventory_transactions')
        .select('*')
        .eq('project_id', projectId)

    if (!transactions) return emptyInventoryReturn

    let totalConsumedValue = 0
    let totalReceivedValue = 0

    const categorySummary: Record<string, number> = {}

    // 4. Process Item by Item
    const itemConsumptions = items.map(item => {
        const itemTx = transactions.filter(t => t.inventory_id === item.id)
        const rate = Number(item.last_unit_rate) || 0

        // Opening Balance
        let openingStock = 0
        const preRangeTx = itemTx.filter(t => new Date(t.created_at) < startDate)

        preRangeTx.forEach(t => {
            const qty = Number(t.quantity)
            if (t.type === 'RECEIVE' || t.type === 'RETURN') openingStock += qty
            if (t.type === 'CONSUME' || t.type === 'ADJUST') openingStock -= qty
        })

        // Range Movements
        let received = 0
        let consumed = 0
        let adjusted = 0
        let receivedValue = 0
        let consumedValue = 0

        const rangeTx = itemTx.filter(t => {
            const d = new Date(t.created_at).toISOString().split('T')[0]
            return d >= startDateStr && d <= endDateStr
        })

        rangeTx.forEach(t => {
            const qty = Number(t.quantity)
            const txRate = Number(t.unit_rate) || rate
            if (t.type === 'RECEIVE' || t.type === 'RETURN') {
                received += qty
                receivedValue += qty * txRate
            }
            if (t.type === 'CONSUME') {
                consumed += qty
                consumedValue += qty * txRate
            }
            if (t.type === 'ADJUST') adjusted += qty
        })

        const closingStock = openingStock + received - consumed - adjusted

        totalConsumedValue += consumedValue
        totalReceivedValue += receivedValue

        const cat = item.category || 'Uncategorized'
        if (consumedValue > 0) {
            categorySummary[cat] = (categorySummary[cat] || 0) + consumedValue
        }

        return {
            id: item.id,
            item_code: item.item_code,
            item_name: item.item_name,
            unit: item.unit,
            category: item.category || 'Uncategorized',
            openingStock,
            received,
            consumed,
            adjusted,
            closingStock,
            consumedValue,
            receivedValue
        }
    })

    // Filter items that actually had any activity or have stock
    const activeItems = itemConsumptions.filter(i =>
        i.openingStock !== 0 || i.received > 0 || i.consumed > 0 || i.adjusted !== 0 || i.closingStock !== 0
    )

    const topConsumed = [...activeItems]
        .filter(i => i.consumedValue > 0)
        .sort((a, b) => b.consumedValue - a.consumedValue)
        .slice(0, 10)

    return {
        hasData: activeItems.length > 0,
        totalConsumedValue,
        totalReceivedValue,
        totalItemsWithMovement: activeItems.length,
        categorySummary: Object.entries(categorySummary)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value),
        topConsumed,
        items: activeItems.sort((a, b) => a.item_name.localeCompare(b.item_name))
    }
}

export async function getMonthlyFinancialSummary(projectId: string, year: string, month: string) {
    const supabase = await createClient()

    // 1. Calculate Start and End Dates
    const startDateStr = `${year}-${month.padStart(2, '0')}-01`
    const startDate = parse(startDateStr, 'yyyy-MM-dd', new Date())
    const endDateStr = format(endOfMonth(startDate), 'yyyy-MM-dd')

    const { data: ipcs } = await supabase
        .from('ipc_headers')
        .select('*')
        .eq('project_id', projectId)
        .gte('created_at', startDateStr)
        .lte('created_at', endDateStr + 'T23:59:59')

    if (!ipcs) return { totalAmount: 0, certifiedAmount: 0, bills: [] }

    const totalAmount = ipcs.reduce((sum, b) => sum + Number(b.net_payment_due || 0), 0)
    const certifiedAmount = ipcs.filter(b => ['Certified', 'Paid'].includes(b.status))
        .reduce((sum, b) => sum + Number(b.net_payment_due || 0), 0)

    return {
        totalAmount,
        certifiedAmount,
        bills: ipcs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    }
}
