# Tool Change Panel — ESP3D WebUI (CNC target: grblHAL only)

> **Scope:** `src/components/Panels/ToolChangeCNC.js`, registered in `src/targets/CNC/grblHAL/panels.js`, settings in `src/targets/CNC/grblHAL/preferences.json` (`tool` section); automatic acknowledge in `src/targets/CNC/grblHAL/Controls/BackgroundContainer.js`
> **Target firmware:** grblHAL (manual tool change protocol — not available on classic GRBL)
> **Purpose:** Document the tool change flow, the commands sent, the observables used, and the deliberate design differences with the ESP3D pendant change-tool screen (`Luc-Pibot-cnc-pendant-firmware`).

---

## 1. Overview

Two modes, mirroring the pendant:

| Mode | Command | Description |
|---|---|---|
| **Set** | `M61Q<n>` | Set the current tool number, no movement |
| **Change** | `T<n> M6` | Full manual tool change via the grblHAL protocol |

The WebUI acts as the **sender** and follows the grblHAL manual tool change protocol:

```
T<n> M6  →  "Tool" state  →  ack (realtime 0xA3, sent automatically)  →  install tool (+ optional $TPW)  →  cycle start (0x81)  →  Idle
```

The acknowledge `0xA3` (`#TOOLCHANGE#`) is sent by the grblHAL target itself each time the status enters `Tool` (`BackgroundContainer.js:54-60`), whether the panel is open or not, so a job streaming `M6` is never stuck.

grblHAL `$341` selects the controller-side behaviour (0=manual, 1=manual touch off `$TPW`, 2=touch off @G59.3, 3=automatic @G59.3, 4=ignore). The panel reads it (`$341` sent when the panel opens, and again when the MPG pendant gives control back if it was not read yet; the answer is caught from the stream):

| `$341` | Panel |
|---|---|
| 4 | Start disabled, message `CN126` ("Tool change is disabled in firmware settings ($341=4)") |
| 0, 3 | No `$TPW` button |
| 1, 2 | `$TPW` button, with a hint for the mode (`CN128` / `CN129`) |
| unknown | `$TPW` button offered |

> Refs: [Manual tool change protocol](https://github.com/grblHAL/core/wiki/Manual-tool-change-protocol) ·
> [Manual, semi-automatic and automatic tool change](https://github.com/grblHAL/core/wiki/Manual,-semi-automatic-and-automatic-tool-change)

---

## 2. UI flow

The firmware status drives the UI, with a small phase tracking aligned on the pendant states (`idle → moving → user → (probing) → completing`, and for cancel `cancel-reset → (cancel-alarm) → cancel-check → idle`):

```
Idle (or any non-Tool state)                Tool state reported
┌─────────────────────────────┐          ┌──────────────────────────────┐
│ Active tool: T<n>           │          │ Active tool: T<n>            │
│ Tool number: [___]          │          │ [Probe]   → $TPW ($341 1-2)  │
│ Mode: Set (M61Q)/Change(M6) │   T M6   │ [Finish]  → 0x81             │
│ [Start]  (disabled if       │ ───────► │ [Cancel]  → 0x18 + recovery  │
│  status != Idle or $341=4)  │          │                              │
└─────────────────────────────┘          └──────────────────────────────┘
```

- **Re-entry**: opening the panel while a change is already pending (firmware in `Tool`) shows the action buttons directly — the flow resumes where it is.
- **Guard**: Start refuses to send when the machine is not `Idle` (error toast `CN115`) or when `$341` is 4 (`CN126`); the button is also disabled.
- **`$G`** is sent when the panel opens and after Start, to refresh the modal states display (including the active tool) without waiting for the next `[GC:]` report.
- **Completion**: back to `Idle` after Finish, or after a cycle start sent from elsewhere (status bar), shows `CN125` ("Tool change complete"). In `$341` mode 3, a return to `Tool` after Finish means another cycle start is needed: the buttons come back.
- **Timeouts**: 60 s for the phases driven by the machine (after Start until `Tool`, during `$TPW` until `Tool` again, after Finish until `Idle`); no timeout while waiting for the user. A timeout shows `CN124` ("Tool change failed") and starts the cancel sequence. An `Alarm` or `Error` state during the flow shows `CN124` too.
- **Cancel / recovery** (same rule as the pendant): soft reset; once back to `Idle`, `$G` is sent and, when the new parser state shows a tool number different from the one read at Start, `M61Q<previous>` restores it. If the reset does not bring `Idle` back within 5 s, or raises an alarm, `CN127` ("Reset done - unlock required ($X)") is shown and the recovery goes on once `Idle` is reached.

---

## 3. Commands sent

| Action | Command | Notes |
|---|---|---|
| Panel opened | `$G`, `$341` | Active tool display, tool change mode |
| Start (Set) | `M61Q<n>` then `$G` | Standard, no movement |
| Start (Change) | `T<n> M6` then `$G` | Enters the grblHAL `Tool` state |
| Acknowledge (automatic) | `0xA3` (`#TOOLCHANGE#`) | Realtime, sent by the target on entering `Tool` — flushes buffer, accepts jog/touch-off/`$` commands |
| Probe | `$TPW` | Tool-setter probe (`$341` modes 1-2) |
| Finish | `0x81` (`#CYCLESTART#` on grblHAL) | Restores buffer, resumes |
| Cancel | `0x18` (`#SOFTRESET#`), then `$G`, then `M61Q<previous>` if the tool changed | Aborts the pending change and restores the tool number |

While the change is pending, only **jogging** is allowed by the firmware; other motion returns error 40. The Jog panel remains usable (and is the expected way to position for the touch off).

---

## 4. Observables used

| Observable | Source | Usage |
|---|---|---|
| `status.state` | `<…\|…>` status report | `Tool` detection (UI switch + re-entry, automatic 0xA3), Idle guard, phase changes |
| `states.active_tool` | `[GC:…]` parser state (`T<n>`) | Active tool display, previous tool for the cancel recovery |
| `toolChangeMode` | `$341` answer, read from the stream | Start blocked (4), `$TPW` button (1-2) |
| `mpgMode` | grblHAL MPG mode | `$341` read again when the WebUI gets control back |

The realtime commands (`0xA3`, `0x81`, `0x18`) reuse the existing `realCommandsTable.js` entries — no protocol addition was needed.

---

## 5. Design decisions / differences with the pendant

| Topic | WebUI | Pendant | Rationale |
|---|---|---|---|
| State machine | Phases aligned on the pendant states, driven by the firmware status | Full machine (MOVING_TO_CHANGE / WAITING_ACK / WAITING_USER / PROBING / COMPLETING) | Same flow; the acknowledge is automatic in the WebUI |
| Timeouts | 60 s on machine phases, none on the user phase; 5 s for the reset recovery | Per-phase timeouts | Common rule with the pendant |
| Cancel | Soft reset + `M61Q<previous>` if the tool number changed | Soft reset + `M61Q<previous>` revert | Common recovery rule |
| `$341` | Read: gates Start and `$TPW` | Not read (as written in the earlier version of this page, not re-checked) | Avoid offering a no-op `$TPW` or an ignored `M6` |

---

## 6. Settings

Settings tab, **Tool** section (grblHAL only):

| Setting | Default | Notes |
|---|---|---|
| `showtoolpanel` | true | Show the panel on the dashboard |
| `opentoolonstart` | true | Panel opened at connection |

---

## 7. Known limitations / possible future work

- No dedicated DRO in the panel (the Jog panel positions remain visible alongside, which covers the touch-off positioning need).
- grblHAL only: classic GRBL has no `Tool` state nor `0xA3`, so the panel is not registered in the GRBL target (and is tree-shaken out of its bundle).
