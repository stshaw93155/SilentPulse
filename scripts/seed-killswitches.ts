import prisma from '@/lib/database'

const SWITCHES = [
    { id: 'ALL_CRONS', label: 'All Background Jobs' },
    { id: 'EMAIL', label: 'Email Sending' },
    { id: 'UPTIME', label: 'Uptime Checks' },
    { id: 'CRAWL', label: 'Broken Link Scans' },
    { id: 'SIGNUPS', label: 'New User Signups' },
    { id: 'BETA_SIGNUPS', label: 'Beta Signups' },
]

async function main() {
    for (const sw of SWITCHES) {
        await prisma.killSwitch.upsert({
            where: { id: sw.id },
            create: { id: sw.id, label: sw.label, enabled: true, changedBy: 'system' },
            update: { label: sw.label },
        })
        console.log(`✓ KillSwitch: ${sw.id}`)
    }
    console.log('Done.')
    process.exit(0)
}

main().catch(e => { console.error(e); process.exit(1) })
