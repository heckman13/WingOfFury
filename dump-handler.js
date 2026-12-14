const fs = require('fs');
const buf = fs.readFileSync('wingsoffury1.dsk');
// T28 S4 starts at offset 28*4096 + 4*256 = 115712 (0x1C400)
const base = 28*4096 + 4*256;
// dump bytes 0x48..0x72 (handler region) with a simple 6502 disassembly
const start = base + 0x48;
const bytes = [...buf.slice(start, start + 0x2c)];
console.log('file offset 0x' + start.toString(16), '= T28 S4 +0x48');
// simple disassembler for this range
const dis = {
  0xA2:'LDX#',0xA9:'LDA#',0xAD:'LDA',0x8D:'STA',0xBD:'LDA,X',0x9D:'STA,X',0xCA:'DEX',
  0x10:'BPL',0x30:'BMI',0x20:'JSR',0x60:'RTS',0xEE:'INC',0xCE:'DEC',0xA0:'LDY#',0x85:'STA,Z',0xA5:'LDA,Z'
};
let i = 0;
while (i < bytes.length) {
  const off = start + i;
  const op = bytes[i];
  const name = dis[op] || '???';
  let len = 1, arg = '';
  if (op === 0xA2 || op === 0xA9 || op === 0xA0) { len = 2; arg = '#' + bytes[i+1].toString(16); }
  else if (op === 0xAD || op === 0x8D || op === 0x20 || op === 0xEE || op === 0xCE) { len = 3; arg = '$' + bytes[i+1].toString(16) + bytes[i+2].toString(16).padStart(2,'0'); }
  else if (op === 0xBD || op === 0x9D) { len = 3; arg = '$' + bytes[i+1].toString(16) + bytes[i+2].toString(16).padStart(2,'0') + ',X'; }
  else if (op === 0x10 || op === 0x30) { len = 2; arg = (off+2+ (bytes[i+1]<<24>>24)).toString(16); }
  else if (op === 0x85 || op === 0xA5) { len = 2; arg = '$' + bytes[i+1].toString(16); }
  console.log(`  ${off.toString(16).padStart(5,'0')} (b${(off-base).toString(16)}): ${op.toString(16).padStart(2,'0')} ${bytes.slice(i+1,i+len).map(b=>b.toString(16).padStart(2,'0')).join(' ')}  ${name} ${arg}`.padEnd(58));
  i += len;
}
