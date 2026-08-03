"use strict";
/**
 * @bepalo/rjson
 * A compact, URL-friendly serialization format that is smaller than JSON while remaining human-readable and fast to parse.
 *
 * @author Natnael Eshetu
 *
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.RJSON = exports.stringifyRJSON = exports.stringifyRJSONBoolean = exports.stringifyRJSONNumber = exports.stringifyRJSONText = exports.stringifyRJSONMappedArray = exports.stringifyRJSONObject = exports.stringifyRJSONArray = exports.stringifyRJSONKey = exports.parseRJSON = exports.RJSONParseError = void 0;
exports.rjson = rjson;
/**
 * Character codes
 */
const CCObjectStart = "(".charCodeAt(0);
const CCObjectEnd = ")".charCodeAt(0);
const CCArrayStart0 = "_".charCodeAt(0);
const CCArrayStart1 = "(".charCodeAt(0);
const CCArrayEnd0 = ")".charCodeAt(0);
const CCArrayEnd1 = "_".charCodeAt(0);
const CCMappedStart0 = "~".charCodeAt(0);
const CCMappedStart1 = "(".charCodeAt(0);
const CCMappedEnd0 = ")".charCodeAt(0);
const CCMappedEnd1 = "~".charCodeAt(0);
const CCSTRSSingle = "'".charCodeAt(0);
const CCSTRSDouble = '"'.charCodeAt(0);
const CCSTRSTick = "`".charCodeAt(0);
const CCEscape = "\\".charCodeAt(0);
const CCA = "A".charCodeAt(0);
const CCZ = "Z".charCodeAt(0);
const CCa = "a".charCodeAt(0);
const CCz = "z".charCodeAt(0);
const CCUnderScore = "_".charCodeAt(0);
const CCDot = ".".charCodeAt(0);
const CC0 = "0".charCodeAt(0);
const CC9 = "9".charCodeAt(0);
const CCE = "E".charCodeAt(0);
const CCe = "e".charCodeAt(0);
const CCMinus = "-".charCodeAt(0);
const CCPlus = "+".charCodeAt(0);
const CCDecimalPoint = ".".charCodeAt(0);
const CCKeyValueSeparator = ":".charCodeAt(0);
const CCValueSeparator = ",".charCodeAt(0);
const CCTrue = "T".charCodeAt(0);
const CCFalse = "F".charCodeAt(0);
const CCNull = "N".charCodeAt(0);
const CCUndefined = "U".charCodeAt(0);
const CCNaN = "X".charCodeAt(0);
const CCInf = "I".charCodeAt(0);
const CCSpace = " ".charCodeAt(0);
const CCNewLine = "\n".charCodeAt(0);
const CCCarrRet = "\r".charCodeAt(0);
const CCTab = "\t".charCodeAt(0);
class RJSONParseError extends Error {
    constructor(source, state, message, index, token) {
        super(`[RJSON] '${message}' '${token}' at index ${index}: \`${source.substring(Math.max(0, index - 20), index + 1)}\``);
        this.source = source;
        this.state = state;
        this.index = index;
        this.token = token;
    }
}
exports.RJSONParseError = RJSONParseError;
/**
 * Check if charChode is alpha numeric
 */
const isAlpha = (charCode) => (charCode >= CCa && charCode <= CCz) || (charCode >= CCA && charCode <= CCZ);
/**
 * Check if charChode is digit
 */
const isDigit = (charCode) => charCode >= CC0 && charCode <= CC9;
/**
 * Check if charChode is valid initial identifier
 */
const isIdentifier0 = (charCode) => isAlpha(charCode) || charCode === CCUnderScore;
/**
 * Check if charChode is valid non-initial identifier
 */
const isIdentifier1 = (charCode) => isAlpha(charCode) ||
    isDigit(charCode) ||
    charCode === CCUnderScore ||
    charCode === CCDot;
/**
 * Parse Key
 */
const parseRJSONKey = (source, state, separatorCharCode, endCharCode) => {
    for (; state.i < state.end; state.i++) {
        state.charCode = source.charCodeAt(state.i);
        switch (state.charCode) {
            case CCSpace:
            case CCNewLine:
            case CCCarrRet:
            case CCTab:
                continue;
        }
        break;
    }
    // first char
    {
        state.charCode = source.charCodeAt(state.i);
        switch (state.charCode) {
            case separatorCharCode:
            case endCharCode:
                if (state.forbidEmptyKeys) {
                    throw new RJSONParseError(source, state, "Empty object key is forbidden in this context", state.i, source.charAt(state.i));
                }
                return "";
            case CCSTRSSingle:
            case CCSTRSDouble:
            case CCSTRSTick:
                if (state.forbidTextKeys) {
                    throw new RJSONParseError(source, state, "Text object key is forbidden in this context", state.i, source.charAt(state.i));
                }
                return parseRJSONText(source, state);
        }
        if (!isIdentifier0(state.charCode)) {
            throw new RJSONParseError(source, state, "Invalid object key start token", state.i, source.charAt(state.i));
        }
    }
    const s = state.i;
    let e = s;
    let _space = false;
    scan: for (state.i++; state.i < state.end; state.i++) {
        state.charCode = source.charCodeAt(state.i);
        switch (state.charCode) {
            case CCSpace:
            case CCNewLine:
            case CCCarrRet:
            case CCTab:
                if (!_space) {
                    _space = true;
                    e = state.i;
                }
                continue;
            case separatorCharCode:
            case endCharCode:
                if (!_space) {
                    e = state.i;
                }
                break scan;
            default:
                if (_space) {
                    throw new RJSONParseError(source, state, "Invalid key separator token", state.i, source.charAt(state.i));
                }
                else if (!isIdentifier1(state.charCode)) {
                    throw new RJSONParseError(source, state, "Invalid key token", state.i, source.charAt(state.i));
                }
        }
    }
    return source.substring(s, e);
};
/**
 * Parse Text
 */
const parseRJSONText = (source, state) => {
    for (; state.i < state.end; state.i++) {
        state.charCode = source.charCodeAt(state.i);
        switch (state.charCode) {
            case CCSpace:
            case CCNewLine:
            case CCCarrRet:
            case CCTab:
                continue;
            case CCSTRSSingle:
            case CCSTRSDouble:
            case CCSTRSTick:
                break;
            default:
                throw new RJSONParseError(source, state, "Invalid string start delimiter token", state.i, source.charAt(state.i));
        }
        break;
    }
    const textDelimiter = state.charCode;
    const s = ++state.i;
    let j = s;
    let result = "";
    for (; state.i < state.end; state.i++) {
        state.charCode = source.charCodeAt(state.i);
        if (state.charCode === CCEscape) {
            switch (source.charCodeAt(state.i + 1)) {
                case textDelimiter:
                case CCEscape:
                    result += source.substring(j, state.i);
                    j = ++state.i;
                    continue;
            }
        }
        else if (state.charCode === textDelimiter) {
            result += source.substring(j, state.i);
            state.i++;
            break;
        }
    }
    if (state.charCode !== textDelimiter && state.charCode !== CCEscape) {
        throw new RJSONParseError(source, state, "Invalid string end delimiter token", state.i, source.charAt(state.i));
    }
    return result;
};
/**
 * Parse Number
 */
const parseRJSONNumber = (source, state, endCharCode) => {
    let s = state.i;
    let sign = 1;
    for (; state.i < state.end; state.i++) {
        state.charCode = source.charCodeAt(state.i);
        switch (state.charCode) {
            case CCSpace:
            case CCNewLine:
            case CCCarrRet:
            case CCTab:
                continue;
            case CCMinus:
                sign = -1;
                s = state.i;
                break;
            case CCPlus:
                sign = 1;
                s = state.i;
                break;
        }
        break;
    }
    let decimalPointsCount = state.charCode === CCDecimalPoint ? 1 : 0;
    let eCount = state.charCode === CCE || state.charCode === CCe ? 1 : 0;
    let digitsAfterE = 0;
    let isFloating = decimalPointsCount > 0 || eCount > 0;
    scan: for (state.i++; state.i < state.end; state.i++) {
        state.charCode = source.charCodeAt(state.i);
        switch (state.charCode) {
            case CCInf:
                state.i++;
                return sign < 0 ? -Infinity : Infinity;
            case CCDecimalPoint:
                if (decimalPointsCount > 0) {
                    throw new RJSONParseError(source, state, "Invalid decimal token", state.i, source.charAt(state.i));
                }
                decimalPointsCount++;
                isFloating = true;
                continue;
            case CCE:
            case CCe:
                if (eCount > 0) {
                    throw new RJSONParseError(source, state, "Invalid 'e' token", state.i, source.charAt(state.i));
                }
                eCount++;
                isFloating = true;
                continue;
            case CCMinus:
            case CCPlus:
                if (eCount === 0) {
                    throw new RJSONParseError(source, state, "Invalid sign token", state.i, source.charAt(state.i));
                }
                continue;
            case CCSpace:
            case CCNewLine:
            case CCCarrRet:
            case CCTab:
            case CCValueSeparator:
            case endCharCode: {
                // check for incomplete values like 1e+
                if (eCount > 0 && digitsAfterE === 0) {
                    throw new RJSONParseError(source, state, "Invalid end of exponential numeric value", state.i, source.charAt(state.i));
                }
                break scan;
            }
            default:
                if (state.charCode >= CC0 && state.charCode <= CC9) {
                    if (eCount > 0) {
                        digitsAfterE++;
                    }
                    continue;
                }
        }
        throw new RJSONParseError(source, state, "Invalid numeric value token", state.i, source.charAt(state.i));
    }
    // check for incomplete values like 1e+
    if (eCount > 0 && digitsAfterE === 0) {
        throw new RJSONParseError(source, state, "Invalid end of exponential numeric value", state.i, source.charAt(state.i));
    }
    return isFloating
        ? Number.parseFloat(source.substring(s, state.i))
        : Number.parseInt(source.substring(s, state.i));
};
/**
 * Parse Value
 */
const parseRJSONValue = (source, state, endCharCode) => {
    for (; state.i < state.end; state.i++) {
        state.charCode = source.charCodeAt(state.i);
        switch (state.charCode) {
            case CCSpace:
            case CCNewLine:
            case CCCarrRet:
            case CCTab:
                continue;
        }
        break;
    }
    switch (state.charCode) {
        case CCValueSeparator:
        case CCObjectEnd:
        case CCArrayEnd0: {
            return undefined;
        }
        case CCNull: {
            state.i++;
            return null;
        }
        case CCUndefined: {
            state.i++;
            return undefined;
        }
        case CCTrue:
        case CCFalse: {
            state.i++;
            return state.charCode === CCTrue;
        }
        case CCSTRSSingle:
        case CCSTRSDouble:
        case CCSTRSTick: {
            return parseRJSONText(source, state);
        }
        case CCNaN: {
            state.i++;
            return NaN;
        }
        case CCInf: {
            state.i++;
            return Infinity;
        }
        case CCMinus:
        case CCPlus:
        case CCDecimalPoint: {
            return parseRJSONNumber(source, state, endCharCode);
        }
        default: {
            if (!isDigit(state.charCode) && state.charCode !== CCDecimalPoint) {
                if (endCharCode != null && state.charCode === endCharCode) {
                    break;
                }
                throw new RJSONParseError(source, state, "Invalid token", state.i, source.charAt(state.i));
            }
            return parseRJSONNumber(source, state, endCharCode);
        }
    }
};
/**
 * Parse Array
 */
const parseRJSONArray = (source, state) => {
    for (; state.i < state.end; state.i++) {
        state.charCode = source.charCodeAt(state.i);
        switch (state.charCode) {
            case CCSpace:
            case CCNewLine:
            case CCCarrRet:
            case CCTab:
                continue;
        }
        break;
    }
    if (state.charCode !== CCArrayStart0) {
        throw new RJSONParseError(source, state, "Invalid array start token", state.i, source.charAt(state.i));
    }
    state.charCode = source.charCodeAt(++state.i);
    if (state.charCode !== CCArrayStart1) {
        throw new RJSONParseError(source, state, "Invalid array start token", state.i, source.charAt(state.i));
    }
    const result = [];
    for (state.i++; state.i < state.end; state.i++) {
        for (; state.i < state.end; state.i++) {
            state.charCode = source.charCodeAt(state.i);
            switch (state.charCode) {
                case CCSpace:
                case CCNewLine:
                case CCCarrRet:
                case CCTab:
                    continue;
            }
            break;
        }
        if (state.charCode === CCArrayEnd0)
            break;
        const value = parseRJSONEntity(source, state, CCArrayEnd0);
        result.push(value);
        for (; state.i < state.end; state.i++) {
            state.charCode = source.charCodeAt(state.i);
            switch (state.charCode) {
                case CCSpace:
                case CCNewLine:
                case CCCarrRet:
                case CCTab:
                    continue;
            }
            break;
        }
        if (state.charCode === CCArrayEnd0) {
            break;
        }
        if (state.charCode !== CCValueSeparator) {
            throw new RJSONParseError(source, state, "Invalid array value separator token", state.i, source.charAt(state.i));
        }
    }
    state.charCode = source.charCodeAt(state.i);
    if (state.charCode !== CCArrayEnd0) {
        throw new RJSONParseError(source, state, "Invalid array end token", state.i, source.charAt(state.i));
    }
    state.charCode = source.charCodeAt(++state.i);
    if (state.charCode !== CCArrayEnd1) {
        throw new RJSONParseError(source, state, "Invalid array end token", state.i, source.charAt(state.i));
    }
    state.i++;
    return result;
};
/**
 * Parse Mapped Array
 */
const parseRJSONMappedArray = (source, state) => {
    for (; state.i < state.end; state.i++) {
        state.charCode = source.charCodeAt(state.i);
        switch (state.charCode) {
            case CCSpace:
            case CCNewLine:
            case CCCarrRet:
            case CCTab:
                continue;
        }
        break;
    }
    state.charCode = source.charCodeAt(state.i);
    if (state.charCode !== CCMappedStart0) {
        throw new RJSONParseError(source, state, "Invalid mapped array start token", state.i, source.charAt(state.i));
    }
    state.i++;
    let escapeValue = false;
    for (; state.i < state.end; state.i++) {
        state.charCode = source.charCodeAt(state.i);
        switch (state.charCode) {
            case CCSpace:
            case CCNewLine:
            case CCCarrRet:
            case CCTab:
                continue;
            case CCEscape:
                escapeValue = true;
                state.i++;
                break;
        }
        break;
    }
    const value = parseRJSONEntity(source, state, escapeValue ? undefined : CCMappedStart1);
    for (; state.i < state.end; state.i++) {
        state.charCode = source.charCodeAt(state.i);
        switch (state.charCode) {
            case CCSpace:
            case CCNewLine:
            case CCCarrRet:
            case CCTab:
                continue;
        }
        break;
    }
    if (state.charCode !== CCMappedStart1) {
        throw new RJSONParseError(source, state, "Invalid mapped array start token", state.i, source.charAt(state.i));
    }
    const result = {};
    for (state.i++; state.i < state.end; state.i++) {
        for (; state.i < state.end; state.i++) {
            state.charCode = source.charCodeAt(state.i);
            switch (state.charCode) {
                case CCSpace:
                case CCNewLine:
                case CCCarrRet:
                case CCTab:
                    continue;
            }
            break;
        }
        if (state.charCode === CCMappedEnd0) {
            break;
        }
        const key = parseRJSONKey(source, state, CCValueSeparator, CCMappedEnd0);
        result[key] = value;
        for (; state.i < state.end; state.i++) {
            state.charCode = source.charCodeAt(state.i);
            switch (state.charCode) {
                case CCSpace:
                case CCNewLine:
                case CCCarrRet:
                case CCTab:
                    continue;
            }
            break;
        }
        if (state.charCode === CCMappedEnd0) {
            break;
        }
        if (state.charCode !== CCValueSeparator) {
            throw new RJSONParseError(source, state, "Invalid mapped array value separator token", state.i, source.charAt(state.i));
        }
    }
    for (; state.i < state.end; state.i++) {
        state.charCode = source.charCodeAt(state.i);
        switch (state.charCode) {
            case CCSpace:
            case CCNewLine:
            case CCCarrRet:
            case CCTab:
                continue;
        }
        break;
    }
    if (state.charCode !== CCMappedEnd0) {
        throw new RJSONParseError(source, state, "Invalid mapped array end token", state.i, source.charAt(state.i));
    }
    state.charCode = source.charCodeAt(++state.i);
    if (state.charCode !== CCMappedEnd1) {
        throw new RJSONParseError(source, state, "Invalid mapped array end token", state.i, source.charAt(state.i));
    }
    state.i++;
    return result;
};
/**
 * Parse Object
 */
const parseRJSONObject = (source, state) => {
    for (; state.i < state.end; state.i++) {
        state.charCode = source.charCodeAt(state.i);
        switch (state.charCode) {
            case CCSpace:
            case CCNewLine:
            case CCCarrRet:
            case CCTab:
                continue;
        }
        break;
    }
    if (state.charCode !== CCObjectStart) {
        throw new RJSONParseError(source, state, "Invalid object start token", state.i, source.charAt(state.i));
    }
    if (state.charCode === CCObjectEnd) {
        return {};
    }
    const result = {};
    for (state.i++; state.i < state.end; state.i++) {
        for (; state.i < state.end; state.i++) {
            state.charCode = source.charCodeAt(state.i);
            switch (state.charCode) {
                case CCSpace:
                case CCNewLine:
                case CCCarrRet:
                case CCTab:
                    continue;
            }
            break;
        }
        if (state.charCode === CCObjectEnd) {
            break;
        }
        const key = parseRJSONKey(source, state, CCKeyValueSeparator, CCObjectEnd);
        for (; state.i < state.end; state.i++) {
            state.charCode = source.charCodeAt(state.i);
            switch (state.charCode) {
                case CCSpace:
                case CCNewLine:
                case CCCarrRet:
                case CCTab:
                    continue;
            }
            break;
        }
        if (state.charCode !== CCKeyValueSeparator) {
            throw new RJSONParseError(source, state, "Invalid object key-value separator token", state.i, source.charAt(state.i));
        }
        state.charCode = source.charCodeAt(++state.i);
        const value = parseRJSONEntity(source, state, CCObjectEnd);
        result[key] = value;
        for (; state.i < state.end; state.i++) {
            state.charCode = source.charCodeAt(state.i);
            switch (state.charCode) {
                case CCSpace:
                case CCNewLine:
                case CCCarrRet:
                case CCTab:
                    continue;
            }
            break;
        }
        if (state.charCode === CCObjectEnd) {
            break;
        }
    }
    for (; state.i < state.end; state.i++) {
        state.charCode = source.charCodeAt(state.i);
        switch (state.charCode) {
            case CCSpace:
            case CCNewLine:
            case CCCarrRet:
            case CCTab:
                continue;
        }
        break;
    }
    if (state.charCode !== CCObjectEnd) {
        throw new RJSONParseError(source, state, "Invalid object end token", state.i, source.charAt(state.i));
    }
    state.i++;
    return result;
};
/**
 * Parse Entity
 */
const parseRJSONEntity = (source, state, endCharCode) => {
    for (; state.i < state.end; state.i++) {
        state.charCode = source.charCodeAt(state.i);
        switch (state.charCode) {
            case CCSpace:
            case CCNewLine:
            case CCCarrRet:
            case CCTab:
                continue;
        }
        break;
    }
    switch (state.charCode) {
        case endCharCode:
            return undefined;
        case CCArrayStart0:
            return parseRJSONArray(source, state);
        case CCObjectStart:
            return parseRJSONObject(source, state);
        case CCMappedStart0:
            return parseRJSONMappedArray(source, state);
        default:
            return parseRJSONValue(source, state, endCharCode);
    }
};
/**
 * Parses an RJSON string into a JavaScript value.
 *
 * @param source - The RJSON string to parse.
 * @param initialState - Optional partial configuration for the parser (e.g., forbidding certain key types).
 * @returns The parsed JavaScript value (could be `null`, `undefined`, boolean, number, string, array, or plain object).
 * @throws {Error} When the input contains invalid RJSON syntax.
 *
 * @example
 * parseRJSON('_(1,2,3)_');
 * // → [1, 2, 3]
 *
 * @example
 * parseRJSON('(name:"John",age:30)');
 * // → { name: "John", age: 30 }
 *
 * @example
 * parseRJSON('~T(id,title,body)~');
 * // → { id: true, title: true, body: true }
 *
 */
const parseRJSON = (source, initalState) => {
    if (source.length === 0) {
        return undefined;
    }
    const state = {
        start: 0,
        end: source.length,
        i: 0,
        charCode: source.charCodeAt(0),
        ...initalState,
    };
    const result = parseRJSONEntity(source, state);
    for (; state.i < state.end; state.i++) {
        state.charCode = source.charCodeAt(state.i);
        switch (state.charCode) {
            case CCSpace:
            case CCNewLine:
            case CCCarrRet:
            case CCTab:
                continue;
        }
        break;
    }
    if (state.i < source.length) {
        throw new RJSONParseError(source, state, "Extra tokens at the end", state.i, source.length - state.i > 20
            ? source.substring(state.i, Math.min(state.i + 20, source.length)) +
                "..."
            : source.substring(state.i));
    }
    return result;
};
exports.parseRJSON = parseRJSON;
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
 * // → { name: "Alice", age: 28 }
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
 * // → "name"
 *
 * @example
 * stringifyRJSONKey("user.id");
 * // → "user.id"
 *
 * @example
 * stringifyRJSONKey("4user.name");
 * // → "'4user.name'"
 */
const stringifyRJSONKey = (key) => {
    if (key.length === 0) {
        return "";
    }
    {
        const charCode = key.charCodeAt(0);
        if (!isIdentifier0(charCode)) {
            return `'${key}'`;
        }
    }
    for (let i = 1; i < key.length; i++) {
        const charCode = key.charCodeAt(i);
        if (!isIdentifier1(charCode)) {
            return `'${key}'`;
        }
    }
    return key;
};
exports.stringifyRJSONKey = stringifyRJSONKey;
/**
 * Serializes a JavaScript array into RJSON array format `_( ... )_`.
 *
 * @param data - The array to serialize.
 * @returns RJSON string representing the array.
 *
 * @example
 * stringifyRJSONArray([1, "hello", true]);
 * // → "_(1,'hello',T)_"
 */
const stringifyRJSONArray = (data) => {
    if (data.length === 0)
        return "_()_";
    const e0 = data[0];
    let s = "_(" + (e0 === undefined ? "" : (0, exports.stringifyRJSON)(e0));
    const lastElement = data.length > 0 && data[data.length - 1] === undefined ? "," : "";
    for (let i = 1; i < data.length; i++) {
        const e = data[i];
        s += "," + (e === undefined ? "" : (0, exports.stringifyRJSON)(e));
    }
    s += lastElement + ")_";
    return s;
};
exports.stringifyRJSONArray = stringifyRJSONArray;
/**
 * Serializes a plain JavaScript object into RJSON object format `( ... )`.
 *
 * @param data - The object to serialize.
 * @returns RJSON string representing the object.
 *
 * @example
 * stringifyRJSONObject({ a: 1, b: "test" });
 * // → "(a:1,b:'test')"
 */
const stringifyRJSONObject = (data) => {
    const keys = Object.keys(data);
    if (keys.length === 0)
        return "()";
    const k0 = keys[0];
    const v0 = data[k0];
    let s = "(" + `${(0, exports.stringifyRJSONKey)(k0)}:${(0, exports.stringifyRJSON)(v0)}`;
    for (let i = 1; i < keys.length; i++) {
        const k = keys[i];
        const v = data[k];
        s += `,${(0, exports.stringifyRJSONKey)(k)}:${(0, exports.stringifyRJSON)(v)}`;
    }
    s += ")";
    return s;
};
exports.stringifyRJSONObject = stringifyRJSONObject;
/**
 * Serializes a mapped array – a dictionary where every key maps to the same value.
 * Output format: `~value(key1,key2,...)~`
 *
 * @param value - The value that each key maps to.
 * @param data - Array of keys (will be stringified using `stringifyRJSONKey`).
 * @returns RJSON string for the mapped array.
 *
 * @example
 * stringifyRJSONMappedArray(42, ["x", "y", "z"]);
 * // → "~42(x,y,z)~"
 *
 * @example
 * stringifyRJSONMappedArray({ a: true, b: 1 }, ["read", "write", "delete"]);
 * // → "~\(a:T,b:1)(read,write,delete)~"
 *
 * @example
 * stringifyRJSONMappedArray([, 1, ,], ["read", "write", "delete"]);
 * // → "~_(,1,,)_(read,write,delete)~"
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
 * stringifyRJSONText("It's fine");  // → '"It's fine"'
 */
const stringifyRJSONText = (data) => {
    if (data === "")
        return "''";
    let delim0Count = 0;
    let delim1Count = 0;
    let delim2Count = 0;
    for (let i = 0; i < data.length; i++) {
        const charCode = data.charCodeAt(i);
        switch (charCode) {
            case CCSTRSSingle:
                delim0Count++;
                break;
            case CCSTRSDouble:
                delim1Count++;
                break;
            case CCSTRSTick:
                delim2Count++;
                break;
        }
    }
    const delim = delim0Count === 0
        ? "'"
        : delim1Count === 0
            ? '"'
            : delim2Count === 0
                ? "`"
                : delim0Count < delim1Count
                    ? delim0Count < delim2Count
                        ? "'"
                        : "`"
                    : delim1Count < delim2Count
                        ? '"'
                        : "`";
    let s = delim;
    const delimCharCode = delim.charCodeAt(0);
    let lastI = 0;
    for (let i = 0; i < data.length; i++) {
        const charCode = data.charCodeAt(i);
        switch (charCode) {
            case CCEscape:
                s += data.substring(lastI, i) + "\\\\";
                lastI = i + 1;
                break;
            case delimCharCode:
                s += data.substring(lastI, i) + "\\" + delim;
                lastI = i + 1;
                break;
        }
    }
    if (lastI < data.length) {
        s += data.substring(lastI);
    }
    s += delim;
    return s;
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
 * stringifyRJSONNumber(123.456); // → "123.456"
 * stringifyRJSONNumber(1e20);    // → "1e+20" (if exponential is shorter)
 * stringifyRJSONNumber(NaN);     // → "N"
 * stringifyRJSONNumber(-0);     // → "-0"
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
        return String.fromCharCode(CCNaN);
    }
    else {
        // Infinity or -Infinity
        if (data < 0) {
            return "-" + String.fromCharCode(CCInf);
        }
        else {
            return String.fromCharCode(CCInf);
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
 * stringifyRJSONBoolean(true);  // → "T"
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
 *   Array: (a,b,c,...)
 *   Text: 'hello' | "your's" | `"wow"` | 'hello\'\"\`'
 *   Number: 0 | -123 | 3.1415 | 2.8e+100
 *   Boolean: T | F
 *   Undefined: U
 *   Null: N
 *   NaN: X
 *   Infinity: I
 *  -Infinity: -I
 *
 * @param data - The value to serialize (optional; `undefined` becomes `"U"`).
 * @returns RJSON string representation.
 *
 * @example
 * stringifyRJSON({ answer: 42, flag: true });
 * // → "(answer:42,flag:T)"
 *
 * @example
 * stringifyRJSON(undefined);   // → "U"
 * stringifyRJSON(null);        // → ""
 */
const stringifyRJSON = (data) => {
    if (data === undefined) {
        return "U";
    }
    else if (data === null) {
        return "N";
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? (0, exports.stringifyRJSONArray)(data)
                : (0, exports.stringifyRJSONObject)(data);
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
/**
 * Namespace containing all RJSON parsing and serialization functions.
 */
exports.RJSON = {
    parse: exports.parseRJSON,
    stringify: exports.stringifyRJSON,
    stringifyKey: exports.stringifyRJSONKey,
    stringifyObject: exports.stringifyRJSONObject,
    stringifyMappedArray: exports.stringifyRJSONMappedArray,
    stringifyText: exports.stringifyRJSONText,
    stringifyNumber: exports.stringifyRJSONNumber,
    stringifyBoolean: exports.stringifyRJSONBoolean,
};
/**
 * Default export: the {@link RJSON} namespace object.
 */
exports.default = exports.RJSON;
//# sourceMappingURL=index.js.map