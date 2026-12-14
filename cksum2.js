const fs = require('fs');
const txt = fs.readFileSync('gsplus/config.kegs', 'utf8');
const bram = new Array(256).fill(0);
for (const m of txt.matchAll(/bram3\[([0-9a-f]{2})\]\s*=\s*([0-9a-f ]+)/gi)) {
  const off = parseInt(m[1], 16);
  const vals = m[2].trim().split(/\s+/).map(x=>parseInt(x,16));
  for (let i=0;i<vals.length;i++) bram[off+i]=vals[i];
}
const storedCk = (bram[0xFC]) | (bram[0xFD]<<8);
console.log('stored checksum: 0x' + storedCk.toString(16).padStart(4,'0'), '(byte 0x28 =', bram[0x28].toString(16)+')');

function rol(a,c){ return [ ((a<<1)&0xFFFF)|(c&1), (a>>15)&1 ]; }
function asl(a,c){ return [ (a<<1)&0xFFFF, (a>>15)&1 ]; }

function run(opts){
  let A=0, C=opts.carry;
  for (let i=0;i<opts.n;i++){
    const X = opts.down ? (opts.start - i) : i;
    const r = opts.rol ? rol(A,C) : asl(A,C);
    A=r[0]; C=r[1];
    const operand = opts.word ? (bram[X] | (bram[X+1]<<8)) : bram[X];
    const s = A + operand + C;
    A = s & 0xFFFF; C = (s>>16)&1;
  }
  return A;
}

const results = [];
for (const word of [true,false])
for (const start of [0xFA,0xFB])
for (const rol_ of [true,false])
for (const carry of [0,1]) {
  const n = start+1; // processes X from start down to 0
  const v = run({word, start, down:true, rol:rol_, carry, n});
  results.push({word,start,rol:rol_,carry,v, desc:(word?'word':'byte')+' start$'+start.toString(16)+(rol_?' rol':' asl')+' carry'+carry});
}
for (const r of results) {
  if (r.v === storedCk) console.log('MATCH: '+r.desc+' -> 0x'+r.v.toString(16));
}
console.log('(no exact match if nothing above)');
// print a few for reference
for (const r of results.slice(0,8)) console.log(r.desc, '0x'+r.v.toString(16));
