# WingOfFury — reverse-engineering toolkit + GSplus bundle

Tools and notes from reverse-engineering the Apple II game **Wings of Fury**,
plus a ready-to-run GSplus (Apple IIgs emulator) bundle.

## What's here

| Path | Purpose |
| --- | --- |
| `dis6502.js` | 6502 disassembler used by the analysis scripts. |
| `cpu6502.js` | Minimal 6502 CPU core (for tracing/emulation experiments). |
| `gcr.js` | Apple II GCR (6-and-2) disk nibble decoder. |
| `emu.js`, `emu2.js` | Disk/CPU emulation experiments. |
| `boot-disasm.js` | Boot-sector loader analysis. |
| `find-*.js` | Targeted search helpers (strings, cross-refs, callers, physics). |
| `patch-joy.js`, `apply-patch.js` | Disk patching experiments (superseded by the in-RAM patch). |
| `gsplus/` | GSplus emulator binary bundle (`gsplus.exe`, `SDL3.dll`, LICENSE). |
| `*.png` | Reference screenshots. |

## Key findings

- **Joystick readers** live in `T33S4` (X, polls `$C064`) and `T20S11`
  (Y, polls `$C065`). Neither is a plain `JSR` from the flight code — the
  cached accessor at `$4860` (sectors `T2S9`/`T3S11`/`T4S13`) is a red herring.
- The real readers start with `LDA $C070` (paddle trigger), which is what
  refreshes the emulator's gamepad values each frame.
- The Y reader also calls `JSR $40E7` (stores the raw Y into `$D218`, writes
  `Y+22` to `$D967`, pokes soft switches) and `JSR $76D6` (keyboard/button
  read).
- The playable fix is applied in the GSplus WASM build here:
  https://github.com/heckman13/wings-of-fury-web

## Assets (bring your own)

The game disks (`wingsoffury*.dsk`) and the Apple IIgs `ROM` are copyrighted
and are **not** committed. Put your own copies next to `gsplus/` to run.

## License

The GSplus bundle is GPLv3 (see `gsplus/LICENSE`). The analysis scripts are
provided as-is for study.
