import { generateWeeklyDigest } from '@/lib/actions/digest'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

export async function GET(request: Request) {
    // 1. Verify cron secret to prevent unauthorized public access
    const authHeader = request.headers.get('authorization')
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const result = await generateWeeklyDigest()
        return NextResponse.json(result)
    } catch (error: any) {
        console.error('Digest Cron Error:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}
