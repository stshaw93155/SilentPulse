import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'

/**
 * POST /api/auth/logout
 * Clears the auth-token cookie and logs the user out.
 */
export async function POST() {
    const cookieStore = await cookies()
    cookieStore.delete('auth-token')

    return NextResponse.json({ success: true })
}
