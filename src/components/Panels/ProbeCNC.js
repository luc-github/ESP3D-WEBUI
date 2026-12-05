/*
ProbeCNC.js - ESP3D WebUI component file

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
import { useState, useRef, useEffect } from "preact/hooks"
import { T } from "../Translations"
import { Underline } from "preact-feather"
import {
    useUiContext,
    useUiContextFn,
    useSettingsContext,
} from "../../contexts"
import {
    useTargetContext,
    useTargetContextFn,
    variablesList,
    eventsList,
} from "../../targets"
import { ButtonImg, Field } from "../Controls"
import { PanelShell } from "./"
import { useHttpFn } from "../../hooks"
import { espHttpURL, replaceVariables, checkDependencies } from "../Helpers"

/*
 * Local const
 *
 */

const maxprobe = {}
const probefeedrate = {}
const probethickness = {}
const proberetract = {}
const probetype = {}
const probeaxis = {}

//#probe_retract_dir#: retract distance signed to move away from the
//probed surface, G38.2/G38.3 probe toward negative so retract is positive
const updateRetractVariable = () => {
    if (proberetract.valid === false || proberetract.current === undefined)
        return
    const toward = probetype.current == "G38.2" || probetype.current == "G38.3"
    variablesList.addCommand({
        name: "#probe_retract_dir#",
        value: (toward ? "" : "-") + proberetract.current,
    })
}

const ProbeControls = () => {
    const { gcodeParameters, pinsStates } = useTargetContext()
    if (!useUiContextFn.getValue("showprobepanel")) return null
    return (
        <Fragment>
            <div class="status-ctrls">
                <div
                    class="extra-control mt-1 tooltip tooltip-bottom"
                    data-tooltip={T("CN103")}
                >
                    <div class="extra-control-header">{T("CN104")}</div>
                    <div class="extra-control-value">
                        {gcodeParameters.PRB
                            ? T(gcodeParameters.PRB.success ? "CN101" : "CN102")
                            : "?"}
                    </div>
                    {pinsStates && (
                        <div class="extra-control-value">
                            {["P", "O"].map((pin) => (
                                <div
                                    class={`badge-container m-1 s-circle ${
                                        pinsStates[pin]
                                            ? "bg-primary"
                                            : "bg-secondary"
                                    }`}
                                >
                                    <div
                                        class={`badge-label m-1 s-circle ${
                                            pinsStates[pin]
                                                ? "bg-primary text-white"
                                                : "bg-secondary text-primary"
                                        }`}
                                    >
                                        {pin}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </Fragment>
    )
}

//modal states to put back after a probe sequence (see the probe button):
//G90 (the sequence runs in G91) and G20 after a rotary probe sent in G21.
//A probe failure (ALARM:4/5) is not a reset: G91 / G21 stay modal and the
//G90 / G20 of the sequence are refused, so they are sent again once the
//alarm is cleared ($X). `states`: modal states shown at launch, only a
//newer [GC:] can confirm the restore
const pendingRestore = { commands: [], states: null }
//a reset re-initialises the parser (G90 G21, then $N0/$N1): the user asked
//for the machine default, so the pending restore is dropped, not sent
const onResetProbe = () => {
    pendingRestore.commands = []
}

const ProbePanel = () => {
    const { toasts } = useUiContext()
    const { interfaceSettings, connectionSettings } = useSettingsContext()
    const { status, states, pinsStates } = useTargetContext()
    const { createNewRequest } = useHttpFn
    const id = "ProbePanel"
    const lastState = useRef(status.state)
    useEffect(() => {
        eventsList.on("reset", onResetProbe)
        return () => eventsList.off("reset", onResetProbe)
    }, [])
    useEffect(() => {
        const previous = lastState.current
        lastState.current = status.state
        const restore = pendingRestore.commands
        if (restore.length == 0 || status.state == "Alarm") return
        if (previous == "Alarm") {
            //alarm cleared ($X): G90 / G20 were refused, send them now
            pendingRestore.commands = []
            restore.forEach((cmd) => sendCommand(cmd))
            sendCommand("$G")
        } else if (
            states !== pendingRestore.states &&
            states &&
            restore.every(
                (cmd) =>
                    (states.distance_mode &&
                        states.distance_mode.value == cmd) ||
                    (states.units && states.units.value == cmd)
            )
        ) {
            //a new [GC:] (final $G of the sequence) shows them: done
            pendingRestore.commands = []
        }
    }, [status.state, states])
    const workUnit =
        states && states.units && states.units.value == "G20" ? "in" : "mm"
    const unitWord =
        states && states.units && states.units.value
            ? workUnit == "in"
                ? "G20"
                : "G21"
            : null
    const distanceUnit = workUnit == "in" ? "in" : "mm"
    const feedrateUnit = workUnit == "in" ? "in/min" : "CN1"

    console.log("Probe panel")
    if (typeof maxprobe.current === "undefined") {
        maxprobe.current = useUiContextFn.getValue("maxprobe")
    }
    if (typeof probefeedrate.current === "undefined") {
        probefeedrate.current = useUiContextFn.getValue("probefeedrate")
    }
    if (typeof probethickness.current === "undefined") {
        probethickness.current = useUiContextFn.getValue("probethickness")
    }
    if (typeof proberetract.current === "undefined") {
        proberetract.current = useUiContextFn.getValue("proberetract")
    }
    if (typeof probetype.current === "undefined") {
        probetype.current = "G38.2"
    }
    if (typeof probeaxis.current === "undefined") {
        probeaxis.current = "Z"
    }

    const hasError = () => {
        return !(
            probefeedrate.valid &&
            probethickness.valid &&
            proberetract.valid &&
            maxprobe.valid
        )
    }

    const sendCommand = (command) => {
        createNewRequest(
            espHttpURL("command", {
                cmd: replaceVariables(variablesList.commands, command),
            }),
            {
                method: "GET",
                echo: replaceVariables(variablesList.commands, command, true),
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
    const probe_controls = [
        {
            label: "",
            id: "probe_group",
            controls: [
                {
                    id: "probe_type",
                    elements: [
                        {
                            id: "probe_axis",
                            type: "select",
                            label: "CN99",
                            tooltip: "CN98",
                            options: [
                                {
                                    label: "X",
                                    value: "X",
                                    depend: [
                                        { id: "showx", value: true },
                                        {
                                            connection_id: "Axisletters",
                                            contains: "X",
                                        },
                                    ],
                                },
                                {
                                    label: "Y",
                                    value: "Y",
                                    depend: [
                                        { id: "showy", value: true },
                                        {
                                            connection_id: "Axisletters",
                                            contains: "Y",
                                        },
                                    ],
                                },
                                {
                                    label: "Z",
                                    value: "Z",
                                    depend: [
                                        { id: "showz", value: true },
                                        {
                                            connection_id: "Axisletters",
                                            contains: "Z",
                                        },
                                    ],
                                },
                                ,
                                {
                                    label: "A",
                                    value: "A",
                                    depend: [
                                        { id: "showa", value: true },
                                        {
                                            connection_id: "Axisletters",
                                            contains: "A",
                                        },
                                    ],
                                },
                                ,
                                {
                                    label: "B",
                                    value: "B",
                                    depend: [
                                        { id: "showb", value: true },
                                        {
                                            connection_id: "Axisletters",
                                            contains: "B",
                                        },
                                    ],
                                },
                                ,
                                {
                                    label: "C",
                                    value: "C",
                                    depend: [
                                        { id: "showc", value: true },
                                        {
                                            connection_id: "Axisletters",
                                            contains: "C",
                                        },
                                    ],
                                },
                                ,
                                {
                                    label: "U",
                                    value: "U",
                                    depend: [
                                        { id: "showu", value: true },
                                        {
                                            connection_id: "Axisletters",
                                            contains: "U",
                                        },
                                    ],
                                },
                                {
                                    label: "V",
                                    value: "V",
                                    depend: [
                                        { id: "showv", value: true },
                                        {
                                            connection_id: "Axisletters",
                                            contains: "V",
                                        },
                                    ],
                                },
                                ,
                                {
                                    label: "W",
                                    value: "W",
                                    depend: [
                                        { id: "showw", value: true },
                                        {
                                            connection_id: "Axisletters",
                                            contains: "W",
                                        },
                                    ],
                                },
                            ],

                            value: probeaxis,
                            variableName: "#selected_axis#",
                        },
                        {
                            id: "probe_type",
                            type: "select",
                            label: "CN98",
                            tooltip: "CN98",
                            options: [
                                { label: "G38.2", value: "G38.2" },
                                { label: "G38.3", value: "G38.3" },
                                { label: "G38.4", value: "G38.4" },
                                { label: "G38.5", value: "G38.5" },
                            ],
                            value: probetype,
                            variableName: "#probe_type#",
                        },
                    ],
                },
                {
                    id: "probe_max",
                    elements: [
                        {
                            id: "probe_max_distance",
                            type: "number",
                            label: "CN93",
                            tooltip: "CN93",
                            min: 1,
                            value: maxprobe,
                            append: distanceUnit,
                            variableName: "#probe_max#",
                        },
                    ],
                },
                {
                    id: "probe_retract",
                    elements: [
                        {
                            id: "probe_retract_distance",
                            type: "number",
                            label: "CN114",
                            tooltip: "CN114",
                            min: 0,
                            step: useUiContextFn.getElement("proberetract")
                                .step,
                            value: proberetract,
                            append: distanceUnit,
                            variableName: "#probe_retract#",
                        },
                    ],
                },

                {
                    id: "probe_feedrate",
                    elements: [
                        {
                            id: "probe_feedrate",
                            type: "number",
                            label: "CN9",
                            tooltip: "CN9",
                            append: feedrateUnit,
                            min: 1,
                            value: probefeedrate,
                            variableName: "#probe_feedrate#",
                        },
                    ],
                },
                {
                    id: "probe_thickness",
                    elements: [
                        {
                            id: "probe_thickness",
                            type: "number",
                            label: "CN94",
                            tooltip: "CN94",
                            min: 0,
                            step: useUiContextFn.getElement("probethickness")
                                .step,
                            value: probethickness,
                            append: distanceUnit,
                            variableName: "#probe_thickness#",
                        },
                    ],
                },
                {
                    id: "spacer",
                    elements: [
                        {
                            id: "spacer",
                            type: "m2",
                        },
                    ],
                },
                {
                    id: "probe_buttons",
                    elements: [
                        {
                            id: "probe_button",
                            m2: true,
                            icon: <Underline />,
                            type: "button",
                            label: "CN37",
                            tooltip: "CN100",
                            onclick: (e) => {
                                e.target.blur()
                                useUiContextFn.haptic()
                                //guards: machine must be idle and probe connected
                                if (status.state != "Idle") {
                                    toasts.addToast({
                                        content: T("CN115"),
                                        type: "error",
                                    })
                                    return
                                }
                                if (pinsStates && pinsStates.O) {
                                    toasts.addToast({
                                        content: T("CN116"),
                                        type: "error",
                                    })
                                    return
                                }
                                const signe =
                                    probetype.current == "G38.2" ||
                                    probetype.current == "G38.3"
                                        ? "-"
                                        : ""
                                const feed = parseFloat(probefeedrate.current)
                                //rotary axis: degrees, but F is x25.4 in G20
                                //for every move, probe included: probe in G21
                                //(F in °/min) and put G20 back at the end, as
                                //the unit word of these lines is modal
                                const axisLetter = (
                                    probeaxis.current || ""
                                ).toUpperCase()
                                const rotary = useTargetContextFn.isRotaryAxis
                                    ? useTargetContextFn.isRotaryAxis(
                                          axisLetter
                                      )
                                    : ["A", "B", "C"].includes(axisLetter)
                                const restoreG20 = rotary && unitWord == "G20"
                                const commands = ["G91"]
                                //send the unit word only if the work unit is known
                                //to avoid flipping an unknown machine state
                                if (restoreG20) commands.push("G21")
                                else if (unitWord) commands.push(unitWord)
                                //fast seek
                                commands.push(
                                    probetype.current +
                                        " " +
                                        probeaxis.current +
                                        signe +
                                        maxprobe.current +
                                        " F" +
                                        feed
                                )
                                //retract
                                commands.push(
                                    "G1 " +
                                        probeaxis.current +
                                        (signe == "-" ? "" : "-") +
                                        proberetract.current +
                                        " F" +
                                        feed
                                )
                                //slow feed at half feedrate
                                commands.push(
                                    probetype.current +
                                        " " +
                                        probeaxis.current +
                                        signe +
                                        maxprobe.current +
                                        " F" +
                                        feed / 2
                                )
                                //distance mode shown before the probe: put
                                //it back (a user in G91 stays in G91);
                                //unknown -> G90, as the sequence itself
                                //switched to G91
                                const restore = [
                                    states &&
                                    states.distance_mode &&
                                    states.distance_mode.value == "G91"
                                        ? "G91"
                                        : "G90",
                                ]
                                if (restoreG20) restore.push("G20")
                                commands.push(...restore)
                                //check the modal states: refused if the
                                //probe failed (Alarm), sent again after $X
                                commands.push("$G")
                                pendingRestore.commands = restore
                                pendingRestore.states = states
                                commands.push(
                                    ...useUiContextFn
                                        .getValue("probepostcommand")
                                        .split(";")
                                )
                                commands.forEach((command) => {
                                    sendCommand(command)
                                })
                            },
                        },
                    ],
                },
            ],
        },
    ]

    return (
        <PanelShell id={id} icon={<Underline />} title={T("CN37")}>
            <ProbeControls />
            {probe_controls.map((block) => {
                return (
                    <fieldset
                        class={`field-group${
                            block.label.length > 0
                                ? " fieldset-top-separator fieldset-bottom-separator"
                                : ""
                        }`}
                    >
                        <legend>
                            {block.label.length > 0 && (
                                <label class="m-1 buttons-bar-label">
                                    {T(block.label)}
                                </label>
                            )}
                        </legend>

                        <div class="field-group-content maxwidth text-dark">
                            {block.controls.map((control) => {
                                return (
                                    <div class="states-buttons-container">
                                        {control.elements.map((element) => {
                                            if (element.type === "m2") {
                                                return <div class="m-2" />
                                            } else if (
                                                element.type === "button"
                                            ) {
                                                let classname = "tooltip"
                                                return (
                                                    <ButtonImg
                                                        label={T(element.label)}
                                                        disabled={
                                                            hasError() ||
                                                            //no G38 during a tool change, firmware would answer error 40
                                                            status.state ==
                                                                "Tool"
                                                        }
                                                        icon={element.icon}
                                                        tooltip
                                                        iconRight={
                                                            element.iconRight
                                                        }
                                                        data-tooltip={T(
                                                            element.tooltip
                                                        )}
                                                        mode={element.mode}
                                                        useinput={
                                                            element.useinput
                                                        }
                                                        onclick={
                                                            element.onclick
                                                        }
                                                    />
                                                )
                                            } else {
                                                //we won't handle modified state just handle error
                                                //too many user cases where changing value to show button is not suitable
                                                const [
                                                    validation,
                                                    setvalidation,
                                                ] = useState({
                                                    message: null,
                                                    valid: true,
                                                    modified: false,
                                                })

                                                const generateValidation = (
                                                    element
                                                ) => {
                                                    let validation = {
                                                        message: null,
                                                        valid: true,
                                                        modified: false,
                                                    }
                                                    if (
                                                        element.type ===
                                                            "select" &&
                                                        -1 ==
                                                            filterOptions(
                                                                element.options
                                                            ).findIndex(
                                                                (item) =>
                                                                    item.value ==
                                                                    element
                                                                        .value
                                                                        .current
                                                            )
                                                    ) {
                                                        element.value.current =
                                                            filterOptions(
                                                                element.options
                                                            )[0].value
                                                    }
                                                    if (
                                                        typeof element.step !==
                                                        "undefined"
                                                    ) {
                                                        //hack to avoid float precision issue
                                                        const mult =
                                                            (
                                                                1 / element.step
                                                            ).toFixed(0) > 0
                                                                ? (
                                                                      1 /
                                                                      element.step
                                                                  ).toFixed(0)
                                                                : 1
                                                        const valueMult =
                                                            Math.round(
                                                                element.value
                                                                    .current *
                                                                    mult
                                                            )
                                                        const stepMult =
                                                            Math.round(
                                                                element.step *
                                                                    mult
                                                            )
                                                        console.log(
                                                            "Element:",
                                                            element.value
                                                                .current,
                                                            "Step:",
                                                            element.step,
                                                            "Mult",
                                                            mult,
                                                            "Modal:",
                                                            "Value mult",
                                                            valueMult,
                                                            "Step mult",
                                                            stepMult,
                                                            "Modulo",
                                                            valueMult % stepMult
                                                        )
                                                        if (
                                                            valueMult %
                                                                stepMult !=
                                                            0
                                                        ) {
                                                            console.log(
                                                                "not valid"
                                                            )
                                                            validation.valid = false
                                                        }
                                                    }
                                                    if (
                                                        element.type ===
                                                            "number" &&
                                                        (element.value.current <
                                                            element.min ||
                                                            element.value
                                                                .current
                                                                .length === 0)
                                                    ) {
                                                        //No error message to keep all control aligned
                                                        //may be have a better way ?
                                                        // validation.message = T("S42");
                                                        validation.valid = false
                                                    }

                                                    element.value.valid =
                                                        validation.valid
                                                    return validation
                                                }
                                                const filterOptions = (
                                                    options
                                                ) => {
                                                    if (options)
                                                        return options.filter(
                                                            (option) => {
                                                                return checkDependencies(
                                                                    option.depend,
                                                                    interfaceSettings
                                                                        .current
                                                                        .settings,
                                                                    connectionSettings.current
                                                                )
                                                            }
                                                        )
                                                    return options
                                                }
                                                return (
                                                    <Field
                                                        inline
                                                        id={element.id}
                                                        type={element.type}
                                                        label={T(element.label)}
                                                        labelTooltip={
                                                            element.variableName
                                                                ? T(
                                                                      "S278"
                                                                  ).replace(
                                                                      "$",
                                                                      element.variableName
                                                                  )
                                                                : null
                                                        }
                                                        append={element.append}
                                                        options={filterOptions(
                                                            element.options
                                                        )}
                                                        min={element.min}
                                                        max={element.max}
                                                        step={element.step}
                                                        value={
                                                            element.value
                                                                .current
                                                        }
                                                        setValue={(
                                                            val,
                                                            update = false
                                                        ) => {
                                                            if (!update) {
                                                                element.value.current =
                                                                    val
                                                            }
                                                            const validationObj =
                                                                generateValidation(
                                                                    element
                                                                )
                                                            setvalidation(
                                                                validationObj
                                                            )
                                                            if (
                                                                validationObj.valid &&
                                                                element.variableName
                                                            ) {
                                                                variablesList.addCommand(
                                                                    {
                                                                        name: element.variableName,
                                                                        value: element
                                                                            .value
                                                                            .current,
                                                                    }
                                                                )
                                                            }
                                                            updateRetractVariable()
                                                        }}
                                                        validation={validation}
                                                    />
                                                )
                                            }
                                        })}
                                    </div>
                                )
                            })}
                        </div>
                    </fieldset>
                )
            })}
        </PanelShell>
    )
}

const ProbePanelElement = {
    id: "ProbePanel",
    content: <ProbePanel />,
    name: "CN37",
    icon: "Underline",
    show: "showprobepanel",
    onstart: "openprobeonstart",
    settingid: "probe",
}

export { ProbePanel, ProbePanelElement, ProbeControls }
