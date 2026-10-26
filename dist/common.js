"use strict";
// src/common.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.CCNewLine = exports.CCSpace = exports.CCInf = exports.CCNaN = exports.CCUndefined = exports.CCNull = exports.CCFalse = exports.CCTrue = exports.CCValueSeparator = exports.CCKeyValueSeparator = exports.CCDecimalPoint = exports.CCPlus = exports.CCMinus = exports.CCe = exports.CCE = exports.CC9 = exports.CC0 = exports.CCDot = exports.CCUnderScore = exports.CCz = exports.CCa = exports.CCZ = exports.CCA = exports.CCFSlash = exports.CCEscape = exports.CCSTRSTick = exports.CCSTRSDouble = exports.CCSTRSSingle = exports.CCMappedEnd1 = exports.CCMappedEnd0 = exports.CCMappedStart1 = exports.CCMappedStart0 = exports.CCArrayEnd1 = exports.CCArrayEnd0 = exports.CCArrayStart1 = exports.CCArrayStart0 = exports.CCObjectEnd = exports.CCObjectStart = exports.CCSearchEntrySeparator = exports.CCSearchKeyValueSeparator = exports.CCSearchStart = exports.isValidIdentifier = exports.isIdentifier1 = exports.isIdentifier0 = exports.isDigit = exports.isAlpha = exports.stringPatterns = exports.DEFAULT_STRINGIFY_OPTIONS = exports.MAX_NO_INDENT_KEY_LENGTH = exports.MAX_NO_INDENT_LENGTH = void 0;
exports.CCTab = exports.CCCarrRet = void 0;
exports.escapeDoubleQuotes = escapeDoubleQuotes;
const types_1 = require("./types");
exports.MAX_NO_INDENT_LENGTH = 10;
exports.MAX_NO_INDENT_KEY_LENGTH = 5;
const ColorSeparator = types_1.Colors.Black;
const ColorSymbol = types_1.Colors.Black;
const ColorConst = types_1.Colors.Blue + types_1.Colors.Bold;
exports.DEFAULT_STRINGIFY_OPTIONS = {
    maxLineLength: 50,
    colors: {
        reset: types_1.Colors.Reset,
        escape: types_1.Colors.Cyan,
        quote: types_1.Colors.Black,
        text: types_1.Colors.Cyan + types_1.Colors.Bold,
        text_key: types_1.Colors.Black,
        key: types_1.Colors.Italic,
        number: types_1.Colors.Red + types_1.Colors.Bold,
        boolean: ColorConst,
        null: ColorConst,
        undefined: ColorConst + types_1.Colors.Blink,
        object_open: ColorSymbol,
        object_close: ColorSymbol,
        array_open: ColorSymbol,
        array_close: ColorSymbol,
        mapped_open: ColorSymbol,
        mapped_close: ColorSymbol,
        array_value_separator: ColorSeparator,
        object_entry_separator: ColorSeparator,
        object_key_value_separator: ColorSeparator,
    },
};
exports.stringPatterns = {
    // OpenAPI format: "date" - YYYY-MM-DD
    date: /^\d{4}-\d{2}-\d{2}$/,
    // OpenAPI format: "date-time" - ISO 8601
    "date-time": /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?$/,
    // OpenAPI format: "time" - HH:MM:SS.sssZ
    time: /^\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?$/,
    // OpenAPI format: "password" - Any string (no validation)
    password: /^[\s\S]*$/,
    // OpenAPI format: "email" - RFC 5322 (simplified)
    email: /^(?:[a-zA-Z0-9_.+-]+)@(?:[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})$/,
    // OpenAPI format: "hostname" - RFC 1123
    hostname: /^(?:[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/,
    // OpenAPI format: "ipv4" - 4 octets (0-255 not validated)
    ipv4: /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/,
    // OpenAPI format: "ipv6" - Standard IPv6
    ipv6: /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$|^::(?:[0-9a-fA-F]{1,4}:){0,5}[0-9a-fA-F]{1,4}$/,
    // OpenAPI format: "byte" - Hex-encoded bytes
    byte: /^(?:[0-9a-fA-F]{2})+$/,
    // OpenAPI format: "base64" - Base64 encoded
    base64: /^[A-Za-z0-9+/]{2,}={0,2}$/,
    // OpenAPI format: "binary" - Hex-encoded binary data
    binary: /^(?:[0-9a-fA-F]{2})+$/,
    // OpenAPI format: "uri" - URI reference
    uri: /^\w+:\/\/[^\/\s]*$/i,
    // OpenAPI format: "uuid" - UUID format (RFC 4122)
    uuid: /^[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$/i,
    // OpenAPI format: "url" - URL (OpenAPI 3.1+)
    url: /^\w+?:\/\/[^\/\s]+$/i,
};
function escapeDoubleQuotes(target) {
    let s = "";
    let j = 0;
    away: for (let i = 0; i < target.length; i++) {
        const chCode = target.charCodeAt(i);
        const i_1 = i + 1;
        switch (chCode) {
            case exports.CCSTRSDouble:
                s = `${s}${target.slice(j, i)}\\"`;
                j = i_1;
                continue away;
            case exports.CCEscape: {
                s = `${s}${target.slice(j, i)}\\\\`;
                j = i_1;
                continue away;
            }
        }
    }
    s = `${s}${target.slice(j)}`;
    return s;
}
/**
 * Check if charCode is alpha numeric
 */
const isAlpha = (charCode) => (charCode >= exports.CCa && charCode <= exports.CCz) || (charCode >= exports.CCA && charCode <= exports.CCZ);
exports.isAlpha = isAlpha;
/**
 * Check if charCode is digit
 */
const isDigit = (charCode) => charCode >= exports.CC0 && charCode <= exports.CC9;
exports.isDigit = isDigit;
/**
 * Check if charCode is valid initial identifier
 */
const isIdentifier0 = (charCode) => (0, exports.isAlpha)(charCode) || charCode === exports.CCUnderScore;
exports.isIdentifier0 = isIdentifier0;
/**
 * Check if charCode is valid non-initial identifier
 */
const isIdentifier1 = (charCode) => (0, exports.isAlpha)(charCode) || (0, exports.isDigit)(charCode) || charCode === exports.CCUnderScore;
exports.isIdentifier1 = isIdentifier1;
/**
 * Check if key is valid identifier string. NOTE: matches dots too
 */
const isValidIdentifier = (key) => {
    if (!key || !(0, exports.isIdentifier0)(key.charCodeAt(0))) {
        return false;
    }
    for (let i = 1; i < key.length; i++) {
        const chCode = key.charCodeAt(i);
        if (!(0, exports.isIdentifier1)(chCode) && chCode !== exports.CCDot) {
            return false;
        }
    }
    return true;
};
exports.isValidIdentifier = isValidIdentifier;
/**
 * Character codes
 */
exports.CCSearchStart = "?".charCodeAt(0);
exports.CCSearchKeyValueSeparator = "=".charCodeAt(0);
exports.CCSearchEntrySeparator = "&".charCodeAt(0);
exports.CCObjectStart = "(".charCodeAt(0);
exports.CCObjectEnd = ")".charCodeAt(0);
exports.CCArrayStart0 = "_".charCodeAt(0);
exports.CCArrayStart1 = "(".charCodeAt(0);
exports.CCArrayEnd0 = ")".charCodeAt(0);
exports.CCArrayEnd1 = "_".charCodeAt(0);
exports.CCMappedStart0 = "~".charCodeAt(0);
exports.CCMappedStart1 = "(".charCodeAt(0);
exports.CCMappedEnd0 = ")".charCodeAt(0);
exports.CCMappedEnd1 = "~".charCodeAt(0);
exports.CCSTRSSingle = "'".charCodeAt(0);
exports.CCSTRSDouble = '"'.charCodeAt(0);
exports.CCSTRSTick = "`".charCodeAt(0);
exports.CCEscape = "\\".charCodeAt(0);
exports.CCFSlash = "/".charCodeAt(0);
exports.CCA = "A".charCodeAt(0);
exports.CCZ = "Z".charCodeAt(0);
exports.CCa = "a".charCodeAt(0);
exports.CCz = "z".charCodeAt(0);
exports.CCUnderScore = "_".charCodeAt(0);
exports.CCDot = ".".charCodeAt(0);
exports.CC0 = "0".charCodeAt(0);
exports.CC9 = "9".charCodeAt(0);
exports.CCE = "E".charCodeAt(0);
exports.CCe = "e".charCodeAt(0);
exports.CCMinus = "-".charCodeAt(0);
exports.CCPlus = "+".charCodeAt(0);
exports.CCDecimalPoint = ".".charCodeAt(0);
exports.CCKeyValueSeparator = ":".charCodeAt(0);
exports.CCValueSeparator = ",".charCodeAt(0);
exports.CCTrue = "T".charCodeAt(0);
exports.CCFalse = "F".charCodeAt(0);
exports.CCNull = "N".charCodeAt(0);
exports.CCUndefined = "U".charCodeAt(0);
exports.CCNaN = "X".charCodeAt(0);
exports.CCInf = "I".charCodeAt(0);
exports.CCSpace = " ".charCodeAt(0);
exports.CCNewLine = "\n".charCodeAt(0);
exports.CCCarrRet = "\r".charCodeAt(0);
exports.CCTab = "\t".charCodeAt(0);
//# sourceMappingURL=common.js.map