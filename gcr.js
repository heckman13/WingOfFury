// gcr.js — DOS 3.3 6-and-2 GCR encode/decode for the disk emulator
'use strict';

// Build the read translate table exactly as the boot ROM/RWTS does.
// readTable[diskNibble] = 6bitValue, for the 64 valid disk nibbles.
function buildReadTable() {
  const readTable = new Array(128).fill(-1);
  let y = 0;
  for (let x = 3; x < 128; x++) {
    const shifted = (x << 1) & 0xff;
    if ((shifted & x) === 0) continue;        // need adjacent 1 bits (BIT/BEQ)
    const a = ((shifted | x) ^ 0xff) & 0x7e;  // ~((x<<1)|x) & 0x7e
    // simulate the BCS/LSR/BNE loop exactly: carry=0 (X bit7), then shift until 0
    let carry = 0, tmp = a, ok = false;
    while (true) {
      if (carry === 1) { ok = false; break; }
      carry = tmp & 1; tmp >>= 1;
      if (tmp === 0) { ok = true; break; }
    }
    if (!ok) continue;
    readTable[x] = y++;
  }
  return readTable; // y should be 64
}

// writeTable[6bitValue] = diskNibble (inverse of readTable)
function buildWriteTable(readTable) {
  const writeTable = new Array(64).fill(0);
  for (let x = 0; x < 128; x++) {
    if (readTable[x] >= 0) writeTable[readTable[x]] = x;
  }
  return writeTable;
}

// Encode a 256-byte sector (data) into the DOS 3.3 nibble stream (address + data fields).
// track: 0-34, sector: 0-15, volume: byte (usually $FE or $96)
// Returns an array of disk nibbles (8-bit; bit7=0 for data, 1 for sync bytes).
function encodeSector(track, sector, data, volume, writeTable) {
  const nib = [];
  // Address field: prologue D5 AA 96, volume, track, sector, checksum, epilogue DE AA
  nib.push(0xD5, 0xAA, 0x96);
  const checksum = (volume ^ track ^ sector) & 0xff;
  for (const b of [volume, track, sector, checksum]) {
    // 4-and-4: two 7-bit nibbles: (b>>1) and (b & 0x7f)
    nib.push((b >> 1) & 0x7f);
    nib.push(b & 0x7f);
  }
  nib.push(0xDE, 0xAA);

  // Data field: prologue D5 AA AD, 342 data nibbles + checksum, epilogue DE AA EB
  nib.push(0xD5, 0xAA, 0xAD);

  // Split into primary (low 6 bits) and secondary (high 2 bits).
  const primary = new Array(256);
  const hi2 = new Array(256);
  for (let i = 0; i < 256; i++) {
    primary[i] = data[i] & 0x3f;
    hi2[i] = (data[i] >> 6) & 0x03;
  }
  // Secondary: pack 3 hi2 bits-groups per aux byte -> 86 bytes (86*6 = 516 bits >= 512).
  const aux = new Array(86);
  for (let j = 0; j < 86; j++) {
    const i0 = j * 3, i1 = j * 3 + 1, i2 = j * 3 + 2;
    aux[j] = (i0 < 256 ? hi2[i0] : 0) | ((i1 < 256 ? hi2[i1] : 0) << 2) | ((i2 < 256 ? hi2[i2] : 0) << 4);
  }
  // On disk, secondary nibbles are stored in REVERSE order (aux[85] first).
  // The merge reads aux via X=85 down to 0. So disk order = aux[85], aux[84], ..., aux[0].
  for (let j = 85; j >= 0; j--) {
    nib.push(writeTable[aux[j]]);
  }
  // Primary: 256 nibbles.
  for (let i = 0; i < 256; i++) {
    nib.push(writeTable[primary[i]]);
  }
  // Data checksum nibble: XOR of all 256 data bytes, then low 6 bits? Standard uses (sum) low 7 bits.
  // The RWTS reads one extra nibble and EORs translate; it only checks != 0 (retry).
  // Use the standard: 6-bit checksum of the data bytes.
  let cks = 0;
  for (let i = 0; i < 256; i++) cks ^= data[i];
  nib.push(writeTable[cks & 0x3f]);

  nib.push(0xDE, 0xAA, 0xEB);
  return nib;
}

module.exports = { buildReadTable, buildWriteTable, encodeSector };
