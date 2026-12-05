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
import { h } from "preact"
import { iconsTarget } from "./icons"
import { files } from "./files"
import { processor } from "./processor"
import { gcode_parser_modes } from "./gcode_parser_modes"
import { defaultPanelsList } from "./panels"
import { MachineSettings, machineSettings } from "./MachineSettings"
import {
    InformationsControls,
    QuickButtonsBar,
    BackgroundContainer,
} from "./Controls"
import {
    TargetContextProvider,
    useTargetContext,
    useTargetContextFn,
} from "./TargetContext"
import realCommandsTable from "./realCommandsTable"
import variablesTable from "./variablesTable"
import { AppLogo as WebUILogo } from "../../../components/Images/logo"
import { AppLogo } from "./logo"
import { addObjectItem, removeObjectItem } from "../../../components/Helpers"

const Target = "grblHAL"
const targetCategory = "CNC"
const webUIbuild = "GH5"
const Name = "grblHAL"
const fwUrl = [
    "https://github.com/grblHAL",
    "https://github.com/luc-github/ESP3D-TFT",
]

const restartdelay = 30
const variablesList = {
    commands: [...realCommandsTable, ...variablesTable],
    addCommand: (variable) =>
        addObjectItem(variablesList.commands, "name", variable),
    removeCommand: (name) =>
        removeObjectItem(variablesList.commands, "name", name),
    modes: [...gcode_parser_modes],
    hideFeatures: false,
    allowEmptyLine: true,
}
const eventsList = {
    evts: {},
    //keep the function itself (not a copy: a JSON copy drops it), once
    on: (event, fn) => {
        if (!eventsList.evts[event]) eventsList.evts[event] = []
        if (!eventsList.evts[event].includes(fn))
            eventsList.evts[event].push(fn)
    },
    off: (event, fn) => {
        if (eventsList.evts[event])
            eventsList.evts[event] = eventsList.evts[event].filter(
                (f) => f !== fn
            )
    },
    emit: (event, data) => {
        if (eventsList.evts[event])
            eventsList.evts[event].forEach((fn) => {
                if (typeof fn === "function") fn(data)
            })
    },
}

export {
    MachineSettings,
    machineSettings,
    Target,
    targetCategory,
    fwUrl,
    Name,
    files,
    iconsTarget,
    processor,
    restartdelay,
    defaultPanelsList,
    TargetContextProvider,
    useTargetContext,
    useTargetContextFn,
    webUIbuild,
    InformationsControls,
    variablesList,
    eventsList,
    AppLogo,
    WebUILogo,
    QuickButtonsBar,
    BackgroundContainer,
}
