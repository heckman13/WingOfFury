// extract-game.js — extract known code sectors from the disk and disassemble,
// searching for the joystick/paddle read and flight-model references.
const fs = require('fs');
const D = require('./dis6502');

const dsk = fs.readFileSync('wingsoffury1.dsk');

// sector(track, sector) -> 256 bytes
function sector(t, s) {
  const off = t * 4096 + s * 256;
  return dsk.slice(off, off + 256);
}

// Known sector -> RAM mappings (from earlier boot trace)
const regions = [
  { addr: 0x6C00, name: 'T0S7 (custom RWTS)', data: sector(0, 7) },
  { addr: 0x9600, name: 'T0S13 (game entry $9684)', data: sector(0, 13) },
  { addr: 0x7600, name: 'T28S7', data: sector(28, 7) },
  { addr: 0x7700, name: 'T28S5', data: sector(28, 5) },
  { addr: 0x7E00, name: 'T28S6', data: sector(28, 6) },
  { addr: 0x7F00, name: 'T28S4', data: sector(28, 4) },
];

// Build a sparse RAM view
const ram = new Uint8Array(0x10000);
for (const r of regions) {
  for (let i = 0; i < 256; i++) ram[(r.addr + i) & 0xffff] = r.data[i];
}

// Disassemble each region
for (const r of regions) {
  console.log('\n================ ' + r.name + ' @ $' + r.addr.toString(16) + ' ================');
  const insns = D.disasm(r.data, r.addr, 0, 256);
  for (const line of D.formatLines(insns, r.addr, 0)) console.log(line);
}

// Search the whole disk for references to paddle/joystick softswitches and PREAD
console.log('\n================ JOYSTICK / PADDLE REFERENCES (raw disk scan) ================');
const needle = [0xC064, 0xC065, 0xC066, 0xC067, 0xC070, 0xFB1E, 0xFB1F];
for (let off = 0; off < dsk.length - 2; off++) {
  const w = dsk[off] | (dsk[off + 1] << 8);
  if (needle.includes(w)) {
    const t = Math.floor(off / 4096), s = Math.floor((off % 4096) / 256);
    console.log(`offset ${off} (T${t} S${s}): word $${w.toString(16)}`);
  }
}
