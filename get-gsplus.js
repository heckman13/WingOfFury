const fs = require('fs');
(async () => {
  const url = 'https://github.com/digarok/gsplus/releases/download/v1.38.0/GSplus-1.38.0-win64.zip';
  const r = await fetch(url, { redirect: 'follow' });
  if (r.status !== 200) { console.log('status', r.status); process.exit(1); }
  const buf = Buffer.from(await r.arrayBuffer());
  fs.writeFileSync('gsplus-win64.zip', buf);
  console.log('downloaded', (buf.length/1048576).toFixed(2), 'MB');
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
