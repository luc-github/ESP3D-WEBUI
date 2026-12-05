/*
 TargetContext.js - ESP3D WebUI context file

 Copyright (c) 2021 Alexandre Aussourd. All rights reserved.
 Modified by Luc LEBOSSE 2021
 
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
import { h, createContext } from "preact"
import { useRef, useContext, useState } from "preact/hooks"
import {
    limitArr,
    dispatchToExtensions,
    beautifyJSONString,
    espHttpURL,
} from "../../../components/Helpers"
import {
    useDatasContext,
    useSettingsContextFn,
    useUiContextFn,
} from "../../../contexts"
import { useHttpFn } from "../../../hooks"
import { T } from "../../../components/Translations"
import { processor } from "./processor"
import { isVerboseOnly } from "./stream"
import { eventsList, variablesList } from "."
import {
    isOk,
    isStatus,
    getStatus,
    isStates,
    getStates,
    isMessage,
    getMessage,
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
    axesInfo,
    isAxes,
    getAxes,
    isRotaryAxis,
    rotaryJogUnitWord,
} from "./filters"

const lastStatus = {}
const lastStates = {}
const lastPins = {}

//while the MPG pendant has control, grblHAL turns off the RX of the main
//stream (stream_mpg_enable): every byte from ESP3D is lost, realtime
//commands included, and nothing is replayed at MPG:0. Only ESP3D
//commands, handled by ESP3D itself, still work
const isAcceptedInMpgMode = (cmd) => {
    const c = cmd.trim()
    return c.length == 0 || c.startsWith("[ESP")
}

/*
 * Local const
 *
 */
const TargetContext = createContext("TargetContext")
const useTargetContext = () => useContext(TargetContext)
const useTargetContextFn = {}

useTargetContextFn.isStaId = (subsectionId, label, fieldData) => {
    if (fieldData.id == "74") return true
    return false
}

const TargetContextProvider = ({ children }) => {
    const [positions, setPositions] = useState({
        x: "?",
        y: "?",
        z: "?",
    })
    const [status, setStatus] = useState({ state: "?" })
    const [overrides, setOverrides] = useState({})
    const [pinsStates, setPinStates] = useState(lastPins)
    const [states, setStates] = useState({})
    const [reportUnit, setReportUnit] = useState("0")
    const [streamStatus, setStreamStatus] = useState({})
    const [message, setMessage] = useState()
    const [alarmCode, setAlarmCode] = useState(0)
    const [errorCode, setErrorCode] = useState(0)
    const [gcodeParameters, setGcodeParameters] = useState({})
    const [grblVersion, setGrblVersion] = useState({})
    const [grblSettings, setGrblSettings] = useState({})
    //MPG mode: null = unknown, true = the MPG pendant has control
    const [mpgMode, setMpgMode] = useState(null)
    //$341 tool change mode, undefined = unknown
    const [toolChangeMode, setToolChangeMode] = useState()
    const lastMpg = useRef(null)
    const gcodeParametersRef = useRef({})
    const { terminal } = useDatasContext()
    const dataBuffer = useRef({
        stream: "",
        core: "",
        response: "",
        error: "",
        echo: "",
    })

    const dispatchInternally = (type, data) => {
        //files
        processor.handle(type, data)
        //sensors
        //status
        if (type == "core" && data == "ESP800") {
            //query report unit setting once connection is ready
            //use useHttpFn.createNewRequest at call time as it may not be initialised yet
            setTimeout(() => {
                //complete status report (realtime 0x87): gives the current
                //MPG mode, which is otherwise only reported on change.
                //Lost if the MPG pendant has control: then the pendant's own
                //periodic 0x87 (ESP3D-X: every 5 s) brings |MPG:1 to all clients
                useHttpFn.createNewRequest(
                    espHttpURL("command", { cmd: "\x87" }),
                    { method: "GET" },
                    { onSuccess: () => {}, onFail: () => {} }
                )
                //report unit ($13), work unit ([GC:] of $G) and the axes
                //([AXS:] of $I+, always in the extended build info; $I and
                //$I+ are refused while moving, so read them here)
                ;["$13", "$G", "$I+"].forEach((cmd) =>
                    useHttpFn.createNewRequest(
                        espHttpURL("command", { cmd }),
                        { method: "GET" },
                        { onSuccess: () => {}, onFail: () => {} }
                    )
                )
            }, 2000)
            if (useSettingsContextFn.getValue("Axisletters")) {
                if (positions.x == "?") {
                    setPositions(
                        useSettingsContextFn
                            .getValue("Axisletters")
                            .split("")
                            .reduce((acc, letter) => {
                                acc[letter.toLowerCase()] = "?"
                                return acc
                            }, {})
                    )
                }
            }
        }
        if (type === "stream") {
            if (isOk(data)) {
                //just ignore this one so we can continue
            } else if (isStatus(data)) {
                //status
                const response = getStatus(data)
                //For Pn we need to keep the last value to keep trace the pin is detected or not,
                //so we can display the pin icon when disabled even no data is received
                if (
                    Object.keys(lastPins).length > 0 ||
                    Object.keys(response.pn).length > 0
                ) {
                    Object.keys(response.pn).forEach((key) => {
                        lastPins[key] = response.pn[key]
                    })
                    Object.keys(lastPins).forEach((key) => {
                        if (!response.pn[key]) {
                            lastPins[key] = false
                        }
                    })
                }
                setPinStates(lastPins)
                //MPG field is only sent on change, so keep the last known value
                if (
                    response.mpg !== undefined &&
                    response.mpg !== lastMpg.current
                ) {
                    const previous = lastMpg.current
                    lastMpg.current = response.mpg
                    setMpgMode(response.mpg)
                    processor.setMpgMode(response.mpg)
                    //no toast for an initial "MPG:0", nothing changed for the user
                    if (response.mpg || previous !== null)
                        useUiContextFn.toasts.addToast({
                            content: T(response.mpg ? "CN133" : "CN134"),
                            type: response.mpg ? "warning" : "success",
                        })
                    //control is back: queries sent during MPG:1 were lost
                    //(startup $13) and the pendant may have changed the modal
                    //states (units, coordinate system...): read them again
                    if (previous === true && response.mpg === false) {
                        ;["$13", "$G"].forEach((cmd) =>
                            useHttpFn.createNewRequest(
                                espHttpURL("command", { cmd }),
                                { method: "GET" },
                                { onSuccess: () => {}, onFail: () => {} }
                            )
                        )
                    }
                }
                if (response.positions) {
                    setPositions(response.positions)
                    const names = [
                        "x",
                        "y",
                        "z",
                        "a",
                        "b",
                        "c",
                        "u",
                        "v",
                        "w",
                        "wx",
                        "wy",
                        "wz",
                        "wa",
                        "wb",
                        "wc",
                        "wu",
                        "wv",
                        "ww",
                    ]
                    names.forEach((element) => {
                        let name = "#pos_" + element + "#"
                        variablesList.addCommand({
                            name: name,
                            value: parseFloat(
                                response.positions[element]
                                    ? response.positions[element]
                                    : 0
                            ),
                        })
                    })
                }
                if (response.status) {
                    setStatus(response.status)
                    if (lastStatus.current !== response.status) {
                        lastStatus.current = response.status
                        if (
                            !(
                                response.status.state == "Alarm" ||
                                response.status.state == "Idle" ||
                                response.status.state == "Sleep" ||
                                response.status.state == "Tool"
                            )
                        )
                            setMessage("")
                        if (
                            !(
                                response.status.state == "Alarm" ||
                                response.status.state == "Error"
                            )
                        ) {
                            setAlarmCode(0)
                            setErrorCode(0)
                        }
                    }
                }
                if (response.ov) {
                    setOverrides(response.ov)
                }
                if (response.f) {
                    //Update state accordingly
                    if (!lastStates.current) lastStates.current = {}
                    if (typeof response.f.value != "undefined")
                        lastStates.current.feed_rate = {
                            value: response.f.value,
                        }
                    if (typeof response.rpm.value != "undefined")
                        lastStates.current.spindle_speed = {
                            value: response.rpm.value,
                        }
                    setStates(lastStates.current)
                }
                if (response.sd) {
                    setStreamStatus(response.sd)
                }
                //more to set+
                //....
            }
            //ALARM
            if (isAlarm(data)) {
                const response = getAlarm(data)
                setAlarmCode(response)
                setErrorCode(0)
                setMessage("")
                setStatus({ state: "Alarm" })
                eventsList.emit("alarm", data)
            }

            //error
            if (isError(data)) {
                const response = getError(data)
                setErrorCode(response)
                setAlarmCode(0)
                setMessage("")
                setStatus({ state: "Error" })
                eventsList.emit("error", data)
            }
            //grbl setting e.g $13=0
            if (isGrblSetting(data)) {
                const response = getGrblSetting(data)
                if (response && response.id == "13") {
                    setReportUnit(response.value)
                }
                //tool change mode, read by the tool change panel
                if (response && response.id == "341") {
                    setToolChangeMode(response.value.trim())
                }
                //rotary axes bitfield (bit 0 = 4th axis)
                if (response && response.id == "376") {
                    const mask = parseInt(response.value)
                    axesInfo.rotaryMask = isNaN(mask) ? null : mask
                }
                //rotary options (bit 1: feed of rotary moves not x25.4)
                if (response && response.id == "701") {
                    const options = parseInt(response.value)
                    axesInfo.rotaryOptions = isNaN(options) ? null : options
                }
            }
            //real axis names and count (answer to $I+); $376 exists only
            //with more than 3 axes
            if (isAxes(data)) {
                const axes = getAxes(data)
                if (axes) {
                    axesInfo.letters = axes.letters
                    //$376 rotary axes and $701 rotary options
                    if (axes.count > 3) {
                        ;["$376", "$701"].forEach((cmd) =>
                            useHttpFn.createNewRequest(
                                espHttpURL("command", { cmd }),
                                { method: "GET" },
                                { onSuccess: () => {}, onFail: () => {} }
                            )
                        )
                    } else axesInfo.rotaryMask = 0
                }
            }
            //prefiltering
            if (data[0] === "[") {
                if (isStates(data)) {
                    lastStates.current = getStates(data)
                    setStates(lastStates.current)
                }

                if (isMessage(data)) {
                    const response = getMessage(data)
                    setMessage(response)
                }
                if (isGcodeParameter(data)) {
                    const response = getGcodeParameter(data)
                    gcodeParametersRef.current[response.code] = {
                        data: [...response.data],
                    }
                    if (typeof response.success !== "undefined") {
                        gcodeParametersRef.current[response.code].success =
                            response.success
                    }
                    if (gcodeParametersRef.current.PRB) {
                        //the PRB is x y z even
                        //TODO:
                        //should use the xyzabc or xyzabcuv or xyzuvw instead
                        const defaultletters = "xyzabc"
                        const definedletters =
                            useSettingsContextFn.getValue("Axisletters")
                        const letterslist = definedletters
                            ? definedletters.toLowerCase().split("")
                            : defaultletters.split("")
                        gcodeParametersRef.current.PRB.data.map(
                            (value, index) => {
                                let name = "#prb_" + letterslist[index] + "#"
                                variablesList.addCommand({
                                    name: name,
                                    value: parseFloat(value),
                                })
                            }
                        )
                    }
                    setGcodeParameters(gcodeParametersRef.current)
                }
                if (isVersion(data)) {
                    const response = getVersion(data)
                    setGrblVersion(response)
                }
                if (isOptions(data)) {
                    const response = getOptions(data)
                    setGrblSettings(response)
                }
            }
            if (isReset(data)) {
                eventsList.emit("reset", data)
                //the parser was re-initialised (G21, then the $N0/$N1
                //startup lines): read the modal states again
                useHttpFn.createNewRequest(
                    espHttpURL("command", { cmd: "$G" }),
                    { method: "GET" },
                    { onSuccess: () => {}, onFail: () => {} }
                )
            }
        }
        if (type === "response") {
            //check if the response is a command answer
            if (data[0] === "{") {
                if (isStreamingStatus(data)) {
                    const status = getStreamingStatus(data)
                    setStreamStatus(status)
                }
            }
        }
        //etc...
    }
    const processData = (type, data, noecho = false) => {
        //sent command (echo) that grblHAL will drop: the MPG pendant has control
        if (
            type == "echo" &&
            lastMpg.current === true &&
            !isAcceptedInMpgMode(data)
        ) {
            useUiContextFn.toasts.addToast({
                content: `${T("CN136")}: ${data.trim()}`,
                type: "error",
            })
        }
        if (data.length > 0) {
            if (type == "stream") {
                //TODO
                //need to handle \r \n and even not having some
                //this will split by char
                data.split("").forEach((element, index) => {
                    if (element == "\n" || element == "\r") {
                        if (dataBuffer.current[type].length > 0) {
                            const isverboseOnly = isVerboseOnly(
                                type,
                                dataBuffer.current[type],
                                useUiContextFn.getValue
                                    ? useUiContextFn.getValue("verbosefilters")
                                    : undefined
                            )
                            dispatchInternally(type, dataBuffer.current[type])
                            //format the output if needed
                            if (dataBuffer.current[type].startsWith("{")) {
                                const newbuffer = beautifyJSONString(
                                    dataBuffer.current[type]
                                )
                                if (newbuffer == "error")
                                    terminal.add({
                                        type,
                                        content: dataBuffer.current[type],
                                        isverboseOnly,
                                    })
                                else {
                                    terminal.add({
                                        type,
                                        content: newbuffer,
                                        isverboseOnly,
                                    })
                                }
                            } else {
                                //if not json
                                terminal.add({
                                    type,
                                    content: dataBuffer.current[type],
                                    isverboseOnly,
                                })
                            }

                            dataBuffer.current[type] = ""
                        }
                    } else {
                        dataBuffer.current[type] += element
                    }
                })
            } else if (type == "response") {
                //ignore such answer unless need to check response
                //this response is to workaround some response lost when no response
                if (data.startsWith("ESP3D says:")) return
                const isverboseOnly = isVerboseOnly(
                    type,
                    data,
                    useUiContextFn.getValue
                        ? useUiContextFn.getValue("verbosefilters")
                        : undefined
                )
                dispatchInternally(type, data)
                //format the output if needed
                if (data.startsWith("{")) {
                    const newbuffer = beautifyJSONString(data)
                    if (newbuffer == "error")
                        terminal.add({
                            type,
                            content: data,
                            isverboseOnly,
                        })
                    else {
                        if (!noecho)
                            terminal.add({
                                type,
                                content: newbuffer,
                                isverboseOnly,
                            })
                    }
                } else {
                    if (!noecho)
                        terminal.add({
                            type,
                            content: data,
                            isverboseOnly,
                        })
                }
            } else {
                if (type != "core") {
                    const isverboseOnly = isVerboseOnly(
                        type,
                        data,
                        useUiContextFn.getValue
                            ? useUiContextFn.getValue("verbosefilters")
                            : undefined
                    )
                    terminal.add({ type, content: data, isverboseOnly })
                }
                dispatchInternally(type, data)
            }
            dispatchToExtensions(type, data)
        }
    }

    useTargetContextFn.processData = processData
    useTargetContextFn.setReportUnit = setReportUnit
    //used by the jog and probe panels (degrees, G21 in rotary moves)
    useTargetContextFn.isRotaryAxis = isRotaryAxis
    useTargetContextFn.rotaryJogUnitWord = rotaryJogUnitWord

    const store = {
        positions,
        streamStatus,
        status,
        states,
        reportUnit,
        pinsStates,
        message,
        alarmCode,
        errorCode,
        overrides,
        gcodeParameters,
        grblVersion,
        grblSettings,
        mpgMode,
        toolChangeMode,
        processData,
    }

    return (
        <TargetContext.Provider value={store}>
            {children}
        </TargetContext.Provider>
    )
}

export { TargetContextProvider, useTargetContext, useTargetContextFn }
