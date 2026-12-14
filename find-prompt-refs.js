// find-prompt-refs.js — find code referencing the prompt string / keypress routine addresses
const fs = require('fs');
const buf = fs.readFileSync('wingsoffury1.dsk');
const addrs = [0x7FF8, 0x7FDF, 0x7FEE, 0x7700, 0x7F00, 0x7881, 0x7822, 0x78A7, 0x78ED, 0x7860, 0x78B2, 0x785F];
for (const a of addrs) {
  const lo = a & 0xff, hi = a >> 8;
  const hits = [];
  for (let i = 0; i + 1 < buf.length; i++) if (buf[i]===lo && buf[i+1]===hi) hits.push(i);
  console.log(`$0x${a.toString(16)} (${lo.toString(16)} ${hi.toString(16)}): ${hits.length} hits`);
  for (const i of hits.slice(0,20)) console.log(`   off 0x${i.toString(16)} = T${Math.floor(i/4096)} S${Math.floor((i%4096)/256)} b${i%256}`);
}
