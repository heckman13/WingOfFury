// dump-sector.js — hex + ascii + disasm a range of a disk image
const fs = require('fs');
const D = require('./dis6502');
const f = process.argv[2] || 'wingsoffury1.dsk';
const track = parseInt(process.argv[3] || '0', 10);
const sector = parseInt(process.argv[4] || '0', 10);
const buf = fs.readFileSync(f);
const off = track * 4096 + sector * 256;
const slice = buf.slice(off, off + 256);
console.log(`=== ${f} T${track} S${sector} (offset 0x${off.toString(16)}) ===`);
for (let i = 0; i < 256; i += 16) {
  const hex = [...slice.slice(i, i + 16)].map(x => x.toString(16).padStart(2, '0')).join(' ');
  const asc = [...slice.slice(i, i + 16)].map(x => { const c = x & 0x7f; return (c >= 0x20 && c <= 0x7e) ? String.fromCharCode(c) : '.'; }).join('');
  console.log(`  ${(off + i).toString(16).padStart(6, '0')}  +${i.toString(16).padStart(2, '0')}: ${hex.padEnd(47)}  ${asc}`);
}
if (process.argv[5]) {
  const origin = parseInt(process.argv[5], 16);
  console.log(`\n=== disasm (origin ${'$' + origin.toString(16)}) ===`);
  const insns = D.disasm(slice, origin, 0, 256);
  for (const l of D.formatLines(insns)) console.log('  ' + l);
}
