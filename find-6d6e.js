// find-6d6e.js — find code that modifies the RWTS parameter table $6D6E-$6D71, and $C2C2 refs
const fs = require('fs');
const buf = fs.readFileSync('wingsoffury1.dsk');
const pats = [];
for (let a = 0x6D6E; a <= 0x6D79; a++) {
  const lo = a & 0xff, hi = a >> 8;
  pats.push([`STA $${a.toString(16)}`, [0x8D, lo, hi]]);
  pats.push([`LDA $${a.toString(16)}`, [0xAD, lo, hi]]);
}
pats.push(['LDA $C2C2', [0xAD,0xC2,0xC2]]);
pats.push(['STA $C2C2', [0x8D,0xC2,0xC2]]);
pats.push(['LDA $C2C1', [0xAD,0xC1,0xC2]]);
pats.push(['LDA $C2C3', [0xAD,0xC3,0xC2]]);
pats.push(['JSR $6C00', [0x20,0x00,0x6C]]);
for (const [name, seq] of pats) {
  const hits = [];
  for (let i = 0; i + 3 <= buf.length; i++) if (buf[i]===seq[0]&&buf[i+1]===seq[1]&&buf[i+2]===seq[2]) hits.push(i);
  if (hits.length) console.log(`${name}: ${hits.length} hits @ ${hits.slice(0,12).map(i=>'0x'+i.toString(16)+'(T'+Math.floor(i/4096)+'S'+Math.floor((i%4096)/256)+')').join(', ')}`);
}
