/*
Field.js - ESP3D WebUI component file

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

import { Fragment, h } from "preact"
import {
    FormGroup,
    Input,
    Select,
    Boolean,
    PickUp,
    ItemsList,
    IconSelect,
    LabelCtrl,
    Slider,
    Mask,
} from "./Fields"
import ButtonImg from "./ButtonImg"
import { T } from "../Translations"
import { eventBus } from "../../hooks/eventBus"
import { useUiContextFn } from "../../contexts"
import { Search } from "preact-feather"
import { listCountHint } from "../Helpers"

const buttonIcons = { Search }

const Field = (props) => {
    const { type, id, help } = props
    switch (type) {
        case "button": {
            const Icon = props.icon ? buttonIcons[props.icon] : null
            return (
                <FormGroup {...props}>
                    <ButtonImg
                        m2
                        label={props.text ? T(props.text) : null}
                        icon={Icon ? h(Icon, null) : null}
                        iconRight={!!props.text && !!Icon}
                        onClick={() => {
                            useUiContextFn.haptic()
                            if (props.action) eventBus.emit("settingsAction", { action: props.action })
                        }}
                    />
                </FormGroup>
            )
        }
        case "mask":
        case "xmask":
            return (
                <div>
                    <Mask {...props} />
                    <FormGroup {...props}></FormGroup>
                </div>
            )
        case "label":
            return (
                <FormGroup {...props}>
                    <LabelCtrl {...props} />
                </FormGroup>
            )
        case "list":
            return (
                <Fragment>
                    <ItemsList {...props} />
                    <FormGroup {...props} />
                </Fragment>
            )
        case "pickup":
            return (
                <FormGroup {...props}>
                    <PickUp {...props} />
                </FormGroup>
            )
        case "icon":
            return (
                <FormGroup {...props}>
                    <IconSelect {...props} />
                </FormGroup>
            )
        case "select":
            return (
                <FormGroup {...props}>
                    <Select {...props} />
                </FormGroup>
            )
        case "slider":
            return (
                <FormGroup {...props}>
                    <Slider {...props} />
                </FormGroup>
            )
        case "boolean":
            return (
                <FormGroup {...props}>
                    <Boolean {...props} />
                </FormGroup>
            )
        default: {
            //input - a list of values gets its expected entries count in the tooltip
            let inputProps = props
            if (props.separator) {
                const hint = listCountHint(props)
                const base = T(help || "S97")
                inputProps = {
                    ...props,
                    help: hint ? base + " (" + hint + ")" : base,
                }
            }
            return (
                <FormGroup {...inputProps}>
                    <Input {...inputProps} />
                </FormGroup>
            )
        }
    }
}
export { Field }
