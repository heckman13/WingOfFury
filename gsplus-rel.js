(async () => {
  const r = await fetch('https://api.github.com/repos/digarok/gsplus/releases/latest', { headers: {'User-Agent':'dsh'} });
  const rel = await r.json();
  console.log('tag:', rel.tag_name, '| name:', rel.name);
  for (const a of (rel.assets||[])) console.log('  asset:', a.name, '(', (a.size/1048576).toFixed(1), 'MB )', a.browser_download_url);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
