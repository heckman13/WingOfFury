// patch-joy.js — replace Wings of Fury's paddle-polling joystick routine with
// a direct read of magic I/O addresses ($C0FE = X, $C0FF = Y), served by GSplus.
// Routine layout in sectors T2S9/T3S11/T4S13:
//   0x60-0x76: X read (polling)  -> replace
//   0x77-0x7A: cached X return   -> keep
//   0x7B-0x92: Y read (polling)  -> replace
//   0x93-0x96: cached Y return   -> keep
const fs = require('fs');

const REGIONS = [
  {
    off: 0x60,
    expect: Buffer.from('ad0ed2d012ad70c0a000ad64c01004c8d0f8888c92d060', 'hex'),
    repl:   Buffer.from('ad0ed2d012adfec0a88c92d060eaeaeaeaeaeaeaeaeaea', 'hex'),
  },
  {
    off: 0x7b,
    expect: Buffer.from('ad0ed2d013ad70c0a000ad65c01004c8d0f888988d0dd260', 'hex'),
    repl:   Buffer.from('ad0ed2d013adffc08d0dd260eaeaeaeaeaeaeaeaeaeaeaea', 'hex'),
  },
];

function patchDisk(path) {
  const d = fs.readFileSync(path);
  let changed = 0;
  for (const [t, s] of [[2, 9], [3, 11], [4, 13]]) {
    const base = t * 4096 + s * 256;
    let ok = true;
    for (const r of REGIONS) {
      const actual = d.slice(base + r.off, base + r.off + r.expect.length);
      if (!actual.equals(r.expect)) {
        console.error(`  WARNING: T${t}S${s} offset ${r.off.toString(16)} mismatch`);
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    for (const r of REGIONS) {
      r.repl.copy(d, base + r.off);
    }
    changed++;
  }
  fs.writeFileSync(path, d);
  return changed;
}

for (const p of process.argv.slice(2)) {
  const n = patchDisk(p);
  console.log(`patched ${n} sectors in ${p}`);
}
