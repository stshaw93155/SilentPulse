const fs = require('fs');

// Find and fix all remaining updatedAt references
const filepath = 'src/app/api/cron/link-scan/route.ts';

let content = fs.readFileSync(filepath, 'utf8');

// More aggressive pattern to remove the entire updatedAt line
content = content.replace(/\s*updatedAt:\s*new\s*Date\(\),?\s*[\r\n]*/g, '\n');

fs.writeFileSync(filepath, content, 'utf8');
console.log(`✓ Fixed ${filepath}`);

console.log('\n✅ All updatedAt references removed!');
