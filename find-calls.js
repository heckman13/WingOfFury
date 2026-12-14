// find-calls.js — find JSR call sites to key routines
const fs = require('fs');
const buf = fs.readFileSync('wingsoffury1.dsk');
const targets = [0x7F50, 0x76E0, 0x7FDF, 0x7F44, 0x6C00, 0x695C, 0x6A9D, 0x6B12, 0x6B6C, 0x6BC3];
for (const t of targets) {
  const lo = t & 0xff, hi = t >> 8;
  const seq = [0x20, lo, hi];
  const hits = [];
  for (let i = 0; i + 2 < buf.length; i++) if (buf[i]===seq[0]&&buf[i+1]===seq[1]&&buf[i+2]===seq[2]) hits.push(i);
  console.log(`JSR $${t.toString(16)}: ${hits.length} hits`);
  for (const i of hits.slice(0,20)) console.log(`   off 0x${i.toString(16)} = T${Math.floor(i/4096)} S${Math.floor((i%4096)/256)} b${i%256}`);
}
