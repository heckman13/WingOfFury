// find-refs.js — find all references to a 16-bit address (or 2-byte pattern) in a disk
const fs = require('fs');
function scan(f, addr) {
  const buf = fs.readFileSync(f);
  const lo = addr & 0xff, hi = addr >> 8;
  const hits = [];
  for (let i = 0; i + 1 < buf.length; i++) {
    if (buf[i] === lo && buf[i+1] === hi) hits.push(i);
  }
  console.log(`=== ${f}: refs to $${addr.toString(16)} (bytes ${lo.toString(16)} ${hi.toString(16)}) ===`);
  for (const i of hits) console.log(`  off 0x${i.toString(16)} = T${Math.floor(i/4096)} S${Math.floor((i%4096)/256)} b${i%256}`);
  if (!hits.length) console.log('  (none)');
}
for (const a of [0x6C13, 0x6C14, 0x6C39, 0x9650, 0x969C, 0x9684, 0x73E3, 0x73E7, 0x73EB, 0x73EF, 0x73F7, 0x6C00, 0x005C]) {
  scan('wingsoffury1.dsk', a);
}
