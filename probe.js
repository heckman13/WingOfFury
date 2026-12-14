async function probe(url) {
  try {
    const r = await fetch(url, { redirect: 'follow' });
    const buf = Buffer.from(await r.arrayBuffer());
    console.log('URL:', url);
    console.log('  status', r.status, '| content-type', r.headers.get('content-type'), '| len', buf.length);
    console.log('  first bytes:', buf.slice(0,16).toString('hex'));
    console.log('  first 200 as text:', buf.slice(0,200).toString('utf8').replace(/\s+/g,' ').slice(0,200));
  } catch (e) { console.log('  ERR', e.message); }
}
(async () => {
  await probe('https://mirrors.apple2.org.za/ftp.apple.asimov.net/images/games/action/wingsoffury1_dsk.gz');
  await probe('https://retrolib.info/_apple/apple2/Apple%20%5D%5B%20Software/Apple%20II%20Archive%20-%20ftp.apple.asimov.net/games/action/wingsoffury1_dsk.gz');
})().catch(e => { console.log('TOP ERR', e.message); process.exit(1); });
