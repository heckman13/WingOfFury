// find-drive.js — search disk(s) for drive-select softswitch patterns and RWTS wrappers
const fs = require('fs');
const files = process.argv.slice(2).length ? process.argv.slice(2) : ['wingsoffury1.dsk','wingsoffury2.dsk'];

function scan(buf, f) {
  console.log(`\n=== ${f} (${buf.length} bytes) ===`);
  const pats = [
    // opcode-prefixed drive-select (slot6 absolute)
    ['LDA $C0EA (drv1)', [0xAD,0xEA,0xC0]],
    ['STA $C0EA (drv1)', [0x8D,0xEA,0xC0]],
    ['LDA $C0EB (drv2)', [0xAD,0xEB,0xC0]],
    ['STA $C0EB (drv2)', [0x8D,0xEB,0xC0]],
    ['BIT $C0EA', [0x2C,0xEA,0xC0]],
    ['BIT $C0EB', [0x2C,0xEB,0xC0]],
    // indexed (slot-relative base $C08x)
    ['LDA $C08A,X (drv1)', [0xBD,0x8A,0xC0]],
    ['STA $C08A,X (drv1)', [0x9D,0x8A,0xC0]],
    ['LDA $C08B,X (drv2)', [0xBD,0x8B,0xC0]],
    ['STA $C08B,X (drv2)', [0x9D,0x8B,0xC0]],
    ['LDA $C08A,Y (drv1)', [0xB9,0x8A,0xC0]],
    ['LDA $C08B,Y (drv2)', [0xB9,0x8B,0xC0]],
    // motor on/off
    ['LDA $C089,X (motor)', [0xBD,0x89,0xC0]],
    ['STA $C089,X', [0x9D,0x89,0xC0]],
    ['LDA $C088,X (motoroff)', [0xBD,0x88,0xC0]],
    ['STA $C088,X', [0x9D,0x88,0xC0]],
    // raw $C0EA/$C0EB two-byte sequences (any opcode)
    ['..EA C0 (drv1 2byte)', null],
    ['..EB C0 (drv2 2byte)', null],
  ];
  for (const [name, seq] of pats) {
    if (!seq) continue;
    let hits = 0;
    for (let i = 0; i + 3 <= buf.length; i++) {
      if (buf[i]===seq[0] && buf[i+1]===seq[1] && buf[i+2]===seq[2]) {
        if (hits < 8) console.log(`  ${name}: off 0x${i.toString(16)} = T${Math.floor(i/4096)} S${Math.floor((i%4096)/256)} b${i%256}`);
        hits++;
      }
    }
    if (hits > 8) console.log(`  ${name}: ... +${hits-8} more`);
    if (hits===0) console.log(`  ${name}: (none)`);
  }
  // raw 2-byte EA C0 / EB C0
  for (const [name, hi] of [['EA C0 (drv1)',0xEA],['EB C0 (drv2)',0xEB]]) {
    let hits=[];
    for (let i=0;i+1<buf.length;i++) if(buf[i]===hi && buf[i+1]===0xC0) hits.push(i);
    if (hits.length) {
      console.log(`  raw ${name}: ${hits.length} hits at ` + hits.slice(0,10).map(i=>'0x'+i.toString(16)+'(T'+Math.floor(i/4096)+'S'+Math.floor((i%4096)/256)+')').join(', '));
    }
  }
}
for (const f of files) { try { scan(fs.readFileSync(f), f); } catch(e){ console.log(f, e.message); } }
