const fs = require('fs');
const buf = fs.readFileSync('wingsoffury1-drive2.dsk');
const base = 28*4096 + 4*256; // T28 S4 -> $7F00
// disassemble the prompt handler $7F57..$7F72 (file 0x1C457..0x1C472)
function dis(off, len) {
  const b = buf;
  let i = off;
  const end = off + len;
  const ops = {
    0xA2:['LDX #',2],0xA9:['LDA #',2],0xAD:['LDA $',3],0x8D:['STA $',3],
    0xBD:['LDA $,X',3],0x9D:['STA $,X',3],0xCA:['DEX',1],0x10:['BPL',2],
    0x20:['JSR $',3],0x60:['RTS',1],0x30:['BMI',2]
  };
  while (i < end) {
    const op = b[i]; const [name, ln] = ops[op] || ['?',1];
    let arg = '';
    if (ln===2) arg = op===0x10||op===0x30 ? (i+2+(b[i+1]<<24>>24)).toString(16) : '#'+b[i+1].toString(16);
    if (ln===3) arg = '$' + (op===0xBD||op===0x9D ? b[i+1].toString(16)+b[i+2].toString(16).padStart(2,'0')+',X' : b[i+1].toString(16)+b[i+2].toString(16).padStart(2,'0'));
    const ram = 0x7F00 + (i - base);
    console.log(`  $${ram.toString(16)}: ${[op,...[...b.slice(i+1,i+ln)]].map(x=>x.toString(16).padStart(2,'0')).join(' ').padEnd(10)} ${name}${arg}`);
    i += ln;
  }
}
console.log('Patched prompt handler (T28 S4, RAM $7F00):');
dis(0x1C457, 0x1C);
