const fs = require('fs');
const path = require('path');

const replacements = [
    { from: "from '@/lib/prisma'", to: "from '@/lib/database'" },
    { from: "from '@/lib/stripe'", to: "from '@/lib/payment/stripe'" },
    { from: "from '@/lib/plans'", to: "from '@/lib/payment/plans'" },
    { from: "from '@/lib/error-messages'", to: "from '@/lib/utils/error-messages'" },
    { from: "from '@/lib/email-marketing'", to: "from '@/lib/email/marketing'" },
    { from: "from '@/lib/email-quota'", to: "from '@/lib/email/quota'" },
    { from: "from '@/lib/marketing-templates'", to: "from '@/lib/email/marketing-templates'" },
];

function walkDir(dir) {
    const files = fs.readdirSync(dir);
    files.forEach(file => {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);

        if (stat.isDirectory() && file !== 'node_modules' && file !== '.next') {
            walkDir(filePath);
        } else if (file.endsWith('.ts') || file.endsWith('.tsx')) {
            let content = fs.readFileSync(filePath, 'utf8');
            let modified = false;

            replacements.forEach(({ from, to }) => {
                if (content.includes(from)) {
                    content = content.replace(new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), to);
                    modified = true;
                }
            });

            if (modified) {
                fs.writeFileSync(filePath, content, 'utf8');
                console.log(`✓ Updated: ${filePath}`);
            }
        }
    });
}

console.log('🔄 Updating import paths...\n');
walkDir('./src');
console.log('\n✅ All imports updated successfully!');
