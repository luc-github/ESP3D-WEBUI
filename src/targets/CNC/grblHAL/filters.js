/*
 filters.js - ESP3D WebUI helper file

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
import { h } from "preact"
import { useSettingsContextFn } from "../../../contexts"
import { gcode_parser_modes } from "./gcode_parser_modes"
/*
 * Local variables
 */
let wpos = []
let mpos = []

////////////////////////////////////////////////////////
//
// ok acknowledge
const isOk = (str) => {
    if (str == "ok") {
        return true
    }
    return false
}

////////////////////////////////////////////////////////
//
// Status format is : <...>

const isStatus = (str) => {
    const status_patern = /<?(.*)>/
    return status_patern.test(str)
}

const getStatus = (str) => {
    const res = {
        positions: {},
        status: {},
        ov: {},
        pn: {},
        a: {},
        ln: {},
        f: {},
        rpm: {},
        bf: {},
        sd: {},
    }
    const mpos_pattern = /\|MPos:(?<mpos>[^\|>]+)/i
    const wpos_pattern = /\|WPos:(?<wpos>[^\|>]+)/i
    const WCO_pattern = /\|WCO:(?<wco>[^\|>]+)/i
    const status_pattern = /<(?<state>[^:\|]+):*(?<code>[^\|:]*)\|/i
    const ov_patern = /\|Ov:(?<ov>[^\|>]+)/i
    const pn_patern = /\|Pn:(?<pn>[^\|>]+)/i
    const mpg_patern = /\|MPG:(?<mpg>[01])/i
    const fs_patern = /\|Fs:(?<fs>[^\|>]+)/i
    const a_patern = /\|A:(?<a>[^\|>]+)/i
    const bf_patern = /\|Bf:(?<bf>[^\|>]+)/i
    const f_patern = /\|F:(?<f>[^\|>]+)/i
    const ln_patern = /\|Ln:(?<ln>[^\|>]+)/i
    //only a running grblHAL SD job: "|SD:<percent>,<file name>".
    //"|SD:<n>" alone is the card mount state, sent in every complete
    //report (0x87), and "|SD:Pending" waits for a cycle start
    const sd_stream = /\|SD:(?<sd>[\d.]+,[^\|>]*)/i
    let result = null

    //line number
    if ((result = sd_stream.exec(str)) !== null) {
        const status = result.groups.sd.split(",")
        res.sd.status = "processing"
        res.sd.processed = status[0]
        res.sd.type = "SD"
        res.sd.name = status[1]
    }
    //buffer state
    if ((result = bf_patern.exec(str)) !== null) {
        const r = result.groups.bf.split(",")
        res.bf.blocks = r[0]
        res.bf.bytes = r[1]
    }
    //line number
    if ((result = ln_patern.exec(str)) !== null) {
        res.ln.value = result.groups.ln
    }
    //feed rate and speed
    if ((result = fs_patern.exec(str)) !== null) {
        const r = result.groups.fs.split(",")
        res.f.value = r[0]
        res.rpm.value = r[1]
    }
    //feed rate
    if ((result = f_patern.exec(str)) !== null) {
        res.f.value = result.groups.f
    }
    //set each flag to a variable
    if ((result = a_patern.exec(str)) !== null) {
        res.a = result.groups.a.split("").reduce((acc, cur) => {
            acc[cur] = true
            return acc
        }, {})
    }
    //MPG mode: only reported on change, 1 = the MPG pendant has control
    if ((result = mpg_patern.exec(str)) !== null) {
        res.mpg = result.groups.mpg == "1"
    }
    //set each flag to a variable
    if ((result = pn_patern.exec(str)) !== null) {
        res.pn = result.groups.pn.split("").reduce((acc, cur) => {
            acc[cur] = true
            return acc
        }, {})
    }
    //extract status and optional message code
    if ((result = status_pattern.exec(str)) !== null) {
        res.status.state = result.groups.state
        res.status.code = result.groups.code
    }
    //extract override values
    if ((result = ov_patern.exec(str)) !== null) {
        const ov = result.groups.ov.split(",")
        res.ov = { feed: ov[0], rapid: ov[1], spindle: ov[2] }
    } else {
        res.ov = null
    }
    //extract override values
    if ((result = ov_patern.exec(str)) !== null) {
        const ov = result.groups.ov.split(",")
        res.ov = { feed: ov[0], rapid: ov[1], spindle: ov[2] }
    } else {
        res.ov = null
    }
    //extract positions
    //MPos
    if ((result = mpos_pattern.exec(str)) !== null) {
        try {
            const mpos_array = result.groups.mpos.split(",")
            const precision = mpos_array[0].split(".")[1].length
            mpos = mpos_array.map((e) =>
                parseFloat(e).toFixed(precision).toString()
            )

            //Work coordinates
            if ((result = WCO_pattern.exec(str)) !== null) {
                try {
                    const wpos_array = result.groups.wco.split(",")
                    wpos = wpos_array.map((e, index) =>
                        (parseFloat(mpos[index]) - parseFloat(e))
                            .toFixed(precision)
                            .toString()
                    )
                } catch (e) {
                    console.error(e)
                }
            }
        } catch (e) {
            console.error(e)
        }
    }
    //WPos
    if ((result = wpos_pattern.exec(str)) !== null) {
        try {
            const wpos_array = result.groups.wpos.split(",")
            const precision = wpos_array[0].split(".")[1].length
            wpos = wpos_array.map((e) =>
                parseFloat(e).toFixed(precision).toString()
            )

            //Work coordinates
            if ((result = WCO_pattern.exec(str)) !== null) {
                try {
                    const mpos_array = result.groups.wco.split(",")
                    mpos = mpos_array.map((e, index) =>
                        (parseFloat(wpos[index]) + parseFloat(e))
                            .toFixed(precision)
                            .toString()
                    )
                } catch (e) {
                    console.error(e)
                }
            }
        } catch (e) {
            console.error(e)
        }
    }
    //export positions: letters from [AXS:] (enabled axes, same count as
    //MPos), else Axisletters of [ESP800] (only sent by grblHAL's own WebUI
    //plugin), else XYZABC
    const letterslist = getAxisLetters().toLowerCase().split("")
    letterslist.forEach((letter, index) => {
        res.positions[letter] = index < mpos.length ? mpos[index] : undefined
        res.positions["w" + letter] =
            index < wpos.length ? wpos[index] : undefined
    })
    return res
}

////////////////////////////////////////////////////////
//
// States format is :  [GC:G0 G54 G17 G21 G90 G94 M5 M9 T0 F0.0 S0]

const isStates = (str) => {
    const reg_search = /\[GC:.*\]/g
    return reg_search.test(str)
}

const getStates = (str) => {
    let res = {}
    let result = null
    const reg_search = /\[GC:(?<states>.*)\]/g
    if ((result = reg_search.exec(str)) !== null) {
        res = result.groups.states.split(" ").reduce((acc, cur) => {
            if (
                cur.startsWith("F") ||
                cur.startsWith("S") ||
                cur.startsWith("T")
            ) {
                acc[
                    cur[0] == "F"
                        ? "feed_rate"
                        : cur[0] == "T"
                          ? "active_tool"
                          : "spindle_speed"
                ] = { value: parseFloat(cur.substring(1)) }
            } else {
                gcode_parser_modes.forEach((mode) => {
                    if (mode.values && mode.values.includes(cur)) {
                        if (mode.multiple) {
                            if (!acc[mode.id]) acc[mode.id] = []
                            acc[mode.id].push({ value: cur })
                        } else {
                            acc[mode.id] = { value: cur }
                        }
                    }
                })
            }
            return acc
        }, {})
    }
    return res
}

////////////////////////////////////////////////////////
//
// Message format is :  [MSG:MSG_TEXT]

const isMessage = (str) => {
    const reg_search = /\[MSG:.*\]/g
    return reg_search.test(str)
}

const getMessage = (str) => {
    let result = null
    const reg_search = /\[MSG:(?<msg>.*)\]/g
    if ((result = reg_search.exec(str)) !== null) {
        return result.groups.msg
    }
    return result
}

////////////////////////////////////////////////////////
//
// error format is :  error:error_CODE

const isError = (str) => {
    const reg_search = /error:[0-9]+/g
    return reg_search.test(str)
}

const getError = (str) => {
    let result = null
    const reg_search = /error:(?<code>.*)/g
    if ((result = reg_search.exec(str)) !== null) {
        return parseInt(result.groups.code)
    }
    return result
}

////////////////////////////////////////////////////////
//
// ALARM format is :  ALARM:ALARM_CODE

const isAlarm = (str) => {
    const reg_search = /ALARM:[0-9]+/g
    return reg_search.test(str)
}

const getAlarm = (str) => {
    let result = null
    const reg_search = /ALARM:(?<code>.*)/g
    if ((result = reg_search.exec(str)) !== null) {
        return parseInt(result.groups.code)
    }
    return result
}

////////////////////////////////////////////////////////
//
//  gcode parameters $# output format is : [G54:], [G55:], [G56:], [G57:], [G58:], [G59:], [G28:], [G30:], [G92:], [TLO:], and [PRB:]

const isGcodeParameter = (str) => {
    const reg_search =
        /\[(G54|G55|G56|G57|G58|G59|G59.1|G59.2|G59.3|G28|G30|G92|TLO|PRB):.+\]/g
    return reg_search.test(str)
}

const getGcodeParameter = (str) => {
    let result = null
    const reg_search =
        /\[(?<code>G54|G55|G56|G57|G58|G59|G59.1|G59.2|G59.3|G28|G30|G92|TLO|PRB):(?<data>.+)\]/g
    if ((result = reg_search.exec(str)) !== null) {
        const datacontent = result.groups.data.split(":")
        result = { code: result.groups.code, data: datacontent[0].split(",") }
        if (datacontent.length > 1) {
            result.success = datacontent[1] == "1"
        }
    }
    return result
}

////////////////////////////////////////////////////////
//
// Version format is :  [VER:VERSION:xxx]

const isVersion = (str) => {
    const reg_search = /\[VER:.+\]/g
    return reg_search.test(str)
}

const getVersion = (str) => {
    let result = null
    const reg_search = /\[VER:(?<version>[^:]+):(?<string>.*)\]/g
    if ((result = reg_search.exec(str)) !== null) {
        return { value: result.groups.version, string: result.groups.string }
    }
    return result
}

////////////////////////////////////////////////////////
//
// OPT format is :  [OPT:,15,128]

const isOptions = (str) => {
    const reg_search = /\[OPT:.+\]/g
    return reg_search.test(str)
}

const getOptions = (str) => {
    let result = null
    const reg_search = /\[OPT:(?<data>.+)\]/g
    if ((result = reg_search.exec(str)) !== null) {
        const datacontent = result.groups.data.split(",")

        result = {
            options: datacontent[0].split(""),
            blockBufffer: datacontent[1],
            rxBuffer: datacontent[2],
        }
    }
    return result
}

////////////////////////////////////////////////////////
//
// Sensor format is : SENSOR:SENSOR_DATA]

const isSensor = (str) => {
    return str.startsWith("SENSOR:")
}

const getSensor = (str) => {
    const result = []
    const data = " " + str.substring(7)
    let res = null
    const reg_search = /\s(?<value>[^\[]+)\[(?<unit>[^\]]+)\]/g
    while ((res = reg_search.exec(data))) {
        if (res.groups) result.push(res.groups)
    }
    return result
}

////////////////////////////////////////////////////////
//
// Reset
//welcome line, sent to every connection after each reset (report.c):
//"GrblHAL <version> ['$' or '$HELP' for help]" (COMPATIBILITY_LEVEL 0,
//default) or "Grbl <version> ['$' for help]" (level 1 or more)
const isReset = (str) => {
    const reg_search = /^Grbl(HAL)?\s\S+\s\['\$'.*for help\]/
    return reg_search.test(str)
}
////////////////////////////////////////////////////////
//
// Streaming status
const isStreamingStatus = (str) => {
    try {
        const res = JSON.parse(str)
        if (res.cmd == "701" && typeof res.data != "undefined") return true
    } catch (e) {
        return false
    }
}

const getStreamingStatus = (str) => {
    const res = JSON.parse(str)
    if (res.data.status) return res.data
    return { status: res.data }
}

////////////////////////////////////////////////////////
//
// Grbl setting format is : $ID=VALUE

const isGrblSetting = (str) => {
    const reg_search = /^\$\d+=.+$/g
    return reg_search.test(str)
}

const getGrblSetting = (str) => {
    let result = null
    const reg_search = /^\$(?<id>\d+)=(?<value>.+)$/g
    if ((result = reg_search.exec(str)) !== null) {
        return { id: result.groups.id, value: result.groups.value }
    }
    return result
}

////////////////////////////////////////////////////////
//
// Axes: [AXS:<n>:<letters>] in $I+ (real axis names, enabled axes) and
// $376 rotary axes bitfield (bit k = axis index 3+k, only with > 3 axes).
// See esp3d.io/esp3d-starlight/docs/references/cnc_units_reference.md
// $701 "Rotary options" (bit 1: no x25.4 on F of rotary moves when the
// MODAL unit is G20), only with > 3 axes, null if unknown
const axesInfo = { letters: null, rotaryMask: null, rotaryOptions: null }

const isAxes = (str) => /\[AXS:\d+:[A-Z]+\]/i.test(str)

const getAxes = (str) => {
    const result = /\[AXS:(?<n>\d+):(?<letters>[A-Z]+)\]/i.exec(str)
    if (!result) return null
    return {
        count: parseInt(result.groups.n),
        letters: result.groups.letters.toUpperCase(),
    }
}

const getAxisLetters = () =>
    axesInfo.letters ||
    (useSettingsContextFn.getValue("Axisletters") || "XYZABC").toUpperCase()

//rotary axis = degrees, whatever G20/G21 and $13. grblHAL decides by $376
//bits, not by the letter. Until $376 is known, every axis after Z is
//assumed rotary (same rule as ESP3D-X): the safe side, as a linear axis
//jogged with G21 moves less, while a rotary one in G20 would turn 25.4x
//too fast
const isRotaryAxis = (letter) => {
    const L = (letter || "").toUpperCase()
    const index = getAxisLetters().indexOf(L)
    if (index < 3) return false
    if (axesInfo.rotaryMask !== null)
        return (axesInfo.rotaryMask & (1 << (index - 3))) != 0
    return true
}

//unit word of a rotary $J line, so that F is in degrees/min:
//modal G21 -> G21; modal G20 -> G21, unless $701 bit 1 is set: grblHAL
//then cancels the x25.4 itself because the MODAL unit is G20, and a G21
//in the line would make the feed 25.4 times too slow -> G20
const rotaryJogUnitWord = (workUnit) => {
    if (workUnit != "in") return "G21"
    if (axesInfo.rotaryOptions !== null && axesInfo.rotaryOptions & 2)
        return "G20"
    return "G21"
}

export {
    rotaryJogUnitWord,
    axesInfo,
    isAxes,
    getAxes,
    getAxisLetters,
    isRotaryAxis,
    isOk,
    isStatus,
    getStatus,
    isStates,
    getStates,
    isMessage,
    getMessage,
    isSensor,
    getSensor,
    isAlarm,
    getAlarm,
    isError,
    getError,
    isGcodeParameter,
    getGcodeParameter,
    isVersion,
    getVersion,
    isOptions,
    getOptions,
    isReset,
    isGrblSetting,
    getGrblSetting,
    isStreamingStatus,
    getStreamingStatus,
}
