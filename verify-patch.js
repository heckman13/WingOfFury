const fs = require('fs');
const b = fs.readFileSync('wingsoffury1-drive2.dsk');
console.log('patched bytes at 0x1C462:', [...b.slice(0x1C462,0x1C465)].map(x=>x.toString(16).padStart(2,'0')).join(' '));
console.log('(original wingsoffury1.dsk unchanged:', fs.readFileSync('wingsoffury1.dsk').slice(0x1C462,0x1C465).map(x=>x.toString(16).padStart(2,'0')).join(' ') + ')');
