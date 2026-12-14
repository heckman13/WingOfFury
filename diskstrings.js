const fs = require('fs');
for (const f of ['wingsoffury1.dsk','wingsoffury2.dsk']) {
  const buf = fs.readFileSync(f);
  // extract printable ascii strings (mask high bit), length >= 5
  const strings = [];
  let cur = '';
  for (let i=0;i<buf.length;i++) {
    const c = buf[i] & 0x7f;
    if (c >= 0x20 && c <= 0x7e) { cur += String.fromCharCode(c); }
    else { if (cur.length >= 5) strings.push(cur); cur = ''; }
  }
  if (cur.length >= 5) strings.push(cur);
  const kw = /INSERT|DISK ?[12AB]|SIDE ?[12AB]|DRIVE ?[12]|FLIP|TURN|MOUNT|LOAD|SWAP|OTHER DRIVE|DISKETTE/i;
  const hits = strings.filter(s => kw.test(s));
  console.log('=== ' + f + ' (' + strings.length + ' strings) ===');
  for (const h of hits.slice(0,40)) console.log('  ' + JSON.stringify(h));
}
