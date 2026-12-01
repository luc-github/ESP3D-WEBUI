/*
 Terminal.js - ESP3D WebUI component file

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
import { useEffect, useRef, useState } from "preact/hooks"
import { T } from "../Translations"
import {
    Terminal,
    Send,
    CheckCircle,
    Circle,
    PauseCircle,
    ChevronLeft,
    ChevronRight,
    HelpCircle,
} from "preact-feather"
import { useUiContext, useDatasContext, useUiContextFn } from "../../contexts"
import { useTargetContext, variablesList } from "../../targets"
import { useHttpQueue } from "../../hooks"
import { espHttpURL, replaceVariables } from "../Helpers"
import { ButtonImg } from "../Controls"
import { Menu as PanelMenu, PanelShell } from "./"
import { showModal } from "../Modal"

/*
 * Local const
 *
 */
const TerminalPanel = () => {
    const { panels, uisettings, modals } = useUiContext()
    const { terminal } = useDatasContext()
    const { processData } = useTargetContext()
    const { createNewRequest } = useHttpQueue()
    if (terminal.isVerbose.current == undefined)
        terminal.isVerbose.current = uisettings.getValue("verbose")
    if (terminal.isAutoScroll.current == undefined)
        terminal.isAutoScroll.current = uisettings.getValue("autoscroll")
    const [isVerbose, setIsVerbose] = useState(terminal.isVerbose.current)
    const [isAutoScroll, setIsAutoScroll] = useState(
        terminal.isAutoScroll.current
    )
    const [isAutoScrollPaused, setIsAutoScrollPaused] = useState(false)
    let lastPos = 0
    const inputRef = useRef()
    const messagesEndRef = useRef(null)
    const terminalOutput = useRef(null)
    const id = "terminalPanel"
    const inputHistoryIndex = useRef(terminal.inputHistory.length)
    const scrollToBottom = () => {
        if (
            terminal.isAutoScroll.current &&
            !terminal.isAutoScrollPaused.current
        ) {
            terminalOutput.current.scrollTop =
                terminalOutput.current.scrollHeight
        }
    }
    const historyPrev = () => {
        if (terminal.inputHistory.length > 0 && inputHistoryIndex.current > 0) {
            inputHistoryIndex.current--
            inputRef.current.value =
                terminal.inputHistory[inputHistoryIndex.current]
            terminal.input.current = inputRef.current.value
        }
    }

    const historyNext = () => {
        if (
            terminal.inputHistory.length > 0 &&
            inputHistoryIndex.current < terminal.inputHistory.length - 1
        ) {
            inputHistoryIndex.current++
            inputRef.current.value =
                terminal.inputHistory[inputHistoryIndex.current]
            terminal.input.current = inputRef.current.value
        } else {
            inputRef.current.value = ""
            terminal.input.current = inputRef.current.value
            inputHistoryIndex.current = terminal.inputHistory.length
        }
    }
    const onKeyUp = (e) => {
        switch (e.keyCode) {
            case 13:
                onSend(e)
                break
            case 38: //prev
                historyPrev()
                break
            case 40: //next
                historyNext()
                break
            default:
            //ignore
        }
    }
    const onSend = (e) => {
        useUiContextFn.haptic()
        inputRef.current.focus()
        if (!terminal.input.current && variablesList.allowEmptyLine)
            terminal.input.current = ""
        if (
            (terminal.input.current &&
                terminal.input.current.trim().length > 0) ||
            variablesList.allowEmptyLine
        ) {
            const cmd = terminal.input.current.trim()
            if (
                cmd.length > 0 &&
                terminal.inputHistory[terminal.inputHistory.length - 1] != cmd
            ) {
                terminal.addInputHistory(cmd)
            }
            inputHistoryIndex.current = terminal.inputHistory.length
            processData(
                "echo",
                replaceVariables(variablesList.commands, cmd, true)
            )
            createNewRequest(
                espHttpURL("command", {
                    cmd: replaceVariables(variablesList.commands, cmd),
                }),
                { method: "GET" },
                {
                    onSuccess: (result) => {
                        processData("response", result)
                    },
                    onFail: (error) => {
                        console.log(error)
                        processData("error", error)
                    },
                }
            )
        }
        inputHistoryIndex.current = terminal.inputHistory.length
        terminal.input.current = ""
        inputRef.current.value = ""
    }
    const onInput = (e) => {
        terminal.input.current = e.target.value
    }
    useEffect(() => {
        scrollToBottom()
    }, [terminal.content])
    useEffect(() => {
        return () => {
            //console.log('Resetting terminal history');
            inputHistoryIndex.current = terminal.inputHistory.length - 1
        }
    }, [])

    console.log("Terminal panel")

    const toggleVerboseMode = () => {
        useUiContextFn.haptic()
        const next = !isVerbose
        terminal.isVerbose.current = next
        setIsVerbose(next)
        if (terminal.syncContentToVerboseMode)
            terminal.syncContentToVerboseMode()
    }

    const toggleAutoScroll = () => {
        useUiContextFn.haptic()
        if (!isAutoScrollPaused) {
            terminal.isAutoScroll.current = !isAutoScroll
            setIsAutoScroll(!isAutoScroll)
        }
        terminal.isAutoScrollPaused.current = false
        setIsAutoScrollPaused(false)
        scrollToBottom()
    }

    //insert a variable name at the cursor of the command line
    const insertVariable = (name) => {
        const input = inputRef.current
        if (!input) return
        const start =
            input.selectionStart != null ? input.selectionStart : input.value.length
        const end =
            input.selectionEnd != null ? input.selectionEnd : input.value.length
        input.value = input.value.slice(0, start) + name + input.value.slice(end)
        terminal.input.current = input.value
        input.focus()
        input.setSelectionRange(start + name.length, start + name.length)
    }

    //reminder of the commands variables with their current value
    const showVariables = () => {
        useUiContextFn.haptic()
        const modalId = "variablesList"
        const list = variablesList.commands || []
        const printableValue = (variable) =>
            variable.notprintable
                ? "0x" +
                  String(variable.value)
                      .charCodeAt(0)
                      .toString(16)
                      .toUpperCase()
                : String(variable.value)
        showModal({
            modals,
            title: T("S279"),
            icon: <HelpCircle />,
            id: modalId,
            button1: { text: T("S24") },
            content: (
                <Fragment>
                    <div class="text-small text-gray">{T("S280")}</div>
                    <div style="max-height:60vh;overflow-y:auto">
                        <table class="table table-striped table-hover">
                            <tbody>
                                {list.map((variable) => (
                                    <tr>
                                        <td>
                                            <a
                                                class="c-hand"
                                                onclick={() => {
                                                    modals.removeModal(
                                                        modals.getModalIndex(
                                                            modalId
                                                        )
                                                    )
                                                    insertVariable(variable.name)
                                                }}
                                            >
                                                {variable.name}
                                            </a>
                                        </td>
                                        <td
                                            class={
                                                variable.notprintable
                                                    ? "text-gray"
                                                    : null
                                            }
                                        >
                                            {printableValue(variable)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Fragment>
            ),
        })
    }

    const menu = [
        {
            label: T("S76"),
            displayToggle: () => (
                <span class="feather-icon-container">
                    {isVerbose ? (
                        <CheckCircle size="0.8rem" />
                    ) : (
                        <Circle size="0.8rem" />
                    )}
                </span>
            ),
            onClick: toggleVerboseMode,
        },
        {
            label: T("S77"),
            displayToggle: () => (
                <span class="feather-icon-container">
                    {isAutoScroll ? (
                        isAutoScrollPaused ? (
                            <PauseCircle size="0.8rem" />
                        ) : (
                            <CheckCircle size="0.8rem" />
                        )
                    ) : (
                        <Circle size="0.8rem" />
                    )}
                </span>
            ),
            onClick: toggleAutoScroll,
        },
        { divider: true },
        //no variables reminder when the target has no variables
        ...((variablesList.commands || []).length > 0
            ? [
                  {
                      label: T("S279"),
                      onClick: showVariables,
                      icon: (
                          <span class="feather-icon-container">
                              <HelpCircle size="0.8rem" />
                          </span>
                      ),
                  },
              ]
            : []),
        {
            label: T("S79"),
            onClick: (e) => {
                useUiContextFn.haptic()
                terminal.clear()
            },
            icon: <span class="btn btn-clear" aria-label="Close" />,
        },
    ]

    return (
        <PanelShell
            id={id}
            icon={<Terminal />}
            title={T("Terminal")}
            headerRight={<PanelMenu items={menu} />}
            beforeBody={
                <Fragment>
                    <div class="input-group m-1">
                        <input
                            type="text"
                            class="form-input"
                            onInput={onInput}
                            onkeyup={onKeyUp}
                            ref={inputRef}
                            value={terminal.input.current}
                            placeholder={T("S80")}
                        />
                        <ButtonImg
                            group
                            ltooltip
                            data-tooltip={T("S82")}
                            label={T("S81")}
                            icon={<Send />}
                            onClick={onSend}
                        />
                    </div>
                    <div class="show-low">
                        <ButtonImg
                            class=" m-2"
                            icon={<ChevronLeft />}
                            onClick={historyPrev}
                        />
                        <ButtonImg
                            class=" m-2"
                            icon={<ChevronRight />}
                            onClick={historyNext}
                        />
                    </div>
                </Fragment>
            }
            bodyClass="terminal m-1"
            bodyProps={{
                ref: terminalOutput,
                onScroll: (e) => {
                    if (
                        lastPos > e.target.scrollTop &&
                        terminal.isAutoScroll.current
                    ) {
                        terminal.isAutoScrollPaused.current = true
                        setIsAutoScrollPaused(true)
                    }
                    if (
                        terminal.isAutoScrollPaused.current &&
                        Math.abs(
                            e.target.scrollTop +
                                e.target.offsetHeight -
                                e.target.scrollHeight
                        ) < 5
                    ) {
                        terminal.isAutoScrollPaused.current = false
                        setIsAutoScrollPaused(false)
                    }
                    lastPos = e.target.scrollTop
                },
            }}
        >
            {terminal.content &&
                terminal.content.map((line) => {
                    let className = ""
                    switch (line.type) {
                        case "echo":
                            className = "echo"
                            break
                        case "error":
                            className = "error"
                            break
                        default:
                        //do nothing
                    }
                    if (line.isAction) {
                        return (
                            <pre class="action" title={line.actionType}>
                                {line.content}
                            </pre>
                        )
                    } else if (isVerbose || isVerbose === line.isverboseOnly) {
                        return <pre class={className}>{line.content}</pre>
                    }
                })}
            <div ref={messagesEndRef} />
        </PanelShell>
    )
}

const TerminalPanelElement = {
    id: "terminalPanel",
    content: <TerminalPanel />,
    name: "S75",
    icon: "Terminal",
    show: "showterminalpanel",
    onstart: "openterminalonstart",
    settingid: "terminal",
    hasMenu: true,
}

export { TerminalPanel, TerminalPanelElement }
