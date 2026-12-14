// find-3f.js — locate all reads/writes of the RWTS parameter block $3F0-$3F4
const fs = require('fs');
for (const f of ['wingsoffury1.dsk','wingsoffury2.dsk']) {
  const buf = fs.readFileSync(f);
  console.log(`\n=== ${f} ===`);
  for (let a = 0x3F0; a <= 0x3F4; a++) {
    const lo = a & 0xff, hi = a >> 8;
    const reads = [], writes = [];
    // LDA abs = AD, STA abs = 8D, also LDX=AE, STX=8E, LDY=AC, STY=8C, INC=EE, DEC=CE, BIT=2C
    const ops = { 'AD':'LDA','8D':'STA','AE':'LDX','8E':'STX','AC':'LDY','8C':'STY','EE':'INC','CE':'DEC','2C':'BIT' };
    for (let i = 0; i + 2 < buf.length; i++) {
      if (buf[i+1] === lo && buf[i+2] === hi && ops[buf[i].toString(16).toUpperCase()]) {
        const t = Math.floor(i/4096), s = Math.floor((i%4096)/256), b = i%256;
        (buf[i] >= 0x8E && buf[i] <= 0x8F || buf[i] === 0xEE || buf[i] === 0xCE ? writes : reads)
          .push(`0x${i.toString(16)}(T${t}S${s}b${b})${ops[buf[i].toString(16).toUpperCase()]}`);
      }
    }
    console.log(`  $3F${(a&0xF).toString(16).toUpperCase()}: R[${reads.join(', ')}] W[${writes.join(', ')}]`);
  }
}
