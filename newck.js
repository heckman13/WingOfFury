const fs = require('fs');
const txt = fs.readFileSync('gsplus/config.kegs', 'utf8');
const bram = new Array(256).fill(0);
for (const m of txt.matchAll(/bram3\[([0-9a-f]{2})\]\s*=\s*([0-9a-f ]+)/gi)) {
  const off = parseInt(m[1], 16);
  const vals = m[2].trim().split(/\s+/).map(x=>parseInt(x,16));
  for (let i=0;i<vals.length;i++) bram[off+i]=vals[i];
}
function checksum(arr){
  let A = 0;
  for (let X = 0xFA; X >= 0; X--) {
    const bit15 = (A >> 15) & 1;
    A = (A << 1) & 0xFFFF;
    const word = arr[X] | (arr[X+1] << 8);
    A = (A + word + bit15) & 0xFFFF;
  }
  return A;
}
// sanity: current checksum should be 0x2d36
console.log('current computed: 0x'+checksum(bram).toString(16), '(expect 0x2d36)');
// set startup slot = 6
bram[0x28] = 0x06;
const ck = checksum(bram);
const comp = ck ^ 0xAAAA;
bram[0xFC] = ck & 0xFF;
bram[0xFD] = (ck >> 8) & 0xFF;
bram[0xFE] = comp & 0xFF;
bram[0xFF] = (comp >> 8) & 0xFF;
console.log('new checksum: 0x'+ck.toString(16), '| complement: 0x'+comp.toString(16));
function fmt(off){ return bram.slice(off,off+16).map(x=>x.toString(16).padStart(2,'0')).join(' '); }
console.log('\nNEW bram3[20] = ' + fmt(0x20));
console.log('NEW bram3[f0] = ' + fmt(0xf0));
// verify round-trip
console.log('\nverify recomputed after change: 0x'+checksum(bram).toString(16), '(should equal new checksum)');
