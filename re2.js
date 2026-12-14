const fs = require('fs');
const buf = fs.readFileSync('wingsoffury1.dsk');
// search for strings with high bit set
function hi(s){ return Buffer.from([...s].map(c=>c.charCodeAt(0)|0x80)); }
for (const needle of ['PLEASE INSERT', 'PRESS ANY KEY', 'SIDE B', 'SIDE A', 'INSERT']) {
  const hb = hi(needle);
  let idx = buf.indexOf(hb);
  let found = 0;
  while (idx >= 0 && found < 5) {
    const track = Math.floor(idx / (16*256));
    const sect  = Math.floor(idx / 256) % 16;
    const boff  = idx % 256;
    console.log(`[hi-bit] "${needle}" @ ${idx} (0x${idx.toString(16)}) T${track} S${sect}+${boff}`);
    found++; idx = buf.indexOf(hb, idx+1);
  }
  // also plain
  const pb = Buffer.from(needle, 'ascii');
  idx = buf.indexOf(pb); found = 0;
  while (idx >= 0 && found < 5) {
    const track = Math.floor(idx / (16*256)); const sect = Math.floor(idx/256)%16; const boff = idx%256;
    console.log(`[plain]   "${needle}" @ ${idx} (0x${idx.toString(16)}) T${track} S${sect}+${boff}`);
    found++; idx = buf.indexOf(pb, idx+1);
  }
}
