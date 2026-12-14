const fs = require('fs');
const src = fs.readFileSync('wingsoffury1.dsk');
const OFF = 0x1C462; // T28 S4 byte 0x62 = RAM $7F62 (pre-wait STA $C010)
const before = src.slice(OFF, OFF+3);
console.log('bytes at 0x1C462:', [...before].map(b=>b.toString(16).padStart(2,'0')).join(' '));
if (Buffer.from([0x8D,0x10,0xC0]).equals(before)) {
  const patched = Buffer.from(src);
  patched[OFF] = 0xAD; patched[OFF+1] = 0xEB; patched[OFF+2] = 0xC0; // LDA $C0EB (drive 2 select)
  fs.writeFileSync('wingsoffury1-drive2.dsk', patched);
  console.log('PATCHED: 8D 10 C0 -> AD EB C0  (STA $C010 -> LDA $C0EB, drive 2 select)');
  console.log('wrote wingsoffury1-drive2.dsk (' + patched.length + ' bytes)');
} else {
  console.log('UNEXPECTED bytes - patch not applied');
}
