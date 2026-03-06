const fs = require('fs')
const path = require('path')

function walk(dir) {
    const entries = fs.readdirSync(dir)
    for (const entry of entries) {
        const fullPath = path.join(dir, entry)
        const stat = fs.statSync(fullPath)
        if (stat.isDirectory()) {
            walk(fullPath)
        } else if (entry.endsWith('.tsx') || entry.endsWith('.ts')) {
            const content = fs.readFileSync(fullPath, 'utf8')
            const updated = content.split("from 'lucide-react'").join("from '@/lib/icons'")
            if (content !== updated) {
                fs.writeFileSync(fullPath, updated, 'utf8')
                console.log('Updated:', fullPath)
            }
        }
    }
}

// Update dashboard components
walk(path.join(__dirname, 'src', 'components', 'dashboard'))
console.log('Done.')
