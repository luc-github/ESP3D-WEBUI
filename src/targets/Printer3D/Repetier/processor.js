/*
 processor.js - ESP3D WebUI Target file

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
import { SD } from "./SD-source"
import { CMD } from "./CMD-source"
import { TFTUSB } from "./TFT-USB-source"
import { TFTSD } from "./TFT-SD-source"
import { setUiBusy } from "../../../components/Helpers"

//only one query at once
const onGoingQuery = {
    source: "",
    command: "",
    started: false,
    content: [],
    size: 0,
    feedback: null,
    startTime: 0,
    cb: null,
}

//set parameter for starting a catch in stream
const startCatchResponse = (source, command, feedbackfn, arg, cbfn) => {
    if (onGoingQuery.source != "") {
        return false
    }
    setUiBusy(true, () => cancelCatchResponse())
    onGoingQuery.source = source
    onGoingQuery.command = command
    onGoingQuery.arg = arg
    onGoingQuery.startTime = window.performance.now()
    onGoingQuery.started = false
    onGoingQuery.ended = false
    onGoingQuery.content = []
    onGoingQuery.feedback = feedbackfn
    onGoingQuery.cb = cbfn
    onGoingQuery.size = 0
    return true
}

//stop the catch in stream
const stopCatchResponse = () => {
    onGoingQuery.source = ""
    setUiBusy(false)
}

//user canceled the catch (e.g. the firmware never answers)
const cancelCatchResponse = () => {
    if (onGoingQuery.source == "") return
    stopCatchResponse()
    if (onGoingQuery.feedback)
        onGoingQuery.feedback({
            status: "error",
            command: onGoingQuery.command,
            arg: onGoingQuery.arg,
            content: "canceled",
        })
}

//steps
const responseSteps = {
    SD: SD.responseSteps,
    CMD: CMD.responseSteps,
    TFTUSB: TFTUSB.responseSteps,
    TFTSD: TFTSD.responseSteps,
}

const processStream = (type = "stream", data = "") => {
    if (
        onGoingQuery.source != "" &&
        onGoingQuery.command != "" &&
        type == "stream"
    ) {
        const step = responseSteps[onGoingQuery.source][onGoingQuery.command]
        //time out
        if (
            window.performance.now() - onGoingQuery.startTime >
            (onGoingQuery.started ? 60000 : 30000)
        ) {
            stopCatchResponse()
            onGoingQuery.feedback({
                status: "error",
                command: onGoingQuery.command,
                arg: onGoingQuery.arg,
                content: "timeout",
            })
            return
        }

        //started trigger detected set started flag
        if (step.start(data)) {
            onGoingQuery.started = true
            onGoingQuery.startTime = window.performance.now()
        }

        //Got final trigger on catched stream
        //it catch start trigger = start trigger
        if (step.end(data) && onGoingQuery.started) {
            stopCatchResponse()
            onGoingQuery.feedback({
                status: "ok",
                command: onGoingQuery.command,
                arg: onGoingQuery.arg,
                content:
                    onGoingQuery.content.length > 0
                        ? [...onGoingQuery.content]
                        : [data],
            })
            return
        }

        //error or got end without start
        if (
            step.error(data) ||
            (step.end(data) &&
                !onGoingQuery.started &&
                !data.startsWith("wait"))
        ) {
            stopCatchResponse()
            if (onGoingQuery.feedback)
                onGoingQuery.feedback({
                    status: "error",
                    command: onGoingQuery.command,
                    arg: onGoingQuery.arg,
                    content: data,
                })
            return
        }
        //No error and no end detected so save stream data
        if (onGoingQuery.started && data.length > 0) {
            onGoingQuery.content.push(data)
            onGoingQuery.size += data.length
            //callback for data stream for update
            if (onGoingQuery.cb) onGoingQuery.cb(data, onGoingQuery.size)
        }
    }
}

const processor = {
    startCatchResponse,
    stopCatchResponse,
    cancelCatchResponse,
    handle: processStream,
}

export { processor }
