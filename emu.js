// emu.js — 6502 emulator with DOS 3.3 Disk II emulation, to trace the Wings of Fury loader
const fs = require('fs');
const { CPU } = require('./cpu6502');
const gcr = require('./gcr');

const readTable = gcr.buildReadTable();
const writeTable = gcr.buildWriteTable(readTable);
console.log('translate table: valid codes =', readTable.filter(v => v >= 0).length);

// Load disk image
const dsk = fs.readFileSync('wingsoffury1.dsk');
const VOLUME = 0xFE;

// Build per-track nibble streams (16 sectors concatenated, in logical sector order)
const tracks = [];
for (let t = 0; t < 35; t++) {
  let stream = [];
  for (let s = 0; s < 16; s++) {
    const data = dsk.slice(t * 4096 + s * 256, t * 4096 + s * 256 + 256);
    stream = stream.concat(gcr.encodeSector(t, s, data, VOLUME, writeTable));
  }
  tracks.push(stream);
}

class Machine {
  constructor() {
    this.ram = new Uint8Array(0x10000);
    this.cpu = new CPU({ read: a => this.read(a), write: (a, v) => this.write(a, v) });
    // Disk II state
    this.headHalf = 0;          // half-track position (0..70)
    this.nibblePos = 0;         // position in current track stream
    this.motorOn = false;
    this.drive = 0;
    // logging
    this.logC2C2 = null;
    this.sectorReads = [];
    this.stepLimit = 0;
  }
  get headTrack() { return Math.max(0, Math.min(34, this.headHalf >> 1)); }
  get trackStream() { return tracks[this.headTrack]; }

  read(a) {
    a &= 0xffff;
    if (a >= 0xC000 && a <= 0xC0FF) return this.ioRead(a);
    if (a >= 0xC100 && a <= 0xC7FF) {
      // floating bus: return high byte of address (Apple IIe behavior)
      return (a >> 8) & 0xff;
    }
    return this.ram[a];
  }
  write(a, v) {
    a &= 0xffff;
    v &= 0xff;
    if (a >= 0xC000 && a <= 0xC0FF) { this.ioWrite(a, v); return; }
    this.ram[a] = v;
  }

  ioRead(a) {
    // a is $C0xx. Slot 6 softswitches are $C0Ex; the RWTS reads $C08x,X with X=$60 => $C0Ex.
    const reg = a & 0x0f;
    switch (reg) {
      case 0x0c: { // Q6L shift register (read data)
        const stream = this.trackStream;
        const nib = stream[this.nibblePos % stream.length];
        this.nibblePos = (this.nibblePos + 1) % stream.length;
        return (nib | 0x80) & 0xff; // bit7 = ready
      }
      case 0x0e: // Q6L read mode (reset)
        this.nibblePos = 0;
        return 0;
      case 0x09: // motor on
        this.motorOn = true;
        return 0;
      case 0x08: // motor off
        this.motorOn = false;
        return 0;
      case 0x0a: // drive 1 select
        this.drive = 0;
        return 0;
      case 0x0b: // drive 2 select
        this.drive = 1;
        return 0;
      default:
        return 0;
    }
  }
  ioWrite(a, v) {
    const reg = a & 0x0f;
    // phase softswitches: $C080/$C081 (and $C082-$C087) for phases 0-3
    // phase OFF: reg 0,2,4,6 (phase 0-3 off); phase ON: reg 1,3,5,7
    if (reg <= 0x07) {
      const phase = reg >> 1; // 0..3
      const on = reg & 1;
      if (on) {
        // energize phase: move head to align (1 half-track step)
        const cur = this.headHalf & 3;
        if (cur !== phase) {
          const d = (phase - cur + 4) % 4;
          this.headHalf += (d === 1) ? 1 : -1;
        }
      }
    }
    // ignore others
  }

  // load bytes into RAM
  load(addr, bytes) { for (let i = 0; i < bytes.length; i++) this.ram[(addr + i) & 0xffff] = bytes[i]; }

  // run with trace hooks
  run(steps, hooks = {}) {
    for (let i = 0; i < steps && !this.cpu.halted; i++) {
      const pc = this.cpu.PC;
      // hook: detect LDA $C2C2
      const op = this.ram[pc];
      if (op === 0xAD && this.ram[pc+1] === 0xC2 && this.ram[pc+2] === 0xC2) {
        // record the value AFTER the instruction executes
      }
      if (hooks.beforeStep) hooks.beforeStep(this, pc);
      this.cpu.step();
      if (this.logC2C2 === null && pc === 0x6C12) {
        // the LDA $C2C2 at $6C12 will set A = floating bus
      }
      if (hooks.afterStep) hooks.afterStep(this, pc);
      if (this.cpu.halted) break;
    }
  }
}

function sector(t, s) { return dsk.slice(t*4096 + s*256, t*4096 + s*256 + 256); }

const m = new Machine();
// Boot sector
m.load(0x0800, sector(0,0));
// Assumed boot ROM side-effects: $2B = slot*16, etc.
m.ram[0x2B] = 0x60;
m.ram[0x26] = 0x00; m.ram[0x27] = 0x08; m.ram[0x3D] = 0x00; m.ram[0x41] = 0x00; m.ram[0x3C] = 0x00;
// Load T0 S1 at $005C (RWTS dispatcher), T0 S7 at $6C00, T0 S8 at $6D00, T0 S9 at $6E00, T0 S10 at $6F00
m.load(0x005C, sector(0,1));
m.load(0x6C00, sector(0,7));
m.load(0x6D00, sector(0,8));
m.load(0x6E00, sector(0,9));
m.load(0x6F00, sector(0,10));
// Stub Apple II ROM routines used by the boot sector (all RTS)
for (const a of [0xFB2F, 0xFC58, 0xFE84, 0xFE93, 0xFE89, 0xFCA8, 0xFF58]) {
  m.ram[a] = 0x60;
}

// set up zero-page $00-$0F, stack etc.
m.cpu.PC = 0x0801;
m.cpu.SP = 0xFD;

console.log('boot bytes $850-856:', [...m.ram.slice(0x850,0x857)].map(x=>x.toString(16).padStart(2,'0')).join(' '));
console.log('$005C-$070:', [...m.ram.slice(0x005C,0x071)].map(x=>x.toString(16).padStart(2,'0')).join(' '));

// trace: log the $C2C2 read, the RWTS entry, and sector reads (via $6C00 param + table)
let lastC2C2 = null;
let c2c2Logged = false;

// Run until we've done some reads or hit $9684 (game entry) or a long time
let steps = 0;
const MAX = 20000000;
const readLog = [];

// We'll hook the RWTS: when A is loaded with $C2C2 result, we can inspect. Instead, trace by watching $6C12 PC.
const c2c2Value = null;

// Simpler: after stepping, if PC == $6C15 (right after LDA $C2C2+ASL+ASL), inspect A.
let observed = false;
let traceCount = 0;
for (let i = 0; i < MAX && !m.cpu.halted; i++) {
  const pc = m.cpu.PC;
  if (traceCount < 80) {
    const op = m.ram[pc];
    console.log(`  [${i}] PC=$${pc.toString(16)} op=$${op.toString(16)} A=$${m.cpu.A.toString(16)} X=$${m.cpu.X.toString(16)} Y=$${m.cpu.Y.toString(16)} SP=$${m.cpu.SP.toString(16)}`);
    traceCount++;
  }
  // Record value of A right after the two ASL instructions following LDA $C2C2 (at PC $6C18)
  if (pc === 0x6C18 && !observed) {
    console.log('$C2C2 result: A=$' + m.cpu.A.toString(16).padStart(2,'0'), '(X=$' + m.cpu.A.toString(16).padStart(2,'0') + ')');
    observed = true;
  }
  // Log when RWTS starts a sector read: at $6CD8 (compute sector from interleave)
  if (pc === 0x6CD8) {
    const track = m.ram[0x00];
    const sidx = m.ram[0x01];
    const buf = m.ram[0x03];
    const cnt = m.ram[0x04];
    const entry = { track, sidx, buf, cnt };
    const key = JSON.stringify(entry);
    if (!readLog.find(e => e.key === key)) readLog.push({ key, ...entry, at: i });
  }
  m.cpu.step();
  steps++;
  if (m.cpu.PC === 0x9684) { console.log('REACHED $9684 (game entry) after', steps, 'steps'); break; }
  if (m.cpu.PC === 0x9650) { console.log('REACHED $9650 after', steps, 'steps'); break; }
  if (steps % 1000000 === 0) console.log('... step', steps, 'PC=$'+pc.toString(16));
}
console.log('executed', steps, 'steps; halted =', m.cpu.halted, 'PC = $' + m.cpu.PC.toString(16));
console.log('headHalf =', m.headHalf, 'headTrack =', m.headTrack);
console.log('RWTS read operations observed (track, sector-index, buffer, count):');
for (const r of readLog) console.log('  track=$' + r.track.toString(16), 'sidx=$' + r.sidx.toString(16), 'buf=$' + r.buf.toString(16), 'count=$' + r.cnt.toString(16));
