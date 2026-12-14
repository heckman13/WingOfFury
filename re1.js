const fs = require('fs');
const buf = fs.readFileSync('wingsoffury1.dsk');
console.log('size:', buf.length, 'bytes');
// find the prompt string
for (const needle of ['PLEASE INSERT', 'INSERT WINGS', 'PRESS ANY KEY']) {
  let idx = buf.indexOf(Buffer.from(needle, 'ascii'));
  while (idx >= 0) {
    const track = Math.floor(idx / (16*256));
    const sect  = Math.floor(idx / 256) % 16;
    const boff  = idx % 256;
    console.log(`"${needle}" at offset ${idx} (0x${idx.toString(16)}) = T${track} S${sect} +${boff}`);
    idx = buf.indexOf(Buffer.from(needle, 'ascii'), idx + 1);
  }
}
// dump boot sector (track 0, sector 0) hex
console.log('\n--- boot sector T0 S0 (first 128 bytes hex) ---');
for (let i=0;i<128;i+=16) {
  const hex = [...buf.slice(i,i+16)].map(b=>b.toString(16).padStart(2,'0')).join(' ');
  console.log(hex);
}
