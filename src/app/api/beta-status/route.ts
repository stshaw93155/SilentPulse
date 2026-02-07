import { NextResponse } from 'next/server'
import { getSignupSlotInfo } from '@/lib/beta-manager'

export async function GET() {
    try {
        const slotInfo = await getSignupSlotInfo()

        return NextResponse.json({
            ...slotInfo,
            isFull: slotInfo.available === 0,
            message: slotInfo.available > 0
                ? `${slotInfo.available} signup slots remaining (Beta Launch Limit: ${slotInfo.limit} users)`
                : 'Beta launch is full - Join waitlist for early access!'
        })
    } catch (error) {
        console.error('Signup status error:', error)
        return NextResponse.json(
            { error: 'Failed to get signup status' },
            { status: 500 }
        )
    }
}
