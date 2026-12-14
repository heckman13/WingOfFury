// boot-disasm.js — disassemble the boot sector and related loader code
const fs = require('fs');
const D = require('./dis6502');
const buf = fs.readFileSync('wingsoffury1.dsk');

function sector(track, sec) { return buf.slice(track * 4096 + sec * 256, track * 4096 + sec * 256 + 256); }

// Boot sector is loaded at $0800
const boot = sector(0, 0);
const insns = D.disasm(boot, 0x0800, 0x01, 0x100 - 0x01);
console.log('=== BOOT SECTOR T0 S0, loaded at $0800, code from $0801 ===');
for (const l of D.formatLines(insns)) console.log(l);

// Dump data tables at $085C and $086C and $08D0 / $08E8
console.log('\n=== $085C sector-interleave table (16 bytes) ===');
console.log([...sector(0,0).slice(0x5C,0x6C)].map(b=>b.toString(16).padStart(2,'0')).join(' '));
console.log('=== $086C table (16 bytes) ===');
console.log([...sector(0,0).slice(0x6C,0x7C)].map(b=>b.toString(16).padStart(2,'0')).join(' '));
console.log('=== $08D0 table (24 bytes) ===');
console.log([...sector(0,0).slice(0xD0,0xE8)].map(b=>b.toString(16).padStart(2,'0')).join(' '));
console.log('=== $08E8 table (24 bytes) ===');
console.log([...sector(0,0).slice(0xE8,0x100)].map(b=>b.toString(16).padStart(2,'0')).join(' '));
