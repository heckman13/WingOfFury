// cpu6502.js — full 6502 CPU emulator (cycle-counted for Disk II timing)
'use strict';

class CPU {
  constructor(mem) {
    this.mem = mem; // { read(a), write(a,v) } with side effects (softswitches)
    this.reset();
  }
  reset() {
    this.A = 0; this.X = 0; this.Y = 0;
    this.SP = 0xfd;
    this.P = 0x24; // I flag set, others clear
    this.PC = 0;
    this.cycles = 0;
    this.halted = false;
  }
  // flags: N=0x80 V=0x40 (unused) B=0x10 D=0x08 I=0x04 Z=0x02 C=0x01
  getFlag(f) { return (this.P & f) ? 1 : 0; }
  setFlag(f, v) { if (v) this.P |= f; else this.P &= ~f & 0xff; }
  setZN(v) { this.setFlag(0x80, v & 0x80); this.setFlag(0x02, (v & 0xff) === 0); }

  push(v) { this.mem.write(0x100 + this.SP, v & 0xff); this.SP = (this.SP - 1) & 0xff; }
  pull() { this.SP = (this.SP + 1) & 0xff; return this.mem.read(0x100 + this.SP); }
  push16(v) { this.push((v >> 8) & 0xff); this.push(v & 0xff); }
  pull16() { const lo = this.pull(); const hi = this.pull(); return (hi << 8) | lo; }

  read(addr) { return this.mem.read(addr & 0xffff); }
  write(addr, v) { this.mem.write(addr & 0xffff, v & 0xff); }
  fetch() { const v = this.read(this.PC); this.PC = (this.PC + 1) & 0xffff; return v; }
  fetch16() { const lo = this.fetch(); const hi = this.fetch(); return (hi << 8) | lo; }

  // interrupt/BRK
  irq() {
    if (this.getFlag(0x04)) return;
    this.push16(this.PC);
    this.push(this.P | 0x20);
    this.setFlag(0x04, 1);
    this.PC = this.read(0xfffe) | (this.read(0xffff) << 8);
  }

  step() {
    if (this.halted) return 0;
    const op = this.fetch();
    const c = this.exec(op);
    this.cycles += c;
    return c;
  }

  // return cycles
  exec(op) {
    const R = (a) => this.read(a), W = (a, v) => this.write(a, v), F = () => this.fetch();
    switch (op) {
      // === Load/Store ===
      case 0xA9: this.A = F(); this.setZN(this.A); return 2;
      case 0xA5: this.A = R(F()); this.setZN(this.A); return 3;
      case 0xB5: this.A = R((F() + this.X) & 0xff); this.setZN(this.A); return 4;
      case 0xAD: this.A = R(F() | (F() << 8)); this.setZN(this.A); return 4;
      case 0xBD: { const b = F(); this.A = R((b + (F() << 8) + this.X) & 0xffff); this.setZN(this.A); return 4; }
      case 0xB9: { const b = F(); this.A = R((b + (F() << 8) + this.Y) & 0xffff); this.setZN(this.A); return 4; }
      case 0xA1: this.A = R(this.indX()); this.setZN(this.A); return 6;
      case 0xB1: this.A = R(this.indY()); this.setZN(this.A); return 5;

      case 0xA2: this.X = F(); this.setZN(this.X); return 2;
      case 0xA6: this.X = R(F()); this.setZN(this.X); return 3;
      case 0xB6: this.X = R((F() + this.Y) & 0xff); this.setZN(this.X); return 4;
      case 0xAE: this.X = R(F() | (F() << 8)); this.setZN(this.X); return 4;
      case 0xBE: { const b = F(); this.X = R((b + (F() << 8) + this.Y) & 0xffff); this.setZN(this.X); return 4; }

      case 0xA0: this.Y = F(); this.setZN(this.Y); return 2;
      case 0xA4: this.Y = R(F()); this.setZN(this.Y); return 3;
      case 0xB4: this.Y = R((F() + this.X) & 0xff); this.setZN(this.Y); return 4;
      case 0xAC: this.Y = R(F() | (F() << 8)); this.setZN(this.Y); return 4;
      case 0xBC: { const b = F(); this.Y = R((b + (F() << 8) + this.X) & 0xffff); this.setZN(this.Y); return 4; }

      case 0x85: W(F(), this.A); return 3;
      case 0x95: W((F() + this.X) & 0xff, this.A); return 4;
      case 0x8D: W(F() | (F() << 8), this.A); return 4;
      case 0x9D: { const b = F(); W((b + (F() << 8) + this.X) & 0xffff, this.A); return 5; }
      case 0x99: { const b = F(); W((b + (F() << 8) + this.Y) & 0xffff, this.A); return 5; }
      case 0x81: W(this.indX(), this.A); return 6;
      case 0x91: W(this.indY(), this.A); return 6;

      case 0x86: W(F(), this.X); return 3;
      case 0x96: W((F() + this.Y) & 0xff, this.X); return 4;
      case 0x8E: W(F() | (F() << 8), this.X); return 4;

      case 0x84: W(F(), this.Y); return 3;
      case 0x94: W((F() + this.X) & 0xff, this.Y); return 4;
      case 0x8C: W(F() | (F() << 8), this.Y); return 4;

      // === Register transfer ===
      case 0xAA: this.X = this.A; this.setZN(this.X); return 2;
      case 0x8A: this.A = this.X; this.setZN(this.A); return 2;
      case 0xA8: this.Y = this.A; this.setZN(this.Y); return 2;
      case 0x98: this.A = this.Y; this.setZN(this.A); return 2;
      case 0xCA: this.X = (this.X - 1) & 0xff; this.setZN(this.X); return 2;
      case 0xE8: this.X = (this.X + 1) & 0xff; this.setZN(this.X); return 2;
      case 0x88: this.Y = (this.Y - 1) & 0xff; this.setZN(this.Y); return 2;
      case 0xC8: this.Y = (this.Y + 1) & 0xff; this.setZN(this.Y); return 2;

      // === Stack ===
      case 0x48: this.push(this.A); return 3;
      case 0x68: this.A = this.pull(); this.setZN(this.A); return 4;
      case 0x08: this.push(this.P | 0x30); return 3;
      case 0x28: this.P = (this.pull() & 0xef) | 0x20; return 4;
      case 0x9A: this.SP = this.X; return 2;
      case 0xBA: this.X = this.SP; this.setZN(this.X); return 2;

      // === Jumps/calls ===
      case 0x4C: this.PC = F() | (F() << 8); return 3;
      case 0x6C: { const p = F() | (F() << 8); this.PC = R(p) | (R((p & 0xff00) | ((p + 1) & 0xff)) << 8); return 5; }
      case 0x20: { const lo = F(), hi = F(); const t = lo | (hi << 8); if (globalThis.__jsrTrace) console.log('JSR lo=$'+lo.toString(16)+' hi=$'+hi.toString(16)+' to=$'+t.toString(16)); this.push16((this.PC - 1) & 0xffff); this.PC = t; return 6; }
      case 0x60: this.PC = (this.pull16() + 1) & 0xffff; return 6;
      case 0x40: this.P = (this.pull() & 0xef) | 0x20; this.PC = this.pull16(); return 6;
      case 0x00: this.push16((this.PC + 1) & 0xffff); this.push(this.P | 0x30); this.setFlag(0x04, 1); this.PC = R(0xfffe) | (R(0xffff) << 8); return 7;

      // === Branches ===
      case 0x10: return this.branch(!(this.P & 0x80));
      case 0x30: return this.branch(!!(this.P & 0x80));
      case 0x50: return this.branch(!(this.P & 0x40));
      case 0x70: return this.branch(!!(this.P & 0x40));
      case 0x90: return this.branch(!(this.P & 0x01));
      case 0xB0: return this.branch(!!(this.P & 0x01));
      case 0xD0: return this.branch(!(this.P & 0x02));
      case 0xF0: return this.branch(!!(this.P & 0x02));

      // === Flags ===
      case 0x18: this.setFlag(0x01, 0); return 2;
      case 0x38: this.setFlag(0x01, 1); return 2;
      case 0x58: this.setFlag(0x04, 0); return 2;
      case 0x78: this.setFlag(0x04, 1); return 2;
      case 0xB8: this.setFlag(0x40, 0); return 2;
      case 0xD8: this.setFlag(0x08, 0); return 2;
      case 0xF8: this.setFlag(0x08, 1); return 2;

      // === Compare ===
      case 0xC9: this.cmp(this.A, F()); return 2;
      case 0xC5: this.cmp(this.A, R(F())); return 3;
      case 0xD5: this.cmp(this.A, R((F() + this.X) & 0xff)); return 4;
      case 0xCD: this.cmp(this.A, R(F() | (F() << 8))); return 4;
      case 0xDD: { const b = F(); this.cmp(this.A, R((b + (F() << 8) + this.X) & 0xffff)); return 4; }
      case 0xD9: { const b = F(); this.cmp(this.A, R((b + (F() << 8) + this.Y) & 0xffff)); return 4; }
      case 0xC1: this.cmp(this.A, R(this.indX())); return 6;
      case 0xD1: this.cmp(this.A, R(this.indY())); return 5;
      case 0xE0: this.cmp(this.X, F()); return 2;
      case 0xE4: this.cmp(this.X, R(F())); return 3;
      case 0xEC: this.cmp(this.X, R(F() | (F() << 8))); return 4;
      case 0xC0: this.cmp(this.Y, F()); return 2;
      case 0xC4: this.cmp(this.Y, R(F())); return 3;
      case 0xCC: this.cmp(this.Y, R(F() | (F() << 8))); return 4;

      // === Logic ===
      case 0x29: this.A &= F(); this.setZN(this.A); return 2;
      case 0x25: this.A &= R(F()); this.setZN(this.A); return 3;
      case 0x35: this.A &= R((F() + this.X) & 0xff); this.setZN(this.A); return 4;
      case 0x2D: this.A &= R(F() | (F() << 8)); this.setZN(this.A); return 4;
      case 0x3D: { const b = F(); this.A &= R((b + (F() << 8) + this.X) & 0xffff); this.setZN(this.A); return 4; }
      case 0x39: { const b = F(); this.A &= R((b + (F() << 8) + this.Y) & 0xffff); this.setZN(this.A); return 4; }
      case 0x21: this.A &= R(this.indX()); this.setZN(this.A); return 6;
      case 0x31: this.A &= R(this.indY()); this.setZN(this.A); return 5;

      case 0x09: this.A |= F(); this.setZN(this.A); return 2;
      case 0x05: this.A |= R(F()); this.setZN(this.A); return 3;
      case 0x15: this.A |= R((F() + this.X) & 0xff); this.setZN(this.A); return 4;
      case 0x0D: this.A |= R(F() | (F() << 8)); this.setZN(this.A); return 4;
      case 0x1D: { const b = F(); this.A |= R((b + (F() << 8) + this.X) & 0xffff); this.setZN(this.A); return 4; }
      case 0x19: { const b = F(); this.A |= R((b + (F() << 8) + this.Y) & 0xffff); this.setZN(this.A); return 4; }
      case 0x01: this.A |= R(this.indX()); this.setZN(this.A); return 6;
      case 0x11: this.A |= R(this.indY()); this.setZN(this.A); return 5;

      case 0x49: this.A ^= F(); this.setZN(this.A); return 2;
      case 0x45: this.A ^= R(F()); this.setZN(this.A); return 3;
      case 0x55: this.A ^= R((F() + this.X) & 0xff); this.setZN(this.A); return 4;
      case 0x4D: this.A ^= R(F() | (F() << 8)); this.setZN(this.A); return 4;
      case 0x5D: { const b = F(); this.A ^= R((b + (F() << 8) + this.X) & 0xffff); this.setZN(this.A); return 4; }
      case 0x59: { const b = F(); this.A ^= R((b + (F() << 8) + this.Y) & 0xffff); this.setZN(this.A); return 4; }
      case 0x41: this.A ^= R(this.indX()); this.setZN(this.A); return 6;
      case 0x51: this.A ^= R(this.indY()); this.setZN(this.A); return 5;

      case 0x24: { const v = R(F()); this.setFlag(0x80, v & 0x80); this.setFlag(0x40, v & 0x40); this.setFlag(0x02, (v & this.A) === 0); return 3; }
      case 0x2C: { const a = F() | (F() << 8); const v = R(a); this.setFlag(0x80, v & 0x80); this.setFlag(0x40, v & 0x40); this.setFlag(0x02, (v & this.A) === 0); return 4; }

      // === Shifts/rotates ===
      case 0x0A: { const c = this.A >> 7; this.A = (this.A << 1) & 0xff; this.setFlag(0x01, c); this.setZN(this.A); return 2; }
      case 0x4A: { const c = this.A & 1; this.A >>= 1; this.setFlag(0x01, c); this.setZN(this.A); return 2; }
      case 0x2A: { const c = this.A >> 7; this.A = ((this.A << 1) | this.getFlag(0x01)) & 0xff; this.setFlag(0x01, c); this.setZN(this.A); return 2; }
      case 0x6A: { const c = this.A & 1; this.A = ((this.A >> 1) | (this.getFlag(0x01) << 7)) & 0xff; this.setFlag(0x01, c); this.setZN(this.A); return 2; }

      case 0x06: this.rmwZP(0x06); return 5;
      case 0x16: this.rmwZPX(0x16); return 6;
      case 0x0E: this.rmwABS(0x0E); return 6;
      case 0x1E: this.rmwABSX(0x1E); return 7;
      case 0x46: this.rmwZP(0x46); return 5;
      case 0x56: this.rmwZPX(0x56); return 6;
      case 0x4E: this.rmwABS(0x4E); return 6;
      case 0x5E: this.rmwABSX(0x5E); return 7;
      case 0x26: this.rmwZP(0x26); return 5;
      case 0x36: this.rmwZPX(0x36); return 6;
      case 0x2E: this.rmwABS(0x2E); return 6;
      case 0x3E: this.rmwABSX(0x3E); return 7;
      case 0x66: this.rmwZP(0x66); return 5;
      case 0x76: this.rmwZPX(0x76); return 6;
      case 0x6E: this.rmwABS(0x6E); return 6;
      case 0x7E: this.rmwABSX(0x7E); return 7;

      // === INC/DEC ===
      case 0xE6: this.rmwZP(0xE6); return 5;
      case 0xF6: this.rmwZPX(0xF6); return 6;
      case 0xEE: this.rmwABS(0xEE); return 6;
      case 0xFE: this.rmwABSX(0xFE); return 7;
      case 0xC6: this.rmwZP(0xC6); return 5;
      case 0xD6: this.rmwZPX(0xD6); return 6;
      case 0xCE: this.rmwABS(0xCE); return 6;
      case 0xDE: this.rmwABSX(0xDE); return 7;

      // === Arithmetic ===
      case 0x69: this.adc(F()); return 2;
      case 0x65: this.adc(R(F())); return 3;
      case 0x75: this.adc(R((F() + this.X) & 0xff)); return 4;
      case 0x6D: this.adc(R(F() | (F() << 8))); return 4;
      case 0x7D: { const b = F(); this.adc(R((b + (F() << 8) + this.X) & 0xffff)); return 4; }
      case 0x79: { const b = F(); this.adc(R((b + (F() << 8) + this.Y) & 0xffff)); return 4; }
      case 0x61: this.adc(R(this.indX())); return 6;
      case 0x71: this.adc(R(this.indY())); return 5;

      case 0xE9: this.sbc(F()); return 2;
      case 0xE5: this.sbc(R(F())); return 3;
      case 0xF5: this.sbc(R((F() + this.X) & 0xff)); return 4;
      case 0xED: this.sbc(R(F() | (F() << 8))); return 4;
      case 0xFD: { const b = F(); this.sbc(R((b + (F() << 8) + this.X) & 0xffff)); return 4; }
      case 0xF9: { const b = F(); this.sbc(R((b + (F() << 8) + this.Y) & 0xffff)); return 4; }
      case 0xE1: this.sbc(R(this.indX())); return 6;
      case 0xF1: this.sbc(R(this.indY())); return 5;

      // === Misc / NOP / KIL ===
      case 0xEA: return 2;
      case 0x1A: case 0x3A: case 0x5A: case 0x7A: case 0xDA: case 0xFA: return 2; // NOP (undocumented)
      default: this.halted = true; return 1; // KIL / unsupported
    }
  }

  branch(cond) {
    const off = this.fetch();
    if (cond) {
      const old = this.PC;
      this.PC = (this.PC + ((off & 0x80) ? (off - 256) : off)) & 0xffff;
      return (old & 0xff00) !== (this.PC & 0xff00) ? 4 : 3;
    }
    return 2;
  }
  cmp(reg, v) { this.setFlag(0x01, reg >= v); this.setZN((reg - v) & 0xff); }
  adc(v) {
    const c = this.getFlag(0x01);
    const r = this.A + v + c;
    this.setFlag(0x40, (~(this.A ^ v) & (this.A ^ r) & 0x80) !== 0);
    this.setFlag(0x01, r > 0xff);
    this.A = r & 0xff; this.setZN(this.A);
  }
  sbc(v) {
    const c = this.getFlag(0x01);
    const r = this.A - v - (1 - c);
    this.setFlag(0x40, ((this.A ^ v) & (this.A ^ r) & 0x80) !== 0);
    this.setFlag(0x01, r >= 0);
    this.A = r & 0xff; this.setZN(this.A);
  }
  indX() { const zp = (this.fetch() + this.X) & 0xff; return this.read(zp) | (this.read((zp + 1) & 0xff) << 8); }
  indY() { const zp = this.fetch(); const lo = this.read(zp); const hi = this.read((zp + 1) & 0xff); return ((lo | (hi << 8)) + this.Y) & 0xffff; }

  rmwZP(op) { const a = this.fetch(); const v = this.read(a); this.rmwDo(op, a, v); }
  rmwZPX(op) { const a = (this.fetch() + this.X) & 0xff; const v = this.read(a); this.rmwDo(op, a, v); }
  rmwABS(op) { const a = this.fetch() | (this.fetch() << 8); const v = this.read(a); this.rmwDo(op, a, v); }
  rmwABSX(op) { const b = this.fetch(); const a = (b + (this.fetch() << 8) + this.X) & 0xffff; const v = this.read(a); this.rmwDo(op, a, v); }
  rmwDo(op, a, v) {
    let c;
    switch (op) {
      case 0x06: c = v >> 7; v = (v << 1) & 0xff; break; // ASL
      case 0x46: c = v & 1; v >>= 1; break; // LSR
      case 0x26: c = v >> 7; v = ((v << 1) | this.getFlag(0x01)) & 0xff; break; // ROL
      case 0x66: c = v & 1; v = ((v >> 1) | (this.getFlag(0x01) << 7)) & 0xff; break; // ROR
      case 0xE6: v = (v + 1) & 0xff; c = this.getFlag(0x01); break; // INC
      case 0xC6: v = (v - 1) & 0xff; c = this.getFlag(0x01); break; // DEC
      default: c = 0; break;
    }
    this.write(a, v);
    if (op === 0xE6 || op === 0xC6) { this.setZN(v); }
    else { this.setFlag(0x01, c); this.setZN(v); }
  }
}

module.exports = { CPU };
