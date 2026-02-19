const fs = require('fs');

// Fix link-scan route.ts
let linkScan = fs.readFileSync('src/app/api/cron/link-scan/route.ts', 'utf8');
linkScan = linkScan.replace('updatedAt: new Date(),\r\n', '');
linkScan = linkScan.replace('updatedAt: new Date(),\n', '');
fs.writeFileSync('src/app/api/cron/link-scan/route.ts', linkScan, 'utf8');
console.log('✓ Fixed link-scan/route.ts');

// Fix regional-check route.ts
let regionalCheck = fs.readFileSync('src/app/api/cron/regional-check/route.ts', 'utf8');
regionalCheck = regionalCheck.replace(/updatedAt: new Date\(\),\r?\n\s*/g, '');
fs.writeFileSync('src/app/api/cron/regional-check/route.ts', regionalCheck, 'utf8');
console.log('✓ Fixed regional-check/route.ts');

console.log('\n✅ All updatedAt references removed!');
