// scan-disk.js — survey disk content: find code vs data, find RWTS softswitch references
const fs = require('fs');
const f = process.argv[2] || 'wingsoffury1.dsk';
const buf = fs.readFileSync(f);

// Disk II softswitch bytes (slot 6 absolute): C0E0..C0EF, C0EC/ED/EE/EF, C08C/8D/8E/8F indexed
// Search for common 6502 RWTS patterns referencing these addresses.
function findSeq(seq) {
  const hits = [];
  for (let i = 0; i + seq.length <= buf.length; i++) {
    let ok = true;
    for (let j = 0; j < seq.length; j++) if (buf[i+j] !== seq[j]) { ok = false; break; }
    if (ok) hits.push(i);
  }
  return hits;
}
function report(name, seq) {
  const h = findSeq(seq);
  console.log(`${name} (${seq.map(x=>x.toString(16).padStart(2,'0')).join(' ')}) : ${h.length} hits`);
  for (const i of h.slice(0,12)) {
    console.log(`    offset ${i} (0x${i.toString(16)}) = T${Math.floor(i/4096)} S${Math.floor((i%4096)/256)} b${i%256}`);
  }
}

// Slot-6 absolute softswitch opcodes
report('LDA $C0EC (read shift)', [0xAD,0xEC,0xC0]);
report('LDA $C0EE (read latch)', [0xAD,0xEE,0xC0]);
report('LDA $C0ED (load)', [0xAD,0xED,0xC0]);
report('STA $C0E9 (motor on)', [0x8D,0xE9,0xC0]);
report('STA $C0EA (drv1)', [0x8D,0xEA,0xC0]);
report('STA $C0EB (drv2)', [0x8D,0xEB,0xC0]);
report('LDA $C0E9', [0xAD,0xE9,0xC0]);
report('LDA $C0EA', [0xAD,0xEA,0xC0]);
report('LDA $C0EB', [0xAD,0xEB,0xC0]);
report('STA $C0EC (shift)', [0x8D,0xEC,0xC0]);
report('STA $C0EE', [0x8D,0xEE,0xC0]);
report('BIT $C0EC', [0x2C,0xEC,0xC0]);

// indexed softswitches (slot-relative base $C08x)
report('LDA $C08C,X (read)', [0xBD,0x8C,0xC0]);
report('LDA $C08E,X', [0xBD,0x8E,0xC0]);
report('STA $C089,X (motor)', [0x9D,0x89,0xC0]);
report('LDA $C08A,X (drv1)', [0xBD,0x8A,0xC0]);
report('LDA $C08B,X (drv2)', [0xBD,0x8B,0xC0]);

// DOS unit number location $AA59 access
report('LDA $AA59', [0xAD,0x59,0xAA]);
report('STA $AA59', [0x8D,0x59,0xAA]);
report('LDA $AA58', [0xAD,0x58,0xAA]);
report('STA $AA58', [0x8D,0x58,0xAA]);
