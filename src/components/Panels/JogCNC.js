/*
Jog.js - ESP3D WebUI component file

 Copyright (c) 2021 Luc LEBOSSE. All rights reserved.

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

import { Fragment, h } from "preact"
import {
    Move,
    Home,
    ChevronDown,
    Edit3,
    StopCircle,
    MoreHorizontal,
} from "preact-feather"
import { useHttpFn } from "../../hooks"
import { espHttpURL, replaceVariables } from "../Helpers"
import { useUiContext, useUiContextFn } from "../../contexts"
import { T } from "../Translations"
import { Button, ButtonImg } from "../Controls"
import { PanelShell } from "./"
import { JogDistanceSelector, parseJogDistances } from "./JogDistanceSelector"
import { useEffect, useState, useRef } from "preact/hooks"
import { showModal } from "../Modal"
import {
    useTargetContext,
    useTargetContextFn,
    variablesList,
} from "../../targets"

let currentFeedRate = []
//current jog distance per group: xy for X/Y, z for Z, abc for extra axes
const currentJogDistance = { xy: 100, z: 10, abc: 10 }
let currentAxis = "-1"

const feedList = ["XY", "Z", "A", "B", "C", "U", "V", "W"]
const selectableAxisLettersList = ["A", "B", "C", "U", "V", "W"]

//defaults used when a preference unit list is empty
const defaultJogDistances = {
    xy: { mm: [100, 50, 10, 1, 0.1], in: [1, 0.5, 0.1, 0.01, 0.001] },
    z: { mm: [10, 1, 0.1, 0.01], in: [0.5, 0.1, 0.01, 0.001] },
    //extra axes list is not tied to mm/in: degrees for rotary A/B/C
    abc: { mm: [90, 45, 10, 1, 0.1], in: [] },
}
const rotaryAxesList = ["A", "B", "C"]
//rotary axis = degrees, whatever G20/G21 and the report unit. The target
//may decide (grblHAL: $376 bits); default: by the letter A B C
const isRotary = (letter) =>
    useTargetContextFn.isRotaryAxis
        ? useTargetContextFn.isRotaryAxis(letter)
        : rotaryAxesList.includes((letter || "").toUpperCase())

/*
 * Local const
 *
 */
//positions shown in the jog panel: "both", "wpos" or "mpos".
//The setting "jogpositions" sets it at load; a change from the panel
//menu is kept for the session only (lost on reload)
const jogPositionsSession = { value: null }
const jogPositionsModes = [
    { value: "both", label: "CN138" },
    { value: "wpos", label: "CN139" },
    { value: "mpos", label: "CN140" },
]
const getJogPositionsMode = () =>
    jogPositionsSession.value ||
    useUiContextFn.getValue("jogpositions") ||
    "both"

//A separate control to avoid the full panel to be updated when the positions are updated
const PositionsControls = ({ mode = "both" }) => {
    const { positions, reportUnit } = useTargetContext()
    const unit = reportUnit == "1" ? "in" : "mm"
    const posLines = [
        ["x", "y", "z"],
        ["a", "b", "c"],
        ["u", "v", "w"],
    ]
    return (
        <Fragment>
            {posLines.map((line) => {
                if (
                    typeof positions[line[0]] != "undefined" ||
                    typeof positions["w" + line[0]] != "undefined"
                )
                    return (
                        <div class="jog-positions-ctrls m-1">
                            {line.map((letter) => {
                                if (
                                    (typeof positions[letter] != "undefined" ||
                                        typeof positions["w" + letter] !=
                                            "undefined") &&
                                    useUiContextFn.getValue("show" + letter)
                                ) {
                                    const hasM =
                                        typeof positions[letter] != "undefined"
                                    const hasW =
                                        typeof positions["w" + letter] !=
                                        "undefined"
                                    let showM = hasM && mode != "wpos"
                                    let showW = hasW && mode != "mpos"
                                    //the chosen one is not available (e.g. no
                                    //WCO yet): show the other one, never empty
                                    if (!showM && !showW) {
                                        showM = hasM
                                        showW = hasW
                                    }
                                    return (
                                        <div class="jog-position-ctrl">
                                            {showM && (
                                                <Fragment>
                                                    <div class="jog-position-sub-header">
                                                        MPos{" "}
                                                        {letter.toUpperCase()}
                                                    </div>
                                                    <div class="m-1 jog-position-value">
                                                        {positions[letter]}
                                                        <span class="text-tiny m-1">
                                                            {isRotary(letter)
                                                                ? "°"
                                                                : unit}
                                                        </span>
                                                    </div>
                                                </Fragment>
                                            )}
                                            {showW && (
                                                <Fragment>
                                                    <div class="jog-position-sub-header">
                                                        WPos{" "}
                                                        {letter.toUpperCase()}
                                                    </div>
                                                    <div class="m-1 jog-position-value">
                                                        {
                                                            positions[
                                                                "w" + letter
                                                            ]
                                                        }
                                                        <span class="text-tiny m-1">
                                                            {isRotary(letter)
                                                                ? "°"
                                                                : unit}
                                                        </span>
                                                    </div>
                                                </Fragment>
                                            )}
                                        </div>
                                    )
                                }
                            })}
                        </div>
                    )
            })}
        </Fragment>
    )
}

const JogPanel = () => {
    const { modals, toasts, panels } = useUiContext()
    const { createNewRequest } = useHttpFn
    const [currentSelectedAxis, setCurrentSelectedAxis] = useState(currentAxis)
    //session choice of the positions shown (see jogPositionsSession)
    const [positionsMode, setPositionsMode] = useState(getJogPositionsMode())
    const { positions, states, status } = useTargetContext()
    const workUnit =
        states && states.units && states.units.value == "G20" ? "in" : "mm"
    //jogdistances is the XY list (id kept for saved preferences)
    const jogDistances = {
        xy: parseJogDistances(
            useUiContextFn.getValue("jogdistances"),
            defaultJogDistances.xy
        )[workUnit],
        z: parseJogDistances(
            useUiContextFn.getValue("jogdistancesz"),
            defaultJogDistances.z
        )[workUnit],
        abc: parseJogDistances(
            useUiContextFn.getValue("jogdistancesabc"),
            defaultJogDistances.abc
        ).mm,
    }
    Object.keys(jogDistances).forEach((group) => {
        if (!jogDistances[group].includes(currentJogDistance[group]))
            currentJogDistance[group] = jogDistances[group][0]
    })
    const id = "jogPanel"
    console.log(id)
    function onChangeAxis(e) {
        let value = e.target ? e.target.value : e
        setCurrentSelectedAxis(value)
        currentAxis = value
    }

    //Send a request to the ESP
    const SendCommand = (command) => {
        createNewRequest(
            espHttpURL("command", {
                cmd: replaceVariables(variablesList.commands, command),
            }),
            {
                method: "GET",
                echo: replaceVariables(variablesList.commands, command, true), //need to see the command sent but keep the not printable command as variable
            },
            {
                onSuccess: (result) => {},
                onFail: (error) => {
                    toasts.addToast({ content: error, type: "error" })
                    console.log(error)
                },
            }
        )
    }

    //Send Home command
    const sendHomeCommand = (axis) => {
        let selected_axis
        if (axis == "Axis") selected_axis = currentAxis
        else selected_axis = axis
        const cmd = useUiContextFn
            .getValue("homecmd")
            .replace("#", selected_axis)
        SendCommand(cmd)
    }

    //Send Zero command
    const sendZeroCommand = (axis) => {
        let selected_axis
        if (axis == "Axis") selected_axis = currentAxis + "0"
        else selected_axis = axis + "0"
        if (axis.length == 0) {
            selected_axis = ""
            "xyzabcuvw".split("").reduce((acc, letter) => {
                if (positions[letter] || positions["w" + letter])
                    acc += selected_axis += " " + letter.toUpperCase() + "0"
                return acc
            }, "")
        }
        const cmd = useUiContextFn
            .getValue("zerocmd")
            .replace("#", selected_axis.trim())
        SendCommand(cmd)
    }

    //Send jog command
    const sendJogCommand = (axis) => {
        let selected_axis
        const isXY = axis.startsWith("X") || axis.startsWith("Y")
        let feedrate = isXY
            ? currentFeedRate["XY"]
            : axis.startsWith("Z")
              ? currentFeedRate["Z"]
              : currentFeedRate[currentAxis]
        if (axis.startsWith("Axis"))
            selected_axis = axis.replace("Axis", currentAxis)
        else selected_axis = axis
        let cmd =
            "$J=G91 " +
            //a rotary axis is in degrees, but F is x25.4 in G20 for every
            //move: G21 keeps F in °/min, unless the target says otherwise
            //(grblHAL $701 bit 1). The unit word of a $J line is not modal
            (isRotary(selected_axis[0])
                ? useTargetContextFn.rotaryJogUnitWord
                    ? useTargetContextFn.rotaryJogUnitWord(workUnit)
                    : "G21"
                : workUnit == "in"
                  ? "G20"
                  : "G21") +
            " " +
            selected_axis +
            currentJogDistance[
                isXY ? "xy" : axis.startsWith("Z") ? "z" : "abc"
            ] +
            " F" +
            feedrate
        SendCommand(cmd)
    }

    //switch work unit and report unit together
    const toggleUnit = (e) => {
        useUiContextFn.haptic()
        e.target.blur()
        const newReportUnit = workUnit == "in" ? "0" : "1"
        SendCommand(newReportUnit == "1" ? "G20" : "G21")
        SendCommand("$13=" + newReportUnit)
        useTargetContextFn.setReportUnit(newReportUnit)
        //refresh the modal states display
        SendCommand("$G")
    }

    //Set the current feedrate for axis
    const setFeedrate = (axis) => {
        let value = currentFeedRate[axis]
        let t
        if (axis == "XY") {
            t = T("CN2")
        } else {
            t = T("CN3").replace("$", axis)
        }
        showModal({
            modals,
            title: t,
            button2: { text: T("S28") },
            button1: {
                cb: () => {
                    if (value.length > 0.1) currentFeedRate[axis] = value
                },
                text: T("S43"),
                id: "applyFrBtn",
            },
            icon: <Edit3 />,
            id: "inputFeedrate",
            content: (
                <Fragment>
                    <div>{t}</div>
                    <input
                        class="form-input"
                        type="number"
                        step="0.1"
                        value={value}
                        onInput={(e) => {
                            value = e.target.value.trim()
                            if (value < 0.1) {
                                if (document.getElementById("applyFrBtn")) {
                                    document.getElementById(
                                        "applyFrBtn"
                                    ).disabled = true
                                }
                            } else {
                                if (document.getElementById("applyFrBtn")) {
                                    document.getElementById(
                                        "applyFrBtn"
                                    ).disabled = false
                                }
                            }
                        }}
                    />
                </Fragment>
            ),
        })
    }
    //select previous / next extra axis
    const selectorBtn = (type) => {
        if (type == "prev" || type == "next") {
            {
                const axisList = selectableAxisLettersList.reduce(
                    (acc, letter) => {
                        if (
                            (positions[letter.toLowerCase()] ||
                                positions["w" + letter.toLowerCase()]) &&
                            useUiContextFn.getValue(
                                "show" + [letter.toLowerCase()]
                            )
                        ) {
                            acc.push(letter)
                        }

                        return acc
                    },
                    []
                )

                if (axisList.length > 1) {
                    let index = axisList.indexOf(currentAxis)
                    if (type == "next") {
                        index++
                        if (index >= axisList.length) index = 0
                    } else {
                        index--
                        if (index < 0) index = axisList.length - 1
                    }

                    if (document.getElementById("selectAxisList")) {
                        document.getElementById("selectAxisList").value =
                            axisList[index]
                        onChangeAxis(axisList[index])
                    }
                }
            }
        }
    }

    useEffect(() => {
        if (currentAxis == "-1") {
            feedList.forEach((letter) => {
                if (!currentFeedRate[letter]) {
                    currentFeedRate[letter] = useUiContextFn.getValue(
                        letter.toLowerCase() + "feedrate"
                    )
                }
                feedList.forEach((letter) => {
                    if (!(letter == "XY" || letter == "Z")) {
                        if (
                            currentAxis == "-1" &&
                            useUiContextFn.getValue(
                                "show" + letter.toLowerCase()
                            ) &&
                            (positions[letter.toLowerCase()] ||
                                positions["w" + letter.toLowerCase()])
                        ) {
                            currentAxis = letter
                        }
                    }
                })
            })
            setCurrentSelectedAxis(currentAxis)
        }
    })
    //Is a main axis reported by the machine and shown
    const isAxisVisible = (letter) =>
        (positions[letter.toLowerCase()] ||
            positions["w" + letter.toLowerCase()]) &&
        useUiContextFn.getValue("show" + letter.toLowerCase())

    //Buttons column of a main axis
    const axisColumn = (letter) => {
        if (isAxisVisible(letter)) {
            return (
                <div class="m-1 jog-buttons-container">
                    <Button
                        m2
                        tooltip
                        data-tooltip={T("CN12")}
                        id={"btn+" + letter}
                        onclick={(e) => {
                            useUiContextFn.haptic()
                            e.target.blur()
                            sendJogCommand(letter + "+")
                        }}
                    >
                        +{letter}
                    </Button>
                    {useUiContextFn.getValue("homesingleaxis") && (
                        <Button
                            m2
                            tooltip
                            data-tooltip={T("CN10")}
                            id={"btnH" + letter}
                            onclick={(e) => {
                                useUiContextFn.haptic()
                                e.target.blur()
                                sendHomeCommand(letter)
                            }}
                        >
                            <Home size="1rem" />
                            <span class="text-tiny">
                                {letter.toLowerCase()}
                            </span>
                        </Button>
                    )}

                    <Button
                        m2
                        tooltip
                        data-tooltip={T("CN19")}
                        id={"btnZ" + letter}
                        onclick={(e) => {
                            useUiContextFn.haptic()
                            e.target.blur()
                            sendZeroCommand(letter)
                        }}
                    >
                        &Oslash;
                        <span class="text-tiny">{letter.toLowerCase()}</span>
                    </Button>
                    <Button
                        m2
                        tooltip
                        data-tooltip={T("CN13")}
                        id={"btn-" + letter}
                        onclick={(e) => {
                            useUiContextFn.haptic()
                            e.target.blur()
                            sendJogCommand(letter + "-")
                        }}
                    >
                        -{letter}
                    </Button>
                </div>
            )
        }
    }

    return (
        <PanelShell
            id={id}
            icon={<Move />}
            title={T("S66")}
            headerRight={
                <div class="dropdown dropdown-right">
                    <span
                        class="dropdown-toggle btn btn-xs btn-header m-1"
                        tabindex="0"
                    >
                        <ChevronDown size="0.8rem" />
                    </span>

                    <ul class="menu">
                        {feedList.map((letter) => {
                            let help
                            let condition = false
                            if (letter.length == 2) {
                                help = T("CN2")
                                condition =
                                    (useUiContextFn.getValue("showx") &&
                                        (positions.x || positions.wx)) ||
                                    (useUiContextFn.getValue("showy") &&
                                        (positions.y || positions.wy))
                            } else {
                                help = T("CN3").replace("$", letter)
                                condition =
                                    (positions[letter.toLowerCase()] ||
                                        positions[
                                            "w" + letter.toLowerCase()
                                        ]) &&
                                    useUiContextFn.getValue(
                                        "show" + letter.toLowerCase()
                                    )
                            }
                            if (condition)
                                return (
                                    <li class="menu-item">
                                        <div
                                            class="menu-entry"
                                            onclick={(e) => {
                                                useUiContextFn.haptic()
                                                setFeedrate(letter)
                                            }}
                                        >
                                            <div class="menu-panel-item">
                                                <span class="text-menu-item">
                                                    {help}
                                                </span>
                                            </div>
                                        </div>
                                    </li>
                                )
                        })}
                        {/* positions shown: session choice, the setting
                            "jogpositions" is the value at load */}
                        <li class="divider" />
                        {jogPositionsModes.map((m) => (
                            <li class="menu-item">
                                <div
                                    class="menu-entry"
                                    onclick={(e) => {
                                        useUiContextFn.haptic()
                                        jogPositionsSession.value = m.value
                                        setPositionsMode(m.value)
                                    }}
                                >
                                    <div class="menu-panel-item">
                                        <span class="text-menu-item">
                                            {positionsMode == m.value
                                                ? "✓ "
                                                : " "}
                                            {T(m.label)}
                                        </span>
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            }
        >
            <div class="m-1 jog-container">
                <PositionsControls mode={positionsMode} />
                <div class="m-1">
                    <div class="jog-buttons-main-container">
                        {axisColumn("X")}
                        {axisColumn("Y")}
                        {(isAxisVisible("X") || isAxisVisible("Y")) && (
                            <JogDistanceSelector
                                group="xy"
                                label="XY"
                                unit={workUnit}
                                distances={jogDistances.xy}
                                getCurrent={() => currentJogDistance.xy}
                                onSelect={(d) => (currentJogDistance.xy = d)}
                                tooltip={T("CN130")}
                                headerTooltip={T("CN51")}
                                onHeaderClick={toggleUnit}
                            />
                        )}
                        {axisColumn("Z")}
                        {isAxisVisible("Z") && (
                            <JogDistanceSelector
                                group="z"
                                label="Z"
                                unit={workUnit}
                                distances={jogDistances.z}
                                getCurrent={() => currentJogDistance.z}
                                onSelect={(d) => (currentJogDistance.z = d)}
                                tooltip={T("CN131")}
                                headerTooltip={T("CN51")}
                                onHeaderClick={toggleUnit}
                            />
                        )}
                    </div>
                </div>

                {selectableAxisLettersList.reduce((acc, letter) => {
                    if (
                        useUiContextFn.getValue(
                            "show" + letter.toLowerCase()
                        ) &&
                        (positions[letter.toLowerCase()] ||
                            positions["w" + letter.toLowerCase()])
                    )
                        acc = true
                    return acc
                }, false) && (
                    <div class="m-1 jog-buttons-container-horizontal">
                        <div
                            class="d-none"
                            id="btnaxisSel+"
                            onClick={() => {
                                selectorBtn("next")
                            }}
                        />
                        <div
                            class="d-none"
                            id="btnaxisSel-"
                            onClick={() => {
                                selectorBtn("prev")
                            }}
                        />
                        <div class="form-group m-2 text-primary">
                            <select
                                id="selectAxisList"
                                class="form-select"
                                onchange={(e) => {
                                    onChangeAxis(e)
                                }}
                                value={currentSelectedAxis}
                            >
                                {selectableAxisLettersList.map((letter) => {
                                    if (
                                        (positions[letter.toLowerCase()] ||
                                            positions[
                                                "w" + letter.toLowerCase()
                                            ]) &&
                                        useUiContextFn.getValue(
                                            "show" + letter.toLowerCase()
                                        )
                                    )
                                        return (
                                            <option value={letter}>
                                                {letter}
                                            </option>
                                        )
                                })}
                            </select>
                        </div>
                        <JogDistanceSelector
                            compact
                            group="abc"
                            unit={
                                isRotary(currentSelectedAxis) ? "°" : workUnit
                            }
                            distances={jogDistances.abc}
                            getCurrent={() => currentJogDistance.abc}
                            onSelect={(d) => (currentJogDistance.abc = d)}
                            tooltip={T("CN132")}
                        />
                        <Button
                            m2
                            tooltip
                            data-tooltip={T("CN12")}
                            id="btn+axis"
                            onclick={(e) => {
                                useUiContextFn.haptic()
                                e.target.blur()
                                sendJogCommand("Axis+")
                            }}
                        >
                            +{currentSelectedAxis}
                        </Button>
                        {useUiContextFn.getValue("homesingleaxis") && (
                            <Button
                                m2
                                tooltip
                                data-tooltip={T("CN10")}
                                id="btnHaxis"
                                onclick={(e) => {
                                    useUiContextFn.haptic()
                                    e.target.blur()
                                    sendHomeCommand("Axis")
                                }}
                            >
                                <Home size="1rem" />
                                <span class="text-tiny">
                                    {currentSelectedAxis}
                                </span>
                            </Button>
                        )}

                        <Button
                            m2
                            tooltip
                            data-tooltip={T("CN19")}
                            id="btnZaxis"
                            onclick={(e) => {
                                useUiContextFn.haptic()
                                e.target.blur()
                                sendZeroCommand("Axis")
                            }}
                        >
                            &Oslash;
                            <span class="text-tiny">{currentSelectedAxis}</span>
                        </Button>
                        <Button
                            m2
                            tooltip
                            data-tooltip={T("CN13")}
                            id="btn-axis"
                            onclick={(e) => {
                                useUiContextFn.haptic()
                                e.target.blur()
                                sendJogCommand("Axis-")
                            }}
                        >
                            -{currentSelectedAxis}
                        </Button>
                    </div>
                )}
                {(positions.x ||
                    positions.wx ||
                    positions.y ||
                    positions.wy ||
                    positions.z ||
                    positions.wz ||
                    positions.a ||
                    positions.wa ||
                    positions.b ||
                    positions.wb ||
                    positions.c ||
                    positions.wc) && (
                    <div class="jog-extra-buttons-container">
                        <Button
                            m1
                            tooltip
                            data-tooltip={T("CN21")}
                            id="btnHAll"
                            onclick={(e) => {
                                useUiContextFn.haptic()
                                e.target.blur()
                                sendHomeCommand("")
                            }}
                        >
                            <Home />
                            <MoreHorizontal />
                        </Button>
                        <Button
                            m1
                            tooltip
                            data-tooltip={T("CN20")}
                            id="btnZAll"
                            onclick={(e) => {
                                useUiContextFn.haptic()
                                e.target.blur()
                                sendZeroCommand("")
                            }}
                        >
                            <label class="text-like-icon">&Oslash;</label>
                            <MoreHorizontal />
                        </Button>
                        <ButtonImg
                            m1
                            tooltip
                            label={T("CN23")}
                            id="btnStop"
                            icon={
                                <span class="text-error">
                                    <StopCircle />
                                </span>
                            }
                            data-tooltip={T("CN23")}
                            onclick={(e) => {
                                useUiContextFn.haptic()
                                e.target.blur()
                                //During homing or alarm a jog cancel is a
                                //no-op in grbl/grblHAL, a soft reset is
                                //needed to abort the homing cycle
                                const cmds =
                                    status &&
                                    (status.state == "Home" ||
                                        status.state == "Alarm")
                                        ? ["#SOFTRESET#"]
                                        : useUiContextFn
                                              .getValue("jogstopcmd")
                                              .split(";")
                                cmds.forEach((cmd) => {
                                    SendCommand(cmd)
                                })
                            }}
                        />
                    </div>
                )}
            </div>
        </PanelShell>
    )
}

const JogPanelElement = {
    id: "jogPanel",
    content: <JogPanel />,
    name: "S66",
    icon: "Move",
    show: "showjogpanel",
    onstart: "openjogonstart",
    settingid: "jog",
    hasMenu: true,
}

export { JogPanel, JogPanelElement, PositionsControls }
