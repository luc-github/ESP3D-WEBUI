/*
 index.js - ESP3D WebUI Target file

 Copyright (c) 2020 Luc Lebosse. All rights reserved.

 This code is free software; you can redistribute it and/or
 modify it under the terms of the GNU General Public
 License as published by the Free Software Foundation; either
 version 3 of the License, or (at your option) any later version.

 This code is distributed in the hope that it will be useful,
 but WITHOUT ANY WARRANTY; without even the implied warranty of
 MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the GNU
 General Public License for more details.

 You should have received a copy of the GNU General Public
 License along with This code; if not, see <https://www.gnu.org/licenses/>.
*/

const chalk = require("chalk")
const wscolor = chalk.cyan
const expresscolor = chalk.green
const commandcolor = chalk.white
const enableAuthentication = process.env.AUTH === "1"
const SERIAL_PROTOCOL = "RAW"
const SDCONNECTION = "none"
let lastconnection = Date.now()
let logindone = false
const sessiontTime = 60000
const isTFT = false
const roomTemperature = 20
const temperatures = {
    T: [
        {
            value: roomTemperature,
            target: 0,
            lastTime: -1,
            heatspeed: 0.6,
            coolspeed: 0.8,
            variation: 0.5,
        },
        {
            value: 20,
            target: 0,
            lastTime: -1,
            heatspeed: 0.6,
            coolspeed: 0.8,
            variation: 0.5,
        },
    ],
    B: [
        {
            value: roomTemperature,
            target: 0,
            lastTime: -1,
            heatspeed: 0.2,
            coolspeed: 0.8,
            variation: 0.5,
        },
    ],
    C: [
        {
            value: roomTemperature,
            target: 0,
            lastTime: -1,
            heatspeed: 0.6,
            coolspeed: 0.8,
            variation: 0.5,
        },
    ],
    P: [{ value: roomTemperature, sameas: "T", lastTime: -1, variation: 0.5 }], //let say probe is 50% of extruder temperature
    R: [{ value: roomTemperature, sameas: "T", lastTime: -1, variation: 1 }], //the redundant is same as extruder 0
    M: [{ value: roomTemperature, lastTime: -1, variation: 1 }], //the motherboard is same as room temperature +5/10 degres
}

// Shared state: position updated by G0/G1 (jog), read by M114; G90=absolute, G91=relative
const state = {
    position: { X: 0, Y: 0, Z: 0, E: 0 },
    relative: false, // G91 = relative (jog uses this), G90 = absolute
}
// Active move: position interpolates from startPos toward startPos+delta over durationMs (from feedrate F)
let activeMove = null
const DEFAULT_FEEDRATE = 3000 // mm/min

// SD print job: M23 selects a file, M24 starts/resumes, M25 pauses, M524 aborts;
// M27 reports the progress (simulated over SD_JOB_DURATION_MS), M27 C the file name
const SD_JOB_SIZE = 100000 // bytes (simulated)
const SD_JOB_DURATION_MS = 10 * 60 * 1000
const sdJob = {
    file: null, // selected file (M23)
    active: false, // started (M24) and not finished or aborted
    printing: false, // active and not paused
    elapsedMs: 0, // print time accumulated before the last M24
    startTime: 0, // time of the last M24 while printing
}

function sdJobReset() {
    sdJob.active = false
    sdJob.printing = false
    sdJob.elapsedMs = 0
}

function sdJobElapsed() {
    return (
        sdJob.elapsedMs + (sdJob.printing ? Date.now() - sdJob.startTime : 0)
    )
}

function sdJobProcessed() {
    return Math.min(
        SD_JOB_SIZE,
        Math.round((SD_JOB_SIZE * sdJobElapsed()) / SD_JOB_DURATION_MS)
    )
}

function sdJobStatus() {
    if (!sdJob.active) return "Not SD printing\n"
    if (sdJobProcessed() >= SD_JOB_SIZE) {
        sdJobReset()
        return "Done printing file\n"
    }
    return `SD printing byte ${sdJobProcessed()}/${SD_JOB_SIZE}\n`
}

// true when url holds the command code as a whole word (M21 but not M211)
function hasCmd(url, code) {
    return new RegExp("\\b" + code + "(?![0-9])", "i").test(url)
}

function formatPrintTime(ms) {
    const s = Math.floor(ms / 1000)
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    return (h ? h + "h " : "") + (h || m ? m + "m " : "") + (s % 60) + "s"
}

function applyActiveMove() {
    if (!activeMove) return
    const elapsed = Date.now() - activeMove.startTime
    if (elapsed >= activeMove.durationMs) {
        state.position.X = activeMove.startPos.X + activeMove.delta.X
        state.position.Y = activeMove.startPos.Y + activeMove.delta.Y
        state.position.Z = activeMove.startPos.Z + activeMove.delta.Z
        state.position.E = activeMove.startPos.E + activeMove.delta.E
        activeMove = null
        return
    }
    const t = elapsed / activeMove.durationMs
    state.position.X = activeMove.startPos.X + activeMove.delta.X * t
    state.position.Y = activeMove.startPos.Y + activeMove.delta.Y * t
    state.position.Z = activeMove.startPos.Z + activeMove.delta.Z * t
    state.position.E = activeMove.startPos.E + activeMove.delta.E * t
}

const updateTemperature = (entry, time) => {
    if (entry.lastTime == -1) {
        entry.lastTime = time
    }

    const v = Math.random() * 5
    //heater
    if (typeof entry.target != "undefined") {
        const target = entry.target == 0 ? roomTemperature : entry.target
        if (entry.value + 5 < target) {
            entry.value =
                entry.value + (entry.heatspeed * (time - entry.lastTime)) / 1000
        } else if (entry.value - 5 > target) {
            entry.value =
                entry.value - (entry.coolspeed * (time - entry.lastTime)) / 1000
        } else if (target - 2 < entry.value && entry.value < target + 2) {
            entry.value = target + entry.variation * (Math.random() - 0.5)
        } else if (entry.value < target) {
            entry.value =
                entry.value +
                ((entry.heatspeed / 3) * (time - entry.lastTime)) / 1000
        } else {
            entry.value =
                entry.value -
                ((entry.coolspeed / 3) * (time - entry.lastTime)) / 1000
        }
    }
    //sensor
    else if (typeof entry.sameas != "undefined") {
        if (
            entry.sameas == "T" &&
            entry.variation == 0.5 &&
            entry.value < 2 * roomTemperature
        ) {
            //probe is same as room temperature if under 40 degres
            entry.value =
                v > 2.5 ? roomTemperature + v / 2 : roomTemperature - v / 2
        } else {
            entry.value =
                v > 2.5
                    ? temperatures[entry.sameas][0].value * entry.variation +
                      v / 4
                    : temperatures[entry.sameas][0].value * entry.variation -
                      v / 4
        }
    } else {
        entry.value =
            v > 2.5 ? roomTemperature + v / 2 : roomTemperature - v / 2
    }
    entry.lastTime = time
}

function getLastconnection() {
    return lastconnection
}

function hasEnabledAuthentication() {
    return enableAuthentication
}

function Temperatures() {
    Object.keys(temperatures).map((tool) => {
        temperatures[tool].map((entry) => {
            updateTemperature(entry, new Date())
        })
    })
    const result =
        "ok T:" +
        Number(temperatures["T"][0].value).toFixed(2) +
        " /" +
        Number(temperatures["T"][0].target).toFixed(2) +
        " C:" +
        Number(temperatures["C"][0].value).toFixed(2) +
        " /" +
        Number(temperatures["C"][0].target).toFixed(2) +
        " B:" +
        Number(temperatures["B"][0].value).toFixed(2) +
        " /" +
        Number(temperatures["B"][0].target).toFixed(2) +
        " P:" +
        Number(temperatures["P"][0].value).toFixed(2) +
        " /0 R:" +
        Number(temperatures["R"][0].value).toFixed(2) +
        " /0 T0:" +
        Number(temperatures["T"][0].value).toFixed(2) +
        " /" +
        Number(temperatures["T"][0].target).toFixed(2) +
        " T1:" +
        Number(temperatures["T"][1].value).toFixed(2) +
        " /" +
        Number(temperatures["T"][1].target).toFixed(2) +
        " @:0\n"
    console.log(result)
    return result
}

function parseAxis(url, axis) {
    const m = url.match(new RegExp(axis + "([+-]?[0-9.]+)", "i"))
    return m ? parseFloat(m[1]) : null
}

// overrides (optional): (url, res, SendWS, context) => true when it answered;
// called after the authentication check, lets a variant (Marlin-embedded)
// replace some answers and reuse the rest of this mock
const commandsQuery = (req, res, SendWS, context, overrides) => {
    let url = req.query.cmd ? req.query.cmd : req.originalUrl
    if (req.query.cmd)
        console.log(commandcolor(`[server]/command params: ${req.query.cmd}`))
    else console.log(commandcolor(`[server]/command : ${url}`))
    if (url.indexOf("PING") != -1) {
        lastconnection = Date.now()
        res.status(200)
        res.send("ok\n")
        console.log(commandcolor(`[server]/command :PING`))
        return
    }

    if (!logindone && enableAuthentication) {
        res.sendStatus(401)
        return
    }
    lastconnection = Date.now()

    if (
        typeof overrides === "function" &&
        overrides(url, res, SendWS, context)
    )
        return

    // Jog sends multi-command strings (e.g. "G91\nG1 X1 F3000\nG90"); process each line so position updates
    const lines = (url || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
    let positionHandled = false
    for (const line of lines) {
        if (line.indexOf("G90") !== -1) {
            state.relative = false
            SendWS("ok\n")
            positionHandled = true
        }
        if (line.indexOf("G91") !== -1) {
            state.relative = true
            SendWS("ok\n")
            positionHandled = true
        }
        if (line.indexOf("G0") !== -1 || line.indexOf("G1") !== -1) {
            applyActiveMove()
            const x = parseAxis(line, "X")
            const y = parseAxis(line, "Y")
            const z = parseAxis(line, "Z")
            const e = parseAxis(line, "E")
            const F = parseAxis(line, "F")
            const p = state.position
            const dx = x != null ? (state.relative ? x : x - p.X) : 0
            const dy = y != null ? (state.relative ? y : y - p.Y) : 0
            const dz = z != null ? (state.relative ? z : z - p.Z) : 0
            const de = e != null ? (state.relative ? e : e - p.E) : 0
            const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
            const feedrate = F != null && F > 0 ? F : DEFAULT_FEEDRATE
            const durationMs = dist < 1e-6 ? 0 : (dist / feedrate) * 60 * 1000
            if (durationMs < 50) {
                if (x != null) state.position.X = state.relative ? p.X + x : x
                if (y != null) state.position.Y = state.relative ? p.Y + y : y
                if (z != null) state.position.Z = state.relative ? p.Z + z : z
                if (e != null) state.position.E = state.relative ? p.E + e : e
            } else {
                activeMove = {
                    startTime: Date.now(),
                    startPos: { X: p.X, Y: p.Y, Z: p.Z, E: p.E },
                    delta: { X: dx, Y: dy, Z: dz, E: de },
                    durationMs,
                }
            }
            SendWS("ok\n")
            positionHandled = true
        }
        if (line.indexOf("G28") !== -1) {
            activeMove = null
            const hasX = line.indexOf("X") !== -1
            const hasY = line.indexOf("Y") !== -1
            const hasZ = line.indexOf("Z") !== -1
            if (!hasX && !hasY && !hasZ) {
                state.position.X = 0
                state.position.Y = 0
                state.position.Z = 0
            } else {
                if (hasX) state.position.X = 0
                if (hasY) state.position.Y = 0
                if (hasZ) state.position.Z = 0
            }
            state.relative = false
            SendWS("ok\n")
            positionHandled = true
        }
    }
    if (positionHandled) {
        res.send("")
        return
    }

    if (url.indexOf("M114") != -1) {
        applyActiveMove()
        const p = state.position
        SendWS(`X:${Number(p.X).toFixed(2)} Y:${Number(p.Y).toFixed(2)} Z:${Number(p.Z).toFixed(2)} E:${Number(p.E).toFixed(2)} Count X: 0 Y:10160 Z:116000\nok\n`)
        res.send("")
        return
    }
    if (url.indexOf("SIM:") != -1) {
        const response = url.substring(url.indexOf("SIM:") + 4)
        SendWS(response + "\n" + "ok\n")
        res.send("")
        return
    }

    if (url.indexOf("M20 1:") != -1) {
        if (context && context.getSDList) {
            const list = context.getSDList("/")
            const lines = list.map((f) => f.name + " " + f.size).join("\n")
            SendWS("Begin file list\n" + lines + "\nEnd file list\nok\n")
        } else {
            SendWS(
                "Begin file list\n" +
                    "System Volume Information.DIR\n" +
                    "mycode3.gco\n" +
                    "CUBE.GCO\n" +
                    "bak_pic.DIR\n" +
                    "bak_font.DIR\n" +
                    "macro1.g\n" +
                    "BAK.DIR\n" +
                    "End file list\n" +
                    "ok\n"
            )
        }
        res.send("")
        return
    }
    if (url.indexOf("M20 L") != -1) {
        if (context && context.getSDList) {
            const list = context.getSDList("/")
            const lines = list.map((f) => `${f.name} ${f.size} /${f.name}`).join("\n")
            SendWS("echo:SD card ok\nok\nBegin file list\n" + lines + "\nEnd file list\nok\n")
        } else {
            SendWS(
                "echo:SD card ok\n" +
                    "ok\n" +
                    "Begin file listt\n" +
                "V2T-TEST.GCO 569266 V2T-TEST.GCO\n" +
                "DFQ-PI~1.GCO 1490254 DFq-pika2.gco\n" +
                "VJ1-TEST.GCO 569266 VJ1-TEST.GCO\n" +
                "XRP-SU~1.GCO 569266 xRP-SupportChain-Body.gcod\n" +
                "RGW-PI~1.GCO 1490254 rgw-pika2.gco\n" +
                "PIKA2~1.GCO 1635116 pika2.gcode\n" +
                "UJP-PI~1.GCO 1573255 ujp-pika2.gcode\n" +
                "CTEST/INDEXH~1.GZ 69111 /index.html.gz\n" +
                "PIKA2.GCO 1635116 PIKA2.GCO\n" +
                "MACRO1.GCO 19 MACRO1.GCO\n" +
                "INDEX_~1.GZ 78055 index.html.gz\n" +
                "GCODE/TESTLO~1.GCO 25 /testlongname.gcode\n" +
                "GCODE/TESTCUBE.GCO 353194 /TESTCUBE.GCO\n" +
                "RESOUR~1/GCODE/APPLE~1.GCO 8140 resources//Apple.gcode\n" +
                "RESOUR~1/GCODE/BANANA~1.GCO 7554 resources//Banana.gcode\n" +
                "RESOUR~1/GCODE/CHERRY~1.GCO 6465 resources//Cherry.gcode\n" +
                "RESOUR~1/GCODE/PEACH~1.GCO 8467 resources//Peach.gcode\n" +
                "RESOUR~1/GCODE/PEAR~1.GCO 6010 resources//Pear.gcode\n" +
                "TESTCUBE.GCO 353194 TESTCUBE.GCO\n" +
                "TEST1.GCO 1143935 TEST1.GCO\n" +
                "End file list\n" +
                "ok"
            )
        }
        res.send("")
        return
    }

    if (url.indexOf("M20") != -1) {
        if (context && context.getSDList) {
            const list = context.getSDList("/")
            const lines = list.map((f) => f.name + " " + f.size).join("\n")
            SendWS("echo:SD card ok\nok\nBegin file list\n" + lines + "\nEnd file list\nok\n")
        } else {
            SendWS(
                "echo:SD card ok\n" +
                    "ok\n" +
                    "Begin file list\n" +
                    "V2T-TEST.GCO 569266\n" +
                "DFQ-PI~1.GCO 1490254\n" +
                "VJ1-TEST.GCO 569266\n" +
                "XRP-SU~1.GCO 569266\n" +
                "RGW-PI~1.GCO 1490254\n" +
                "PIKA2~1.GCO 1635116\n" +
                "UJP-PI~1.GCO 1573255\n" +
                "CTEST/INDEXH~1.GZ 69111\n" +
                "PIKA2.GCO 1635116\n" +
                "MACRO1.GCO 19\n" +
                "INDEX_~1.GZ 78055\n" +
                "GCODE/TESTLO~1.GCO 25\n" +
                "GCODE/TESTCUBE.GCO 353194\n" +
                "RESOUR~1/GCODE/APPLE~1.GCO 8140\n" +
                "RESOUR~1/GCODE/BANANA~1.GCO 7554\n" +
                "RESOUR~1/GCODE/CHERRY~1.GCO 6465\n" +
                "RESOUR~1/GCODE/PEACH~1.GCO 8467\n" +
                "RESOUR~1/GCODE/PEAR~1.GCO 6010\n" +
                "TESTCUBE.GCO 353194\n" +
                "118.GCO 41\n" +
                "TEST1.GCO 1143935\n" +
                "End file list\n" +
                "ok\n"
            )
        }
        res.send("")
        return
    }

    if (url.indexOf("M104") != -1) {
        const reg_ex_temp = /S([0-9]*\.?[0-9]*)/
        const reg_ex_index = /T([0-9])/
        const result_target = reg_ex_temp.exec(url)
        const result_index = reg_ex_index.exec(url)
        const index = result_index ? result_index[1] : "0"
        if (result_target && temperatures["T"][index] != null) {
            temperatures["T"][index].target = parseFloat(result_target[1])
            console.log("M104 T" + index + " S" + result_target[1])
        }
        res.send("")
        return
    }

    if (url.indexOf("M140") != -1) {
        const reg_ex_temp = /S([0-9]*\.?[0-9]*)/
        const result_target = reg_ex_temp.exec(url)
        if (result_target && temperatures["B"][0] != null) {
            temperatures["B"][0].target = parseFloat(result_target[1])
        }
        res.send("")
        return
    }

    if (url.indexOf("M141") != -1) {
        const reg_ex_temp = /S([0-9]*\.?[0-9]*)/
        const result_target = reg_ex_temp.exec(url)
        if (result_target && temperatures["C"][0] != null) {
            temperatures["C"][0].target = parseFloat(result_target[1])
        }
        res.send("")
        return
    }

    if (url.indexOf("M30") != -1) {
        const name = url.split(" ")
        SendWS(
            //"Deletion failed, File:" + name[1].substring(1) + ".\n" + "ok\n"
            "File deleted:" + name[1].substring(1) + "\n" + "ok\n"
        )

        res.send("")
        return
    }

    if (hasCmd(url, "M21")) {
        SendWS("echo:SD card ok\nok\n")
        res.send("")
        return
    }

    if (hasCmd(url, "M23")) {
        const name = url.substring(url.indexOf("M23") + 3).trim()
        if (!name) {
            SendWS("echo:open failed, File: .\nok\n")
        } else {
            sdJob.file = name.startsWith("/") ? name.substring(1) : name
            sdJobReset()
            SendWS(
                `echo:Now fresh file: ${sdJob.file}\n` +
                    `File opened: ${sdJob.file} Size: ${SD_JOB_SIZE}\n` +
                    "File selected\nok\n"
            )
        }
        res.send("")
        return
    }

    if (hasCmd(url, "M24")) {
        if (sdJob.file && !sdJob.printing) {
            sdJob.active = true
            sdJob.printing = true
            sdJob.startTime = Date.now()
        }
        SendWS("ok\n")
        res.send("")
        return
    }

    if (hasCmd(url, "M25")) {
        if (sdJob.printing) {
            sdJob.elapsedMs = sdJobElapsed()
            sdJob.printing = false
        }
        SendWS("ok\n")
        res.send("")
        return
    }

    if (hasCmd(url, "M524")) {
        sdJobReset()
        SendWS("ok\n")
        res.send("")
        return
    }

    if (/M27\s+C/i.test(url)) {
        SendWS(
            "Current file: " +
                (sdJob.file ? sdJob.file : "(no file)") +
                "\nok\n"
        )
        res.send("")
        return
    }

    if (url.indexOf("M27") != -1) {
        SendWS(sdJobStatus() + "ok\n")
        res.send("")
        return
    }

    if (url.indexOf("M31") != -1) {
        SendWS(
            "echo:Print time: " + formatPrintTime(sdJobElapsed()) + "\nok\n"
        )
        res.send("")
        return
    }

    if (url.indexOf("M115") != -1) {
        SendWS(
            "FIRMWARE_NAME:Marlin 2.0.9.1 (Sep  8 2021 17:07:06) SOURCE_CODE_URL:github.com/MarlinFirmware/Marlin PROTOCOL_VERSION:1.0 MACHINE_TYPE:MRR ESPA EXTRUDER_COUNT:1 UUID:cede2a2f-41a2-4748-9b12-c55c62f367ff\n" +
                "Cap:SERIAL_XON_XOFF:0\n" +
                "Cap:BINARY_FILE_TRANSFER:0\n" +
                "Cap:EEPROM:0\n" +
                "Cap:VOLUMETRIC:1\n" +
                "Cap:AUTOREPORT_POS:0\n" +
                "Cap:AUTOREPORT_TEMP:1\n" +
                "Cap:PROGRESS:0\n" +
                "Cap:PRINT_JOB:1\n" +
                "Cap:AUTOLEVEL:0\n" +
                "Cap:RUNOUT:0\n" +
                "Cap:Z_PROBE:0\n" +
                "Cap:LEVELING_DATA:0\n" +
                "Cap:BUILD_PERCENT:0\n" +
                "Cap:SOFTWARE_POWER:0\n" +
                "Cap:TOGGLE_LIGHTS:0\n" +
                "Cap:CASE_LIGHT_BRIGHTNESS:0\n" +
                "Cap:EMERGENCY_PARSER:0\n" +
                "Cap:HOST_ACTION_COMMANDS:0\n" +
                "Cap:PROMPT_SUPPORT:0\n" +
                "Cap:SDCARD:1\n" +
                "Cap:REPEAT:0\n" +
                "Cap:SD_WRITE:1\n" +
                "Cap:AUTOREPORT_SD_STATUS:0\n" +
                "Cap:LONG_FILENAME:1\n" +
                "Cap:THERMAL_PROTECTION:1\n" +
                "Cap:MOTION_MODES:0\n" +
                "Cap:ARCS:1\n" +
                "Cap:BABYSTEPPING:0\n" +
                "Cap:CHAMBER_TEMPERATURE:0\n" +
                "Cap:COOLER_TEMPERATURE:0\n" +
                "Cap:MEATPACK:0\n" +
                "ok\n"
        )
        res.send("")
        return
    }
    if (url.indexOf("M503") != -1) {
        let Marlin = 2
        if (Marlin == 1)
            SendWS(
                "echo: G21 ; Units in mm (mm)\n" +
                    "echo:Filament settings: Disabled\n" +
                    "echo: M200 D1.75\n" +
                    "echo: M200 D0\n" +
                    "echo:Steps per unit:\n" +
                    "echo: M92 X80.00 Y80.00 Z400.00 E93.00\n" +
                    "echo:Maximum feedrates (units/s):\n" +
                    "echo: M203 X500.00 Y500.00 Z5.00 E25.00\n" +
                    "echo:Maximum Acceleration (units/s2):\n" +
                    "echo: M201 X500.00 Y500.00 Z100.00 E1000.00\n" +
                    "echo:Acceleration (units/s2): P<print_accel> R<retract_accel> T<travel_accel>\n" +
                    "echo: M204 P500.00 R1000.00 T1000.00\n" +
                    "echo:Advanced: B<min_segment_time_us> S<min_feedrate> T<min_travel_feedrate> X<max_x_jerk> Y<max_y_jerk> Z<max_z_jerk> E<max_e_jerk>\n" +
                    "echo: M205 B20000.00 S0.00 T0.00 X10.00 Y10.00 Z0.30 E5.00\n" +
                    "echo:Home offset:\n" +
                    "echo: M206 X0.00 Y0.00 Z0.00\n" +
                    "echo:Auto Bed Leveling:\n" +
                    "echo: M420 S0 Z0.00\n" +
                    "echo: G29 W I0 J0 Z0.35250\n" +
                    "echo: G29 W I1 J0 Z0.15350\n" +
                    "echo: G29 W I2 J0 Z0.10850\n" +
                    "echo: G29 W I0 J1 Z0.08750\n" +
                    "echo: G29 W I1 J1 Z-0.00100\n" +
                    "echo: G29 W I2 J1 Z0.02350\n" +
                    "echo: G29 W I0 J2 Z-0.09000\n" +
                    "echo: G29 W I1 J2 Z-0.19850\n" +
                    "echo: G29 W I2 J2 Z-0.16250\n" +
                    "echo:PID settings:\n" +
                    "echo: M301 P28.72 I2.62 D78.81\n" +
                    "echo: M304 P462.10 I85.47 D624.59\n" +
                    "echo:Power-Loss Recovery:\n" +
                    "echo: M413 S1\n" +
                    "echo:Z-Probe Offset (mm):\n" +
                    "echo: M851 X-45.00 Y-20.00 Z-2.98\n" +
                    "ok\n"
            )
        if (Marlin == 2)
            SendWS(
                "echo:; Linear Units:\n" +
                    "echo:  G21 ; (mm)\n" +
                    "echo:; Temperature Units:\n" +
                    "echo:  M149 C ; Units in Celsius\n" +
                    "echo:; Filament settings (Disabled):\n" +
                    "echo:  M200 S0 D1.75\n" +
                    "echo:; Steps per unit:\n" +
                    "echo:  M92 X80.00 Y80.00 Z400.00 E500.00\n" +
                    "echo:; Max feedrates (units/s):\n" +
                    "echo:  M203 X300.00 Y300.00 Z5.00 E25.00\n" +
                    "echo:; Max Acceleration (units/s2):\n" +
                    "echo:  M201 X3000.00 Y3000.00 Z100.00 E10000.00\n" +
                    "echo:; Acceleration (units/s2) (P<print-accel> R<retract-accel> T<travel-accel>):\n" +
                    "echo:  M204 P3000.00 R3000.00 T3000.00\n" +
                    "echo:; Advanced (B<min_segment_time_us> S<min_feedrate> T<min_travel_feedrate> J<junc_dev>):\n" +
                    "echo:  M205 B20000.00 S0.00 T0.00 J0.01\n" +
                    "echo:; Home offset:\n" +
                    "echo:  M206 X0.00 Y0.00 Z0.00\n" +
                    "echo:; Hotend PID:\n" +
                    "echo:  M301 P22.20 I1.08 D114.00\n" +
                    "echo:; Mesh Insets and leveling settings:\n" +
                    "echo:  C29 L25.00 R205.00 F25.00 B205.00 N9 T60 ; 9x9  T=60Â°C\n" +
                    "echo:; Physical minimums:\n" +
                    "echo:  C100 X0 Y0\n" +
                    "echo:; Physical maximums:\n" +
                    "echo:  C101 X248 Y231 Z250\n" +
                    "echo:; Bed size:\n" +
                    "echo:  C102 X230 Y230\n" +
                    "echo:; Max Extruder temperature:\n" +
                    "echo:  C104 T275\n" +
                    "echo:; Park Head:\n" +
                    "echo:  C125 X240 Y221 Z20\n" +
                    "echo:; Filament runout sensor:\n" +
                    "echo:  C412 M0 ; Active mode: LOW\n" +
                    "echo:; Invert Extruder:\n" +
                    "echo:  C562 E0 ; No inverted\n" +
                    "echo:; Probe Z Speed and Multiple Probing:\n" +
                    "echo:  C851 S480 M2\n" +
                    "ok\n"
            )
        res.send("")
        return
    }

    if (url.indexOf("M105") != -1) {
        SendWS(Temperatures())
        res.send("")
        return
    }

    if (url.indexOf("ESP701") != -1) {
        if (isTFT) {
            res.json({
                cmd: "701",
                status: "ok",
                data: {
                    status: "processing",
                    total: "2089832",
                    processed: "1481895",
                    elapsed: "5739645",
                    type: "5",
                    name: "/sd/CUBE01.GCO",
                },
            })
        } else {
            res.json({
                cmd: "701",
                status: "ok",
                data: {
                    status: "processing",
                    total: "159694",
                    processed: "6719",
                    type: "2",
                    name: "/ESP3DPrintFile.gcode",
                },
            })
        }
        return
    }

    if (url.indexOf("ESP800") != -1) {
        if (isTFT) {
            res.json({
                cmd: "800",
                status: "ok",
                data: {
                    FWVersion: "3.0.0.a111",
                    FWTarget: "marlin",
                    FWTargetID: "40",
                    Setup: "Enabled",
                    Screen: "HMI V3",
                    Streaming: "Enabled",
                    SDConnection: process.env.NOSD === "1" ? "none" : "direct",
                    SerialProtocol: "Raw",
                    Authentication: "Disabled",
                    WebCommunication: "Asynchronous",
                    WebSocketIP: "localhost",
                    WebSocketPort: process.env.WS_PUBLIC_PORT || "8089",
                    Hostname: "esp3d",
                    WiFiMode: "STA",
                    WebUpdate: "Enabled",
                    FlashFileSystem: process.env.NOFLASH === "1" ? "none" : "LittleFS",
                    HostPath: process.env.WEBROOT || "/",
                    Time: "none",
                },
            })
        } else {
            res.json({
                cmd: "800",
                status: "ok",
                data: {
                    FWVersion: "3.0.0.a111",
                    FWTarget: "marlin",
                    FWTargetID: "40",
                    Setup: "Enabled",
                    SDConnection: process.env.NOSD === "1" ? "none" : SDCONNECTION,
                    SerialProtocol: SERIAL_PROTOCOL,
                    Authentication: "Disabled",
                    WebCommunication: "Synchronous",
                    WebSocketIP: "localhost",
                    WebSocketPort: process.env.WS_PUBLIC_PORT || "8089",
                    Hostname: "esp3d",
                    WiFiMode: "STA",
                    WebUpdate: "Enabled",
                    FlashFileSystem: process.env.NOFLASH === "1" ? "none" : "LittleFS",
                    HostPath: process.env.WEBROOT || "/",
                    Time: "none",
                    CameraID: "4",
                    CameraName: "ESP32 Cam",
                },
            })
        }
        return
    }

    if (url.indexOf("ESP111") != -1) {
        res.send("192.168.1.111")
        return
    }

    if (url.indexOf("ESP401") != -1) {
        const reg_search1 = /P=(?<pos>[^\s]*)/i
        let posres = null
        if ((posres = reg_search1.exec(url)) == null) {
            console.log("Cannot find P= in url")
        }
        res.json({
            cmd: "401",
            status: "ok",
            data: posres.groups.pos ? posres.groups.pos : "Unknown position",
        })
        return
    }

    if (url.indexOf("ESP420") != -1) {
        res.json({
            cmd: "420",
            status: "ok",
            data: [
                { id: "chip id", value: "18569" },
                { id: "CPU Freq", value: "240Mhz" },
                { id: "CPU Temp", value: "54.4C" },
                { id: "free mem", value: "201.86 KB" },
                { id: "SDK", value: "v4.4-beta1-308-gf3e0c8bc41" },
                { id: "flash size", value: "4.00 MB" },
                { id: "size for update", value: "1.25 MB" },
                { id: "FS type", value: "LittleFS" },
                { id: "FS usage", value: "64.00 KB/1.44 MB" },
                { id: "sleep mode", value: "none" },
                { id: "wifi", value: "ON" },
                { id: "hostname", value: "esp3d" },
                { id: "HTTP port", value: "80" },
                { id: "Telnet port", value: "23" },
                { id: "sta", value: "ON" },
                { id: "mac", value: "24:6F:28:4C:89:48" },
                { id: "SSID", value: "luc-ext1" },
                { id: "signal", value: "60%" },
                { id: "phy mode", value: "11n" },
                { id: "channel", value: "3" },
                { id: "ip mode", value: "dhcp" },
                { id: "ip", value: "192.168.2.215" },
                { id: "gw", value: "192.168.2.1" },
                { id: "msk", value: "255.255.255.0" },
                { id: "DNS", value: "192.168.2.1" },
                { id: "ap", value: "OFF" },
                { id: "mac", value: "24:6F:28:4C:89:49" },
                { id: "notification", value: "ON (line)" },
                { id: "sd", value: "shared (SDFat - 2.1.2)" },
                { id: "targetfw", value: "marlin" },
                { id: "FW ver", value: "3.0.0.a111" },
                { id: "FW arch", value: "ESP32" },
                {
                    id: "language",
                    value: "English (default)",
                },
            ],
        })
        return
    }

    if (url.indexOf("ESP410") != -1) {
        res.json({
            cmd: "410",
            status: "ok",
            data: [{ SSID: "luc-ext1", SIGNAL: "52", IS_PROTECTED: "1" }],
        })
        return
    }

    if (url.indexOf("ESP600") != -1) {
        const text = url.substring(8)
        SendWS(text, false)
        res.send("")
        return
    }

    if (url.indexOf("ESP400") != -1) {
        res.json({
            cmd: "400",
            status: "ok",
            data: [
                {
                    F: "network/network",
                    P: "130",
                    T: "S",
                    V: "esp3d",
                    H: "hostname",
                    S: "32",
                    M: "1",
                },
                {
                    F: "network/network",
                    P: "0",
                    T: "B",
                    V: "1",
                    H: "radio mode",
                    O: [{ none: "0" }, { sta: "1" }, { ap: "2" }],
                    R: "1",
                },
                {
                    F: "network/sta",
                    P: "1",
                    T: "S",
                    V: "WIFI_OFFICE_B2G",
                    S: "32",
                    H: "SSID",
                    M: "1",
                    R: "1",
                },
                {
                    F: "network/sta",
                    P: "34",
                    T: "S",
                    N: "1",
                    V: "********",
                    S: "64",
                    H: "pwd",
                    M: "0",
                    MS: "8",
                    R: "1",
                },
                {
                    F: "network/sta",
                    P: "99",
                    T: "B",
                    V: "1",
                    H: "ip mode",
                    O: [{ dhcp: "1" }, { static: "0" }],
                    R: "1",
                },
                {
                    F: "network/sta",
                    P: "100",
                    T: "A",
                    V: "192.168.0.1",
                    H: "ip",
                    R: "1",
                },
                {
                    F: "network/sta",
                    P: "108",
                    T: "A",
                    V: "192.168.0.1",
                    H: "gw",
                    R: "1",
                },
                {
                    F: "network/sta",
                    P: "104",
                    T: "A",
                    V: "255.255.255.0",
                    H: "msk",
                    R: "1",
                },
                {
                    F: "network/ap",
                    P: "218",
                    T: "S",
                    V: "ESP3D",
                    S: "32",
                    H: "SSID",
                    M: "1",
                    R: "1",
                },
                {
                    F: "network/ap",
                    P: "251",
                    T: "S",
                    N: "1",
                    V: "********",
                    S: "64",
                    H: "pwd",
                    M: "0",
                    MS: "8",
                    R: "1",
                },
                {
                    F: "network/ap",
                    P: "316",
                    T: "A",
                    V: "192.168.0.1",
                    H: "ip",
                    R: "1",
                },
                {
                    F: "network/ap",
                    P: "118",
                    T: "B",
                    V: "11",
                    H: "channel",
                    O: [
                        { 1: "1" },
                        { 2: "2" },
                        { 3: "3" },
                        { 4: "4" },
                        { 5: "5" },
                        { 6: "6" },
                        { 7: "7" },
                        { 8: "8" },
                        { 9: "9" },
                        { 10: "10" },
                        { 11: "11" },
                        { 12: "12" },
                        { 13: "13" },
                        { 14: "14" },
                    ],
                    R: "1",
                },
                {
                    F: "service/http",
                    P: "328",
                    T: "B",
                    V: "1",
                    H: "enable",
                    O: [{ no: "0" }, { yes: "1" }],
                },
                {
                    F: "service/http",
                    P: "121",
                    T: "I",
                    V: "80",
                    H: "port",
                    S: "65001",
                    M: "1",
                },
                {
                    F: "service/telnetp",
                    P: "329",
                    T: "B",
                    V: "1",
                    H: "enable",
                    O: [{ no: "0" }, { yes: "1" }],
                },
                {
                    F: "service/telnetp",
                    P: "125",
                    T: "I",
                    V: "23",
                    H: "port",
                    S: "65001",
                    M: "1",
                },
                {
                    F: "service/ftp",
                    P: "1208",
                    T: "B",
                    V: "1",
                    H: "enable",
                    O: [{ no: "0" }, { yes: "1" }],
                },
                {
                    F: "service/ftp",
                    P: "1196",
                    T: "I",
                    V: "21",
                    H: "control port",
                    S: "65001",
                    M: "1",
                },
                {
                    F: "service/ftp",
                    P: "1200",
                    T: "I",
                    V: "20",
                    H: "active port",
                    S: "65001",
                    M: "1",
                },
                {
                    F: "service/ftp",
                    P: "1204",
                    T: "I",
                    V: "55600",
                    H: "passive port",
                    S: "65001",
                    M: "1",
                },
                {
                    F: "service/notification",
                    P: "1191",
                    T: "B",
                    V: "1",
                    H: "auto notif",
                    O: [{ no: "0" }, { yes: "1" }],
                },
                {
                    F: "service/notification",
                    P: "116",
                    T: "B",
                    V: "0",
                    H: "notification",
                    O: [
                        { none: "0" },
                        { pushover: "1" },
                        { email: "2" },
                        { line: "3" },
                    ],
                },
                {
                    F: "service/notification",
                    P: "332",
                    T: "S",
                    V: "********",
                    S: "250",
                    H: "t1",
                    M: "0",
                },
                {
                    F: "service/notification",
                    P: "583",
                    T: "S",
                    V: "********",
                    S: "63",
                    H: "t2",
                    M: "0",
                },
                {
                    F: "service/notification",
                    P: "1042",
                    T: "S",
                    V: " ",
                    S: "127",
                    H: "ts",
                    M: "0",
                },
                {
                    F: "system/system",
                    P: "648",
                    T: "B",
                    V: "40",
                    H: "targetfw",
                    O: [
                        { repetier: "50" },
                        { marlin: "20" },
                        { smoothieware: "40" },
                        { grbl: "10" },
                        { unknown: "0" },
                    ],
                },
                {
                    F: "system/system",
                    P: "112",
                    T: "I",
                    V: "115200",
                    H: "baud",
                    O: [
                        { 9600: "9600" },
                        { 19200: "19200" },
                        { 38400: "38400" },
                        { 57600: "57600" },
                        { 74880: "74880" },
                        { 115200: "115200" },
                        { 230400: "230400" },
                        { 250000: "250000" },
                        { 500000: "500000" },
                        { 921600: "921600" },
                    ],
                },
                {
                    F: "system/system",
                    P: "320",
                    T: "I",
                    V: "10000",
                    H: "bootdelay",
                    S: "40000",
                    M: "0",
                },
                {
                    F: "system/system",
                    P: "36",
                    T: "S",
                    V: "default",
                    H: "language",
                    O: [
                        {
                            English: "default",
                        },
                        {
                            Français: "fr",
                        },
                    ],
                },
            ],
        })
        return
    }
}

const loginURI = (req, res) => {
    if (req.body.DISCONNECT == "YES") {
        res.status(401)
        logindone = false
    } else if (
        !enableAuthentication ||
        (req.body.USER == "admin" && req.body.PASSWORD == "admin")
    ) {
        logindone = true
        lastconnection = Date.now()
    } else {
        res.status(401)
        logindone = false
    }
    res.send("")
}

const configURI = (req, res) => {
    if (!logindone && enableAuthentication) {
        res.sendStatus(401)
        return
    }
    lastconnection = Date.now()
    res.send(
        "chip id: 56398\nCPU Freq: 240 Mhz<br/>" +
            "CPU Temp: 58.3 C<br/>" +
            "free mem: 212.36 KB<br/>" +
            "SDK: v3.2.3-14-gd3e562907<br/>" +
            "flash size: 4.00 MB<br/>" +
            "size for update: 1.87 MB<br/>" +
            "FS type: LittleFS<br/>" +
            "FS usage: 104.00 KB/192.00 KB<br/>" +
            "baud: 115200<br/>" +
            "sleep mode: none<br/>" +
            "wifi: ON<br/>" +
            "hostname: esp3d<br/>" +
            "HTTP port: 80<br/>" +
            "Telnet port: 23<br/>" +
            "WebDav port: 8383<br/>" +
            "sta: ON<br/>" +
            "mac: 80:7D:3A:C4:4E:DC<br/>" +
            "SSID: WIFI_OFFICE_A2G<br/>" +
            "signal: 100 %<br/>" +
            "phy mode: 11n<br/>" +
            "channel: 11<br/>" +
            "ip mode: dhcp<br/>" +
            "ip: 192.168.1.61<br/>" +
            "gw: 192.168.1.1<br/>" +
            "msk: 255.255.255.0<br/>" +
            "DNS: 192.168.1.1<br/>" +
            "ap: OFF<br/>" +
            "mac: 80:7D:3A:C4:4E:DD<br/>" +
            "serial: ON<br/>" +
            "notification: OFF<br/>" +
            "Target Fw: marlin<br/>" +
            "FW ver: 3.0.0.a91<br/>" +
            "FW arch: ESP32 "
    )
}

module.exports = {
    commandsQuery,
    configURI,
    loginURI,
    getLastconnection,
    hasEnabledAuthentication,
}
