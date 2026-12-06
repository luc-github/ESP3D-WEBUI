# Firmware names and ids

`[ESP800]` sends two fields for the target firmware:

-   `FWTarget`: the short **name** of the target (`unknown` when the target is not set).
-   `FWTargetID`: the **number** of the target, sent as a **string** in the JSON (`"0"`, `"10"`, ...).

Values sent by ESP3D 3.x (source: ESP3D, `ESP800.cpp`, `esp3d_defines.h`, `esp3d_settings.cpp`):

| `FWTargetID` | `FWTarget` | Firmware | How it is set in ESP3D |
|---|---|---|---|
| `"0"` | `unknown` | not set | `[ESP400]` / `[ESP401]` `targetfw` |
| `"10"` | `grbl` | Grbl | `[ESP400]` / `[ESP401]` `targetfw` |
| `"20"` | `marlin` | Marlin | `[ESP400]` / `[ESP401]` `targetfw` |
| `"30"` | `marlin` | Marlin embedded (ESP3DLib) | fixed by the ESP3DLib build, not settable |
| `"40"` | `smoothieware` | Smoothieware | `[ESP400]` / `[ESP401]` `targetfw` |
| `"50"` | `repetier` | Repetier | `[ESP400]` / `[ESP401]` `targetfw` |
| `"80"` | `grblhal` | grblHAL | `[ESP400]` / `[ESP401]` `targetfw` (ESP3D 3.2) |

Notes:

-   `FWTarget` is the same for 20 and 30 (`marlin`): use `FWTargetID` to tell Marlin from ESP3DLib. The WebUI does this with `FWTargetID` `'30'` (`components/Helpers/settings/listKinds.js`, `targets/Printer3D/preferences.json`).
-   To test "target not set", compare `FWTargetID == "0"` or `FWTarget == "unknown"`. `FWTarget` is a name, so `FWTarget == 0` is never true.
-   ids 70 (RepRap) and 90 (HP-GL) are defined in ESP3D but cannot be set in ESP3D 3.x; id 60 (FluidNC) is not an ESP3D value. grblHAL (80) can be set since ESP3D 3.2; on earlier ESP3D versions it gave `unknown`.
