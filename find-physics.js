// find-physics.js — locate the code that READS the joystick values (full instructions)
const fs = require('fs');
const d = fs.readFileSync('wingsoffury1.dsk');

const pats = [
  ['LDA $D092', 0xAD, 0x92, 0xD0],
  ['LDX $D092', 0xAE, 0x92, 0xD0],
  ['LDY $D092', 0xAC, 0x92, 0xD0],
  ['CMP $D092', 0xCD, 0x92, 0xD0],
  ['LDA $D20D', 0xAD, 0x0D, 0xD2],
  ['LDX $D20D', 0xAE, 0x0D, 0xD2],
  ['LDY $D20D', 0xAC, 0x0D, 0xD2],
  ['CMP $D20D', 0xCD, 0x0D, 0xD2],
  ['LDA $D20E', 0xAD, 0x0E, 0xD2],
  ['LDX $D20E', 0xAE, 0x0E, 0xD2],
  ['LDY $D20E', 0xAC, 0x0E, 0xD2],
  ['CMP $D20E', 0xCD, 0x0E, 0xD2],
];

for (const [name, a, b, c] of pats) {
  const hits = [];
  for (let o = 0; o < d.length - 3; o++) {
    if (d[o] === a && d[o + 1] === b && d[o + 2] === c) {
      const t = Math.floor(o / 4096), s = Math.floor((o % 4096) / 256);
      hits.push(`T${t}S${s}@${o}`);
    }
  }
  console.log(name + ': ' + (hits.length ? hits.join(', ') : '(none)'));
}
