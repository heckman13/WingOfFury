// dis6502.js — 6502 disassembler library (Node.js)
// Usage: const D = require('./dis6502');
//        D.disasm(buffer, origin, start, count) -> array of {addr, bytes, mnemonic, oper, text}
'use strict';

// Addressing modes
const IMP = 0, ACC = 1, IMM = 2, ZP = 3, ZPX = 4, ZPY = 5,
      ABS = 6, ABSX = 7, ABSY = 8, IND = 9, INDX = 10, INDY = 11,
      REL = 12, ZPREL = 13;

// Opcode table: mnemonic, mode, cycles
const OPS = {};
function def(op, mnem, mode) { OPS[op] = { mnem, mode }; }

// LDA
def(0xA9,'LDA',IMM); def(0xA5,'LDA',ZP); def(0xB5,'LDA',ZPX); def(0xAD,'LDA',ABS);
def(0xBD,'LDA',ABSX); def(0xB9,'LDA',ABSY); def(0xA1,'LDA',INDX); def(0xB1,'LDA',INDY);
// LDX
def(0xA2,'LDX',IMM); def(0xA6,'LDX',ZP); def(0xB6,'LDX',ZPY); def(0xAE,'LDX',ABS); def(0xBE,'LDX',ABSY);
// LDY
def(0xA0,'LDY',IMM); def(0xA4,'LDY',ZP); def(0xB4,'LDY',ZPX); def(0xAC,'LDY',ABS); def(0xBC,'LDY',ABSX);
// STA
def(0x85,'STA',ZP); def(0x95,'STA',ZPX); def(0x8D,'STA',ABS); def(0x9D,'STA',ABSX); def(0x99,'STA',ABSY);
def(0x81,'STA',INDX); def(0x91,'STA',INDY);
// STX
def(0x86,'STX',ZP); def(0x96,'STX',ZPY); def(0x8E,'STX',ABS);
// STY
def(0x84,'STY',ZP); def(0x94,'STY',ZPX); def(0x8C,'STY',ABS);
// T register ops
def(0xAA,'TAX',IMP); def(0x8A,'TXA',IMP); def(0xCA,'DEX',IMP); def(0xE8,'INX',IMP);
def(0xA8,'TAY',IMP); def(0x98,'TYA',IMP); def(0x88,'DEY',IMP); def(0xC8,'INY',IMP);
// stack
def(0x48,'PHA',IMP); def(0x68,'PLA',IMP); def(0x08,'PHP',IMP); def(0x28,'PLP',IMP);
def(0x9A,'TXS',IMP); def(0xBA,'TSX',IMP);
// jumps/calls
def(0x4C,'JMP',ABS); def(0x6C,'JMP',IND); def(0x20,'JSR',ABS); def(0x60,'RTS',IMP);
def(0x40,'RTI',IMP); def(0x00,'BRK',IMP);
// branches
def(0x10,'BPL',REL); def(0x30,'BMI',REL); def(0x50,'BVC',REL); def(0x70,'BVS',REL);
def(0x90,'BCC',REL); def(0xB0,'BCS',REL); def(0xD0,'BNE',REL); def(0xF0,'BEQ',REL);
// flags
def(0x18,'CLC',IMP); def(0x38,'SEC',IMP); def(0x58,'CLI',IMP); def(0x78,'SEI',IMP);
def(0xB8,'CLV',IMP); def(0xD8,'CLD',IMP); def(0xF8,'SED',IMP);
// compare
def(0xC9,'CMP',IMM); def(0xC5,'CMP',ZP); def(0xD5,'CMP',ZPX); def(0xCD,'CMP',ABS);
def(0xDD,'CMP',ABSX); def(0xD9,'CMP',ABSY); def(0xC1,'CMP',INDX); def(0xD1,'CMP',INDY);
def(0xE0,'CPX',IMM); def(0xE4,'CPX',ZP); def(0xEC,'CPX',ABS);
def(0xC0,'CPY',IMM); def(0xC4,'CPY',ZP); def(0xCC,'CPY',ABS);
// logical
def(0x29,'AND',IMM); def(0x25,'AND',ZP); def(0x35,'AND',ZPX); def(0x2D,'AND',ABS);
def(0x3D,'AND',ABSX); def(0x39,'AND',ABSY); def(0x21,'AND',INDX); def(0x31,'AND',INDY);
def(0x09,'ORA',IMM); def(0x05,'ORA',ZP); def(0x15,'ORA',ZPX); def(0x0D,'ORA',ABS);
def(0x1D,'ORA',ABSX); def(0x19,'ORA',ABSY); def(0x01,'ORA',INDX); def(0x11,'ORA',INDY);
def(0x49,'EOR',IMM); def(0x45,'EOR',ZP); def(0x55,'EOR',ZPX); def(0x4D,'EOR',ABS);
def(0x5D,'EOR',ABSX); def(0x59,'EOR',ABSY); def(0x41,'EOR',INDX); def(0x51,'EOR',INDY);
// BIT
def(0x24,'BIT',ZP); def(0x2C,'BIT',ABS);
// shifts/rotates
def(0x0A,'ASL',ACC); def(0x06,'ASL',ZP); def(0x16,'ASL',ZPX); def(0x0E,'ASL',ABS); def(0x1E,'ASL',ABSX);
def(0x4A,'LSR',ACC); def(0x46,'LSR',ZP); def(0x56,'LSR',ZPX); def(0x4E,'LSR',ABS); def(0x5E,'LSR',ABSX);
def(0x2A,'ROL',ACC); def(0x26,'ROL',ZP); def(0x36,'ROL',ZPX); def(0x2E,'ROL',ABS); def(0x3E,'ROL',ABSX);
def(0x6A,'ROR',ACC); def(0x66,'ROR',ZP); def(0x76,'ROR',ZPX); def(0x6E,'ROR',ABS); def(0x7E,'ROR',ABSX);
// inc/dec
def(0xE6,'INC',ZP); def(0xF6,'INC',ZPX); def(0xEE,'INC',ABS); def(0xFE,'INC',ABSX);
def(0xC6,'DEC',ZP); def(0xD6,'DEC',ZPX); def(0xCE,'DEC',ABS); def(0xDE,'DEC',ABSX);
// arithmetic
def(0x69,'ADC',IMM); def(0x65,'ADC',ZP); def(0x75,'ADC',ZPX); def(0x6D,'ADC',ABS);
def(0x7D,'ADC',ABSX); def(0x79,'ADC',ABSY); def(0x61,'ADC',INDX); def(0x71,'ADC',INDY);
def(0xE9,'SBC',IMM); def(0xE5,'SBC',ZP); def(0xF5,'SBC',ZPX); def(0xED,'SBC',ABS);
def(0xFD,'SBC',ABSX); def(0xF9,'SBC',ABSY); def(0xE1,'SBC',INDX); def(0xF1,'SBC',INDY);
// misc
def(0xEA,'NOP',IMP); def(0x02,'KIL',IMP); def(0x12,'KIL',IMP); def(0x22,'KIL',IMP);
def(0x32,'KIL',IMP); def(0x42,'KIL',IMP); def(0x52,'KIL',IMP); def(0x62,'KIL',IMP);
def(0x72,'KIL',IMP); def(0x92,'KIL',IMP); def(0xB2,'KIL',IMP); def(0xD2,'KIL',IMP); def(0xF2,'KIL',IMP);
def(0xCB,'AXS',IMM); def(0x07,'SLO',ZP); def(0x27,'RLA',ZP); def(0x6B,'ARR',IMM); def(0x8B,'XAA',IMM);
def(0xAB,'LAX',IMM); def(0xA7,'LAX',ZP); def(0xB7,'LAX',ZPY); def(0xAF,'LAX',ABS); def(0xBF,'LAX',ABSY);
def(0xA3,'LAX',INDX); def(0xB3,'LAX',INDY); def(0x83,'SAX',INDX); def(0x87,'SAX',ZP);
def(0x8F,'SAX',ABS); def(0x97,'SAX',ZPY); def(0xC7,'DCP',ZP); def(0xCF,'DCP',ABS);
def(0xE7,'ISC',ZP); def(0xEF,'ISC',ABS); def(0x04,'NOP',ZP); def(0x14,'NOP',ZPX);
def(0x34,'NOP',ZPX); def(0x44,'NOP',ZP); def(0x54,'NOP',ZPX); def(0x64,'NOP',ZP);
def(0x74,'NOP',ZPX); def(0x80,'NOP',IMM); def(0x82,'NOP',IMM); def(0x89,'NOP',IMM);
def(0xC2,'NOP',IMM); def(0xD4,'NOP',ZPX); def(0xE2,'NOP',IMM); def(0xF4,'NOP',ZPX);
def(0x0B,'ANC',IMM); def(0x2B,'ANC',IMM); def(0x3B,'RLA',ABS); def(0x4B,'ALR',IMM);
def(0x5B,'RLA',ABS); def(0x6B,'ARR',IMM); def(0x7B,'RRA',ABS); def(0x9B,'TAS',ABSY);
def(0x9E,'SHX',ABSY); def(0x9F,'SHA',ABSY); def(0x9C,'SHY',ABSX); def(0xBB,'LAS',ABSY);
def(0xBF,'LAX',ABSY); def(0xDB,'DCP',ABSY); def(0xDF,'DCP',ABSX); def(0xFB,'ISC',ABSY);
def(0xFF,'ISC',ABSX); def(0xEB,'SBC',IMM); def(0x1A,'NOP',IMP); def(0x3A,'NOP',IMP);
def(0x5A,'NOP',IMP); def(0x7A,'NOP',IMP); def(0xDA,'NOP',IMP); def(0xFA,'NOP',IMP);
def(0x6F,'RRA',ABS); def(0x27,'RLA',ZP); def(0x2F,'RLA',ABS); def(0x37,'RLA',ZPX);
def(0x3F,'RLA',ABSX); def(0x07,'SLO',ZP); def(0x0F,'SLO',ABS); def(0x17,'SLO',ZPX);
def(0x1F,'SLO',ABSX); def(0x63,'RRA',INDX); def(0x67,'RRA',ZP); def(0x73,'RRA',INDY);
def(0x77,'RRA',ZPX); def(0x7B,'RRA',ABSY); def(0x7F,'RRA',ABSX); def(0x0B,'ANC',IMM);

function len(mode) {
  switch (mode) {
    case IMP: case ACC: return 1;
    case IMM: case ZP: case ZPX: case ZPY: case INDX: case INDY: case REL: case ZPREL: return 2;
    case ABS: case ABSX: case ABSY: case IND: return 3;
  }
  return 1;
}

function fmtOper(addr, mode, b, buf) {
  const b0 = b[1] === undefined ? 0 : b[1];
  const b1 = b[2] === undefined ? 0 : b[2];
  const w = b0 | (b1 << 8);
  switch (mode) {
    case IMP: return '';
    case ACC: return 'A';
    case IMM: return '#' + hex(b0);
    case ZP: return hex(b0);
    case ZPX: return hex(b0) + ',X';
    case ZPY: return hex(b0) + ',Y';
    case ABS: return hex(w);
    case ABSX: return hex(w) + ',X';
    case ABSY: return hex(w) + ',Y';
    case IND: return '(' + hex(w) + ')';
    case INDX: return '(' + hex(b0) + ',X)';
    case INDY: return '(' + hex(b0) + '),Y';
    case REL: {
      let t = addr + 2 + ((b0 & 0x80) ? (b0 - 256) : b0);
      return hex(t);
    }
    case ZPREL: return hex(b0);
  }
  return '';
}

function hex(n) { return '$' + (n & 0xffff).toString(16).toUpperCase().padStart(2, '0'); }

function disasm(buf, origin, start, count) {
  const out = [];
  let i = start;
  const end = count === undefined ? buf.length : start + count;
  while (i < end && i < buf.length) {
    const addr = origin + (i - start);
    const op = buf[i];
    const o = OPS[op] || { mnem: '???', mode: IMP };
    const n = len(o.mode);
    const b = [];
    for (let k = 0; k < n; k++) b.push(buf[i + k]);
    out.push({
      addr, bytes: b.slice(), mnemonic: o.mnem,
      oper: fmtOper(addr, o.mode, b, buf),
      text: (o.mnem + ' ' + fmtOper(addr, o.mode, b, buf)).trim(),
    });
    i += n;
  }
  return out;
}

// Format as lines
function formatLines(insns, origin, start) {
  return insns.map(x => {
    const hexbytes = x.bytes.map(b => (b & 0xff).toString(16).toUpperCase().padStart(2, '0')).join(' ');
    return (x.addr.toString(16).toUpperCase().padStart(4, '0')) + ': '
      + hexbytes.padEnd(9) + '  ' + x.text;
  });
}

module.exports = { disasm, formatLines, OPS, len };
