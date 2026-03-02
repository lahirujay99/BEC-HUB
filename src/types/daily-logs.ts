// ===== Daily Logs Module — TypeScript Types =====

export interface WeatherEvidence {
    id: string
    image_url: string
    notes: string | null
}

export interface MaterialUsage {
    id: string
    quantity_used: number
    inventory: {
        item_name: string
        unit: string
    } | null
}

export interface LabourEntry {
    id: string
    category: string
    count: number
}

export interface EquipmentEntry {
    id: string
    equipment_name: string
    hours_worked: number
    remarks: string | null
}

export interface VisitorEntry {
    id: string
    visitor_name: string
    designation: string | null
    purpose: string | null
    remarks: string | null
}

export interface DprDocument {
    id: string
    file_url: string
    file_name: string
    file_type: string
}

export interface DailyLog {
    id: string
    project_id: string
    date: string
    weather_condition: 'sunny' | 'cloudy' | 'light_rain' | 'heavy_rain'
    work_description: string | null
    activity_type: string | null
    section_chainage: string | null
    progress_percentage: number | null
    created_at: string
    created_by: string | null
    daily_material_usage: MaterialUsage[]
    weather_evidence: WeatherEvidence[]
    daily_labour: LabourEntry[]
    daily_equipment: EquipmentEntry[]
    daily_visitors: VisitorEntry[]
    daily_dpr_documents?: DprDocument[]
}

export interface InventoryItem {
    id: string
    item_name: string
    quantity_in_stock: number
    unit: string
}

// Activity types for structured work descriptions
export const ACTIVITY_TYPES = [
    'Pipe Laying',
    'Excavation',
    'Backfilling',
    'Testing & Commissioning',
    'Concrete Work',
    'Steel Work',
    'Shuttering',
    'Valve Chamber',
    'Road Reinstatement',
    'Survey & Setting Out',
    'Dewatering',
    'Site Preparation',
    'Other',
] as const

// Default labour categories for NWSDB projects
export const LABOUR_CATEGORIES = [
    'Skilled Workers',
    'Unskilled Workers',
    'Supervisors',
    'Machine Operators',
    'Helpers',
    'Drivers',
] as const
