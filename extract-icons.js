const fs = require('fs')
const path = require('path')
const iconoir = require('iconoir-react')
const availableIcons = new Set(Object.keys(iconoir))

// Extract all icon import names from all dashboard TSX files
const iconPattern = /import\s*\{([^}]+)\}\s*from\s*['"]@\/lib\/icons['"]/g
const namePattern = /(\w+)(?:\s+as\s+\w+)?/g

const usedIcons = new Set()

function walk(dir) {
    const entries = fs.readdirSync(dir)
    for (const entry of entries) {
        const fullPath = path.join(dir, entry)
        if (fs.statSync(fullPath).isDirectory()) {
            walk(fullPath)
        } else if (entry.endsWith('.tsx') || entry.endsWith('.ts')) {
            const content = fs.readFileSync(fullPath, 'utf8')
            let match
            while ((match = iconPattern.exec(content)) !== null) {
                const imports = match[1]
                let nm
                while ((nm = namePattern.exec(imports)) !== null) {
                    if (!['as'].includes(nm[1])) usedIcons.add(nm[1])
                }
            }
            iconPattern.lastIndex = 0
        }
    }
}

walk(path.join(__dirname, 'src', 'components', 'dashboard'))
walk(path.join(__dirname, 'src', 'components'))

console.log('All icon names used in code:')
console.log([...usedIcons].sort().join('\n'))
