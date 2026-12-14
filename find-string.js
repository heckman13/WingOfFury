// find-string.js — locate a string (masking high bit) in a disk image and dump context
const fs = require('fs');

function findString(buf, s) {
  const bytes = Buffer.from(s, 'ascii').map ? null : null;
  const needle = [];
  for (let i = 0; i < s.length; i++) needle.push(s.charCodeAt(i));
  // try both raw and high-bit
  const hits = [];
  for (let mask = 0; mask < 2; mask++) {
    const n = needle.map(c => mask ? (c | 0x80) : c);
    outer: for (let i = 0; i + n.length <= buf.length; i++) {
      for (let j = 0; j < n.length; j++) if ((buf[i+j] & 0x7f) !== (n[j] & 0x7f)) continue outer;
      hits.push({ off: i, mask });
    }
  }
  return hits;
}

const f = process.argv[2] || 'wingsoffury1.dsk';
const s = process.argv[3] || 'PLEASE INSERT WINGS OF FURY DISK SIDE B';
const buf = fs.readFileSync(f);
const hits = findString(buf, s);
console.log('file', f, 'size', buf.length);
for (const h of hits) {
  const t = Math.floor(h.off / 4096);
  const sec = Math.floor((h.off % 4096) / 256);
  const b = h.off % 256;
  console.log(`  offset ${h.off} (0x${h.off.toString(16)}) = T${t} S${sec} byte ${b} (mask=${h.mask ? 'hibit':'raw'})`);
  // dump 64 bytes before and 96 after
  const start = Math.max(0, h.off - 64);
  const end = Math.min(buf.length, h.off + s.length + 96);
  const slice = buf.slice(start, end);
  for (let i = 0; i < slice.length; i += 16) {
    const abs = start + i;
    const hex = [...slice.slice(i, i+16)].map(x => x.toString(16).padStart(2,'0')).join(' ');
    const asc = [...slice.slice(i, i+16)].map(x => { const c = x & 0x7f; return (c>=0x20&&c<=0x7e)?String.fromCharCode(c):'.'; }).join('');
    console.log(`    ${abs.toString(16).padStart(6,'0')}: ${hex.padEnd(47)}  ${asc}`);
  }
  console.log('');
}
