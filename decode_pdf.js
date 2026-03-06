const fs = require('fs');
const zlib = require('zlib');

const data = fs.readFileSync('C:\\Users\\Aarya\\Downloads\\brokfinder\\SilentPulse_Platform_Blueprint.pdf', 'binary');

// ASCII85 decode function
function decodeASCII85(str) {
    str = str.replace(/\s/g, '');
    // Remove the ~> end marker
    if (str.endsWith('~>')) str = str.slice(0, -2);

    const result = [];
    let i = 0;
    while (i < str.length) {
        if (str[i] === 'z') {
            result.push(0, 0, 0, 0);
            i++;
            continue;
        }
        const chunk = str.slice(i, i + 5);
        i += chunk.length;
        let val = 0;
        for (let j = 0; j < 5; j++) {
            val = val * 85 + ((j < chunk.length ? chunk.charCodeAt(j) : 117) - 33);
        }
        const bytes = chunk.length - 1;
        for (let j = 3; j >= 0; j--) {
            if (j < bytes) result.push((val >> (j * 8)) & 0xff);
            val = Math.floor(val / 256);
        }
    }
    return Buffer.from(result);
}

// Find all stream contents
const streamRegex = /\/Filter\s*\[\s*\/ASCII85Decode\s*\/FlateDecode\s*\].*?stream\r?\n([\s\S]*?)\r?\nendstream/g;
let match;
let allText = '';
let streamNum = 0;

while ((match = streamRegex.exec(data)) !== null) {
    streamNum++;
    try {
        const ascii85Data = match[1];
        const decoded = decodeASCII85(ascii85Data);
        const inflated = zlib.inflateSync(decoded);
        const text = inflated.toString('latin1');
        allText += `\n\n--- STREAM ${streamNum} ---\n` + text;
    } catch (e) {
        allText += `\n\n--- STREAM ${streamNum} ERROR: ${e.message} ---\n`;
    }
}

fs.writeFileSync('C:\\Users\\Aarya\\Downloads\\brokfinder\\pdf_decoded.txt', allText, 'utf8');
console.log(`Decoded ${streamNum} streams, total length: ${allText.length}`);
