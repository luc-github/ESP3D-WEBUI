/*
 index.js - ESP3D WebUI helpers file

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
import { h } from "preact"
import { espHttpURL, getCookie, isLimitedEnvironment } from "./http"
import { getBrowserTime, getBrowserTimeZone } from "./time"
import {
    createComponent,
    disableNode,
    disableUI,
    setUiBusy,
    generateUID,
    getColClasses,
    generateDependIds,
    connectionDepend,
    checkDependencies,
} from "./components"
import {
    beautifyJSONString,
    capitalize,
    hslToHex,
    formatFileSizeToString,
    formatStatus,
    compareStrings,
    replaceVariables,
    isFloat,
} from "./strings"
import {
    limitArr,
    mergeJSON,
    removeEntriesByIDs,
    splitArrayByLines,
    addObjectItem,
    removeObjectItem,
    BitsArray,
} from "./arrays"
import { dispatchToExtensions, isFullscreenActive, isFullscreenSupported, getFullscreenElement } from "./html"
import { sortedFilesList, filterResultFiles } from "./filters"
import { useStoredState } from "./storedState"
import { parseEmbeddedManifest, isExtensionCompatible, isThemeCompatible } from "./extensions"
import { decompressGzipToText } from "./gzip"
import { clone, reindexList, scanFlag, settingsStatus } from "./settings/model"
import { buildFontFaceCSS } from "./settings/fonts"
import { syncPanelsOrder, applyPanelsOrder } from "./settings/panelsOrder"
import { VERBOSE_TYPE_OPTIONS, fieldMeta } from "./settings/listKinds"
import { machineSettingValidation } from "./settings/machineValidation"
import { isValidListValue, listCountHint } from "./settings/listValue"

export {
    clone,
    reindexList,
    scanFlag,
    settingsStatus,
    buildFontFaceCSS,
    syncPanelsOrder,
    applyPanelsOrder,
    VERBOSE_TYPE_OPTIONS,
    fieldMeta,
    machineSettingValidation,
    isValidListValue,
    listCountHint,
    beautifyJSONString,
    capitalize,
    replaceVariables,
    compareStrings,
    createComponent,
    disableNode,
    disableUI,
    setUiBusy,
    dispatchToExtensions,
    isFullscreenActive,
    isFullscreenSupported,
    getFullscreenElement,
    espHttpURL,
    filterResultFiles,
    formatStatus,
    generateUID,
    getBrowserTime,
    getBrowserTimeZone,
    getColClasses,
    generateDependIds,
    connectionDepend,
    checkDependencies,
    getCookie,
    hslToHex,
    isLimitedEnvironment,
    limitArr,
    mergeJSON,
    formatFileSizeToString,
    removeEntriesByIDs,
    sortedFilesList,
    splitArrayByLines,
    addObjectItem,
    removeObjectItem,
    isFloat,
    BitsArray,
    useStoredState,
    parseEmbeddedManifest,
    isExtensionCompatible,
    isThemeCompatible,
    decompressGzipToText,
}
