(async () => {
  const r = await fetch('https://api.github.com/repos/digarok/gsplus/contents/upstream/kegs/doc', { headers: {'User-Agent':'dsh'} });
  const items = await r.json();
  if (!Array.isArray(items)) { console.log('not a list:', JSON.stringify(items).slice(0,300)); return; }
  for (const it of items) console.log(it.type, '|', it.name, '|', it.size);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
