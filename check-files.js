const fs = require('fs');
function bytesAt(f, off) { const b = fs.readFileSync(f); return [...b.slice(off, off+3)].map(x=>x.toString(16).padStart(2,'0')).join(' '); }
// 0x73D = subagent's "flip all reads" test patch location (should be 8E = LDA $C08E,X)
// 0x1C462 = my drive-2 patch location (should be 8D in original, AD in patched)
console.log('wingsoffury1.dsk        @0x73D  :', bytesAt('wingsoffury1.dsk', 0x73D), '(expect 8e .. c0)');
console.log('wingsoffury1.dsk        @0x1C462:', bytesAt('wingsoffury1.dsk', 0x1C462), '(expect 8d 10 c0)');
console.log('wingsoffury1-drive2.dsk @0x73D  :', bytesAt('wingsoffury1-drive2.dsk', 0x73D), '(expect 8e .. c0)');
console.log('wingsoffury1-drive2.dsk @0x1C462:', bytesAt('wingsoffury1-drive2.dsk', 0x1C462), '(expect ad eb c0)');
// also check the subagent's patch.js didn't leave a modified file in place of the original
const names = fs.readdirSync('.').filter(n=>/wingsoffury.*\.dsk$/i.test(n));
console.log('dsk files:', names.join(', '));
