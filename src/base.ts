// src/base.ts

/**
 * @bepalo/rjson
 * A compact, URL-friendly serialization format that is smaller than JSON while remaining human-readable and fast to parse.
 *
 * @author Natnael Eshetu
 *
 */

import { Skip, ValidKey, ValidData, ValidValue, Replacer } from "./types.ts";
import {
  CCObjectStart,
  CCObjectEnd,
  CCArrayStart0,
  CCArrayStart1,
  CCArrayEnd0,
  CCArrayEnd1,
  CCMappedStart0,
  CCMappedStart1,
  CCMappedEnd0,
  CCMappedEnd1,
  CCSTRSSingle,
  CCSTRSDouble,
  CCSTRSTick,
  CCEscape,
  CCFSlash,
  CCA,
  CCZ,
  CCa,
  CCz,
  CCUnderScore,
  CCDot,
  CC0,
  CC9,
  CCE,
  CCe,
  CCMinus,
  CCPlus,
  CCDecimalPoint,
  CCKeyValueSeparator,
  CCValueSeparator,
  CCTrue,
  CCFalse,
  CCNull,
  CCUndefined,
  CCNaN,
  CCInf,
  CCSpace,
  CCNewLine,
  CCCarrRet,
  CCTab,
  escapeDoubleQuotes,
  CCSearchStart,
  CCSearchKeyValueSeparator,
  CCSearchEntrySeparator,
  isIdentifier0,
  isIdentifier1,
  isDigit,
  MAX_NO_INDENT_LENGTH,
  MAX_NO_INDENT_KEY_LENGTH,
} from "./common.ts";
export * from "./types.ts";

/**
 * @property {boolean} [keyOptions.noText] - If true, quoted string keys are not allowed i.e. invalid identifier keys.
 * @property {boolean} [keyOptions.noEmpty] - If true, empty keys are not allowed.
 */
interface ParseRJSONOptions {
  keyOptions?: {
    noEmpty?: boolean;
    noText?: boolean;
    noDots?: boolean;
  };
}

/**
 * Configuration state for the RJSON parser.
 * @type {Object} ParseRJSONState
 * @property {number} start - Start index in the source string (inclusive).
 * @property {number} end - End index in the source string (exclusive).
 * @property {number} i - Current parsing position.
 * @property {boolean} [keyOptions.noEmpty] - If true, empty keys are not allowed.
 * @property {boolean} [keyOptions.noText] - If true, quoted string keys are not allowed i.e. invalid identifier keys.
 * @property {boolean} [keyOptions.noDots] - If true, dots in keys are not allowed.
 */
interface ParseRJSONState {
  start: number;
  end: number;
  i: number;
  keyOptions: {
    noEmpty?: boolean;
    noText?: boolean;
    noDots?: boolean;
  };
}

const defaultKeyOptions = Object.freeze({
  noEmpty: false,
  noText: false,
  noDots: false,
});

/**
 * Skip whitespaces and comments
 */
const skipWhiteSpaceAndComments = (source: string, state: ParseRJSONState) => {
  away: for (; state.i < state.end; state.i++) {
    const charCode = source.charCodeAt(state.i);
    switch (charCode) {
      case CCNewLine:
      case CCCarrRet:
      case CCSpace:
      case CCTab:
        continue away;
      case CCFSlash: {
        if (source.charCodeAt(state.i + 1) === CCFSlash) {
          for (state.i = state.i + 2; state.i < state.end; state.i++) {
            const nextCharCode = source.charCodeAt(state.i);
            if (nextCharCode === CCNewLine) {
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
const parseRJSONKey = (
  source: string,
  state: ParseRJSONState,
  separatorCharCode: number,
  endCharCode: number,
): ValidKey => {
  skipWhiteSpaceAndComments(source, state);
  const { noEmpty, noText, noDots } = state.keyOptions ?? defaultKeyOptions;
  let i = state.i;
  let key = "";
  let parsed = false;
  // first char
  const _ccDot = noDots ? 0 : CCDot;
  const _ccNoDot = noDots ? CCDot : 0;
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
      case CCSTRSSingle:
      case CCSTRSDouble:
      case CCSTRSTick: {
        parsed = true;
        const delim = charCode;
        const s = ++i;
        if (source.charCodeAt(i) === delim) {
          if (noEmpty) {
            throw new RJSONParseError(source, "Empty key forbidden", i, i + 1);
          }
          state.i = ++i;
          break;
        } else {
          let j = s;
          if (noText && !isIdentifier0(source.charCodeAt(i))) {
            throw new RJSONParseError(
              source,
              "Invalid key start token",
              i,
              i + 1,
            );
          }
          away: for (; i < state.end; i++) {
            const charCode = source.charCodeAt(i);
            switch (charCode) {
              case CCEscape: {
                switch (source.charCodeAt(i + 1)) {
                  case delim:
                  case CCEscape:
                    key += source.substring(j, i);
                    j = ++i;
                    continue away;
                }
                break;
              }
              case _ccDot:
                continue away;
              case _ccNoDot:
                throw new RJSONParseError(
                  source,
                  "Dots in key forbidden",
                  i,
                  i + 1,
                );
              case delim:
                if (noText && !isIdentifier1(charCode)) {
                  throw new RJSONParseError(
                    source,
                    "Text key forbidden",
                    i,
                    i + 1,
                  );
                }
                key += source.substring(j, i);
                break away;
            }
          }
          if (source.charCodeAt(i) !== delim) {
            throw new RJSONParseError(
              source,
              "Invalid key end string delimiter token",
              i,
              i + 1,
            );
          }
          state.i = ++i;
          break;
        }
      }
    }
  }
  if (!parsed) {
    if (!isIdentifier0(source.charCodeAt(i))) {
      throw new RJSONParseError(source, "Invalid key start token", i, i + 1);
    }
    // rest
    const s = i;
    away: for (i++; i < state.end; i++) {
      const charCode = source.charCodeAt(i);
      switch (charCode) {
        case CCSpace:
        case CCNewLine:
        case CCCarrRet:
        case CCTab:
        case separatorCharCode:
        case endCharCode:
          break away;
        case _ccDot:
          continue away;
        case _ccNoDot:
          throw new RJSONParseError(source, "Dots in key forbidden", i, i + 1);
        default:
          if (!isIdentifier1(charCode)) {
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
const parseRJSONText = (source: string, state: ParseRJSONState): string => {
  skipWhiteSpaceAndComments(source, state);
  let i = state.i;
  let charCode = source.charCodeAt(i);
  switch (charCode) {
    case CCSTRSSingle:
    case CCSTRSDouble:
    case CCSTRSTick:
      break;
    default:
      throw new RJSONParseError(
        source,
        "Invalid string start delimiter token",
        i,
        i + 1,
      );
  }
  const textDelimiter = charCode;
  const s = ++i;
  let j = s;
  let result = "";
  away: for (; i < state.end; i++) {
    charCode = source.charCodeAt(i);
    switch (charCode) {
      case CCEscape:
        {
          const i_1 = i + 1;
          const nextChCode = source.charCodeAt(i_1);
          if (nextChCode === textDelimiter || nextChCode === CCEscape) {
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
    throw new RJSONParseError(
      source,
      "Invalid string end delimiter token",
      i,
      i + 1,
    );
  }
  return result;
};

/**
 * Parse Number
 */
const parseRJSONNumber = (
  source: string,
  state: ParseRJSONState,
  endCharCode?: number,
): number => {
  skipWhiteSpaceAndComments(source, state);
  let i = state.i;
  let s = i;
  let sign: number = 1;
  let decimalPointsCount = 0;
  let eCount = 0;
  let digitsAfterE = 0;
  let isFloating = false;
  away: for (; i < state.end; i++) {
    const charCode = source.charCodeAt(i);
    switch (charCode) {
      case CCInf:
        state.i = ++i;
        return sign < 0 ? -Infinity : Infinity;
      case CCDecimalPoint:
        if (decimalPointsCount > 0) {
          throw new RJSONParseError(source, "Invalid decimal token", i, i + 1);
        }
        decimalPointsCount++;
        isFloating = true;
        continue away;
      case CCE:
      case CCe:
        if (eCount > 0) {
          throw new RJSONParseError(source, "Invalid 'e' token", i, i + 1);
        }
        eCount++;
        isFloating = true;
        continue away;
      case CCMinus:
        if (i === s) {
          sign = -1;
        }
      case CCPlus:
        if (i > s && eCount === 0) {
          throw new RJSONParseError(source, "Invalid sign token", i, i + 1);
        }
        continue away;
      case CCSpace:
      case CCNewLine:
      case CCCarrRet:
      case CCTab:
      case CCFSlash:
        skipWhiteSpaceAndComments(source, state);
        break away;
      case CCValueSeparator:
      case endCharCode:
        break away;
      default:
        if (charCode >= CC0 && charCode <= CC9) {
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
    throw new RJSONParseError(
      source,
      "Invalid end of exponential numeric value",
      i,
      i + 1,
    );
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
const parseRJSONValue = (
  source: string,
  state: ParseRJSONState,
  endCharCode?: number,
): ValidValue => {
  skipWhiteSpaceAndComments(source, state);
  const charCode = source.charCodeAt(state.i);
  switch (charCode) {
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
      return charCode === CCTrue;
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
    case CCPlus: {
      return parseRJSONNumber(source, state, endCharCode);
    }
    default: {
      if (isDigit(charCode)) {
        return parseRJSONNumber(source, state, endCharCode);
      } else if (charCode === endCharCode || state.i >= state.end) {
        return undefined;
      }
      throw new RJSONParseError(source, "Invalid token", state.i, state.i + 1);
    }
  }
};

/**
 * Parse Array
 */
const parseRJSONArray = (
  source: string,
  state: ParseRJSONState,
): (ValidData | ValidData[])[] => {
  skipWhiteSpaceAndComments(source, state);
  let i = state.i;
  let charCode = source.charCodeAt(i);
  if (charCode !== CCArrayStart0) {
    throw new RJSONParseError(source, "Invalid array start token", i, i + 1);
  }
  charCode = source.charCodeAt(++i);
  if (charCode !== CCArrayStart1) {
    throw new RJSONParseError(source, "Invalid array start token", i, i + 1);
  }
  const result: Array<ValidData | ValidData[]> = [];
  for (i++; i < state.end; i++) {
    state.i = i;
    skipWhiteSpaceAndComments(source, state);
    i = state.i;
    charCode = source.charCodeAt(i);
    if (charCode === CCArrayEnd0) break;
    const value = parseRJSONEntity(source, state, CCArrayEnd0) as
      | ValidData
      | ValidData[];
    skipWhiteSpaceAndComments(source, state);
    i = state.i;
    charCode = source.charCodeAt(i);
    result.push(value);
    if (charCode === CCArrayEnd0) {
      break;
    }
    if (charCode !== CCValueSeparator) {
      throw new RJSONParseError(
        source,
        "Invalid array value separator or end token",
        i,
        i + 1,
      );
    }
  }
  if (charCode !== CCArrayEnd0) {
    throw new RJSONParseError(source, "Invalid array end token", i, i + 1);
  }
  charCode = source.charCodeAt(++i);
  if (charCode !== CCArrayEnd1) {
    throw new RJSONParseError(source, "Invalid array end token", i, i + 1);
  }
  state.i = ++i;
  return result;
};

/**
 * Parse Mapped Array
 */
const parseRJSONMappedArray = (
  source: string,
  state: ParseRJSONState,
): Record<ValidKey, ValidData | (ValidData | ValidData[])[]> => {
  skipWhiteSpaceAndComments(source, state);
  let i = state.i;
  let charCode = source.charCodeAt(i);
  if (charCode !== CCMappedStart0) {
    throw new RJSONParseError(
      source,
      "Invalid mapped array start token",
      i,
      i + 1,
    );
  }
  state.i = ++i;
  skipWhiteSpaceAndComments(source, state);
  charCode = source.charCodeAt(i);
  let escapeValue = false;
  if (charCode === CCEscape) {
    escapeValue = true;
    state.i = ++i;
    skipWhiteSpaceAndComments(source, state);
  }
  const value = parseRJSONEntity(
    source,
    state,
    escapeValue ? undefined : CCMappedStart1,
  );
  skipWhiteSpaceAndComments(source, state);
  i = state.i;
  charCode = source.charCodeAt(i);
  if (charCode !== CCMappedStart1) {
    throw new RJSONParseError(
      source,
      "Invalid mapped array start token",
      i,
      i + 1,
    );
  }
  const result: Record<ValidKey, ValidData | (ValidData | ValidData[])[]> = {};
  for (i++; i < state.end; i++) {
    state.i = i;
    skipWhiteSpaceAndComments(source, state);
    i = state.i;
    charCode = source.charCodeAt(i);
    if (charCode === CCMappedEnd0) {
      break;
    }
    const key = parseRJSONKey(source, state, CCValueSeparator, CCMappedEnd0);
    skipWhiteSpaceAndComments(source, state);
    i = state.i;
    charCode = source.charCodeAt(i);
    result[key] = value;
    if (charCode === CCMappedEnd0) {
      break;
    }
    if (charCode !== CCValueSeparator) {
      throw new RJSONParseError(
        source,
        "Invalid mapped array value separator token",
        i,
        i + 1,
      );
    }
  }
  skipWhiteSpaceAndComments(source, state);
  i = state.i;
  charCode = source.charCodeAt(i);
  if (charCode !== CCMappedEnd0) {
    throw new RJSONParseError(
      source,
      "Invalid mapped array end token",
      i,
      i + 1,
    );
  }
  charCode = source.charCodeAt(++i);
  if (charCode !== CCMappedEnd1) {
    throw new RJSONParseError(
      source,
      "Invalid mapped array end token",
      i,
      i + 1,
    );
  }
  state.i = ++i;
  return result;
};

/**
 * Parse Object
 */
const parseRJSONObject = (
  source: string,
  state: ParseRJSONState,
): Record<ValidKey, ValidData | (ValidData | ValidData[])[]> => {
  skipWhiteSpaceAndComments(source, state);
  let i = state.i;
  let charCode = source.charCodeAt(i);
  if (charCode !== CCObjectStart) {
    throw new RJSONParseError(source, "Invalid object start token", i, i + 1);
  }
  charCode = source.charCodeAt(++i);
  if (charCode === CCObjectEnd) {
    state.i = ++i;
    return {};
  }
  const result: Record<ValidKey, ValidData | (ValidData | ValidData[])[]> = {};
  for (; i < state.end; i++) {
    state.i = i;
    skipWhiteSpaceAndComments(source, state);
    i = state.i;
    charCode = source.charCodeAt(i);
    if (charCode === CCObjectEnd) {
      state.i = ++i;
      break;
    }
    const key = parseRJSONKey(source, state, CCKeyValueSeparator, CCObjectEnd);
    skipWhiteSpaceAndComments(source, state);
    i = state.i;
    charCode = source.charCodeAt(i);
    if (charCode !== CCKeyValueSeparator) {
      throw new RJSONParseError(
        source,
        "Invalid object key-value separator token",
        i,
        i + 1,
      );
    }
    state.i = ++i;
    skipWhiteSpaceAndComments(source, state);
    const value = parseRJSONEntity(source, state, CCObjectEnd);
    result[key] = value;
    skipWhiteSpaceAndComments(source, state);
    i = state.i;
    charCode = source.charCodeAt(i);
    if (charCode === CCObjectEnd) {
      i++;
      break;
    }
    if (charCode !== CCValueSeparator) {
      throw new RJSONParseError(
        source,
        "Invalid object entry separator or end token",
        i,
        i + 1,
      );
    }
  }
  state.i = i;
  return result;
};

/**
 * Parse URL-Search string
 */
const parseRJSONSearch_ = (
  source: string,
  state: ParseRJSONState,
): Record<ValidKey, ValidData | (ValidData | ValidData[])[]> => {
  // skipWhiteSpaceAndComments(source, state);
  let i = state.i;
  let charCode = source.charCodeAt(i);
  if (charCode !== CCSearchStart) {
    throw new RJSONParseError(
      source,
      "Invalid url-search start token",
      i,
      i + 1,
    );
  }
  i++;
  if (i === state.end) {
    state.i = ++i;
    return {};
  }
  const result: Record<ValidKey, ValidData | (ValidData | ValidData[])[]> = {};
  for (; i < state.end; i++) {
    // state.i = i;
    // skipWhiteSpaceAndComments(source, state);
    // i = state.i;
    state.i = i;
    const key = parseRJSONKey(
      source,
      state,
      CCSearchKeyValueSeparator,
      CCSearchEntrySeparator,
    );
    // skipWhiteSpaceAndComments(source, state);
    i = state.i;
    charCode = source.charCodeAt(i);
    const noValue = charCode === CCSearchEntrySeparator || i >= state.end;
    if (charCode !== CCSearchKeyValueSeparator && !noValue) {
      throw new RJSONParseError(
        source,
        "Invalid url-search key-value separator token",
        i,
        i + 1,
      );
    }
    if (noValue) {
      result[key] = undefined;
    } else {
      state.i = ++i;
      // skipWhiteSpaceAndComments(source, state);
      const value = parseRJSONEntity(source, state, CCSearchEntrySeparator);
      result[key] = value;
      // skipWhiteSpaceAndComments(source, state);
      i = state.i;
      charCode = source.charCodeAt(i);
      if (i < state.end && charCode !== CCSearchEntrySeparator) {
        throw new RJSONParseError(
          source,
          "Invalid url-search entry separator or end token",
          i,
          i + 1,
        );
      }
    }
  }
  state.i = i;
  return result;
};

/**
 * Parse Entity
 */
const parseRJSONEntity = (
  source: string,
  state: ParseRJSONState,
  endCharCode?: number,
): ValidData | (ValidData | ValidData[])[] => {
  const charCode =
    state.i >= state.end ? endCharCode : source.charCodeAt(state.i);
  switch (charCode) {
    case endCharCode:
      return undefined;
    case CCArrayStart0:
      return parseRJSONArray(source, state);
    case CCObjectStart:
      return parseRJSONObject(source, state);
    case CCMappedStart0:
      return parseRJSONMappedArray(source, state);
    case CCSTRSSingle:
    case CCSTRSDouble:
    case CCSTRSTick:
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
export const parseRJSON = <T extends ValidData | (ValidData | ValidData[])[]>(
  source: string,
  options?: ParseRJSONOptions,
): T => {
  // if (source.length === 0) {
  //   return undefined;
  // }
  const state = {
    start: 0,
    end: source.length,
    i: 0,
    keyOptions: options?.keyOptions ?? defaultKeyOptions,
  } as ParseRJSONState;
  skipWhiteSpaceAndComments(source, state);
  const result = parseRJSONEntity(source, state);
  skipWhiteSpaceAndComments(source, state);
  if (state.i < source.length) {
    throw new RJSONParseError(
      source,
      "Extra tokens at the end",
      state.i,
      state.i + 1,
    );
  }
  return result as T;
};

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
export const parseRJSONSearch = <
  T extends ValidData | (ValidData | ValidData[])[],
>(
  source: string,
  options?: ParseRJSONOptions,
): T => {
  // if (source.length === 0) {
  //   return undefined;
  // }
  const state = {
    start: 0,
    end: source.length,
    i: 0,
    keyOptions: options?.keyOptions ?? defaultKeyOptions,
  } as ParseRJSONState;
  // skipWhiteSpaceAndComments(source, state);
  const result = parseRJSONSearch_(source, state);
  // skipWhiteSpaceAndComments(source, state);
  if (state.i < source.length) {
    throw new RJSONParseError(
      source,
      "Extra tokens at the end",
      state.i,
      state.i + 1,
    );
  }
  return result as T;
};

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
export function rjson<T extends ValidData | (ValidData | ValidData[])[]>(
  strings: TemplateStringsArray,
  ...values: unknown[]
): T {
  let source = strings[0];
  for (let i = 0; i < values.length; i++) {
    source += `${values[i]}${strings[i + 1]}`;
  }
  return parseRJSON<T>(source as string);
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
export const stringifyRJSONKey = (key: ValidKey): string => {
  if (key.length === 0) {
    return "";
  }
  {
    const charCode = key.charCodeAt(0);
    if (!isIdentifier0(charCode)) {
      return `"${escapeDoubleQuotes(key)}"`;
    }
  }
  for (let i = 1; i < key.length; i++) {
    const charCode = key.charCodeAt(i);
    if (!isIdentifier1(charCode) && charCode !== CCDot) {
      return `"${escapeDoubleQuotes(key)}"`;
    }
  }
  return key;
};

const stringifyRJSONArray_ = (data: (ValidData | ValidData[])[]): string => {
  if (data.length === 0) return "_()_";
  const e0 = data[0];
  let s = `_(${e0 === undefined ? "" : stringifyRJSON_(e0)}`;
  const lastElement =
    data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
  for (let i = 1; i < data.length; i++) {
    const e = data[i];
    s = `${s},${e === undefined ? "" : stringifyRJSON_(e)}`;
  }
  s = `${s}${lastElement})_`;
  return s;
};

const stringifyRJSONArray_replacer = (
  data: (ValidData | ValidData[])[],
  replacer: Replacer,
): string => {
  if (data.length === 0) return "_()_";
  const e0 = data[0];
  let s = `_(${e0 === undefined ? "" : stringifyRJSON_replacer(e0, replacer)}`;
  const lastElement =
    data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
  for (let i = 1; i < data.length; i++) {
    const e = data[i];
    s = `${s},${e === undefined ? "" : stringifyRJSON_replacer(e, replacer)}`;
  }
  s = `${s}${lastElement})_`;
  return s;
};

export const stringifyRJSONArray__ = (
  data: (ValidData | ValidData[])[],
  indent: string,
  prevIndent: string,
): string => {
  if (data.length === 0) return "_()_";
  const noIndent =
    data.length <= MAX_NO_INDENT_LENGTH &&
    data.findIndex((e) => typeof e === "object") < 0;
  const ind = prevIndent + indent;
  const nlInd = noIndent ? " " : "\n" + ind;
  const e0 = data[0];
  let s = `_(${nlInd}${e0 === undefined ? "" : stringifyRJSON__(e0, indent, ind)}`;
  const lastElement =
    data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
  for (let i = 1; i < data.length; i++) {
    const e = data[i];
    s = `${s},${nlInd}${e === undefined ? "" : stringifyRJSON__(e, indent, ind)}`;
  }
  s = `${s}${lastElement}${noIndent ? " " : "\n" + prevIndent})_`;
  return s;
};

export const stringifyRJSONArray__replacer = (
  data: (ValidData | ValidData[])[],
  replacer: Replacer,
  indent: string,
  prevIndent: string,
): string => {
  if (data.length === 0) return "_()_";
  const noIndent =
    data.length <= MAX_NO_INDENT_LENGTH &&
    data.findIndex((e) => typeof e === "object") < 0;
  const ind = prevIndent + indent;
  const nlInd = noIndent ? " " : "\n" + ind;
  const e0 = data[0];
  let s = `_(${nlInd}${e0 === undefined ? "" : stringifyRJSON__replacer(e0, replacer, indent, ind)}`;
  const lastElement =
    data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
  for (let i = 1; i < data.length; i++) {
    const e = data[i];
    s = `${s},${nlInd}${e === undefined ? "" : stringifyRJSON__replacer(e, replacer, indent, ind)}`;
  }
  s = `${s}${lastElement}${noIndent ? " " : "\n" + prevIndent})_`;
  return s;
};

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
export const stringifyRJSONArray = (
  data: (ValidData | ValidData[])[],
  replacer?: Replacer | null,
  indent?: string,
): string => {
  switch ((Number(replacer != null) << 1) | Number(indent != null)) {
    case 0x00:
      return stringifyRJSONArray_(data);
    case 0x01:
      return stringifyRJSONArray__(data, indent!, "");
    case 0x10:
      return stringifyRJSONArray_replacer(data, replacer!);
    case 0x11:
    default:
      return stringifyRJSONArray__replacer(data, replacer!, indent!, "");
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
 * stringifyRJSONObject({ a: 1, b: "test" });
 * // -> "(a:1,b:'test')"
 */
export const stringifyRJSONObject = (
  data: Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
  replacer?: Replacer | null,
  indent?: string,
): string => {
  switch ((Number(replacer != null) << 1) | Number(indent != null)) {
    case 0x00:
      return stringifyRJSONObject_(data);
    case 0x01:
      return stringifyRJSONObject__(data, indent!, "");
    case 0x10:
      return stringifyRJSONObject_replacer(data, replacer!);
    case 0x11:
    default:
      return stringifyRJSONObject__replacer(data, replacer!, indent!, "");
  }
};

const stringifyRJSONObject_ = (
  data: Record<string, ValidData | (ValidData | ValidData[])[]>,
): string => {
  const keys = Object.keys(data);
  if (keys.length === 0) return "()";
  const k0 = keys[0];
  const v0 = data[k0];
  let s = `(${stringifyRJSONKey(k0)}:${stringifyRJSON_(v0)}`;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    const v = data[k];
    s = `${s},${stringifyRJSONKey(k)}:${stringifyRJSON_(v)}`;
  }
  s = `${s})`;
  return s;
};

const stringifyRJSONObject_replacer = (
  data: Record<string, ValidData | (ValidData | ValidData[])[]>,
  replacer: Replacer,
): string => {
  const keys = Object.keys(data);
  if (keys.length === 0) return "()";
  const getValue =
    typeof replacer === "function"
      ? (key: ValidKey) => replacer(key, data[key])
      : Array.isArray(replacer)
        ? (key: ValidKey) => (replacer.includes(key) ? data[key] : Skip)
        : (key: ValidKey) => data[key];
  let s = "(";
  let sep = "";
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const v = getValue(k);
    if (v === Skip) {
      continue;
    }
    s = `${s}${sep}${stringifyRJSONKey(k)}:${stringifyRJSON_(v)}`;
    if (sep.length === 0) {
      sep = ",";
    }
  }
  s = `${s})`;
  return s;
};

const stringifyRJSONObject__ = (
  data: Record<string, ValidData | (ValidData | ValidData[])[]>,
  indent: string,
  prevIndent: string,
): string => {
  const keys = Object.keys(data);
  if (keys.length === 0) return "()";
  const noIndent =
    keys.length <= MAX_NO_INDENT_KEY_LENGTH &&
    Object.values(data).findIndex(
      (e) => typeof e === "object" || (typeof e === "string" && e.length >= 5),
    ) < 0;
  const ind = prevIndent + indent;
  const nlInd = noIndent ? " " : "\n" + ind;
  const k0 = keys[0];
  const v0 = data[k0];
  let s = `(${nlInd}${stringifyRJSONKey(k0)}: ${stringifyRJSON__(v0, indent, ind)}`;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    const v = data[k];
    s = `${s},${nlInd}${stringifyRJSONKey(k)}: ${stringifyRJSON__(v, indent, ind)}`;
  }
  s = `${s}${noIndent ? " " : "\n" + prevIndent})`;
  return s;
};

const stringifyRJSONObject__replacer = (
  data: Record<string, ValidData | (ValidData | ValidData[])[]>,
  replacer: Replacer,
  indent: string,
  prevIndent: string,
): string => {
  const keys = Object.keys(data);
  if (keys.length === 0) return "()";
  const getValue =
    typeof replacer === "function"
      ? (key: ValidKey) => replacer(key, data[key])
      : Array.isArray(replacer)
        ? (key: ValidKey) => (replacer.includes(key) ? data[key] : Skip)
        : (key: ValidKey) => data[key];
  const noIndent =
    keys.length <= MAX_NO_INDENT_KEY_LENGTH &&
    Object.values(data).findIndex(
      (e) => typeof e === "object" || (typeof e === "string" && e.length >= 5),
    ) < 0;
  const ind = prevIndent + indent;
  const nlInd = noIndent ? " " : "\n" + ind;
  let s = "(";
  let sep = "";
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    const v = getValue(k);
    if (v === Skip) {
      continue;
    }
    s = `${s}${sep}${nlInd}${stringifyRJSONKey(k)}: ${stringifyRJSON__(v, indent, ind)}`;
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
export const stringifyRJSONMappedArray = (
  value: ValidData | (ValidData | ValidData[])[],
  data: ValidKey[],
): string => {
  const escape = typeof value === "object" && !Array.isArray(value) ? "\\" : "";
  if (data.length === 0) {
    return `~${escape}${stringifyRJSON(value)}()~`;
  }
  let s = `~${escape}${stringifyRJSON(value)}(${stringifyRJSONKey(String(data[0]))}`;
  for (let i = 1; i < data.length; i++) {
    s += "," + stringifyRJSONKey(String(data[i]));
  }
  s += ")~";
  return s;
  // return `~${escape}${stringifyRJSON(value)}(${data.map((d) => stringifyRJSONKey(String(d))).join(",")})~`;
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
 * stringifyRJSONText("It's fine");  // -> '"It's fine"'
 */
export const stringifyRJSONText = (data: string): string => {
  if (!data) return '""';
  return `"${escapeDoubleQuotes(data)}"`;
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
 * stringifyRJSONNumber(123.456); // -> "123.456"
 * stringifyRJSONNumber(1e20);    // -> "1e+20" (if exponential is shorter)
 * stringifyRJSONNumber(NaN);     // -> "N"
 * stringifyRJSONNumber(-0);     // -> "-0"
 */
export const stringifyRJSONNumber = (data: number): string => {
  if (Number.isFinite(data)) {
    if (data === 0) {
      return Object.is(data, -0) ? "-0" : "0";
    } else {
      return data.toString();
    }
  } else if (isNaN(data)) {
    return String.fromCharCode(CCNaN);
  } else {
    // Infinity or -Infinity
    if (data < 0) {
      return "-" + String.fromCharCode(CCInf);
    } else {
      return String.fromCharCode(CCInf);
    }
  }
};

/**
 * Serializes a boolean value into RJSON.
 *
 * @param data - The boolean to serialize.
 * @returns `"T"` for `true`, `"F"` for `false`.
 *
 * @example
 * stringifyRJSONBoolean(true);  // -> "T"
 */
export const stringifyRJSONBoolean = (data: boolean): string => {
  return data ? "T" : "F";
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
 * stringifyRJSON({ answer: 123, flag: true });
 * // -> "(answer:123,flag:T)"
 *
 * @example
 * stringifyRJSON(undefined);   // -> "U"
 * stringifyRJSON(null);        // -> ""
 */
export const stringifyRJSON = (
  data?: ValidData | (ValidData | ValidData[])[],
  replacer?: Replacer | null,
  indent?: string | number,
): string => {
  if (data === undefined) {
    return "U";
  } else if (data === null) {
    return "N";
  }
  switch (typeof data) {
    case "object":
      return Array.isArray(data)
        ? stringifyRJSONArray(
            data,
            replacer,
            typeof indent === "number" ? " ".repeat(indent) : indent,
          )
        : typeof data.toJSON === "function"
          ? stringifyRJSON(data.toJSON(), replacer, indent)
          : stringifyRJSONObject(
              data as Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
              replacer,
              typeof indent === "number" ? " ".repeat(indent) : indent,
            );
    case "string":
      return stringifyRJSONText(data);
    case "number":
      return stringifyRJSONNumber(data);
    case "boolean":
      return stringifyRJSONBoolean(data);
    default:
      return stringifyRJSONText(String(data));
  }
};

const stringifyRJSON_ = (
  data: ValidData | (ValidData | ValidData[])[],
): string => {
  if (data === undefined) {
    return "U";
  } else if (data === null) {
    return "N";
  }
  switch (typeof data) {
    case "object":
      return Array.isArray(data)
        ? stringifyRJSONArray_(data)
        : typeof data.toJSON === "function"
          ? stringifyRJSON_(data.toJSON())
          : stringifyRJSONObject_(
              data as Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
            );
    case "string":
      return stringifyRJSONText(data);
    case "number":
      return stringifyRJSONNumber(data);
    case "boolean":
      return stringifyRJSONBoolean(data);
    default:
      return stringifyRJSONText(String(data));
  }
};

const stringifyRJSON_replacer = (
  data: ValidData | (ValidData | ValidData[])[],
  replacer: Replacer,
): string => {
  if (data === undefined) {
    return "U";
  } else if (data === null) {
    return "N";
  }
  switch (typeof data) {
    case "object":
      return Array.isArray(data)
        ? stringifyRJSONArray_replacer(data, replacer)
        : typeof data.toJSON === "function"
          ? stringifyRJSON_replacer(data.toJSON(), replacer)
          : stringifyRJSONObject_replacer(
              data as Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
              replacer,
            );
    case "string":
      return stringifyRJSONText(data);
    case "number":
      return stringifyRJSONNumber(data);
    case "boolean":
      return stringifyRJSONBoolean(data);
    default:
      return stringifyRJSONText(String(data));
  }
};

const stringifyRJSON__ = (
  data: ValidData | (ValidData | ValidData[])[],
  indent: string,
  prevIndent: string,
): string => {
  if (data === undefined) {
    return "U";
  } else if (data === null) {
    return "N";
  }
  switch (typeof data) {
    case "object":
      return Array.isArray(data)
        ? stringifyRJSONArray__(data, indent, prevIndent)
        : typeof data.toJSON === "function"
          ? stringifyRJSON__(data.toJSON(), indent, prevIndent)
          : stringifyRJSONObject__(
              data as Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
              indent,
              prevIndent,
            );
    case "string":
      return stringifyRJSONText(data);
    case "number":
      return stringifyRJSONNumber(data);
    case "boolean":
      return stringifyRJSONBoolean(data);
    default:
      return stringifyRJSONText(String(data));
  }
};

const stringifyRJSON__replacer = (
  data: ValidData | (ValidData | ValidData[])[],
  replacer: Replacer,
  indent: string,
  prevIndent: string,
): string => {
  if (data === undefined) {
    return "U";
  } else if (data === null) {
    return "N";
  }
  switch (typeof data) {
    case "object":
      return Array.isArray(data)
        ? stringifyRJSONArray__replacer(data, replacer, indent, prevIndent)
        : typeof data.toJSON === "function"
          ? stringifyRJSON__replacer(
              data.toJSON(),
              replacer,
              indent,
              prevIndent,
            )
          : stringifyRJSONObject__replacer(
              data as Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
              replacer,
              indent,
              prevIndent,
            );
    case "string":
      return stringifyRJSONText(data);
    case "number":
      return stringifyRJSONNumber(data);
    case "boolean":
      return stringifyRJSONBoolean(data);
    default:
      return stringifyRJSONText(String(data));
  }
};

/**
 * Namespace containing all RJSON parsing and serialization functions.
 */
export const RJSON = {
  Skip,
  parse: parseRJSON,
  parseSearch: parseRJSONSearch,
  stringify: stringifyRJSON,
  stringifyKey: stringifyRJSONKey,
  stringifyObject: stringifyRJSONObject,
  stringifyMappedArray: stringifyRJSONMappedArray,
  stringifyArray: stringifyRJSONArray,
  stringifyText: stringifyRJSONText,
  stringifyNumber: stringifyRJSONNumber,
  stringifyBoolean: stringifyRJSONBoolean,
};

/**
 * RJSON Parse Error
 */
export class RJSONParseError extends Error {
  token: string;
  lineStr: string;
  line: number;
  offset: number;
  constructor(source: string, message: string, start: number, end: number) {
    const token = source.slice(start, end);
    let line = 1;
    let lastLine = 0;
    for (let i = start; i >= 0; i--) {
      if (source.charCodeAt(i) === CCNewLine) {
        line++;
        if (lastLine === 0) {
          lastLine = i + 1;
        }
      }
    }
    let lastLineEnd = source.length;
    for (let i = end; i < source.length; i++) {
      if (source.charCodeAt(i) === CCNewLine) {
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
