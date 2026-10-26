// src/common.ts

import { Colors, ColorSettings, SchemaStringType, StringifyOptions } from "./types";

export const MAX_NO_INDENT_LENGTH = 10;
export const MAX_NO_INDENT_KEY_LENGTH = 5;
const ColorSeparator = Colors.Black;
const ColorSymbol = Colors.Black;
const ColorConst = Colors.Blue+Colors.Bold;
export const DEFAULT_STRINGIFY_OPTIONS: Readonly<Required<StringifyOptions>> = {
  maxLineLength: 50,
  colors: {
    reset: Colors.Reset,
    escape: Colors.Cyan,
    quote: Colors.Black,
    text: Colors.Cyan+Colors.Bold,
    text_key: Colors.Black,
    key: Colors.Italic,
    number: Colors.Red+Colors.Bold,
    boolean: ColorConst,
    null: ColorConst,
    undefined: ColorConst+Colors.Blink,
    object_open: ColorSymbol,
    object_close: ColorSymbol,
    array_open: ColorSymbol,
    array_close: ColorSymbol,
    mapped_open: ColorSymbol,
    mapped_close: ColorSymbol,
    array_value_separator: ColorSeparator,
    object_entry_separator: ColorSeparator,
    object_key_value_separator: ColorSeparator,
  } as ColorSettings,
};

export const stringPatterns: Record<SchemaStringType, RegExp> = {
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
  hostname:
    /^(?:[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/,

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

export function escapeDoubleQuotes(target: string) {
  let s = "";
  let j = 0;
  away: for (let i = 0; i < target.length; i++) {
    const chCode = target.charCodeAt(i);
    const i_1 = i + 1;
    switch (chCode) {
      case CCSTRSDouble:
        s = `${s}${target.slice(j, i)}\\"`;
        j = i_1;
        continue away;
      case CCEscape: {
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
export const isAlpha = (charCode: number): boolean =>
  (charCode >= CCa && charCode <= CCz) || (charCode >= CCA && charCode <= CCZ);

/**
 * Check if charCode is digit
 */
export const isDigit = (charCode: number): boolean =>
  charCode >= CC0 && charCode <= CC9;

/**
 * Check if charCode is valid initial identifier
 */
export const isIdentifier0 = (charCode: number): boolean =>
  isAlpha(charCode) || charCode === CCUnderScore;

/**
 * Check if charCode is valid non-initial identifier
 */
export const isIdentifier1 = (charCode: number): boolean =>
  isAlpha(charCode) || isDigit(charCode) || charCode === CCUnderScore;

/**
 * Check if key is valid identifier string. NOTE: matches dots too
 */
export const isValidIdentifier = (key: string) => {
  if (!key || !isIdentifier0(key.charCodeAt(0))) {
    return false;
  }
  for (let i = 1; i < key.length; i++) {
    const chCode = key.charCodeAt(i);
    if (!isIdentifier1(chCode) && chCode !== CCDot) {
      return false;
    }
  }
  return true;
};

/**
 * Character codes
 */

export const CCSearchStart = "?".charCodeAt(0);
export const CCSearchKeyValueSeparator = "=".charCodeAt(0);
export const CCSearchEntrySeparator = "&".charCodeAt(0);
export const CCObjectStart = "(".charCodeAt(0);
export const CCObjectEnd = ")".charCodeAt(0);
export const CCArrayStart0 = "_".charCodeAt(0);
export const CCArrayStart1 = "(".charCodeAt(0);
export const CCArrayEnd0 = ")".charCodeAt(0);
export const CCArrayEnd1 = "_".charCodeAt(0);
export const CCMappedStart0 = "~".charCodeAt(0);
export const CCMappedStart1 = "(".charCodeAt(0);
export const CCMappedEnd0 = ")".charCodeAt(0);
export const CCMappedEnd1 = "~".charCodeAt(0);
export const CCSTRSSingle = "'".charCodeAt(0);
export const CCSTRSDouble = '"'.charCodeAt(0);
export const CCSTRSTick = "`".charCodeAt(0);
export const CCEscape = "\\".charCodeAt(0);
export const CCFSlash = "/".charCodeAt(0);
export const CCA = "A".charCodeAt(0);
export const CCZ = "Z".charCodeAt(0);
export const CCa = "a".charCodeAt(0);
export const CCz = "z".charCodeAt(0);
export const CCUnderScore = "_".charCodeAt(0);
export const CCDot = ".".charCodeAt(0);
export const CC0 = "0".charCodeAt(0);
export const CC9 = "9".charCodeAt(0);
export const CCE = "E".charCodeAt(0);
export const CCe = "e".charCodeAt(0);
export const CCMinus = "-".charCodeAt(0);
export const CCPlus = "+".charCodeAt(0);
export const CCDecimalPoint = ".".charCodeAt(0);
export const CCKeyValueSeparator = ":".charCodeAt(0);
export const CCValueSeparator = ",".charCodeAt(0);
export const CCTrue = "T".charCodeAt(0);
export const CCFalse = "F".charCodeAt(0);
export const CCNull = "N".charCodeAt(0);
export const CCUndefined = "U".charCodeAt(0);
export const CCNaN = "X".charCodeAt(0);
export const CCInf = "I".charCodeAt(0);
export const CCSpace = " ".charCodeAt(0);
export const CCNewLine = "\n".charCodeAt(0);
export const CCCarrRet = "\r".charCodeAt(0);
export const CCTab = "\t".charCodeAt(0);
