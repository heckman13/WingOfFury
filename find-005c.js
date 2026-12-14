// find-005c.js — locate the custom boot RWTS (loads at $005C) by its parameter refs
const fs = require('fs');
const buf = fs.readFileSync('wingsoffury1.dsk');
const pats = [
  ['LDA $0852', [0xAD,0x52,0x08]],
  ['STA $0852', [0x8D,0x52,0x08]],
  ['LDA $04FB', [0xAD,0xFB,0x04]],
  ['STA $04FB', [0x8D,0xFB,0x04]],
  ['LDA $03F3', [0xAD,0xF3,0x03]],
  ['STA $03F3', [0x8D,0xF3,0x03]],
  ['LDA $03F4', [0xAD,0xF4,0x03]],
  ['STA $03F4', [0x8D,0xF4,0x03]],
  ['LDA $3D', [0xA5,0x3D]],
  ['STA $3D', [0x85,0x3D]],
  ['LDA $27', [0xA5,0x27]],
  ['STA $27', [0x85,0x27]],
  ['LDA $2B', [0xA5,0x2B]],
];
for (const [name, seq] of pats) {
  const hits = [];
  for (let i = 0; i + seq.length <= buf.length; i++) {
    if (buf.slice(i, i+seq.length).equals(Buffer.from(seq))) hits.push(i);
  }
  console.log(`${name}: ${hits.length} hits ${hits.slice(0,16).map(i=>'0x'+i.toString(16)+'(T'+Math.floor(i/4096)+'S'+Math.floor((i%4096)/256)+'b'+(i%256)+')').join(' ')}`);
}
