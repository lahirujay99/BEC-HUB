import { generateWeeklyDigest } from '@/lib/actions/digest'
import { NextResponse } from 'next/server'
import { createLogger } from '@/lib/logger'

const logger = createLogger('cron-digest')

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
        logger.error({ err: error }, 'Digest Cron Error')
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}
