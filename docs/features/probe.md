# Probe Panel — ESP3D WebUI (CNC targets: GRBL / grblHAL)

> **Scope:** `src/components/Panels/ProbeCNC.js`, settings in `src/targets/CNC/preferences.json` (`probe` section)
> **Target firmwares:** GRBL 1.1 / grblHAL
> **Purpose:** Document the probing cycle philosophy, the commands sent, the observables used, and the deliberate design differences with the ESP3D pendant probe screen (`Luc-Pibot-cnc-pendant-firmware`).

---

## 1. Overview

The panel implements a **two-pass probing cycle**, identical in spirit to the pendant and to what ioSender/UGS generate:

1. **Fast seek** — `G38.x` at the configured feed rate
2. **Retract** — small back-off `G1` move
3. **Slow feed** — `G38.x` at half feed rate, for precision
4. **Restore** — previous distance mode (and `G20` after a rotary probe), then `$G`
5. **Apply offset** — user-defined finalize commands (default `G10 L20 P0 <axis><thickness>`, then a retract away from the surface)

The WebUI acts as the **sender**: the firmware only executes `G38.x`. Plate thickness, retract and the two-pass logic are generated UI-side — there is no firmware-side probe macro involved.

---

## 2. Command sequence

Sent in one batch when the Probe button is pressed (grbl executes the planner queue sequentially, so no event-driven state machine is needed):

```
G91
G21                      ← unit word, only if the work unit is known (see §4);
                           always G21 for a rotary axis when the work unit is G20
G38.2 Z-<travel> F<feed>     ← fast seek (sign depends on probe type, see §3)
G1 Z<retract> F<feed>        ← back-off, opposite direction
G38.2 Z-<travel> F<feed/2>   ← slow pass at half feed rate
G90                          ← previous distance mode: G91 if the user was in G91, else G90
G20                          ← only after a rotary probe sent in G21 (work unit G20)
$G                           ← reads the modal states back
<probepostcommand>           ← finalize commands, `;` separated (default below)
```

Default `probepostcommand` (`src/targets/CNC/preferences.json`): sets the work origin, then retracts away from the surface:

```
G10 L20 P0 #selected_axis##probe_thickness#
G91
G0 #selected_axis##probe_retract_dir#
G90
```

**Safety property of `G38.2` (default):** if the seek does not touch, the firmware raises an alarm and the alarm **purges the planner queue** — the retract, the slow pass and the `G10` offset are never executed. This is why `G38.2` (error on no-contact) is the default and recommended probe type.

**Restore after an alarm:** a probe failure (`ALARM:4/5`) is not a reset: `G91` (and `G21` for a rotary probe) stay modal and the restore lines of the sequence are refused. The WebUI keeps them pending and sends them again, followed by `$G`, once the alarm is cleared (`$X`). A newer `[GC:]` report that shows the restored states clears the pending restore; a reset drops it (the parser goes back to the machine defaults) (`ProbeCNC.js:107-154,507-529`).

---

## 3. Probe type selector (G38.2 / G38.3 / G38.4 / G38.5)

Unlike the pendant (locked to `G38.2`), the WebUI keeps the historical type selector because it merely builds a command line, which covers exotic setups:

| Type | Behaviour | With the two-pass cycle |
|---|---|---|
| `G38.2` | Seek toward workpiece, **alarm on no-contact** | ✅ Reference mode — failure purges the queue |
| `G38.3` | Same, **no alarm** on no-contact | ⚠️ Works, but a failed seek continues silently and the offset is still applied |
| `G38.4` / `G38.5` | Probe **away**, stop on **loss** of contact (normally-closed contact) | ⚠️ Seek direction is inverted (`+`); use knowingly |

The seek direction convention is unchanged: `G38.2`/`G38.3` move in the negative axis direction, `G38.4`/`G38.5` in the positive one; the retract always goes the opposite way.

---

## 4. Units handling (mm / inch)

No conversion anywhere — values are displayed and sent as-is, in the **work unit**:

- Probe parameters (distance max, retract, thickness, feed rate) are interpreted in the **current work unit** (`G20`/`G21` read from the `[GC:]` report). Field suffixes follow it (`mm`/`in`, `mm/min`/`in/min`).
- The unit word (`G20`/`G21`) is prepended to the sequence **only when the work unit is known** (a `[GC:]` report has been received). Otherwise it is omitted so the sequence never flips an unknown modal state.
- The sent unit word equals the current work unit, so the unit needs no restore, except for a rotary axis in `G20`: the sequence probes in `G21` (degrees, F in °/min: on a rotary move F is ×25.4 in `G20`) and sends `G20` back at the end. The distance mode is always restored (§2).

**Deliberate difference with the pendant:** the pendant stores one parameter section per axis **per unit** (`mm;…;in;…`). The WebUI keeps a single global parameter set interpreted in the current work unit — simpler, smaller footprint, and consistent with the "no conversion" philosophy. Users working in both units should review the probe parameters after switching unit.

---

## 5. Guards

The Probe button refuses to start (error toast) when:

- the machine status is not `Idle` (`CN115`)
- the probe-disconnected pin is reported (`|Pn:…O…`, grblHAL extension — `CN116`)

There is no software timeout: the firmware alarm on a failed `G38.2` seek terminates the cycle, and a feed hold / soft reset from the Status panel remains available at any time.

---

## 6. Observables used

| Observable | Source | Usage |
|---|---|---|
| `status.state` | `<…\|…>` status report | Idle guard |
| `states.units` | `[GC:…]` parser state | Work unit (labels, unit word) |
| `pinsStates.P` / `pinsStates.O` | `\|Pn:` in status report | Probe / probe-disconnected badges + disconnected guard |
| `gcodeParameters.PRB` | `[PRB:…:0\|1]` | Last probe result display |
| `positions` (`#pos_*#`), `#selected_axis#`, `#probe_thickness#`, `#probe_type#`, `#probe_max#`, `#probe_retract#`, `#probe_retract_dir#`, `#probe_feedrate#` | [variablesList](../api/variablesList.md) | Substitutions in finalize commands |
| `states.distance_mode` | `[GC:…]` parser state | Distance mode restored after the cycle |
| `status.state` change from `Alarm` | status report | Resend of the pending restore after `$X` |

---

## 7. Parameters (settings → Probe)

| Setting | Type | Default | Notes |
|---|---|---|---|
| `probefeedrate` | number | 20 | Seek feed rate; slow pass = ÷2. Work unit / min |
| `maxprobe` | number | 15 | Max travel of each pass. Work unit |
| `proberetract` | number | 2 | Back-off between passes. Work unit |
| `probethickness` | number | 1 | Plate thickness, exported as `#probe_thickness#`. Work unit |
| `probepostcommand` | text | `G10 L20 P0 #selected_axis##probe_thickness#;G91;G0 #selected_axis##probe_retract_dir#;G90` | Finalize commands (`;` separated) |

---

## 8. Known limitations / possible future work

- Blind batch sequencing (no per-phase confirmation from firmware status).
- No per-axis or per-unit parameter sections (pendant parity).
- `G38.3`–`G38.5` do not benefit from the alarm-based safety purge.
- Rotary axes (A/B/C/U/V/W) are selectable but the cycle is unit-agnostic for them (degrees).
