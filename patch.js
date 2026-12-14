// patch.js — apply a drive-2-select patch to a COPY of Wings of Fury Side A.
//
// The finding this implements:
//   The game's custom RWTS (loaded from T0 S7) initialises the Disk II with
//     A2 60        LDX #$60      ; slot 6
//     86 08        STX $08
//     BD 8E C0     LDA $C08E,X   ; "read mode"  ($C0EE)
//     BD 89 C0     LDA $C089,X   ; "motor on"    ($C0E9)
//   but it NEVER touches the drive-select softswitch ($C08A,X = $C0EA drive 1,
//   $C08B,X = $C0EB drive 2).  The drive is selected exactly once, by the Apple
//   boot ROM ("LDA $C08A,X" at $C635 -> $C0EA = drive 1), and the game relies on
//   that latch for every read.
//
// Minimal change that makes the RWTS select DRIVE 2 instead of re-asserting
// "read mode":
//   offset 0x73C:  BD 8E C0  ->  BD 8B C0   (LDA $C08B,X = drive 2 select)
//   i.e. byte 0x73D: 0x8E -> 0x8B
//
// CAVEAT: this is the *only* single-byte drive change possible in the RWTS and it
// flips EVERY read to drive 2 (including the boot-loader reads of tracks 1..34
// that load the rest of Side A).  So by itself it is a TEST patch to prove the
// drive-select mechanism; the truly surgical patch must instead insert
// "LDA $C08B,X" (BD 8B C0) at the specific point in the game's "INSERT SIDE B"
// swap handler, after the keypress wait and before the first Side B read.  See the
// accompanying report for the RAM locations involved.
'use strict';
const fs = require('fs');

const src = process.argv[2] || 'wingsoffury1.dsk';
const out = process.argv[3] || 'wingsoffury1-patched.dsk';

const buf = fs.readFileSync(src);
if (buf.length !== 143360) {
  console.error('unexpected image size', buf.length, '(expected 143360)');
  process.exit(1);
}

// Patch 1 (RWTS init, drive-select): T0 S7 byte 0x3D = file offset 0x73D
const off = 0x700 + 0x3D;
console.log(`T0 S7 bytes before: ${buf.slice(0x700 + 0x3C, 0x700 + 0x42).toString('hex')}`);
if (buf[off] !== 0x8E || buf[off - 1] !== 0xBD || buf[off + 1] !== 0xC0) {
  console.error('patch target mismatch at 0x' + off.toString(16) + ': expected BD 8E C0, got ' +
    buf.slice(off - 1, off + 2).toString('hex'));
  process.exit(1);
}
buf[off] = 0x8B; // LDA $C08E,X  ->  LDA $C08B,X  (read mode -> drive 2 select)
console.log(`T0 S7 bytes after : ${buf.slice(0x700 + 0x3C, 0x700 + 0x42).toString('hex')}`);

fs.writeFileSync(out, buf);
console.log(`wrote ${out}`);
