"use strict";
// src/base.ts
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CRJSON = exports.stringifyCRJSON = exports.stringifyCRJSONBoolean = exports.stringifyCRJSONNumber = exports.stringifyCRJSONText = exports.stringifyCRJSONMappedArray = exports.stringifyCRJSONObject = exports.stringifyCRJSONArray = exports.stringifyCRJSONArray__replacer = exports.stringifyCRJSONArray__ = exports.stringifyCRJSONKey = void 0;
/**
 * @bepalo/rjson
 * A compact, URL-friendly serialization format that is smaller than JSON while remaining human-readable and fast to parse.
 *
 * @author Natnael Eshetu
 *
 */
const types_ts_1 = require("./types.js");
const common_ts_1 = require("./common.js");
__exportStar(require("./types.js"), exports);
/**
 * Serializes a string into an RJSON key format. Adds quotes if needed.
 *
 * @param key - The string to serialize.
 * @returns RJSON string representing the key.
 *
 * @example
 * stringifyCRJSONKey("name");
 * // -> "name"
 *
 * @example
 * stringifyCRJSONKey("user.id");
 * // -> "user.id"
 *
 * @example
 * stringifyCRJSONKey("4user.name");
 * // -> "'4user.name'"
 */
const stringifyCRJSONKey = (key, options) => {
    const { colors: c } = options;
    if (key.length === 0) {
        return "";
    }
    {
        const charCode = key.charCodeAt(0);
        if (!(0, common_ts_1.isIdentifier0)(charCode)) {
            const escapedKey = (0, common_ts_1.escapeDoubleQuotes)(key);
            options._keyLength = escapedKey.length;
            return `${c.quote}"${types_ts_1.Colors.Reset}${c.text_key}${escapedKey}${types_ts_1.Colors.Reset}${c.quote}"${types_ts_1.Colors.Reset}`;
        }
    }
    for (let i = 1; i < key.length; i++) {
        const charCode = key.charCodeAt(i);
        if (!(0, common_ts_1.isIdentifier1)(charCode) && charCode !== common_ts_1.CCDot) {
            const escapedKey = (0, common_ts_1.escapeDoubleQuotes)(key);
            options._keyLength = escapedKey.length;
            return `${c.quote}"${types_ts_1.Colors.Reset}${c.text_key}${escapedKey}${types_ts_1.Colors.Reset}${c.quote}"${types_ts_1.Colors.Reset}`;
        }
    }
    options._keyLength = key.length;
    return `${c.key}${key}${types_ts_1.Colors.Reset}`;
};
exports.stringifyCRJSONKey = stringifyCRJSONKey;
const stringifyCRJSONArray_ = (data, options) => {
    const { colors: c } = options;
    if (data.length === 0)
        return `${c.array_open}_(${types_ts_1.Colors.Reset}${c.array_close})_${types_ts_1.Colors.Reset}`;
    const e0 = data[0];
    const v0 = e0 === undefined ? "" : stringifyCRJSON_(e0, options);
    let s = `${c.array_open}_(${types_ts_1.Colors.Reset}${v0}`;
    const lastElement = data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
    for (let i = 1; i < data.length; i++) {
        const e = data[i];
        const v = e === undefined ? "" : stringifyCRJSON_(e, options);
        s = `${s}${c.array_value_separator},${types_ts_1.Colors.Reset}${v}`;
    }
    s = `${s}${lastElement}${c.array_close})_${types_ts_1.Colors.Reset}`;
    return s;
};
const stringifyCRJSONArray__ = (data, indent, prevIndent, options) => {
    const { colors: c } = options;
    if (data.length === 0)
        return `${c.array_open}_(${types_ts_1.Colors.Reset}${c.array_close})_${types_ts_1.Colors.Reset}`;
    const noIndent = data.length <= common_ts_1.MAX_NO_INDENT_LENGTH &&
        data.findIndex((e) => typeof e === "object") < 0;
    const ind = prevIndent + indent;
    const nlInd = noIndent ? " " : "\n" + ind;
    const e0 = data[0];
    const v0 = e0 === undefined ? "" : stringifyCRJSON__(e0, indent, ind, options);
    let s = `${c.array_open}_(${types_ts_1.Colors.Reset}${nlInd}${v0}`;
    const lastElement = data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
    for (let i = 1; i < data.length; i++) {
        const e = data[i];
        const v = e === undefined ? "" : stringifyCRJSON__(e, indent, ind, options);
        s = `${s}${c.array_value_separator},${types_ts_1.Colors.Reset}${nlInd}${v}`;
    }
    s = `${s}${lastElement}${noIndent ? " " : "\n" + prevIndent}${c.array_close})_${types_ts_1.Colors.Reset}`;
    return s;
};
exports.stringifyCRJSONArray__ = stringifyCRJSONArray__;
const stringifyCRJSONArray_replacer = (data, replacer, options) => {
    const { colors: c } = options;
    if (data.length === 0)
        return `${c.array_open}_(${types_ts_1.Colors.Reset}${c.array_close})_${types_ts_1.Colors.Reset}`;
    const e0 = data[0];
    const v0 = e0 === undefined ? "" : (0, exports.stringifyCRJSON)(e0, replacer, undefined, options);
    let s = `${c.array_open}_(${types_ts_1.Colors.Reset}${v0}`;
    const lastElement = data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
    for (let i = 1; i < data.length; i++) {
        const e = data[i];
        const v = e === undefined ? "" : (0, exports.stringifyCRJSON)(e, replacer, undefined, options);
        s = `${s}${c.array_value_separator},${types_ts_1.Colors.Reset}${v}`;
    }
    s = `${s}${lastElement}${c.array_close})_${types_ts_1.Colors.Reset}`;
    return s;
};
const stringifyCRJSONArray__replacer = (data, replacer, indent, prevIndent, options) => {
    const { colors: c } = options;
    if (data.length === 0)
        return `${c.array_open}_(${types_ts_1.Colors.Reset}${c.array_close})_${types_ts_1.Colors.Reset}`;
    const noIndent = data.length <= common_ts_1.MAX_NO_INDENT_LENGTH &&
        data.findIndex((e) => typeof e === "object") < 0;
    const ind = prevIndent + indent;
    const nlInd = noIndent ? " " : "\n" + ind;
    const e0 = data[0];
    const v0 = e0 === undefined
        ? ""
        : stringifyCRJSON__replacer(e0, replacer, indent, ind, options);
    let s = `${c.array_open}_(${types_ts_1.Colors.Reset}${nlInd}${v0}`;
    const lastElement = data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
    for (let i = 1; i < data.length; i++) {
        const e = data[i];
        const v = e === undefined
            ? ""
            : stringifyCRJSON__replacer(e, replacer, indent, ind, options);
        s = `${s}${c.array_value_separator},${types_ts_1.Colors.Reset}${nlInd}${v}`;
    }
    s = `${s}${lastElement}${noIndent ? " " : "\n" + prevIndent}${c.array_close})_${types_ts_1.Colors.Reset}`;
    return s;
};
exports.stringifyCRJSONArray__replacer = stringifyCRJSONArray__replacer;
/**
 * Serializes a JavaScript array into RJSON array format `_( ... )_`.
 *
 * @param data - The array to serialize.
 * @param replacer - A replacer function for each property of objects in the top array
 * @param indent - Indent string for formatting. Something like "  " or "\t"
 * @returns RJSON string representing the array.
 *
 * @example
 * stringifyCRJSONArray([1, "hello", true]);
 * // -> "_(1,'hello',T)_"
 * @example
 * stringifyCRJSONArray([1, "hello", true], "  ");
 * // -> `_(
 * //   1,
 * //   'hello',
 * //   T
 * // )_`
 */
const stringifyCRJSONArray = (data, replacer, indent, options) => {
    const options_ = {
        ...common_ts_1.DEFAULT_STRINGIFY_OPTIONS,
        ...options,
    };
    switch ((Number(replacer != null) << 1) | Number(indent != null)) {
        case 0x00:
            return stringifyCRJSONArray_(data, options_);
        case 0x01:
            return (0, exports.stringifyCRJSONArray__)(data, indent, "", options_);
        case 0x10:
            return stringifyCRJSONArray_replacer(data, replacer, options_);
        case 0x11:
        default:
            return (0, exports.stringifyCRJSONArray__replacer)(data, replacer, indent, "", options_);
    }
};
exports.stringifyCRJSONArray = stringifyCRJSONArray;
/**
 * Serializes a plain JavaScript object into RJSON object format `( ... )`.
 *
 * @param data - The object to serialize.
 * @param replacer - A replacer function for each property of the object
 * @returns RJSON string representing the object.
 *
 * @example
 * stringifyCRJSONObject({ a: 1, b: "test" });
 * // -> "(a:1,b:'test')"
 */
const stringifyCRJSONObject = (data, replacer, indent, options) => {
    const options_ = {
        ...common_ts_1.DEFAULT_STRINGIFY_OPTIONS,
        ...options,
    };
    switch ((Number(replacer != null) << 1) | Number(indent != null)) {
        case 0x00:
            return stringifyCRJSONObject_(data, options_);
        case 0x01:
            return stringifyCRJSONObject__(data, indent, "", options_);
        case 0x10:
            return stringifyCRJSONObject_replacer(data, replacer, options_);
        case 0x11:
        default:
            return stringifyCRJSONObject__replacer(data, replacer, indent, "", options_);
    }
};
exports.stringifyCRJSONObject = stringifyCRJSONObject;
const stringifyCRJSONObject_ = (data, options) => {
    const { colors: c } = options;
    const keys = Object.keys(data);
    if (keys.length === 0)
        return `${c.object_open}(${types_ts_1.Colors.Reset}${c.object_close})${types_ts_1.Colors.Reset}`;
    const k0 = keys[0];
    const v0 = data[k0];
    let s = `${c.object_open}(${types_ts_1.Colors.Reset}${(0, exports.stringifyCRJSONKey)(k0, options)}:${stringifyCRJSON_(v0, options)}`;
    for (let i = 1; i < keys.length; i++) {
        const k = keys[i];
        const v = data[k];
        s = `${s}${c.object_entry_separator},${types_ts_1.Colors.Reset}${(0, exports.stringifyCRJSONKey)(k, options)}${c.object_key_value_separator}:${types_ts_1.Colors.Reset}${stringifyCRJSON_(v, options)}`;
    }
    s = `${s}${c.object_close})${types_ts_1.Colors.Reset}`;
    return s;
};
const stringifyCRJSONObject_replacer = (data, replacer, options) => {
    const { colors: c } = options;
    const keys = Object.keys(data);
    if (keys.length === 0)
        return `${c.object_open}(${types_ts_1.Colors.Reset}${c.object_close})${types_ts_1.Colors.Reset}`;
    const getValue = typeof replacer === "function"
        ? (key) => replacer(key, data[key])
        : Array.isArray(replacer)
            ? (key) => (replacer.includes(key) ? data[key] : types_ts_1.Skip)
            : (key) => data[key];
    let s = `${c.object_open}(${types_ts_1.Colors.Reset}`;
    let sep = "";
    for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const v = getValue(k);
        if (v === types_ts_1.Skip) {
            continue;
        }
        s = `${s}${c.object_entry_separator}${sep}${types_ts_1.Colors.Reset}${(0, exports.stringifyCRJSONKey)(k, options)}${c.object_key_value_separator}:${types_ts_1.Colors.Reset}${stringifyCRJSON_(v, options)}`;
        if (sep.length === 0) {
            sep = ",";
        }
    }
    s = `${s}${c.object_close})${types_ts_1.Colors.Reset}`;
    return s;
};
const stringifyCRJSONObject__ = (data, indent, prevIndent, options) => {
    const { maxLineLength, colors: c } = options;
    const keys = Object.keys(data);
    if (keys.length === 0) {
        options._valueLength = 2;
        return `${c.object_open}(${types_ts_1.Colors.Reset}${c.object_close})${types_ts_1.Colors.Reset}`;
    }
    const _keyPreLength = options._keyPreLength ?? prevIndent.length + indent.length;
    let totalLength = 2;
    const stringifiedKeys = {};
    const stringifiedValues = {};
    let containsObject = false;
    for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        const value = data[key];
        const sk = (0, exports.stringifyCRJSONKey)(key, options);
        totalLength += options._keyLength + (key.length > 1 ? 4 : 3);
        stringifiedKeys[key] = sk;
        switch (typeof value) {
            case "object": {
                options._keyPreLength =
                    _keyPreLength +
                        options._keyLength +
                        (key.length > 1 ? 2 : 1);
                const sv = stringifyCRJSON_(value, options);
                stringifiedValues[key] = sv;
                containsObject = true;
                totalLength += options._valueLength ?? 0;
                continue;
            }
            case "string":
            case "number":
            case "boolean":
            case "undefined":
            default: {
                const sv = stringifyCRJSON_(value, options);
                stringifiedValues[key] = sv;
                totalLength += options._valueLength ?? 0;
            }
        }
    }
    const lineLength = totalLength + _keyPreLength;
    const noIndent = !containsObject && lineLength <= maxLineLength;
    const ind = prevIndent + indent;
    const nlInd = noIndent ? " " : "\n" + ind;
    const k0 = keys[0];
    const v0 = noIndent
        ? stringifiedValues[k0]
        : stringifyCRJSON__(data[k0], indent, ind, options);
    let s = `${c.object_open}(${types_ts_1.Colors.Reset}${nlInd}${stringifiedKeys[k0]}${c.object_key_value_separator}:${types_ts_1.Colors.Reset} ${v0}`;
    for (let i = 1; i < keys.length; i++) {
        const k = keys[i];
        const v = noIndent
            ? stringifiedValues[k]
            : stringifyCRJSON__(data[k], indent, ind, options);
        s = `${s}${c.object_entry_separator},${types_ts_1.Colors.Reset}${nlInd}${stringifiedKeys[k]}${c.object_key_value_separator}:${types_ts_1.Colors.Reset} ${v}`;
    }
    s = `${s}${noIndent ? " " : "\n" + prevIndent}${c.object_close})${types_ts_1.Colors.Reset}`;
    options._valueLength = totalLength;
    options._keyPreLength = undefined;
    return s;
};
const stringifyCRJSONObject__replacer = (data, replacer, indent, prevIndent, options) => {
    const { maxLineLength, colors: c } = options;
    const keys = Object.keys(data);
    if (keys.length === 0) {
        options._valueLength = 2;
        return `${c.object_open}(${types_ts_1.Colors.Reset}${c.object_close})${types_ts_1.Colors.Reset}`;
    }
    const _keyPreLength = options._keyPreLength ?? prevIndent.length + indent.length;
    let totalLength = 2;
    const getValue = typeof replacer === "function"
        ? (key) => replacer(key, data[key])
        : Array.isArray(replacer)
            ? (key) => (replacer.includes(key) ? data[key] : types_ts_1.Skip)
            : (key) => data[key];
    const stringifiedKeys = {};
    const stringifiedValues = {};
    let containsObject = false;
    for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        const value = data[key];
        const sk = (0, exports.stringifyCRJSONKey)(key, options);
        totalLength += options._keyLength + (key.length > 1 ? 4 : 3);
        stringifiedKeys[key] = sk;
        switch (typeof value) {
            case "object": {
                options._keyPreLength =
                    _keyPreLength +
                        options._keyLength +
                        (key.length > 1 ? 2 : 1);
                const sv = stringifyCRJSON_(value, options);
                stringifiedValues[key] = sv;
                containsObject = true;
                totalLength += options._valueLength ?? 0;
                continue;
            }
            case "string":
            case "number":
            case "boolean":
            case "undefined":
            default: {
                const sv = stringifyCRJSON_(value, options);
                stringifiedValues[key] = sv;
                totalLength += options._valueLength ?? 0;
            }
        }
    }
    const lineLength = totalLength + _keyPreLength;
    const noIndent = !containsObject && lineLength <= maxLineLength;
    const ind = prevIndent + indent;
    const nlInd = noIndent ? " " : "\n" + ind;
    const k0 = keys[0];
    let s = `${c.object_open}(${types_ts_1.Colors.Reset}${nlInd}${stringifiedKeys[k0]}${c.object_key_value_separator}:${types_ts_1.Colors.Reset} ${stringifiedValues[k0]}`;
    for (let i = 1; i < keys.length; i++) {
        const k = keys[i];
        const v = noIndent
            ? stringifiedValues[k]
            : stringifyCRJSON__(getValue(k), indent, ind, options);
        s = `${s}${c.object_entry_separator},${types_ts_1.Colors.Reset}${nlInd}${stringifiedKeys[k]}${c.object_key_value_separator}:${types_ts_1.Colors.Reset} ${v}`;
    }
    s = `${s}${noIndent ? " " : "\n" + prevIndent}${c.object_close})${types_ts_1.Colors.Reset}`;
    options._valueLength = totalLength;
    options._keyPreLength = undefined;
    return s;
};
/**
 * Serializes a mapped array – a dictionary where every key maps to the same value.
 * Output format: `~value(key1,key2,...)~`
 *
 * @param value - The value that each key maps to.
 * @param data - Array of keys (will be stringified using `stringifyCRJSONKey`).
 * @returns RJSON string for the mapped array.
 *
 * @example
 * stringifyCRJSONMappedArray(true, ["x", "y", "z"]);
 * // -> "~T(x,y,z)~"
 *
 * @example
 * stringifyCRJSONMappedArray({ a: true, b: 1 }, ["read", "write", "delete"]);
 * // -> "~\(a:T,b:1)(read,write,delete)~"
 *
 * @example
 * stringifyCRJSONMappedArray(['admin','moderator'], ["read", "write", "delete"]);
 * // -> "~_('admin','moderator')_(read,write,delete)~"
 *
 */
const stringifyCRJSONMappedArray = (value, data, options) => {
    const options_ = {
        ...common_ts_1.DEFAULT_STRINGIFY_OPTIONS,
        ...options,
    };
    const { colors: c } = options_;
    const escape = typeof value === "object" && !Array.isArray(value) ? "\\" : "";
    if (data.length === 0) {
        return `${c.mapped_open}~${types_ts_1.Colors.Reset}${c.escape}${escape}${types_ts_1.Colors.Reset}${(0, exports.stringifyCRJSON)(value, undefined, undefined, options_)}${c.mapped_open}(${c.mapped_close})~${types_ts_1.Colors.Reset}`;
    }
    let s = `${c.mapped_open}~${types_ts_1.Colors.Reset}${escape}${(0, exports.stringifyCRJSON)(value, undefined, undefined, options_)}${c.mapped_open}(${types_ts_1.Colors.Reset}${(0, exports.stringifyCRJSONKey)(String(data[0]), options_)}`;
    for (let i = 1; i < data.length; i++) {
        s += `${c.array_value_separator},${types_ts_1.Colors.Reset}${(0, exports.stringifyCRJSONKey)(String(data[i]), options_)}${types_ts_1.Colors.Reset}`;
    }
    s = `${s}${c.mapped_close})~${types_ts_1.Colors.Reset}`;
    return s;
    // return `~${escape}${stringifyCRJSON(value)}(${data.map((d) => stringifyCRJSONKey(String(d))).join(",")})~`;
};
exports.stringifyCRJSONMappedArray = stringifyCRJSONMappedArray;
/**
 * Serializes a string into an RJSON string literal.
 * Chooses the most efficient quote character (single, double, or backtick)
 * and escapes if necessary.
 *
 * @param data - The string to serialize.
 * @returns RJSON string literal.
 *
 * @example
 * stringifyCRJSONText("It's fine");  // -> '"It's fine"'
 */
const stringifyCRJSONText = (data, options) => {
    const c = options?.colors ?? common_ts_1.DEFAULT_STRINGIFY_OPTIONS.colors;
    if (!data) {
        return `${c.quote}""${types_ts_1.Colors.Reset}`;
    }
    const escaped = (0, common_ts_1.escapeDoubleQuotes)(data);
    return `${c.quote}"${types_ts_1.Colors.Reset}${c.text}${escaped}${types_ts_1.Colors.Reset}${c.quote}"${types_ts_1.Colors.Reset}`;
};
exports.stringifyCRJSONText = stringifyCRJSONText;
const stringifyCRJSONText_ = (data, options) => {
    const { colors: c } = options;
    if (!data) {
        options._valueLength = 2;
        return `${c.quote}""${types_ts_1.Colors.Reset}`;
    }
    const escaped = (0, common_ts_1.escapeDoubleQuotes)(data);
    options._valueLength = escaped.length + 2;
    return `${c.quote}"${types_ts_1.Colors.Reset}${c.text}${escaped}${types_ts_1.Colors.Reset}${c.quote}"${types_ts_1.Colors.Reset}`;
};
/**
 * Serializes a number into RJSON format.
 * Uses decimal notation when shorter, otherwise exponential notation.
 * Non‑finite numbers (Infinity, NaN) become `"N"`.
 * Zero sign is preserved for -0
 *
 * @param data - The number to serialize.
 * @returns RJSON numeric representation.
 *
 * @example
 * stringifyCRJSONNumber(123.456); // -> "123.456"
 * stringifyCRJSONNumber(1e20);    // -> "1e+20" (if exponential is shorter)
 * stringifyCRJSONNumber(NaN);     // -> "N"
 * stringifyCRJSONNumber(-0);     // -> "-0"
 */
const stringifyCRJSONNumber = (data, options) => {
    const c = options?.colors ?? common_ts_1.DEFAULT_STRINGIFY_OPTIONS.colors;
    let result;
    if (Number.isFinite(data)) {
        if (data === 0) {
            result = Object.is(data, -0) ? "-0" : "0";
        }
        else {
            result = data.toString();
        }
    }
    else if (isNaN(data)) {
        result = String.fromCharCode(common_ts_1.CCNaN);
    }
    else {
        // Infinity or -Infinity
        if (data < 0) {
            result = "-" + String.fromCharCode(common_ts_1.CCInf);
        }
        else {
            result = String.fromCharCode(common_ts_1.CCInf);
        }
    }
    return `${c.number}${result}${types_ts_1.Colors.Reset}`;
};
exports.stringifyCRJSONNumber = stringifyCRJSONNumber;
const stringifyCRJSONNumber_ = (data, options) => {
    const { colors: c } = options;
    let result;
    if (Number.isFinite(data)) {
        if (data === 0) {
            result = Object.is(data, -0) ? "-0" : "0";
        }
        else {
            result = data.toString();
        }
    }
    else if (isNaN(data)) {
        result = String.fromCharCode(common_ts_1.CCNaN);
    }
    else {
        // Infinity or -Infinity
        if (data < 0) {
            result = "-" + String.fromCharCode(common_ts_1.CCInf);
        }
        else {
            result = String.fromCharCode(common_ts_1.CCInf);
        }
    }
    options._valueLength = result.length;
    return `${c.number}${result}${types_ts_1.Colors.Reset}`;
};
/**
 * Serializes a boolean value into RJSON.
 *
 * @param data - The boolean to serialize.
 * @returns `"T"` for `true`, `"F"` for `false`.
 *
 * @example
 * stringifyCRJSONBoolean(true);  // -> "T"
 */
const stringifyCRJSONBoolean = (data, options) => {
    const c = options?.colors ?? common_ts_1.DEFAULT_STRINGIFY_OPTIONS.colors;
    return `${c.boolean}${data ? "T" : "F"}${types_ts_1.Colors.Reset}`;
};
exports.stringifyCRJSONBoolean = stringifyCRJSONBoolean;
const stringifyCRJSONBoolean_ = (data, options) => {
    const { colors: c } = options;
    options._valueLength = 1;
    return `${c.boolean}${data ? "T" : "F"}${types_ts_1.Colors.Reset}`;
};
/**
 * Main serialization function for any JavaScript value to RJSON.
 * Dispatches to the appropriate type‑specific serializer.
 *
 * Mappings:
 *
 *   Object: (key:value,...)
 *   Array: _(a,b,c,...)_
 *   Text: "hello" | "your's" | "they said \\\"hi\\\""
 *   Number: 0 | -123 | 3.1415 | 2.8e+100
 *   Boolean: T | F
 *   Undefined: U
 *   Null: N
 *   NaN: X
 *   Infinity: I
 *  -Infinity: -I
 *
 * @param data - The value to serialize (optional; `undefined` becomes `"U"`).
 * @param replacer - A replacer function for each property of the object
 * @param indent - Indent string for formatting. Something like "  " or "\t" or 2
 * @returns RJSON string representation.
 *
 * @example
 * stringifyCRJSON({ answer: 123, flag: true });
 * // -> "(answer:123,flag:T)"
 *
 * @example
 * stringifyCRJSON(undefined);   // -> "U"
 * stringifyCRJSON(null);        // -> ""
 */
const stringifyCRJSON = (data, replacer, indent, options) => {
    const options_ = {
        ...common_ts_1.DEFAULT_STRINGIFY_OPTIONS,
        ...options,
    };
    const { colors: c } = options_;
    if (data === undefined) {
        return `${c.undefined}U${types_ts_1.Colors.Reset}`;
    }
    else if (data === null) {
        return `${c.null}N${types_ts_1.Colors.Reset}`;
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? (0, exports.stringifyCRJSONArray)(data, replacer, typeof indent === "number" ? " ".repeat(indent) : indent, options_)
                : typeof data.toJSON === "function"
                    ? (0, exports.stringifyCRJSON)(data.toJSON(), replacer, indent, options)
                    : (0, exports.stringifyCRJSONObject)(data, replacer, typeof indent === "number" ? " ".repeat(indent) : indent, options_);
        case "string":
            return stringifyCRJSONText_(data, options_);
        case "number":
            return stringifyCRJSONNumber_(data, options_);
        case "boolean":
            return stringifyCRJSONBoolean_(data, options_);
        default:
            return stringifyCRJSONText_(String(data), options_);
    }
};
exports.stringifyCRJSON = stringifyCRJSON;
const stringifyCRJSON_ = (data, options) => {
    const { colors: c } = options;
    if (data === undefined) {
        return `${c.undefined}U${types_ts_1.Colors.Reset}`;
    }
    else if (data === null) {
        return `${c.null}N${types_ts_1.Colors.Reset}`;
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? stringifyCRJSONArray_(data, options)
                : typeof data.toJSON === "function"
                    ? stringifyCRJSON_(data.toJSON(), options)
                    : stringifyCRJSONObject_(data, options);
        case "string":
            return stringifyCRJSONText_(data, options);
        case "number":
            return stringifyCRJSONNumber_(data, options);
        case "boolean":
            return stringifyCRJSONBoolean_(data, options);
        default:
            return stringifyCRJSONText_(String(data), options);
    }
};
const stringifyCRJSON__ = (data, indent, prevIndent, options) => {
    const { colors: c } = options;
    if (data === undefined) {
        return `${c.undefined}U${types_ts_1.Colors.Reset}`;
    }
    else if (data === null) {
        return `${c.null}N${types_ts_1.Colors.Reset}`;
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? (0, exports.stringifyCRJSONArray__)(data, indent, prevIndent, options)
                : typeof data.toJSON === "function"
                    ? stringifyCRJSON__(data.toJSON(), indent, prevIndent, options)
                    : stringifyCRJSONObject__(data, indent, prevIndent, options);
        case "string":
            return stringifyCRJSONText_(data, options);
        case "number":
            return stringifyCRJSONNumber_(data, options);
        case "boolean":
            return stringifyCRJSONBoolean_(data, options);
        default:
            return stringifyCRJSONText_(String(data), options);
    }
};
const stringifyCRJSON__replacer = (data, replacer, indent, prevIndent, options) => {
    const { colors: c } = options;
    if (data === undefined) {
        return `${c.undefined}U${types_ts_1.Colors.Reset}`;
    }
    else if (data === null) {
        return `${c.null}N${types_ts_1.Colors.Reset}`;
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? (0, exports.stringifyCRJSONArray__replacer)(data, replacer, indent, prevIndent, options)
                : typeof data.toJSON === "function"
                    ? stringifyCRJSON__replacer(data.toJSON(), replacer, indent, prevIndent, options)
                    : stringifyCRJSONObject__replacer(data, replacer, indent, prevIndent, options);
        case "string":
            return stringifyCRJSONText_(data, options);
        case "number":
            return stringifyCRJSONNumber_(data, options);
        case "boolean":
            return stringifyCRJSONBoolean_(data, options);
        default:
            return stringifyCRJSONText_(String(data), options);
    }
};
/**
 * Namespace containing all Colored RJSON parsing and serialization functions.
 */
exports.CRJSON = {
    Skip: types_ts_1.Skip,
    stringify: exports.stringifyCRJSON,
    stringifyKey: exports.stringifyCRJSONKey,
    stringifyObject: exports.stringifyCRJSONObject,
    stringifyMappedArray: exports.stringifyCRJSONMappedArray,
    stringifyArray: exports.stringifyCRJSONArray,
    stringifyText: exports.stringifyCRJSONText,
    stringifyNumber: exports.stringifyCRJSONNumber,
    stringifyBoolean: exports.stringifyCRJSONBoolean,
};
//# sourceMappingURL=colored.js.map