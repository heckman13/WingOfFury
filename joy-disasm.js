// joy-disasm.js — disassemble the sectors containing joystick code and dump the loop
const fs = require('fs');
const D = require('./dis6502');
const dsk = fs.readFileSync('wingsoffury1.dsk');
function sector(t, s) { const o = t * 4096 + s * 256; return dsk.slice(o, o + 256); }

// Sectors with joystick code (from the scan): track, sector
const targets = [[2,9],[3,11],[4,13],[17,4],[20,11],[33,4]];
for (const [t,s] of targets) {
  const data = sector(t, s);
  // find the $C070 / $C064 / $C065 pattern and disassemble a window around it
  for (let i = 0; i < 256 - 2; i++) {
    if (data[i] === 0x8D && data[i+1] === 0x70 && data[i+2] === 0xC0) { // STA $C070
      const start = Math.max(0, i - 12);
      const count = Math.min(256 - start, 48);
      console.log(`\n===== T${t} S${s}: STA $C070 at sector+${i} (window +${start}..+${start+count}) =====`);
      const insns = D.disasm(data, 0, start, count);
      for (const line of D.formatLines(insns, 0, start)) console.log(line);
    }
  }
}
