const fs = require('fs');
const zlib = require('zlib');
const targets = [
  { name: 'wingsoffury1_dsk.gz', out: 'wingsoffury1.dsk' },
  { name: 'wingsoffury2_dsk.gz', out: 'wingsoffury2.dsk' },
];
const base = 'https://retrolib.info/_apple/apple2/Apple%20%5D%5B%20Software/Apple%20II%20Archive%20-%20ftp.apple.asimov.net/games/action/';
(async () => {
  for (const t of targets) {
    const r = await fetch(base + t.name, { redirect: 'follow' });
    if (r.status !== 200) { console.log('FAILED', t.name, r.status); continue; }
    let buf = Buffer.from(await r.arrayBuffer());
    // auto-decode if still gzip-compressed
    if (buf[0] === 0x1f && buf[1] === 0x8b) { buf = zlib.gunzipSync(buf); }
    fs.writeFileSync(t.out, buf);
    console.log('OK', t.name, '->', t.out, '(', buf.length, 'bytes )');
  }
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
