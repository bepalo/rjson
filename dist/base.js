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
exports.RJSONParseError = exports.RJSON = exports.stringifyRJSON = exports.stringifyRJSONBoolean = exports.stringifyRJSONNumber = exports.stringifyRJSONText = exports.stringifyRJSONMappedArray = exports.stringifyRJSONObject = exports.stringifyRJSONArray = exports.stringifyRJSONArray__replacer = exports.stringifyRJSONArray__ = exports.stringifyRJSONKey = exports.parseRJSONSearch = exports.parseRJSON = void 0;
exports.rjson = rjson;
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
const defaultKeyOptions = Object.freeze({
    noEmpty: false,
    noText: false,
    noDots: false,
});
/**
 * Skip whitespaces and comments
 */
const skipWhiteSpaceAndComments = (source, state) => {
    away: for (; state.i < state.end; state.i++) {
        const charCode = source.charCodeAt(state.i);
        switch (charCode) {
            case common_ts_1.CCNewLine:
            case common_ts_1.CCCarrRet:
            case common_ts_1.CCSpace:
            case common_ts_1.CCTab:
                continue away;
            case common_ts_1.CCFSlash: {
                if (source.charCodeAt(state.i + 1) === common_ts_1.CCFSlash) {
                    for (state.i = state.i + 2; state.i < state.end; state.i++) {
                        const nextCharCode = source.charCodeAt(state.i);
                        if (nextCharCode === common_ts_1.CCNewLine) {
                            continue away;
                        }
                    }
                }
                break away;
            }
            default:
                break away;
        }
    }
};
/**
 * Parse Key
 */
const parseRJSONKey = (source, state, separatorCharCode, endCharCode) => {
    skipWhiteSpaceAndComments(source, state);
    const { noEmpty, noText, noDots } = state.keyOptions ?? defaultKeyOptions;
    let i = state.i;
    let key = "";
    let parsed = false;
    // first char
    const _ccDot = noDots ? 0 : common_ts_1.CCDot;
    const _ccNoDot = noDots ? common_ts_1.CCDot : 0;
    {
        const charCode = source.charCodeAt(state.i);
        switch (charCode) {
            case separatorCharCode:
            case endCharCode:
                if (noEmpty) {
                    throw new RJSONParseError(source, "Empty key forbidden", i, i + 1);
                }
                parsed = true;
                break;
            case common_ts_1.CCSTRSSingle:
            case common_ts_1.CCSTRSDouble:
            case common_ts_1.CCSTRSTick: {
                parsed = true;
                const delim = charCode;
                const s = ++i;
                if (source.charCodeAt(i) === delim) {
                    if (noEmpty) {
                        throw new RJSONParseError(source, "Empty key forbidden", i, i + 1);
                    }
                    state.i = ++i;
                    break;
                }
                else {
                    let j = s;
                    if (noText && !(0, common_ts_1.isIdentifier0)(source.charCodeAt(i))) {
                        throw new RJSONParseError(source, "Invalid key start token", i, i + 1);
                    }
                    away: for (; i < state.end; i++) {
                        const charCode = source.charCodeAt(i);
                        switch (charCode) {
                            case common_ts_1.CCEscape: {
                                switch (source.charCodeAt(i + 1)) {
                                    case delim:
                                    case common_ts_1.CCEscape:
                                        key += source.substring(j, i);
                                        j = ++i;
                                        continue away;
                                }
                                break;
                            }
                            case _ccDot:
                                continue away;
                            case _ccNoDot:
                                throw new RJSONParseError(source, "Dots in key forbidden", i, i + 1);
                            case delim:
                                if (noText && !(0, common_ts_1.isIdentifier1)(charCode)) {
                                    throw new RJSONParseError(source, "Text key forbidden", i, i + 1);
                                }
                                key += source.substring(j, i);
                                break away;
                        }
                    }
                    if (source.charCodeAt(i) !== delim) {
                        throw new RJSONParseError(source, "Invalid key end string delimiter token", i, i + 1);
                    }
                    state.i = ++i;
                    break;
                }
            }
        }
    }
    if (!parsed) {
        if (!(0, common_ts_1.isIdentifier0)(source.charCodeAt(i))) {
            throw new RJSONParseError(source, "Invalid key start token", i, i + 1);
        }
        // rest
        const s = i;
        away: for (i++; i < state.end; i++) {
            const charCode = source.charCodeAt(i);
            switch (charCode) {
                case common_ts_1.CCSpace:
                case common_ts_1.CCNewLine:
                case common_ts_1.CCCarrRet:
                case common_ts_1.CCTab:
                case separatorCharCode:
                case endCharCode:
                    break away;
                case _ccDot:
                    continue away;
                case _ccNoDot:
                    throw new RJSONParseError(source, "Dots in key forbidden", i, i + 1);
                default:
                    if (!(0, common_ts_1.isIdentifier1)(charCode)) {
                        throw new RJSONParseError(source, "Invalid key token", i, i + 1);
                    }
            }
        }
        state.i = i;
        key = source.substring(s, i);
    }
    return key;
};
/**
 * Parse Text
 */
const parseRJSONText = (source, state) => {
    skipWhiteSpaceAndComments(source, state);
    let i = state.i;
    let charCode = source.charCodeAt(i);
    switch (charCode) {
        case common_ts_1.CCSTRSSingle:
        case common_ts_1.CCSTRSDouble:
        case common_ts_1.CCSTRSTick:
            break;
        default:
            throw new RJSONParseError(source, "Invalid string start delimiter token", i, i + 1);
    }
    const textDelimiter = charCode;
    const s = ++i;
    let j = s;
    let result = "";
    away: for (; i < state.end; i++) {
        charCode = source.charCodeAt(i);
        switch (charCode) {
            case common_ts_1.CCEscape:
                {
                    const i_1 = i + 1;
                    const nextChCode = source.charCodeAt(i_1);
                    if (nextChCode === textDelimiter || nextChCode === common_ts_1.CCEscape) {
                        result += source.slice(j, i);
                        j = i_1;
                    }
                    ++i;
                }
                continue away;
            case textDelimiter: {
                result += source.slice(j, i);
                state.i = ++i;
                break away;
            }
        }
    }
    if (charCode !== textDelimiter) {
        throw new RJSONParseError(source, "Invalid string end delimiter token", i, i + 1);
    }
    return result;
};
/**
 * Parse Number
 */
const parseRJSONNumber = (source, state, endCharCode) => {
    skipWhiteSpaceAndComments(source, state);
    let i = state.i;
    let s = i;
    let sign = 1;
    let decimalPointsCount = 0;
    let eCount = 0;
    let digitsAfterE = 0;
    let isFloating = false;
    away: for (; i < state.end; i++) {
        const charCode = source.charCodeAt(i);
        switch (charCode) {
            case common_ts_1.CCInf:
                state.i = ++i;
                return sign < 0 ? -Infinity : Infinity;
            case common_ts_1.CCDecimalPoint:
                if (decimalPointsCount > 0) {
                    throw new RJSONParseError(source, "Invalid decimal token", i, i + 1);
                }
                decimalPointsCount++;
                isFloating = true;
                continue away;
            case common_ts_1.CCE:
            case common_ts_1.CCe:
                if (eCount > 0) {
                    throw new RJSONParseError(source, "Invalid 'e' token", i, i + 1);
                }
                eCount++;
                isFloating = true;
                continue away;
            case common_ts_1.CCMinus:
                if (i === s) {
                    sign = -1;
                }
            case common_ts_1.CCPlus:
                if (i > s && eCount === 0) {
                    throw new RJSONParseError(source, "Invalid sign token", i, i + 1);
                }
                continue away;
            case common_ts_1.CCSpace:
            case common_ts_1.CCNewLine:
            case common_ts_1.CCCarrRet:
            case common_ts_1.CCTab:
            case common_ts_1.CCFSlash:
                skipWhiteSpaceAndComments(source, state);
                break away;
            case common_ts_1.CCValueSeparator:
            case endCharCode:
                break away;
            default:
                if (charCode >= common_ts_1.CC0 && charCode <= common_ts_1.CC9) {
                    if (eCount > 0) {
                        digitsAfterE++;
                    }
                    continue away;
                }
        }
        throw new RJSONParseError(source, "Invalid numeric value token", i, i + 1);
    }
    // check for incomplete values like 1e+
    if (eCount > 0 && digitsAfterE === 0) {
        throw new RJSONParseError(source, "Invalid end of exponential numeric value", i, i + 1);
    }
    state.i = i;
    const number = isFloating
        ? Number.parseFloat(source.substring(s, i))
        : Number.parseInt(source.substring(s, i));
    return number;
};
/**
 * Parse Value
 */
const parseRJSONValue = (source, state, endCharCode) => {
    skipWhiteSpaceAndComments(source, state);
    const charCode = source.charCodeAt(state.i);
    switch (charCode) {
        case common_ts_1.CCValueSeparator:
        case common_ts_1.CCObjectEnd:
        case common_ts_1.CCArrayEnd0: {
            return undefined;
        }
        case common_ts_1.CCNull: {
            state.i++;
            return null;
        }
        case common_ts_1.CCUndefined: {
            state.i++;
            return undefined;
        }
        case common_ts_1.CCTrue:
        case common_ts_1.CCFalse: {
            state.i++;
            return charCode === common_ts_1.CCTrue;
        }
        case common_ts_1.CCNaN: {
            state.i++;
            return NaN;
        }
        case common_ts_1.CCInf: {
            state.i++;
            return Infinity;
        }
        case common_ts_1.CCMinus:
        case common_ts_1.CCPlus: {
            return parseRJSONNumber(source, state, endCharCode);
        }
        default: {
            if ((0, common_ts_1.isDigit)(charCode)) {
                return parseRJSONNumber(source, state, endCharCode);
            }
            else if (charCode === endCharCode || state.i >= state.end) {
                return undefined;
            }
            throw new RJSONParseError(source, "Invalid token", state.i, state.i + 1);
        }
    }
};
/**
 * Parse Array
 */
const parseRJSONArray = (source, state) => {
    skipWhiteSpaceAndComments(source, state);
    let i = state.i;
    let charCode = source.charCodeAt(i);
    if (charCode !== common_ts_1.CCArrayStart0) {
        throw new RJSONParseError(source, "Invalid array start token", i, i + 1);
    }
    charCode = source.charCodeAt(++i);
    if (charCode !== common_ts_1.CCArrayStart1) {
        throw new RJSONParseError(source, "Invalid array start token", i, i + 1);
    }
    const result = [];
    for (i++; i < state.end; i++) {
        state.i = i;
        skipWhiteSpaceAndComments(source, state);
        i = state.i;
        charCode = source.charCodeAt(i);
        if (charCode === common_ts_1.CCArrayEnd0)
            break;
        const value = parseRJSONEntity(source, state, common_ts_1.CCArrayEnd0);
        skipWhiteSpaceAndComments(source, state);
        i = state.i;
        charCode = source.charCodeAt(i);
        result.push(value);
        if (charCode === common_ts_1.CCArrayEnd0) {
            break;
        }
        if (charCode !== common_ts_1.CCValueSeparator) {
            throw new RJSONParseError(source, "Invalid array value separator or end token", i, i + 1);
        }
    }
    if (charCode !== common_ts_1.CCArrayEnd0) {
        throw new RJSONParseError(source, "Invalid array end token", i, i + 1);
    }
    charCode = source.charCodeAt(++i);
    if (charCode !== common_ts_1.CCArrayEnd1) {
        throw new RJSONParseError(source, "Invalid array end token", i, i + 1);
    }
    state.i = ++i;
    return result;
};
/**
 * Parse Mapped Array
 */
const parseRJSONMappedArray = (source, state) => {
    skipWhiteSpaceAndComments(source, state);
    let i = state.i;
    let charCode = source.charCodeAt(i);
    if (charCode !== common_ts_1.CCMappedStart0) {
        throw new RJSONParseError(source, "Invalid mapped array start token", i, i + 1);
    }
    state.i = ++i;
    skipWhiteSpaceAndComments(source, state);
    charCode = source.charCodeAt(i);
    let escapeValue = false;
    if (charCode === common_ts_1.CCEscape) {
        escapeValue = true;
        state.i = ++i;
        skipWhiteSpaceAndComments(source, state);
    }
    const value = parseRJSONEntity(source, state, escapeValue ? undefined : common_ts_1.CCMappedStart1);
    skipWhiteSpaceAndComments(source, state);
    i = state.i;
    charCode = source.charCodeAt(i);
    if (charCode !== common_ts_1.CCMappedStart1) {
        throw new RJSONParseError(source, "Invalid mapped array start token", i, i + 1);
    }
    const result = {};
    for (i++; i < state.end; i++) {
        state.i = i;
        skipWhiteSpaceAndComments(source, state);
        i = state.i;
        charCode = source.charCodeAt(i);
        if (charCode === common_ts_1.CCMappedEnd0) {
            break;
        }
        const key = parseRJSONKey(source, state, common_ts_1.CCValueSeparator, common_ts_1.CCMappedEnd0);
        skipWhiteSpaceAndComments(source, state);
        i = state.i;
        charCode = source.charCodeAt(i);
        result[key] = value;
        if (charCode === common_ts_1.CCMappedEnd0) {
            break;
        }
        if (charCode !== common_ts_1.CCValueSeparator) {
            throw new RJSONParseError(source, "Invalid mapped array value separator token", i, i + 1);
        }
    }
    skipWhiteSpaceAndComments(source, state);
    i = state.i;
    charCode = source.charCodeAt(i);
    if (charCode !== common_ts_1.CCMappedEnd0) {
        throw new RJSONParseError(source, "Invalid mapped array end token", i, i + 1);
    }
    charCode = source.charCodeAt(++i);
    if (charCode !== common_ts_1.CCMappedEnd1) {
        throw new RJSONParseError(source, "Invalid mapped array end token", i, i + 1);
    }
    state.i = ++i;
    return result;
};
/**
 * Parse Object
 */
const parseRJSONObject = (source, state) => {
    skipWhiteSpaceAndComments(source, state);
    let i = state.i;
    let charCode = source.charCodeAt(i);
    if (charCode !== common_ts_1.CCObjectStart) {
        throw new RJSONParseError(source, "Invalid object start token", i, i + 1);
    }
    charCode = source.charCodeAt(++i);
    if (charCode === common_ts_1.CCObjectEnd) {
        state.i = ++i;
        return {};
    }
    const result = {};
    for (; i < state.end; i++) {
        state.i = i;
        skipWhiteSpaceAndComments(source, state);
        i = state.i;
        charCode = source.charCodeAt(i);
        if (charCode === common_ts_1.CCObjectEnd) {
            state.i = ++i;
            break;
        }
        const key = parseRJSONKey(source, state, common_ts_1.CCKeyValueSeparator, common_ts_1.CCObjectEnd);
        skipWhiteSpaceAndComments(source, state);
        i = state.i;
        charCode = source.charCodeAt(i);
        if (charCode !== common_ts_1.CCKeyValueSeparator) {
            throw new RJSONParseError(source, "Invalid object key-value separator token", i, i + 1);
        }
        state.i = ++i;
        skipWhiteSpaceAndComments(source, state);
        const value = parseRJSONEntity(source, state, common_ts_1.CCObjectEnd);
        result[key] = value;
        skipWhiteSpaceAndComments(source, state);
        i = state.i;
        charCode = source.charCodeAt(i);
        if (charCode === common_ts_1.CCObjectEnd) {
            i++;
            break;
        }
        if (charCode !== common_ts_1.CCValueSeparator) {
            throw new RJSONParseError(source, "Invalid object entry separator or end token", i, i + 1);
        }
    }
    state.i = i;
    return result;
};
/**
 * Parse URL-Search string
 */
const parseRJSONSearch_ = (source, state) => {
    // skipWhiteSpaceAndComments(source, state);
    let i = state.i;
    let charCode = source.charCodeAt(i);
    if (charCode !== common_ts_1.CCSearchStart) {
        throw new RJSONParseError(source, "Invalid url-search start token", i, i + 1);
    }
    i++;
    if (i === state.end) {
        state.i = ++i;
        return {};
    }
    const result = {};
    for (; i < state.end; i++) {
        // state.i = i;
        // skipWhiteSpaceAndComments(source, state);
        // i = state.i;
        state.i = i;
        const key = parseRJSONKey(source, state, common_ts_1.CCSearchKeyValueSeparator, common_ts_1.CCSearchEntrySeparator);
        // skipWhiteSpaceAndComments(source, state);
        i = state.i;
        charCode = source.charCodeAt(i);
        const noValue = charCode === common_ts_1.CCSearchEntrySeparator || i >= state.end;
        if (charCode !== common_ts_1.CCSearchKeyValueSeparator && !noValue) {
            throw new RJSONParseError(source, "Invalid url-search key-value separator token", i, i + 1);
        }
        if (noValue) {
            result[key] = undefined;
        }
        else {
            state.i = ++i;
            // skipWhiteSpaceAndComments(source, state);
            const value = parseRJSONEntity(source, state, common_ts_1.CCSearchEntrySeparator);
            result[key] = value;
            // skipWhiteSpaceAndComments(source, state);
            i = state.i;
            charCode = source.charCodeAt(i);
            if (i < state.end && charCode !== common_ts_1.CCSearchEntrySeparator) {
                throw new RJSONParseError(source, "Invalid url-search entry separator or end token", i, i + 1);
            }
        }
    }
    state.i = i;
    return result;
};
/**
 * Parse Entity
 */
const parseRJSONEntity = (source, state, endCharCode) => {
    const charCode = state.i >= state.end ? endCharCode : source.charCodeAt(state.i);
    switch (charCode) {
        case endCharCode:
            return undefined;
        case common_ts_1.CCArrayStart0:
            return parseRJSONArray(source, state);
        case common_ts_1.CCObjectStart:
            return parseRJSONObject(source, state);
        case common_ts_1.CCMappedStart0:
            return parseRJSONMappedArray(source, state);
        case common_ts_1.CCSTRSSingle:
        case common_ts_1.CCSTRSDouble:
        case common_ts_1.CCSTRSTick:
            return parseRJSONText(source, state);
        default:
            return parseRJSONValue(source, state, endCharCode);
    }
};
/**
 * Parses an RJSON string into a JavaScript value.
 *
 * @param source - The RJSON string to parse.
 * @param options - Optional partial configuration for the parser (e.g., forbidding certain key types).
 * @param {boolean} [options.keyOptions.noEmpty] - Option to forbid empty keys. ""
 * @param {boolean} [options.keyOptions.noText] - Option to forbid keys that are not a valid identifier. eg. "hello-wold", "a b", but not "a.b.c"
 * @returns The parsed JavaScript value (could be `null`, `undefined`, boolean, number, string, array, or plain object).
 * @throws {RJSONParseError} When the input contains invalid RJSON syntax.
 *
 * @example
 * parseRJSON('_(1,2,3)_');
 * // -> [1, 2, 3]
 *
 * @example
 * parseRJSON('(name:"John",age:30)');
 * // -> { name: "John", age: 30 }
 *
 * @example
 * parseRJSON('~T(id,title,body)~');
 * // -> { id: true, title: true, body: true }
 *
 */
const parseRJSON = (source, options) => {
    // if (source.length === 0) {
    //   return undefined;
    // }
    const state = {
        start: 0,
        end: source.length,
        i: 0,
        keyOptions: options?.keyOptions ?? defaultKeyOptions,
    };
    skipWhiteSpaceAndComments(source, state);
    const result = parseRJSONEntity(source, state);
    skipWhiteSpaceAndComments(source, state);
    if (state.i < source.length) {
        throw new RJSONParseError(source, "Extra tokens at the end", state.i, state.i + 1);
    }
    return result;
};
exports.parseRJSON = parseRJSON;
/**
 * Parses an RJSON string form url-search string into a JavaScript value with type validation.
 *
 * @param source - The RJSON url-search string to parse.
 * @property {RJSONSchema} schema - A validation schema to validate with. It is similar to openapi-3 with more features and some differences.
 * @returns The parsed JavaScript object.
 * @throws {TRJSONParseError} When the source contains invalid RJSON syntax.
 * @throws {Error} When the schema is invalid or unsupported.
 *
 * @example
 *
 * TRJSON.parseSearch("?count&select=~T(id,name,age)~&offset=10");
 *
 * @example
 *
 * TRJSON.parseSearch("?count&select=~T(id,name,age)~&offset=10", {
 *   noEmpty: true, // forbids empty keys
 *   noDots: true, // forbids dots in keys like user.name
 *   noText: true, // forbids invalid identifier keys in general
 * }),
 */
const parseRJSONSearch = (source, options) => {
    // if (source.length === 0) {
    //   return undefined;
    // }
    const state = {
        start: 0,
        end: source.length,
        i: 0,
        keyOptions: options?.keyOptions ?? defaultKeyOptions,
    };
    // skipWhiteSpaceAndComments(source, state);
    const result = parseRJSONSearch_(source, state);
    // skipWhiteSpaceAndComments(source, state);
    if (state.i < source.length) {
        throw new RJSONParseError(source, "Extra tokens at the end", state.i, state.i + 1);
    }
    return result;
};
exports.parseRJSONSearch = parseRJSONSearch;
/**
 * Tagged template literal for parsing RJSON strings directly in code.
 * Interpolated values are concatenated with the template strings before parsing.
 *
 * @param strings - Array of static string parts.
 * @param values - Interpolated dynamic values.
 * @returns The parsed JavaScript value.
 * @throws {Error} If the resulting string is not valid RJSON.
 *
 * @example
 * const name = "Alice";
 * const age = 28;
 * rjson`(name:'${name}',age:${age})`;
 * // -> { name: "Alice", age: 28 }
 */
function rjson(strings, ...values) {
    let source = strings[0];
    for (let i = 0; i < values.length; i++) {
        source += `${values[i]}${strings[i + 1]}`;
    }
    return (0, exports.parseRJSON)(source);
}
/**
 * Serializes a string into an RJSON key format. Adds quotes if needed.
 *
 * @param key - The string to serialize.
 * @returns RJSON string representing the key.
 *
 * @example
 * stringifyRJSONKey("name");
 * // -> "name"
 *
 * @example
 * stringifyRJSONKey("user.id");
 * // -> "user.id"
 *
 * @example
 * stringifyRJSONKey("4user.name");
 * // -> "'4user.name'"
 */
const stringifyRJSONKey = (key) => {
    if (key.length === 0) {
        return "";
    }
    {
        const charCode = key.charCodeAt(0);
        if (!(0, common_ts_1.isIdentifier0)(charCode)) {
            return `"${(0, common_ts_1.escapeDoubleQuotes)(key)}"`;
        }
    }
    for (let i = 1; i < key.length; i++) {
        const charCode = key.charCodeAt(i);
        if (!(0, common_ts_1.isIdentifier1)(charCode) && charCode !== common_ts_1.CCDot) {
            return `"${(0, common_ts_1.escapeDoubleQuotes)(key)}"`;
        }
    }
    return key;
};
exports.stringifyRJSONKey = stringifyRJSONKey;
const stringifyRJSONArray_ = (data) => {
    if (data.length === 0)
        return "_()_";
    const e0 = data[0];
    let s = `_(${e0 === undefined ? "" : stringifyRJSON_(e0)}`;
    const lastElement = data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
    for (let i = 1; i < data.length; i++) {
        const e = data[i];
        s = `${s},${e === undefined ? "" : stringifyRJSON_(e)}`;
    }
    s = `${s}${lastElement})_`;
    return s;
};
const stringifyRJSONArray_replacer = (data, replacer) => {
    if (data.length === 0)
        return "_()_";
    const e0 = data[0];
    let s = `_(${e0 === undefined ? "" : stringifyRJSON_replacer(e0, replacer)}`;
    const lastElement = data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
    for (let i = 1; i < data.length; i++) {
        const e = data[i];
        s = `${s},${e === undefined ? "" : stringifyRJSON_replacer(e, replacer)}`;
    }
    s = `${s}${lastElement})_`;
    return s;
};
const stringifyRJSONArray__ = (data, indent, prevIndent) => {
    if (data.length === 0)
        return "_()_";
    const noIndent = data.length <= common_ts_1.MAX_NO_INDENT_LENGTH &&
        data.findIndex((e) => typeof e === "object") < 0;
    const ind = prevIndent + indent;
    const nlInd = noIndent ? " " : "\n" + ind;
    const e0 = data[0];
    let s = `_(${nlInd}${e0 === undefined ? "" : stringifyRJSON__(e0, indent, ind)}`;
    const lastElement = data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
    for (let i = 1; i < data.length; i++) {
        const e = data[i];
        s = `${s},${nlInd}${e === undefined ? "" : stringifyRJSON__(e, indent, ind)}`;
    }
    s = `${s}${lastElement}${noIndent ? " " : "\n" + prevIndent})_`;
    return s;
};
exports.stringifyRJSONArray__ = stringifyRJSONArray__;
const stringifyRJSONArray__replacer = (data, replacer, indent, prevIndent) => {
    if (data.length === 0)
        return "_()_";
    const noIndent = data.length <= common_ts_1.MAX_NO_INDENT_LENGTH &&
        data.findIndex((e) => typeof e === "object") < 0;
    const ind = prevIndent + indent;
    const nlInd = noIndent ? " " : "\n" + ind;
    const e0 = data[0];
    let s = `_(${nlInd}${e0 === undefined ? "" : stringifyRJSON__replacer(e0, replacer, indent, ind)}`;
    const lastElement = data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
    for (let i = 1; i < data.length; i++) {
        const e = data[i];
        s = `${s},${nlInd}${e === undefined ? "" : stringifyRJSON__replacer(e, replacer, indent, ind)}`;
    }
    s = `${s}${lastElement}${noIndent ? " " : "\n" + prevIndent})_`;
    return s;
};
exports.stringifyRJSONArray__replacer = stringifyRJSONArray__replacer;
/**
 * Serializes a JavaScript array into RJSON array format `_( ... )_`.
 *
 * @param data - The array to serialize.
 * @param indent - Indent string for formatting. Something like "  " or "\t"
 * @returns RJSON string representing the array.
 *
 * @example
 * stringifyRJSONArray([1, "hello", true]);
 * // -> "_(1,'hello',T)_"
 * @example
 * stringifyRJSONArray([1, "hello", true], "  ");
 * // -> `_(
 * //   1,
 * //   'hello',
 * //   T
 * // )_`
 */
const stringifyRJSONArray = (data, replacer, indent) => {
    switch ((Number(replacer != null) << 1) | Number(indent != null)) {
        case 0x00:
            return stringifyRJSONArray_(data);
        case 0x01:
            return (0, exports.stringifyRJSONArray__)(data, indent, "");
        case 0x10:
            return stringifyRJSONArray_replacer(data, replacer);
        case 0x11:
        default:
            return (0, exports.stringifyRJSONArray__replacer)(data, replacer, indent, "");
    }
};
exports.stringifyRJSONArray = stringifyRJSONArray;
/**
 * Serializes a plain JavaScript object into RJSON object format `( ... )`.
 *
 * @param data - The object to serialize.
 * @param replacer - A replacer function for each property of the object
 * @returns RJSON string representing the object.
 *
 * @example
 * stringifyRJSONObject({ a: 1, b: "test" });
 * // -> "(a:1,b:'test')"
 */
const stringifyRJSONObject = (data, replacer, indent) => {
    switch ((Number(replacer != null) << 1) | Number(indent != null)) {
        case 0x00:
            return stringifyRJSONObject_(data);
        case 0x01:
            return stringifyRJSONObject__(data, indent, "");
        case 0x10:
            return stringifyRJSONObject_replacer(data, replacer);
        case 0x11:
        default:
            return stringifyRJSONObject__replacer(data, replacer, indent, "");
    }
};
exports.stringifyRJSONObject = stringifyRJSONObject;
const stringifyRJSONObject_ = (data) => {
    const keys = Object.keys(data);
    if (keys.length === 0)
        return "()";
    const k0 = keys[0];
    const v0 = data[k0];
    let s = `(${(0, exports.stringifyRJSONKey)(k0)}:${stringifyRJSON_(v0)}`;
    for (let i = 1; i < keys.length; i++) {
        const k = keys[i];
        const v = data[k];
        s = `${s},${(0, exports.stringifyRJSONKey)(k)}:${stringifyRJSON_(v)}`;
    }
    s = `${s})`;
    return s;
};
const stringifyRJSONObject_replacer = (data, replacer) => {
    const keys = Object.keys(data);
    if (keys.length === 0)
        return "()";
    const getValue = typeof replacer === "function"
        ? (key) => replacer(key, data[key])
        : Array.isArray(replacer)
            ? (key) => (replacer.includes(key) ? data[key] : types_ts_1.Skip)
            : (key) => data[key];
    let s = "(";
    let sep = "";
    for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const v = getValue(k);
        if (v === types_ts_1.Skip) {
            continue;
        }
        s = `${s}${sep}${(0, exports.stringifyRJSONKey)(k)}:${stringifyRJSON_(v)}`;
        if (sep.length === 0) {
            sep = ",";
        }
    }
    s = `${s})`;
    return s;
};
const stringifyRJSONObject__ = (data, indent, prevIndent) => {
    const keys = Object.keys(data);
    if (keys.length === 0)
        return "()";
    const noIndent = keys.length <= common_ts_1.MAX_NO_INDENT_KEY_LENGTH &&
        Object.values(data).findIndex((e) => typeof e === "object" || (typeof e === "string" && e.length >= 5)) < 0;
    const ind = prevIndent + indent;
    const nlInd = noIndent ? " " : "\n" + ind;
    const k0 = keys[0];
    const v0 = data[k0];
    let s = `(${nlInd}${(0, exports.stringifyRJSONKey)(k0)}: ${stringifyRJSON__(v0, indent, ind)}`;
    for (let i = 1; i < keys.length; i++) {
        const k = keys[i];
        const v = data[k];
        s = `${s},${nlInd}${(0, exports.stringifyRJSONKey)(k)}: ${stringifyRJSON__(v, indent, ind)}`;
    }
    s = `${s}${noIndent ? " " : "\n" + prevIndent})`;
    return s;
};
const stringifyRJSONObject__replacer = (data, replacer, indent, prevIndent) => {
    const keys = Object.keys(data);
    if (keys.length === 0)
        return "()";
    const getValue = typeof replacer === "function"
        ? (key) => replacer(key, data[key])
        : Array.isArray(replacer)
            ? (key) => (replacer.includes(key) ? data[key] : types_ts_1.Skip)
            : (key) => data[key];
    const noIndent = keys.length <= common_ts_1.MAX_NO_INDENT_KEY_LENGTH &&
        Object.values(data).findIndex((e) => typeof e === "object" || (typeof e === "string" && e.length >= 5)) < 0;
    const ind = prevIndent + indent;
    const nlInd = noIndent ? " " : "\n" + ind;
    let s = "(";
    let sep = "";
    for (let i = 1; i < keys.length; i++) {
        const k = keys[i];
        const v = getValue(k);
        if (v === types_ts_1.Skip) {
            continue;
        }
        s = `${s}${sep}${nlInd}${(0, exports.stringifyRJSONKey)(k)}: ${stringifyRJSON__(v, indent, ind)}`;
        if (sep.length === 1) {
            sep = ",";
        }
    }
    s = `${s}${noIndent ? " " : "\n" + prevIndent})`;
    return s;
};
/**
 * Serializes a mapped array – a dictionary where every key maps to the same value.
 * Output format: `~value(key1,key2,...)~`
 *
 * @param value - The value that each key maps to.
 * @param data - Array of keys (will be stringified using `stringifyRJSONKey`).
 * @returns RJSON string for the mapped array.
 *
 * @example
 * stringifyRJSONMappedArray(true, ["x", "y", "z"]);
 * // -> "~T(x,y,z)~"
 *
 * @example
 * stringifyRJSONMappedArray({ a: true, b: 1 }, ["read", "write", "delete"]);
 * // -> "~\(a:T,b:1)(read,write,delete)~"
 *
 * @example
 * stringifyRJSONMappedArray(['admin','moderator'], ["read", "write", "delete"]);
 * // -> "~_('admin','moderator')_(read,write,delete)~"
 *
 */
const stringifyRJSONMappedArray = (value, data) => {
    const escape = typeof value === "object" && !Array.isArray(value) ? "\\" : "";
    if (data.length === 0) {
        return `~${escape}${(0, exports.stringifyRJSON)(value)}()~`;
    }
    let s = `~${escape}${(0, exports.stringifyRJSON)(value)}(${(0, exports.stringifyRJSONKey)(String(data[0]))}`;
    for (let i = 1; i < data.length; i++) {
        s += "," + (0, exports.stringifyRJSONKey)(String(data[i]));
    }
    s += ")~";
    return s;
    // return `~${escape}${stringifyRJSON(value)}(${data.map((d) => stringifyRJSONKey(String(d))).join(",")})~`;
};
exports.stringifyRJSONMappedArray = stringifyRJSONMappedArray;
/**
 * Serializes a string into an RJSON string literal.
 * Chooses the most efficient quote character (single, double, or backtick)
 * and escapes if necessary.
 *
 * @param data - The string to serialize.
 * @returns RJSON string literal.
 *
 * @example
 * stringifyRJSONText("It's fine");  // -> '"It's fine"'
 */
const stringifyRJSONText = (data) => {
    if (!data)
        return '""';
    return `"${(0, common_ts_1.escapeDoubleQuotes)(data)}"`;
};
exports.stringifyRJSONText = stringifyRJSONText;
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
 * stringifyRJSONNumber(123.456); // -> "123.456"
 * stringifyRJSONNumber(1e20);    // -> "1e+20" (if exponential is shorter)
 * stringifyRJSONNumber(NaN);     // -> "N"
 * stringifyRJSONNumber(-0);     // -> "-0"
 */
const stringifyRJSONNumber = (data) => {
    if (Number.isFinite(data)) {
        if (data === 0) {
            return Object.is(data, -0) ? "-0" : "0";
        }
        else {
            return data.toString();
        }
    }
    else if (isNaN(data)) {
        return String.fromCharCode(common_ts_1.CCNaN);
    }
    else {
        // Infinity or -Infinity
        if (data < 0) {
            return "-" + String.fromCharCode(common_ts_1.CCInf);
        }
        else {
            return String.fromCharCode(common_ts_1.CCInf);
        }
    }
};
exports.stringifyRJSONNumber = stringifyRJSONNumber;
/**
 * Serializes a boolean value into RJSON.
 *
 * @param data - The boolean to serialize.
 * @returns `"T"` for `true`, `"F"` for `false`.
 *
 * @example
 * stringifyRJSONBoolean(true);  // -> "T"
 */
const stringifyRJSONBoolean = (data) => {
    return data ? "T" : "F";
};
exports.stringifyRJSONBoolean = stringifyRJSONBoolean;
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
 * stringifyRJSON({ answer: 123, flag: true });
 * // -> "(answer:123,flag:T)"
 *
 * @example
 * stringifyRJSON(undefined);   // -> "U"
 * stringifyRJSON(null);        // -> ""
 */
const stringifyRJSON = (data, replacer, indent) => {
    if (data === undefined) {
        return "U";
    }
    else if (data === null) {
        return "N";
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? (0, exports.stringifyRJSONArray)(data, replacer, typeof indent === "number" ? " ".repeat(indent) : indent)
                : typeof data.toJSON === "function"
                    ? (0, exports.stringifyRJSON)(data.toJSON(), replacer, indent)
                    : (0, exports.stringifyRJSONObject)(data, replacer, typeof indent === "number" ? " ".repeat(indent) : indent);
        case "string":
            return (0, exports.stringifyRJSONText)(data);
        case "number":
            return (0, exports.stringifyRJSONNumber)(data);
        case "boolean":
            return (0, exports.stringifyRJSONBoolean)(data);
        default:
            return (0, exports.stringifyRJSONText)(String(data));
    }
};
exports.stringifyRJSON = stringifyRJSON;
const stringifyRJSON_ = (data) => {
    if (data === undefined) {
        return "U";
    }
    else if (data === null) {
        return "N";
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? stringifyRJSONArray_(data)
                : typeof data.toJSON === "function"
                    ? stringifyRJSON_(data.toJSON())
                    : stringifyRJSONObject_(data);
        case "string":
            return (0, exports.stringifyRJSONText)(data);
        case "number":
            return (0, exports.stringifyRJSONNumber)(data);
        case "boolean":
            return (0, exports.stringifyRJSONBoolean)(data);
        default:
            return (0, exports.stringifyRJSONText)(String(data));
    }
};
const stringifyRJSON_replacer = (data, replacer) => {
    if (data === undefined) {
        return "U";
    }
    else if (data === null) {
        return "N";
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? stringifyRJSONArray_replacer(data, replacer)
                : typeof data.toJSON === "function"
                    ? stringifyRJSON_replacer(data.toJSON(), replacer)
                    : stringifyRJSONObject_replacer(data, replacer);
        case "string":
            return (0, exports.stringifyRJSONText)(data);
        case "number":
            return (0, exports.stringifyRJSONNumber)(data);
        case "boolean":
            return (0, exports.stringifyRJSONBoolean)(data);
        default:
            return (0, exports.stringifyRJSONText)(String(data));
    }
};
const stringifyRJSON__ = (data, indent, prevIndent) => {
    if (data === undefined) {
        return "U";
    }
    else if (data === null) {
        return "N";
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? (0, exports.stringifyRJSONArray__)(data, indent, prevIndent)
                : typeof data.toJSON === "function"
                    ? stringifyRJSON__(data.toJSON(), indent, prevIndent)
                    : stringifyRJSONObject__(data, indent, prevIndent);
        case "string":
            return (0, exports.stringifyRJSONText)(data);
        case "number":
            return (0, exports.stringifyRJSONNumber)(data);
        case "boolean":
            return (0, exports.stringifyRJSONBoolean)(data);
        default:
            return (0, exports.stringifyRJSONText)(String(data));
    }
};
const stringifyRJSON__replacer = (data, replacer, indent, prevIndent) => {
    if (data === undefined) {
        return "U";
    }
    else if (data === null) {
        return "N";
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? (0, exports.stringifyRJSONArray__replacer)(data, replacer, indent, prevIndent)
                : typeof data.toJSON === "function"
                    ? stringifyRJSON__replacer(data.toJSON(), replacer, indent, prevIndent)
                    : stringifyRJSONObject__replacer(data, replacer, indent, prevIndent);
        case "string":
            return (0, exports.stringifyRJSONText)(data);
        case "number":
            return (0, exports.stringifyRJSONNumber)(data);
        case "boolean":
            return (0, exports.stringifyRJSONBoolean)(data);
        default:
            return (0, exports.stringifyRJSONText)(String(data));
    }
};
/**
 * Namespace containing all RJSON parsing and serialization functions.
 */
exports.RJSON = {
    Skip: types_ts_1.Skip,
    parse: exports.parseRJSON,
    parseSearch: exports.parseRJSONSearch,
    stringify: exports.stringifyRJSON,
    stringifyKey: exports.stringifyRJSONKey,
    stringifyObject: exports.stringifyRJSONObject,
    stringifyMappedArray: exports.stringifyRJSONMappedArray,
    stringifyArray: exports.stringifyRJSONArray,
    stringifyText: exports.stringifyRJSONText,
    stringifyNumber: exports.stringifyRJSONNumber,
    stringifyBoolean: exports.stringifyRJSONBoolean,
};
/**
 * RJSON Parse Error
 */
class RJSONParseError extends Error {
    constructor(source, message, start, end) {
        const token = source.slice(start, end);
        let line = 1;
        let lastLine = 0;
        for (let i = start; i >= 0; i--) {
            if (source.charCodeAt(i) === common_ts_1.CCNewLine) {
                line++;
                if (lastLine === 0) {
                    lastLine = i + 1;
                }
            }
        }
        let lastLineEnd = source.length;
        for (let i = end; i < source.length; i++) {
            if (source.charCodeAt(i) === common_ts_1.CCNewLine) {
                lastLineEnd = i;
                break;
            }
        }
        const offset = start - lastLine;
        const lineStr = source.substring(lastLine, lastLineEnd);
        const message_ = `${message}. on line ${line}:${offset}`;
        super(message_);
        this.token = token;
        this.lineStr = lineStr;
        this.line = line;
        this.offset = offset;
    }
}
exports.RJSONParseError = RJSONParseError;
//# sourceMappingURL=base.js.map