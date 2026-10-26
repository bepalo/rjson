// src/base.ts

/**
 * @bepalo/rjson
 * A compact, URL-friendly serialization format that is smaller than JSON while remaining human-readable and fast to parse.
 *
 * @author Natnael Eshetu
 *
 */

import {
  Skip,
  ValidKey,
  ValidData,
  Replacer,
  StringifyOptions,
  Colors,
} from "./types.ts";
import {
  CCDot,
  CCNaN,
  CCInf,
  escapeDoubleQuotes,
  isIdentifier0,
  isIdentifier1,
  MAX_NO_INDENT_LENGTH,
  DEFAULT_STRINGIFY_OPTIONS,
} from "./common.ts";
export * from "./types.ts";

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
export const stringifyCRJSONKey = (
  key: ValidKey,
  options: Required<StringifyOptions>,
): string => {
  const { colors: c } = options;
  if (key.length === 0) {
    return "";
  }
  {
    const charCode = key.charCodeAt(0);
    if (!isIdentifier0(charCode)) {
      const escapedKey = escapeDoubleQuotes(key);
      (options as any)._keyLength = escapedKey.length;
      return `${c.quote}"${Colors.Reset}${c.text_key}${escapedKey}${Colors.Reset}${c.quote}"${Colors.Reset}`;
    }
  }
  for (let i = 1; i < key.length; i++) {
    const charCode = key.charCodeAt(i);
    if (!isIdentifier1(charCode) && charCode !== CCDot) {
      const escapedKey = escapeDoubleQuotes(key);
      (options as any)._keyLength = escapedKey.length;
      return `${c.quote}"${Colors.Reset}${c.text_key}${escapedKey}${Colors.Reset}${c.quote}"${Colors.Reset}`;
    }
  }
  (options as any)._keyLength = key.length;
  return `${c.key}${key}${Colors.Reset}`;
};

const stringifyCRJSONArray_ = (
  data: (ValidData | ValidData[])[],
  options: Required<StringifyOptions>,
): string => {
  const { colors: c } = options;
  if (data.length === 0)
    return `${c.array_open}_(${Colors.Reset}${c.array_close})_${Colors.Reset}`;
  const e0 = data[0];
  const v0 = e0 === undefined ? "" : stringifyCRJSON_(e0, options);
  let s = `${c.array_open}_(${Colors.Reset}${v0}`;
  const lastElement =
    data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
  for (let i = 1; i < data.length; i++) {
    const e = data[i];
    const v = e === undefined ? "" : stringifyCRJSON_(e, options);
    s = `${s}${c.array_value_separator},${Colors.Reset}${v}`;
  }
  s = `${s}${lastElement}${c.array_close})_${Colors.Reset}`;
  return s;
};

export const stringifyCRJSONArray__ = (
  data: (ValidData | ValidData[])[],
  indent: string,
  prevIndent: string,
  options: Required<StringifyOptions>,
): string => {
  const { colors: c } = options;
  if (data.length === 0)
    return `${c.array_open}_(${Colors.Reset}${c.array_close})_${Colors.Reset}`;
  const noIndent =
    data.length <= MAX_NO_INDENT_LENGTH &&
    data.findIndex((e) => typeof e === "object") < 0;
  const ind = prevIndent + indent;
  const nlInd = noIndent ? " " : "\n" + ind;
  const e0 = data[0];
  const v0 =
    e0 === undefined ? "" : stringifyCRJSON__(e0, indent, ind, options);
  let s = `${c.array_open}_(${Colors.Reset}${nlInd}${v0}`;
  const lastElement =
    data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
  for (let i = 1; i < data.length; i++) {
    const e = data[i];
    const v = e === undefined ? "" : stringifyCRJSON__(e, indent, ind, options);
    s = `${s}${c.array_value_separator},${Colors.Reset}${nlInd}${v}`;
  }
  s = `${s}${lastElement}${noIndent ? " " : "\n" + prevIndent}${c.array_close})_${Colors.Reset}`;
  return s;
};

const stringifyCRJSONArray_replacer = (
  data: (ValidData | ValidData[])[],
  replacer: Replacer,
  options: Required<StringifyOptions>,
): string => {
  const { colors: c } = options;
  if (data.length === 0)
    return `${c.array_open}_(${Colors.Reset}${c.array_close})_${Colors.Reset}`;
  const e0 = data[0];
  const v0 =
    e0 === undefined ? "" : stringifyCRJSON(e0, replacer, undefined, options);
  let s = `${c.array_open}_(${Colors.Reset}${v0}`;
  const lastElement =
    data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
  for (let i = 1; i < data.length; i++) {
    const e = data[i];
    const v =
      e === undefined ? "" : stringifyCRJSON(e, replacer, undefined, options);
    s = `${s}${c.array_value_separator},${Colors.Reset}${v}`;
  }
  s = `${s}${lastElement}${c.array_close})_${Colors.Reset}`;
  return s;
};

export const stringifyCRJSONArray__replacer = (
  data: (ValidData | ValidData[])[],
  replacer: Replacer,
  indent: string,
  prevIndent: string,
  options: Required<StringifyOptions>,
): string => {
  const { colors: c } = options;
  if (data.length === 0)
    return `${c.array_open}_(${Colors.Reset}${c.array_close})_${Colors.Reset}`;
  const noIndent =
    data.length <= MAX_NO_INDENT_LENGTH &&
    data.findIndex((e) => typeof e === "object") < 0;
  const ind = prevIndent + indent;
  const nlInd = noIndent ? " " : "\n" + ind;
  const e0 = data[0];
  const v0 =
    e0 === undefined
      ? ""
      : stringifyCRJSON__replacer(e0, replacer, indent, ind, options);
  let s = `${c.array_open}_(${Colors.Reset}${nlInd}${v0}`;
  const lastElement =
    data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
  for (let i = 1; i < data.length; i++) {
    const e = data[i];
    const v =
      e === undefined
        ? ""
        : stringifyCRJSON__replacer(e, replacer, indent, ind, options);
    s = `${s}${c.array_value_separator},${Colors.Reset}${nlInd}${v}`;
  }
  s = `${s}${lastElement}${noIndent ? " " : "\n" + prevIndent}${c.array_close})_${Colors.Reset}`;
  return s;
};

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
export const stringifyCRJSONArray = (
  data: (ValidData | ValidData[])[],
  replacer?: Replacer | null,
  indent?: string,
  options?: StringifyOptions,
): string => {
  const options_ = {
    ...DEFAULT_STRINGIFY_OPTIONS,
    ...options,
  } as Required<StringifyOptions>;
  switch ((Number(replacer != null) << 1) | Number(indent != null)) {
    case 0x00:
      return stringifyCRJSONArray_(data, options_);
    case 0x01:
      return stringifyCRJSONArray__(data, indent!, "", options_);
    case 0x10:
      return stringifyCRJSONArray_replacer(data, replacer!, options_);
    case 0x11:
    default:
      return stringifyCRJSONArray__replacer(
        data,
        replacer!,
        indent!,
        "",
        options_,
      );
  }
};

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
export const stringifyCRJSONObject = (
  data: Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
  replacer?: Replacer | null,
  indent?: string,
  options?: StringifyOptions,
): string => {
  const options_ = {
    ...DEFAULT_STRINGIFY_OPTIONS,
    ...options,
  } as Required<StringifyOptions>;
  switch ((Number(replacer != null) << 1) | Number(indent != null)) {
    case 0x00:
      return stringifyCRJSONObject_(data, options_);
    case 0x01:
      return stringifyCRJSONObject__(data, indent!, "", options_);
    case 0x10:
      return stringifyCRJSONObject_replacer(data, replacer!, options_);
    case 0x11:
    default:
      return stringifyCRJSONObject__replacer(
        data,
        replacer!,
        indent!,
        "",
        options_,
      );
  }
};

const stringifyCRJSONObject_ = (
  data: Record<string, ValidData | (ValidData | ValidData[])[]>,
  options: Required<StringifyOptions>,
): string => {
  const { colors: c } = options;
  const keys = Object.keys(data);
  if (keys.length === 0)
    return `${c.object_open}(${Colors.Reset}${c.object_close})${Colors.Reset}`;
  const k0 = keys[0];
  const v0 = data[k0];
  let s = `${c.object_open}(${Colors.Reset}${stringifyCRJSONKey(k0, options)}:${stringifyCRJSON_(v0, options)}`;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    const v = data[k];
    s = `${s}${c.object_entry_separator},${Colors.Reset}${stringifyCRJSONKey(k, options)}${c.object_key_value_separator}:${Colors.Reset}${stringifyCRJSON_(v, options)}`;
  }
  s = `${s}${c.object_close})${Colors.Reset}`;
  return s;
};

const stringifyCRJSONObject_replacer = (
  data: Record<string, ValidData | (ValidData | ValidData[])[]>,
  replacer: Replacer,
  options: Required<StringifyOptions>,
): string => {
  const { colors: c } = options;
  const keys = Object.keys(data);
  if (keys.length === 0)
    return `${c.object_open}(${Colors.Reset}${c.object_close})${Colors.Reset}`;
  const getValue =
    typeof replacer === "function"
      ? (key: ValidKey) => replacer(key, data[key])
      : Array.isArray(replacer)
        ? (key: ValidKey) => (replacer.includes(key) ? data[key] : Skip)
        : (key: ValidKey) => data[key];
  let s = `${c.object_open}(${Colors.Reset}`;
  let sep = "";
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const v = getValue(k);
    if (v === Skip) {
      continue;
    }
    s = `${s}${c.object_entry_separator}${sep}${Colors.Reset}${stringifyCRJSONKey(k, options)}${c.object_key_value_separator}:${Colors.Reset}${stringifyCRJSON_(v, options)}`;
    if (sep.length === 0) {
      sep = ",";
    }
  }
  s = `${s}${c.object_close})${Colors.Reset}`;
  return s;
};

const stringifyCRJSONObject__ = (
  data: Record<string, ValidData | (ValidData | ValidData[])[]>,
  indent: string,
  prevIndent: string,
  options: Required<StringifyOptions>,
): string => {
  const { maxLineLength, colors: c } = options;
  const keys = Object.keys(data);
  if (keys.length === 0) {
    (options as any)._valueLength = 2;
    return `${c.object_open}(${Colors.Reset}${c.object_close})${Colors.Reset}`;
  }
  const _keyPreLength =
    (options as any)._keyPreLength ?? prevIndent.length + indent.length;
  let totalLength = 2;
  const stringifiedKeys = {} as any;
  const stringifiedValues = {} as any;
  let containsObject = false;
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const value = data[key];
    const sk = stringifyCRJSONKey(key, options);
    totalLength += (options as any)._keyLength + (key.length > 1 ? 4 : 3);
    stringifiedKeys[key] = sk;
    switch (typeof value) {
      case "object": {
        (options as any)._keyPreLength =
          _keyPreLength +
          (options as any)._keyLength +
          (key.length > 1 ? 2 : 1);
        const sv = stringifyCRJSON_(value, options);
        stringifiedValues[key] = sv;
        containsObject = true;
        totalLength += (options as any)._valueLength ?? 0;
        continue;
      }
      case "string":
      case "number":
      case "boolean":
      case "undefined":
      default: {
        const sv = stringifyCRJSON_(value, options);
        stringifiedValues[key] = sv;
        totalLength += (options as any)._valueLength ?? 0;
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
  let s = `${c.object_open}(${Colors.Reset}${nlInd}${stringifiedKeys[k0]}${c.object_key_value_separator}:${Colors.Reset} ${v0}`;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    const v = noIndent
      ? stringifiedValues[k]
      : stringifyCRJSON__(data[k], indent, ind, options);
    s = `${s}${c.object_entry_separator},${Colors.Reset}${nlInd}${stringifiedKeys[k]}${c.object_key_value_separator}:${Colors.Reset} ${v}`;
  }
  s = `${s}${noIndent ? " " : "\n" + prevIndent}${c.object_close})${Colors.Reset}`;
  (options as any)._valueLength = totalLength;
  (options as any)._keyPreLength = undefined;
  return s;
};

const stringifyCRJSONObject__replacer = (
  data: Record<string, ValidData | (ValidData | ValidData[])[]>,
  replacer: Replacer,
  indent: string,
  prevIndent: string,
  options: Required<StringifyOptions>,
): string => {
  const { maxLineLength, colors: c } = options;
  const keys = Object.keys(data);
  if (keys.length === 0) {
    (options as any)._valueLength = 2;
    return `${c.object_open}(${Colors.Reset}${c.object_close})${Colors.Reset}`;
  }
  const _keyPreLength =
    (options as any)._keyPreLength ?? prevIndent.length + indent.length;
  let totalLength = 2;
  const getValue =
    typeof replacer === "function"
      ? (key: ValidKey) => replacer(key, data[key])
      : Array.isArray(replacer)
        ? (key: ValidKey) => (replacer.includes(key) ? data[key] : Skip)
        : (key: ValidKey) => data[key];
  const stringifiedKeys = {} as any;
  const stringifiedValues = {} as any;
  let containsObject = false;
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const value = data[key];
    const sk = stringifyCRJSONKey(key, options);
    totalLength += (options as any)._keyLength + (key.length > 1 ? 4 : 3);
    stringifiedKeys[key] = sk;
    switch (typeof value) {
      case "object": {
        (options as any)._keyPreLength =
          _keyPreLength +
          (options as any)._keyLength +
          (key.length > 1 ? 2 : 1);
        const sv = stringifyCRJSON_(value, options);
        stringifiedValues[key] = sv;
        containsObject = true;
        totalLength += (options as any)._valueLength ?? 0;
        continue;
      }
      case "string":
      case "number":
      case "boolean":
      case "undefined":
      default: {
        const sv = stringifyCRJSON_(value, options);
        stringifiedValues[key] = sv;
        totalLength += (options as any)._valueLength ?? 0;
      }
    }
  }
  const lineLength = totalLength + _keyPreLength;
  const noIndent = !containsObject && lineLength <= maxLineLength;
  const ind = prevIndent + indent;
  const nlInd = noIndent ? " " : "\n" + ind;
  const k0 = keys[0];
  let s = `${c.object_open}(${Colors.Reset}${nlInd}${stringifiedKeys[k0]}${c.object_key_value_separator}:${Colors.Reset} ${stringifiedValues[k0]}`;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    const v = noIndent
      ? stringifiedValues[k]
      : stringifyCRJSON__(getValue(k), indent, ind, options);
    s = `${s}${c.object_entry_separator},${Colors.Reset}${nlInd}${stringifiedKeys[k]}${c.object_key_value_separator}:${Colors.Reset} ${v}`;
  }
  s = `${s}${noIndent ? " " : "\n" + prevIndent}${c.object_close})${Colors.Reset}`;
  (options as any)._valueLength = totalLength;
  (options as any)._keyPreLength = undefined;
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
export const stringifyCRJSONMappedArray = (
  value: ValidData | (ValidData | ValidData[])[],
  data: ValidKey[],
  options?: StringifyOptions,
): string => {
  const options_ = {
    ...DEFAULT_STRINGIFY_OPTIONS,
    ...options,
  } as Required<StringifyOptions>;
  const { colors: c } = options_;
  const escape = typeof value === "object" && !Array.isArray(value) ? "\\" : "";
  if (data.length === 0) {
    return `${c.mapped_open}~${Colors.Reset}${c.escape}${escape}${Colors.Reset}${stringifyCRJSON(value, undefined, undefined, options_)}${c.mapped_open}(${c.mapped_close})~${Colors.Reset}`;
  }
  let s = `${c.mapped_open}~${Colors.Reset}${escape}${stringifyCRJSON(value, undefined, undefined, options_)}${c.mapped_open}(${Colors.Reset}${stringifyCRJSONKey(String(data[0]), options_)}`;
  for (let i = 1; i < data.length; i++) {
    s += `${c.array_value_separator},${Colors.Reset}${stringifyCRJSONKey(String(data[i]), options_)}${Colors.Reset}`;
  }
  s = `${s}${c.mapped_close})~${Colors.Reset}`;
  return s;
  // return `~${escape}${stringifyCRJSON(value)}(${data.map((d) => stringifyCRJSONKey(String(d))).join(",")})~`;
};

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
export const stringifyCRJSONText = (
  data: string,
  options?: StringifyOptions,
): string => {
  const c = options?.colors ?? DEFAULT_STRINGIFY_OPTIONS.colors;
  if (!data) {
    return `${c.quote}""${Colors.Reset}`;
  }
  const escaped = escapeDoubleQuotes(data);
  return `${c.quote}"${Colors.Reset}${c.text}${escaped}${Colors.Reset}${c.quote}"${Colors.Reset}`;
};

const stringifyCRJSONText_ = (
  data: string,
  options: Required<StringifyOptions>,
): string => {
  const { colors: c } = options;
  if (!data) {
    (options as any)._valueLength = 2;
    return `${c.quote}""${Colors.Reset}`;
  }
  const escaped = escapeDoubleQuotes(data);
  (options as any)._valueLength = escaped.length + 2;
  return `${c.quote}"${Colors.Reset}${c.text}${escaped}${Colors.Reset}${c.quote}"${Colors.Reset}`;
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
export const stringifyCRJSONNumber = (
  data: number,
  options?: StringifyOptions,
): string => {
  const c = options?.colors ?? DEFAULT_STRINGIFY_OPTIONS.colors;
  let result;
  if (Number.isFinite(data)) {
    if (data === 0) {
      result = Object.is(data, -0) ? "-0" : "0";
    } else {
      result = data.toString();
    }
  } else if (isNaN(data)) {
    result = String.fromCharCode(CCNaN);
  } else {
    // Infinity or -Infinity
    if (data < 0) {
      result = "-" + String.fromCharCode(CCInf);
    } else {
      result = String.fromCharCode(CCInf);
    }
  }
  return `${c.number}${result}${Colors.Reset}`;
};

const stringifyCRJSONNumber_ = (
  data: number,
  options: Required<StringifyOptions>,
): string => {
  const { colors: c } = options;
  let result;
  if (Number.isFinite(data)) {
    if (data === 0) {
      result = Object.is(data, -0) ? "-0" : "0";
    } else {
      result = data.toString();
    }
  } else if (isNaN(data)) {
    result = String.fromCharCode(CCNaN);
  } else {
    // Infinity or -Infinity
    if (data < 0) {
      result = "-" + String.fromCharCode(CCInf);
    } else {
      result = String.fromCharCode(CCInf);
    }
  }
  (options as any)._valueLength = result.length;
  return `${c.number}${result}${Colors.Reset}`;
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
export const stringifyCRJSONBoolean = (
  data: boolean,
  options?: StringifyOptions,
): string => {
  const c = options?.colors ?? DEFAULT_STRINGIFY_OPTIONS.colors;
  return `${c.boolean}${data ? "T" : "F"}${Colors.Reset}`;
};

const stringifyCRJSONBoolean_ = (
  data: boolean,
  options: Required<StringifyOptions>,
): string => {
  const { colors: c } = options;
  (options as any)._valueLength = 1;
  return `${c.boolean}${data ? "T" : "F"}${Colors.Reset}`;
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
export const stringifyCRJSON = (
  data?: ValidData | (ValidData | ValidData[])[],
  replacer?: Replacer | null,
  indent?: string | number,
  options?: StringifyOptions,
): string => {
  const options_ = {
    ...DEFAULT_STRINGIFY_OPTIONS,
    ...options,
  } as Required<StringifyOptions>;
  const { colors: c } = options_;
  if (data === undefined) {
    return `${c.undefined}U${Colors.Reset}`;
  } else if (data === null) {
    return `${c.null}N${Colors.Reset}`;
  }
  switch (typeof data) {
    case "object":
      return Array.isArray(data)
        ? stringifyCRJSONArray(
            data,
            replacer,
            typeof indent === "number" ? " ".repeat(indent) : indent,
            options_,
          )
        : typeof data.toJSON === "function"
          ? stringifyCRJSON(data.toJSON(), replacer, indent, options)
          : stringifyCRJSONObject(
              data as Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
              replacer,
              typeof indent === "number" ? " ".repeat(indent) : indent,
              options_,
            );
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

const stringifyCRJSON_ = (
  data: ValidData | (ValidData | ValidData[])[],
  options: Required<StringifyOptions>,
): string => {
  const { colors: c } = options;
  if (data === undefined) {
    return `${c.undefined}U${Colors.Reset}`;
  } else if (data === null) {
    return `${c.null}N${Colors.Reset}`;
  }
  switch (typeof data) {
    case "object":
      return Array.isArray(data)
        ? stringifyCRJSONArray_(data, options)
        : typeof data.toJSON === "function"
          ? stringifyCRJSON_(data.toJSON(), options)
          : stringifyCRJSONObject_(
              data as Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
              options,
            );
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

const stringifyCRJSON__ = (
  data: ValidData | (ValidData | ValidData[])[],
  indent: string,
  prevIndent: string,
  options: Required<StringifyOptions>,
): string => {
  const { colors: c } = options;
  if (data === undefined) {
    return `${c.undefined}U${Colors.Reset}`;
  } else if (data === null) {
    return `${c.null}N${Colors.Reset}`;
  }
  switch (typeof data) {
    case "object":
      return Array.isArray(data)
        ? stringifyCRJSONArray__(data, indent, prevIndent, options)
        : typeof data.toJSON === "function"
          ? stringifyCRJSON__(data.toJSON(), indent, prevIndent, options)
          : stringifyCRJSONObject__(
              data as Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
              indent,
              prevIndent,
              options,
            );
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

const stringifyCRJSON__replacer = (
  data: ValidData | (ValidData | ValidData[])[],
  replacer: Replacer,
  indent: string,
  prevIndent: string,
  options: Required<StringifyOptions>,
): string => {
  const { colors: c } = options;
  if (data === undefined) {
    return `${c.undefined}U${Colors.Reset}`;
  } else if (data === null) {
    return `${c.null}N${Colors.Reset}`;
  }
  switch (typeof data) {
    case "object":
      return Array.isArray(data)
        ? stringifyCRJSONArray__replacer(
            data,
            replacer,
            indent,
            prevIndent,
            options,
          )
        : typeof data.toJSON === "function"
          ? stringifyCRJSON__replacer(
              data.toJSON(),
              replacer,
              indent,
              prevIndent,
              options,
            )
          : stringifyCRJSONObject__replacer(
              data as Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
              replacer,
              indent,
              prevIndent,
              options,
            );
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
export const CRJSON = {
  Skip,
  stringify: stringifyCRJSON,
  stringifyKey: stringifyCRJSONKey,
  stringifyObject: stringifyCRJSONObject,
  stringifyMappedArray: stringifyCRJSONMappedArray,
  stringifyArray: stringifyCRJSONArray,
  stringifyText: stringifyCRJSONText,
  stringifyNumber: stringifyCRJSONNumber,
  stringifyBoolean: stringifyCRJSONBoolean,
};
