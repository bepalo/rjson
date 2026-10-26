// src/typed-json.ts

/**
 * @bepalo/rjson/typed-json
 * A validated JSON parser
 *
 * @author Natnael Eshetu
 *
 */

import {
  Skip,
  ValidKey,
  ValidData,
  ValidValue,
  Replacer,
  ObjectSchema,
  ArraySchema,
  MappedArraySchema,
  TextSchema,
  NumberSchema,
  IntegerSchema,
  BooleanSchema,
  TextKeySchema,
  AnySchema,
  Schema,
  RJSONSchema,
  ANY_SCHEMA,
  KeySchema,
  ReadonlySchema,
  ReadonlyMappedArraySchema,
  ConstantSchema,
  ReadonlyConstantSchema,
  TypeOfSchema,
  CertainSchema,
} from "./types.ts";
import {
  escapeDoubleQuotes,
  stringPatterns,
  isDigit,
  isValidIdentifier,
  CCDot,
  isIdentifier1,
  isIdentifier0,
  MAX_NO_INDENT_LENGTH,
  MAX_NO_INDENT_KEY_LENGTH,
} from "./common.ts";
export * from "./types.ts";

export type JSONSchema = {
  version: RJSONSchema["version"];
  schema: Exclude<
    RJSONSchema["schema"],
    | MappedArraySchema
    | ReadonlyMappedArraySchema
    | ConstantSchema
    | ReadonlyConstantSchema
  >;
};

/**
 * Configuration state for the TJSON parser.
 * @type {Object} ParseTJSONState
 * @property {number} start - Start index in the source string (inclusive).
 * @property {number} end - End index in the source string (exclusive).
 * @property {number} i - Current parsing position.
 */
interface ParseTJSONState {
  schema: (Schema | ReadonlySchema) | undefined;
  keySchema: KeySchema;
  start: number;
  end: number;
  i: number;
}

const defaultKeySchema = Object.freeze({
  noEmpty: false,
  noText: false,
  noDots: false,
} as KeySchema);

const hasSchema = (
  schema: (Schema | ReadonlySchema) | undefined,
  type: (Schema | ReadonlySchema)["type"],
): boolean => {
  if (schema == null) {
    return false;
  }
  if (schema.type === "<any>") {
    const schemaTypes = schema.types;
    for (const oneSchema of schemaTypes) {
      if (oneSchema.type === type) {
        return true;
      }
    }
    return false;
  } else if (schema.type === "<not>") {
    const schemaTypes = schema.types;
    const not = Array.isArray(schemaTypes) ? schemaTypes : [schemaTypes];
    for (const notSchemaType of not) {
      if (notSchemaType === type) {
        return false;
      }
    }
    return true;
  }
  return schema.type === type;
};

const getNullSchema = <S extends Schema | ReadonlySchema>(
  schema: (Schema | ReadonlySchema) | undefined,
  source: string,
  state: ParseTJSONState,
): S => {
  if (schema == null) {
    return ANY_SCHEMA as S;
  } else if (schema.nullable) {
    return schema as S;
  } else if (schema.type === "<any>") {
    const schemaTypes = schema.types;
    for (const oneSchema of schemaTypes) {
      if (oneSchema.nullable) {
        return oneSchema as S;
      }
    }
    // no match. so, throw allowed types
    let message;
    if (schema.errors?.type) {
      message = schema.errors.type;
    } else {
      let eitherOfTypes: string = schemaTypes[0].type ?? "<none>";
      if (schemaTypes.length > 1) {
        const len_1 = schemaTypes.length - 1;
        for (let i = 1; i < len_1; i++) {
          eitherOfTypes = `${eitherOfTypes}, ${schemaTypes[i].type}`;
        }
        if (len_1 > 0) {
          eitherOfTypes = `${eitherOfTypes} or ${schemaTypes[len_1].type}`;
        }
      }
      message = `Expected non-null type: ${eitherOfTypes}`;
    }
    throw new TJSONParseError(
      source,
      message,
      !schema.errors?.type,
      state.i,
      state.i + 1,
    );
  } else {
    throw new TJSONParseError(
      source,
      schema.errors?.type ?? `Expected none-null type: ${schema.type}`,
      !schema.errors?.type,
      state.i,
      state.i + 1,
    );
  }
};

const getSchema = <S extends Schema | ReadonlySchema>(
  schema: (Schema | ReadonlySchema) | undefined,
  type: (Schema | ReadonlySchema)["type"],
  source: string,
  state: ParseTJSONState,
): S => {
  if (schema == null) {
    return ANY_SCHEMA as S;
  }
  switch (schema.type) {
    case type:
      return schema as S;
    case "any":
      return schema as S;
    case "<any>": {
      const schemaTypes = schema.types;
      for (const oneSchema of schemaTypes) {
        if (oneSchema.type === type) {
          return oneSchema as S;
        }
      }
      // no match. so, throw allowed types
      let message;
      if (schema.errors?.type) {
        message = schema.errors.type;
      } else {
        let eitherOfTypes: string = schemaTypes[0].type ?? "<none>";
        if (schemaTypes.length > 1) {
          const len_1 = schemaTypes.length - 1;
          for (let i = 1; i < len_1; i++) {
            eitherOfTypes = `${eitherOfTypes}, ${schemaTypes[i].type}`;
          }
          if (len_1 > 0) {
            eitherOfTypes = `${eitherOfTypes} or ${schemaTypes[len_1].type}`;
          }
        }
        message = `Expected type: ${eitherOfTypes}`;
      }
      throw new TJSONParseError(
        source,
        message,
        !schema.errors?.type,
        state.i,
        state.i + 1,
      );
    }
    case "<not>": {
      const schemaTypes = schema.types;
      const not = Array.isArray(schemaTypes) ? schemaTypes : [schemaTypes];
      for (const notSchemaType of not) {
        if (notSchemaType === type) {
          throw new TJSONParseError(
            source,
            schema.errors?.type ?? `Unexpected type: ${notSchemaType}`,
            !schema.errors?.type,
            state.i,
            state.i + 1,
          );
        }
      }
      return ANY_SCHEMA as S;
    }
    default:
      throw new TJSONParseError(
        source,
        schema.errors?.type ?? `Expected type: ${schema.type}`,
        !schema.errors?.type,
        state.i,
        state.i + 1,
      );
  }
};

const getEitherSchema = <S extends Schema | ReadonlySchema>(
  schema: (Schema | ReadonlySchema) | undefined,
  type1: (Schema | ReadonlySchema)["type"],
  type2: (Schema | ReadonlySchema)["type"],
  source: string,
  state: ParseTJSONState,
): S => {
  if (schema == null) {
    return ANY_SCHEMA as S;
  }
  switch (schema.type) {
    case type1:
    case type2:
      return schema as S;
    case "any":
      return schema as S;
    case "<any>": {
      const schemaTypes = schema.types;
      for (const oneSchema of schemaTypes) {
        if (oneSchema.type === type1 || oneSchema.type === type2) {
          return oneSchema as S;
        }
      }
      // no match. so, throw allowed types
      let message;
      if (schema.errors?.type) {
        message = schema.errors.type;
      } else {
        let eitherOfTypes: string = schemaTypes[0].type ?? "<none>";
        if (schemaTypes.length > 1) {
          const len_1 = schemaTypes.length - 1;
          for (let i = 1; i < len_1; i++) {
            eitherOfTypes = `${eitherOfTypes}, ${schemaTypes[i].type}`;
          }
          if (len_1 > 0) {
            eitherOfTypes = `${eitherOfTypes} or ${schemaTypes[len_1].type}`;
          }
        }
        message = `Expected type: ${eitherOfTypes}`;
      }
      throw new TJSONParseError(
        source,
        message,
        !schema.errors?.type,
        state.i,
        state.i + 1,
      );
    }
    case "<not>": {
      const schemaTypes = schema.types;
      const not = Array.isArray(schemaTypes) ? schemaTypes : [schemaTypes];
      for (const notSchemaType of not) {
        if (notSchemaType === type1 || notSchemaType === type2) {
          throw new TJSONParseError(
            source,
            schema.errors?.type ?? `Unexpected type: ${notSchemaType}`,
            !schema.errors?.type,
            state.i,
            state.i + 1,
          );
        }
      }
      return ANY_SCHEMA as S;
    }
    default:
      throw new TJSONParseError(
        source,
        schema.errors?.type ?? `Expected type: ${schema.type}`,
        !schema.errors?.type,
        state.i,
        state.i + 1,
      );
  }
};

/**
 * Skip whitespaces and comments
 */
const skipWhiteSpaceAndComments = (source: string, state: ParseTJSONState) => {
  let i = state.i;
  away: for (; i < state.end; i++) {
    const charCode = source.charCodeAt(i);
    switch (charCode) {
      case CCNewLine:
      case CCCarrRet:
      case CCSpace:
      case CCTab:
        continue away;
      case CCFSlash: {
        if (source.charCodeAt(i + 1) === CCFSlash) {
          for (i = i + 2; i < state.end; i++) {
            const nextCharCode = source.charCodeAt(i);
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
  state.i = i;
};

const keyPatternCache = new Map<any, RegExp>();
const getKeyPatternRegex = (schema: TextKeySchema) => {
  let regex = keyPatternCache.get(schema);
  if (!regex) {
    regex = new RegExp(schema.pattern as string);
    keyPatternCache.set(schema, regex);
  }
  return regex;
};

/**
 * Parse Key
 */
const parseTJSONKey = (
  keys: string[] | undefined,
  isObject: boolean,
  source: string,
  state: ParseTJSONState,
  separatorCharCode: number,
  // endCharCode: number,
): ValidKey => {
  const schema = (state.schema ?? ANY_SCHEMA) as
    | ObjectSchema
    | MappedArraySchema;
  const { index: indexSchema, text: textSchema } =
    schema.key ?? defaultKeySchema;
  const defaultError =
    !textSchema && indexSchema ? indexSchema.errors : textSchema?.errors;
  // first char
  let i = state.i;
  let charCode = source.charCodeAt(i);
  switch (charCode) {
    case CCSTRSDouble:
      state.i = ++i;
      break;
    default:
      throw new TJSONParseError(
        source,
        defaultError?.syntax ?? "Invalid key start token",
        !defaultError?.syntax,
        i,
        i + 1,
      );
  }
  // check first char if it is a digit
  charCode = source.charCodeAt(i);
  const indexedKeys = indexSchema && isDigit(charCode) ? keys : undefined;
  let key;
  if (textSchema === null && !indexedKeys) {
    throw new TJSONParseError(
      source,
      indexSchema?.errors?.syntax ?? "Invalid index key start token",
      !indexSchema?.errors?.syntax,
      i,
      i + 1,
    );
  } else if (!indexedKeys) {
    key = parseTextKey(textSchema, source, state);
  } else {
    if (indexSchema && !keys) {
      throw new TJSONParseError(
        source,
        isObject
          ? "keys nor properties provided for index key in object schema"
          : "keys not provided for index key in mapped schema",
        true,
        i,
        i + 1,
      );
    } else if (textSchema === null && !indexedKeys) {
      throw new TJSONParseError(
        source,
        "Expected index key only",
        true,
        i,
        i + 1,
      );
    }
    key = parseTJSONIndexKey(
      indexedKeys,
      source,
      state,
      separatorCharCode,
      CCSTRSDouble,
    );
    i = state.i;
    charCode = source.charCodeAt(i);
    if (charCode !== CCSTRSDouble) {
      throw new TJSONParseError(
        source,
        defaultError?.syntax ?? "Invalid key end token",
        !defaultError?.syntax,
        i,
        i + 1,
      );
    }
    state.i = ++i;
  }
  return key;
};

/**
 * Parse Text Key
 */
const parseTextKey = (
  textSchema: TextKeySchema | undefined | null,
  source: string,
  state: ParseTJSONState,
): string => {
  let i = state.i;
  // parse key string
  let key = "";
  const s = i;
  let j = s;
  if (source.charCodeAt(i + 1) === CCSTRSDouble) {
    if (textSchema?.noEmpty) {
      throw new TJSONParseError(
        source,
        textSchema.errors?.syntax ?? "Empty key forbidden",
        !textSchema.errors?.syntax,
        i,
        i + 1,
      );
    }
    state.i = ++i;
  } else {
    const noText = textSchema?.noText;
    if (noText && !isIdentifier0(source.charCodeAt(i))) {
      throw new TJSONParseError(
        source,
        textSchema?.errors?.syntax ?? "Invalid key start token",
        !textSchema?.errors?.syntax,
        i,
        i + 1,
      );
    }
    const noDots = textSchema?.noDots;
    const _ccDot = noDots ? 0 : CCDot;
    const _ccNoDot = noDots ? CCDot : 0;
    const maxLengthI =
      textSchema?.maxLength == null
        ? Number.MAX_SAFE_INTEGER
        : s + textSchema.maxLength;
    away: for (; i < state.end; i++) {
      if (i > maxLengthI && textSchema?.maxLength != null) {
        const length = i - s;
        throw new TJSONParseError(
          source,
          textSchema.errors?.maxLength ??
            `Expected key with maximum length of ${textSchema.maxLength}, got ${length}`,
          !textSchema.errors?.maxLength,
          s,
          s + length,
        );
      }
      const charCode = source.charCodeAt(i);
      switch (charCode) {
        case CCEscape:
          switch (source.charCodeAt(i + 1)) {
            case CCSTRSDouble:
            case CCEscape:
              key += source.substring(j, i);
              j = ++i;
              continue away;
          }
        case _ccDot:
          continue away;
        case _ccNoDot:
          throw new TJSONParseError(
            source,
            textSchema?.errors?.syntax ?? "Dots in key forbidden",
            !textSchema?.errors?.syntax,
            i,
            i + 1,
          );
        case CCSTRSDouble:
          key += source.substring(j, i);
          break away;
        default:
          if (noText && !isIdentifier1(charCode)) {
            throw new TJSONParseError(
              source,
              textSchema?.errors?.syntax ?? "Text key forbidden",
              !textSchema?.errors?.syntax,
              i,
              i + 1,
            );
          }
      }
    }
    if (source.charCodeAt(i) !== CCSTRSDouble) {
      throw new TJSONParseError(
        source,
        textSchema?.errors?.syntax ?? "Invalid key end token",
        !textSchema?.errors?.syntax,
        i,
        i + 1,
      );
    }
    state.i = ++i;
  }
  if (textSchema) {
    const { errors } = textSchema;
    if (textSchema.minLength != null && key.length < textSchema.minLength) {
      throw new TJSONParseError(
        source,
        errors?.minLength ??
          `Expected key with minimum length of ${textSchema.minLength}, got ${key.length}`,
        !errors?.minLength,
        s,
        s + key.length,
      );
    }
    if (textSchema.pattern && !getKeyPatternRegex(textSchema).test(key)) {
      throw new TJSONParseError(
        source,
        errors?.pattern ??
          `Expected key with pattern /${textSchema.pattern}/ for key: ${key}`,
        !errors?.pattern,
        s,
        s + key.length,
      );
    }
  }
  return key;
};

/**
 * Parse Index Key
 */
const parseTJSONIndexKey = (
  keys: string[],
  source: string,
  state: ParseTJSONState,
  separatorCharCode?: number,
  endCharCode?: number,
): ValidKey => {
  const indexSchema = state.keySchema?.index;
  skipWhiteSpaceAndComments(source, state);
  let i = state.i;
  let s = i;
  away: for (; i < state.end; i++) {
    const charCode = source.charCodeAt(i);
    switch (charCode) {
      case CCSpace:
      case CCNewLine:
      case CCCarrRet:
      case CCTab:
      case CCFSlash:
        state.i = i;
        skipWhiteSpaceAndComments(source, state);
        i = state.i;
        break away;
      case separatorCharCode:
      case endCharCode:
        break away;
      default:
        if (charCode >= CC0 && charCode <= CC9) {
          continue away;
        }
    }
    throw new TJSONParseError(
      source,
      indexSchema?.errors?.syntax ?? "Invalid index value token",
      !indexSchema?.errors?.syntax,
      i,
      i + 1,
    );
  }
  state.i = i;
  const index = Number.parseInt(source.substring(s, i));
  if (index < 0) {
    throw new TJSONParseError(
      source,
      indexSchema?.errors?.range ?? `Expected index that is at least 0`,
      !indexSchema?.errors?.range,
      s,
      i,
    );
  } else if (index > keys.length) {
    throw new TJSONParseError(
      source,
      indexSchema?.errors?.range ??
        `Expected index that is at most ${keys.length}`,
      !indexSchema?.errors?.range,
      s,
      i,
    );
  }
  const key = keys[index];
  return key;
};

const stringPatternCache = new Map<any, RegExp>();
const getStringPatternRegex = (schema: TextSchema) => {
  let regex = stringPatternCache.get(schema);
  if (!regex) {
    regex = new RegExp(schema.pattern as string);
    stringPatternCache.set(schema, regex);
  }
  return regex;
};

/**
 * Parse Text
 */
const parseTJSONText = (source: string, state: ParseTJSONState): string => {
  const schema = getSchema<TextSchema>(state.schema, "string", source, state);
  const anyType = (schema as any).type === "any";
  skipWhiteSpaceAndComments(source, state);
  let i = state.i;
  let charCode = source.charCodeAt(i);
  switch (charCode) {
    case CCSTRSDouble:
      break;
    default:
      throw new TJSONParseError(
        source,
        schema.errors?.syntax ?? "Invalid string start delimiter token",
        !schema.errors?.syntax,
        i,
        i + 1,
      );
  }
  const textDelimiter = CCSTRSDouble;
  const s = ++i;
  let j = s;
  let result = "";
  const maxLengthI =
    schema?.maxLength == null ? Number.MAX_SAFE_INTEGER : s + schema.maxLength;
  away: for (; i < state.end; i++) {
    if (i > maxLengthI && schema?.maxLength != null) {
      const length = i - s;
      throw new TJSONParseError(
        source,
        schema.errors?.maxLength ??
          `Expected string with maximum length of ${schema.maxLength}, got ${length}`,
        !schema.errors?.maxLength,
        s,
        s + length,
      );
    }
    charCode = source.charCodeAt(i);
    if (charCode === CCEscape) {
      switch (source.charCodeAt(i + 1)) {
        case textDelimiter:
        case CCEscape:
          result += source.substring(j, i);
          j = ++i;
          continue;
      }
    } else if (charCode === textDelimiter) {
      result += source.substring(j, i);
      charCode = source.charCodeAt(i);
      i++;
      break;
    }
  }
  if (charCode !== textDelimiter) {
    throw new TJSONParseError(
      source,
      schema.errors?.syntax ?? "Invalid string end delimiter token",
      !schema.errors?.syntax,
      i,
      i + 1,
    );
  }
  state.i = i;
  if (!anyType) {
    if (schema.minLength != null && result.length < schema.minLength) {
      throw new TJSONParseError(
        source,
        schema.errors?.minLength ??
          `Expected string with minimum length of ${schema.minLength}, got ${result.length}`,
        !schema.errors?.minLength,
        s,
        s + result.length,
      );
    }
    if (schema.pattern && !getStringPatternRegex(schema).test(result)) {
      throw new TJSONParseError(
        source,
        schema.errors?.pattern ??
          `Expected string with pattern /${schema.pattern}/`,
        !schema.errors?.pattern,
        s,
        s + result.length,
      );
    }
    if (schema.format) {
      const pattern = stringPatterns[schema.format];
      if (!pattern) {
        throw new Error(`Invalid string format in schema: ${schema.format}`);
      }
      if (!pattern.test(result)) {
        throw new TJSONParseError(
          source,
          schema.errors?.format ??
            `Expected string of format: ${schema.format}`,
          !schema.errors?.format,
          s,
          s + result.length,
        );
      }
    }
    if (schema.enum && !schema.enum.includes(result)) {
      throw new TJSONParseError(
        source,
        schema.errors?.enum ??
          `Expected string enum: ${schema.enum.join(", ")}`,
        !schema.errors?.enum,
        s,
        s + result.length,
      );
    }
  }
  return result;
};

/**
 * Parse Number
 */
const parseTJSONNumber = (
  source: string,
  state: ParseTJSONState,
  endCharCode?: number,
): number => {
  const schema = getEitherSchema<NumberSchema | IntegerSchema>(
    state.schema,
    "number",
    "integer",
    source,
    state,
  );
  const anyType = (schema as any).type === "any";
  skipWhiteSpaceAndComments(source, state);
  let i = state.i;
  let s = i;
  let decimalPointsCount = 0;
  let eCount = 0;
  let digitsAfterE = 0;
  let isFloating = false;
  away: for (i; i < state.end; i++) {
    const charCode = source.charCodeAt(i);
    switch (charCode) {
      case CCDecimalPoint:
        if (decimalPointsCount > 0) {
          throw new TJSONParseError(
            source,
            schema.errors?.syntax ?? "Invalid decimal token",
            !schema.errors?.syntax,
            i,
            i + 1,
          );
        }
        decimalPointsCount++;
        isFloating = true;
        continue away;
      case CCE:
      case CCe:
        if (eCount > 0) {
          throw new TJSONParseError(
            source,
            schema.errors?.syntax ?? "Invalid 'e' token",
            !schema.errors?.syntax,
            i,
            i + 1,
          );
        }
        eCount++;
        isFloating = true;
        continue away;
      case CCMinus:
      case CCPlus:
        if (i > s && eCount === 0) {
          throw new TJSONParseError(
            source,
            schema.errors?.syntax ?? "Invalid sign token",
            !schema.errors?.syntax,
            i,
            i + 1,
          );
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
    throw new TJSONParseError(
      source,
      schema.errors?.syntax ?? "Invalid numeric value token",
      !schema.errors?.syntax,
      i,
      i + 1,
    );
  }
  // check for incomplete values like 1e+
  if (eCount > 0 && digitsAfterE === 0) {
    throw new TJSONParseError(
      source,
      schema.errors?.syntax ?? "Invalid end of exponential numeric value",
      !schema.errors?.syntax,
      i,
      i + 1,
    );
  }
  state.i = i;
  const isIntegerType =
    (schema as any).type === "<any>"
      ? schema.type === "integer" && !hasSchema(schema, "number")
      : schema.type === "integer";
  if (isIntegerType && (eCount > 0 || decimalPointsCount > 0)) {
    throw new TJSONParseError(
      source,
      schema.errors?.type ?? `Expected integer`,
      !schema.errors?.type,
      s,
      i,
    );
  }
  const number = isFloating
    ? Number.parseFloat(source.substring(s, i))
    : Number.parseInt(source.substring(s, i));
  if (!anyType) {
    if (schema.minimum != null && number < schema.minimum) {
      throw new TJSONParseError(
        source,
        schema.errors?.minimum ??
          `Expected ${schema.type} that is at least ${schema.minimum}`,
        !schema.errors?.minimum,
        s,
        i,
      );
    }
    if (schema.maximum != null && number > schema.maximum) {
      throw new TJSONParseError(
        source,
        schema.errors?.maximum ??
          `Expected ${schema.type} that is at most ${schema.maximum}`,
        !schema.errors?.maximum,
        s,
        i,
      );
    }
    if (schema.exclusiveMinimum != null && number <= schema.exclusiveMinimum) {
      throw new TJSONParseError(
        source,
        schema.errors?.exclusiveMinimum ??
          `Expected ${schema.type} greater than ${schema.exclusiveMinimum}`,
        !schema.errors?.exclusiveMinimum,
        s,
        i,
      );
    }
    if (schema.exclusiveMaximum != null && number >= schema.exclusiveMaximum) {
      throw new TJSONParseError(
        source,
        schema.errors?.exclusiveMaximum ??
          `Expected ${schema.type} less than ${schema.exclusiveMaximum}`,
        !schema.errors?.exclusiveMaximum,
        s,
        i,
      );
    }
    if (schema.multipleOf != null && number % schema.multipleOf !== 0) {
      throw new TJSONParseError(
        source,
        schema.errors?.multipleOf ??
          `Expected ${schema.type} that is multiple of ${schema.multipleOf}`,
        !schema.errors?.multipleOf,
        s,
        i,
      );
    }
  }
  return number;
};

/**
 * Parse Integer
 */
const parseTJSONInteger = (
  source: string,
  state: ParseTJSONState,
  endCharCode?: number,
): number => {
  const schema = getSchema<IntegerSchema>(
    state.schema,
    "integer",
    source,
    state,
  );
  const anyType = (schema as any).type === "any";
  skipWhiteSpaceAndComments(source, state);
  let i = state.i;
  let s = i;
  away: for (; i < state.end; i++) {
    const charCode = source.charCodeAt(i);
    switch (charCode) {
      case CCMinus:
      case CCPlus:
        if (i > s) {
          throw new TJSONParseError(
            source,
            schema.errors?.syntax ?? "Invalid sign token",
            !schema.errors?.syntax,
            i,
            i + 1,
          );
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
          continue away;
        }
    }
    throw new TJSONParseError(
      source,
      schema.errors?.syntax ?? "Invalid integer value token",
      !schema.errors?.syntax,
      i,
      i + 1,
    );
  }
  state.i = i;
  const number = Number.parseInt(source.substring(s, i));
  if (!anyType) {
    if (schema.minimum != null && number < schema.minimum) {
      throw new TJSONParseError(
        source,
        schema.errors?.minimum ??
          `Expected integer that is at least ${schema.minimum}`,
        !schema.errors?.minimum,
        s,
        i,
      );
    }
    if (schema.maximum != null && number > schema.maximum) {
      throw new TJSONParseError(
        source,
        schema.errors?.maximum ??
          `Expected integer that is at most ${schema.maximum}`,
        !schema.errors?.maximum,
        s,
        i,
      );
    }
    if (schema.exclusiveMinimum != null && number <= schema.exclusiveMinimum) {
      throw new TJSONParseError(
        source,
        schema.errors?.exclusiveMinimum ??
          `Expected integer greater than ${schema.exclusiveMinimum}`,
        !schema.errors?.exclusiveMinimum,
        s,
        i,
      );
    }
    if (schema.exclusiveMaximum != null && number >= schema.exclusiveMaximum) {
      throw new TJSONParseError(
        source,
        schema.errors?.exclusiveMaximum ??
          `Expected integer less than ${schema.exclusiveMaximum}`,
        !schema.errors?.exclusiveMaximum,
        s,
        i,
      );
    }
    if (schema.multipleOf != null && number % schema.multipleOf !== 0) {
      throw new TJSONParseError(
        source,
        schema.errors?.multipleOf ??
          `Expected integer that is multiple of ${schema.multipleOf}`,
        !schema.errors?.multipleOf,
        s,
        i,
      );
    }
    if (schema.enum != null && !schema.enum.includes(number)) {
      throw new TJSONParseError(
        source,
        schema.errors?.enum ??
          `Expected integer enum: ${schema.enum.join(", ")}`,
        !schema.errors?.enum,
        s,
        i,
      );
    }
  }
  return number;
};

/**
 * Parse Value
 */
const parseTJSONValue = (
  source: string,
  state: ParseTJSONState,
  endCharCode?: number,
): ValidValue => {
  skipWhiteSpaceAndComments(source, state);
  let i = state.i;
  const charCode = source.charCodeAt(i);
  switch (charCode) {
    case CCValueSeparator:
    case CCObjectEnd:
    case CCArrayEnd: {
      const schema = state.schema ?? ANY_SCHEMA;
      if (!schema.nullable) {
        throw new TJSONParseError(
          source,
          schema.errors?.null ??
            schema.errors?.type ??
            `Expected non-null: ${schema.type}`,
          !(schema.errors?.null ?? schema.errors?.type),
          i,
          i + 1,
        );
      }
      return undefined;
    }
    case CCNull0: {
      const schema = state.schema ?? ANY_SCHEMA;
      const result = source.slice(i, i + 4);
      const isNull = result === "null";
      if (!isNull) {
        throw new TJSONParseError(
          source,
          schema.errors?.syntax ?? `Invalid null token`,
          !schema.errors?.syntax,
          i,
          i + result.length,
        );
        break;
      }
      if (!schema.nullable) {
        throw new TJSONParseError(
          source,
          schema.errors?.null ??
            schema.errors?.type ??
            `Expected non-null: ${schema.type}`,
          !(schema.errors?.null ?? schema.errors?.type),
          i,
          i + result.length,
        );
      }
      state.i = i + result.length;
      return null;
    }
    case CCTrue0:
    case CCFalse0: {
      const schema = getSchema<BooleanSchema>(
        state.schema,
        "boolean",
        source,
        state,
      );
      const result = source.slice(i, charCode === CCTrue0 ? i + 4 : i + 5);
      const isTrue = result === "true";
      const isFalse = result === "false";
      if (!isTrue && !isFalse) {
        throw new TJSONParseError(
          source,
          schema.errors?.syntax ?? `Invalid boolean token`,
          !schema.errors?.syntax,
          i,
          i + result.length,
        );
      }
      const value = isTrue;
      if (schema.value !== undefined && value !== schema.value) {
        throw new TJSONParseError(
          source,
          schema.errors?.value ?? `Expected ${schema.value} ${schema.type}`,
          !schema.errors?.value,
          i,
          i + result.length,
        );
      }
      state.i = i + result.length;
      return value;
    }
    case CCMinus:
    case CCPlus:
      if (state.schema?.type === "integer") {
        return parseTJSONInteger(source, state, endCharCode);
      }
      return parseTJSONNumber(source, state, endCharCode);
    default: {
      if (isDigit(charCode)) {
        if (state.schema?.type === "integer") {
          return parseTJSONInteger(source, state, endCharCode);
        }
        return parseTJSONNumber(source, state, endCharCode);
      } else if (charCode === endCharCode || i >= state.end) {
        return undefined;
      }
      throw new TJSONParseError(
        source,
        state.schema?.errors?.syntax ?? "Invalid token",
        !state.schema?.errors?.syntax,
        i,
        i + 1,
      );
    }
  }
};

/**
 * Parse Array
 */
const parseTJSONArray = (
  source: string,
  state: ParseTJSONState,
): (ValidData | (ValidData | ValidData[]))[] => {
  const schema = getSchema<ArraySchema>(state.schema, "array", source, state);
  state.schema = schema;
  skipWhiteSpaceAndComments(source, state);
  let i = state.i;
  let charCode = source.charCodeAt(i);
  if (charCode !== CCArrayStart) {
    throw new TJSONParseError(
      source,
      schema.errors?.syntax ?? "Invalid array start token",
      !schema.errors?.syntax,
      i,
      i + 1,
    );
  }
  const s = i;
  const result: Array<ValidData | (ValidData | ValidData[])> = [];
  for (i++; i < state.end; i++) {
    state.i = i;
    skipWhiteSpaceAndComments(source, state);
    i = state.i;
    charCode = source.charCodeAt(i);
    if (charCode === CCArrayEnd) break;
    state.schema = schema.items;
    const value = parseTJSONEntity(source, state, CCArrayEnd);
    i = state.i;
    state.schema = schema;
    result.push(value as ValidData | (ValidData | ValidData[]));
    if (schema.maxItems != null && result.length > schema.maxItems) {
      throw new TJSONParseError(
        source,
        schema.errors?.maxItems ??
          `Expected an array of maximum ${schema.maxItems} items, had ${result.length} items`,
        !schema.errors?.maxItems,
        s,
        i + 2,
      );
    }
    skipWhiteSpaceAndComments(source, state);
    i = state.i;
    charCode = source.charCodeAt(i);
    if (charCode === CCArrayEnd) {
      break;
    }
    if (charCode !== CCValueSeparator) {
      throw new TJSONParseError(
        source,
        schema.errors?.syntax ?? "Invalid array value separator or end token",
        !schema.errors?.syntax,
        i,
        i + 1,
      );
    }
  }
  if (charCode !== CCArrayEnd) {
    throw new TJSONParseError(
      source,
      schema.errors?.syntax ?? "Invalid array end token",
      !schema.errors?.syntax,
      i,
      i + 1,
    );
  }
  state.i = ++i;
  if (schema.minItems != null && result.length < schema.minItems) {
    throw new TJSONParseError(
      source,
      schema.errors?.minItems ??
        `Expected an array of minimum ${schema.minItems} items, had ${result.length} items`,
      !schema.errors?.minItems,
      s,
      i,
    );
  }
  return result;
};

/**
 * Parse Object
 */
const parseTJSONObject = (
  source: string,
  state: ParseTJSONState,
): Record<ValidKey, ValidData | (ValidData | ValidData[])[]> => {
  const schema = getSchema<ObjectSchema>(state.schema, "object", source, state);
  state.schema = schema;
  skipWhiteSpaceAndComments(source, state);
  let i = state.i;
  let charCode = source.charCodeAt(i);
  if (charCode !== CCObjectStart) {
    throw new TJSONParseError(
      source,
      schema.errors?.syntax ?? "Invalid object start token",
      !schema.errors?.syntax,
      i,
      i + 1,
    );
  }
  const s = i++;
  const additionalProperties = Boolean(schema.additionalProperties);
  const additionalPropertiesSchema =
    typeof schema.additionalProperties === "object"
      ? schema.additionalProperties
      : undefined;
  const properties = schema.properties;
  const propertyKeys = properties && Object.keys(properties);
  const result: Record<ValidKey, ValidData | (ValidData | ValidData[])[]> = {};
  let propsCount = 0;
  if (charCode === CCObjectEnd) {
    state.i = ++i;
  } else {
    for (; i < state.end; i++) {
      state.i = i;
      skipWhiteSpaceAndComments(source, state);
      i = state.i;
      charCode = source.charCodeAt(i);
      if (charCode === CCObjectEnd) {
        i++;
        break;
      }
      const ks = i;
      const key = parseTJSONKey(
        schema.keys ?? propertyKeys,
        true,
        source,
        state,
        CCKeyValueSeparator,
      );
      skipWhiteSpaceAndComments(source, state);
      i = state.i;
      charCode = source.charCodeAt(i);
      if (charCode !== CCKeyValueSeparator) {
        throw new TJSONParseError(
          source,
          schema.errors?.syntax ?? "Invalid object key-value separator token",
          !schema.errors?.syntax,
          i,
          i + 1,
        );
      }
      state.i = ++i;
      propsCount++;
      const unexpectedProp =
        !additionalProperties &&
        (properties
          ? !properties[key]
          : schema.keys && !schema.keys.includes(key));
      if (unexpectedProp) {
        throw new TJSONParseError(
          source,
          schema.errors?.additionalProperty ?? `Unexpected property: ${key}`,
          !schema.errors?.additionalProperty,
          ks,
          i,
        );
      }
      if (schema.maxProperties && propsCount > schema.maxProperties) {
        throw new TJSONParseError(
          source,
          schema.errors?.maxProperties ??
            `Expected at most ${schema.maxProperties} properties, got ${propsCount} properties`,
          !schema.errors?.maxProperties,
          ks,
          i,
        );
      }
      skipWhiteSpaceAndComments(source, state);
      i = state.i;
      state.schema =
        (properties && properties[key]) ?? additionalPropertiesSchema;
      const value = parseTJSONEntity(source, state, CCObjectEnd);
      result[key] = value;
      state.schema = schema;
      skipWhiteSpaceAndComments(source, state);
      i = state.i;
      charCode = source.charCodeAt(i);
      if (charCode === CCObjectEnd) {
        i++;
        break;
      }
      if (charCode !== CCValueSeparator) {
        throw new TJSONParseError(
          source,
          schema.errors?.syntax ??
            "Invalid object entry separator or end token",
          !schema.errors?.syntax,
          i,
          i + 1,
        );
      }
    }
    state.i = i;
  }
  // skipWhiteSpaceAndComments(source, state);
  if (schema.minProperties && propsCount < schema.minProperties) {
    throw new TJSONParseError(
      source,
      schema.errors?.minProperties ??
        `Expected at least ${schema.minProperties} properties, got ${propsCount} properties`,
      !schema.errors?.minProperties,
      s,
      i,
    );
  }
  const required = schema.required === true ? propertyKeys : schema.required;
  if (required) {
    for (const property of required) {
      if (!(property in result)) {
        const propSchema =
          (properties && properties[property]) ?? additionalPropertiesSchema;
        const defaultDefined = propSchema && "default" in propSchema;
        if (defaultDefined) {
          const default_ = (propSchema as any).default;
          result[property] =
            typeof default_ === "function" ? default_() : default_;
        } else {
          throw new TJSONParseError(
            source,
            schema.errors?.required ??
              `Expected required property: ${property}`,
            !schema.errors?.required,
            s,
            i,
          );
        }
      }
    }
  }
  return result;
};

/**
 * Parse Entity
 */
const parseTJSONEntity = (
  source: string,
  state: ParseTJSONState,
  endCharCode?: number,
): ValidData | (ValidData | ValidData[])[] => {
  const i = state.i;
  const charCode = state.i >= state.end ? endCharCode : source.charCodeAt(i);
  switch (charCode) {
    case endCharCode: {
      const schema_ = state.schema;
      if (schema_ && "default" in schema_) {
        const default_ = (schema_ as TextSchema).default;
        return typeof default_ === "function" ? default_() : default_;
      }
      const schema = getNullSchema(schema_, source, state);
      if (!schema.nullable) {
        throw new TJSONParseError(
          source,
          schema.errors?.null ??
            schema.errors?.type ??
            `Expected non-null value`,
          !(schema.errors?.null ?? schema.errors?.type),
          i,
          i + 1,
        );
      }
      return undefined;
    }
    case CCArrayStart:
      return parseTJSONArray(source, state);
    case CCObjectStart:
      return parseTJSONObject(source, state);
    case CCSTRSDouble:
      return parseTJSONText(source, state);
    default:
      return parseTJSONValue(source, state, endCharCode);
  }
};

/**
 * Parses a JSON string into a JavaScript value with type validation.
 *
 * @param source - The TJSON string to parse.
 * @property {TJSONSchema} schema - A validation schema to validate with. It is similar to openapi-3 with more features and some differences.
 * @returns The parsed JavaScript value (could be `null`, `undefined`, boolean, number, string, array, or plain object).
 * @throws {TJSONParseError} When the source contains invalid TJSON syntax.
 * @throws {Error} When the schema is invalid or unsupported.
 *
 * @example
 * TJSON.parse('[1,2,3]', { version: "1.0", schema: { type: "array" } });
 * // -> [1, 2, 3]
 *
 * @example
 * TJSON.parse('[1,2,3]', {
 *  version: "1.0",
 *  schema: { type: "array", items: { type: "number" } } }
 * );
 * // -> [1, 2, 3]
 *
 * @example
 * TJSON.parse('{name:"John",age:30}', {
 *   version: "1.0",
 *   schema: { type: "object" } ,
 * });
 * // -> { name: "John", age: 30 }
 *
 * @example
 * TJSON.parse('{name:"John",age:30}', {
 *   version: "1.0",
 *   schema: {
 *     type: "object",
 *     properties: {
 *        name: {
 *          type: "string",
 *          minLength: 3,
 *          maxLength: 30,
 *          errors: {
 *            minLength: "name too short",
 *            maxLength: "name too long",
 *          },
 *        },
 *        age: {
 *          type: "integer",
 *          minimum: 21,
 *          maximum: 100,
 *          errors: {
 *            minimum: "too young",
 *            maximum: "too old",
 *          },
 *        },
 *     },
 *     required: true,
 *   },
 * });
 * // -> { name: "John", age: 30 }
 *
 * @example
 * TJSON.parse('~T(id,title,body)~', {
 *   version: "1.0",
 *   schema: {
 *     type: "mapped",
 *     value: {
 *       type: "boolean",
 *       value: true, // only accept true value
 *     },
 *     keys: ["id", "title", "body"],
 *     // required: true,
 *     // required: ["id", "title", "body"],
 *   } ,
 * });
 * // -> { id: true, title: true, body: true }
 *
 */
export const parseTJSON = <
  RSch extends
    | {
        version: string;
        schema: Schema | ReadonlySchema;
      }
    | Readonly<{
        version: string;
        schema: Schema | ReadonlySchema;
      }>
    | undefined,
  T = RSch extends
    | {
        version: "1.0";
        schema: infer Sch extends CertainSchema;
      }
    | Readonly<{
        version: "1.0";
        schema: infer Sch extends CertainSchema;
      }>
    ? TypeOfSchema<Sch>
    : ValidData | (ValidData | ValidData[])[],
>(
  source: string,
  rootSchema?: RSch,
): T => {
  if (rootSchema && rootSchema.version !== "1.0") {
    throw new Error(`Unsupported schema version: ${rootSchema.version}`);
  }
  // if (source.length === 0) {
  //   return undefined;
  // }
  const state = {
    start: 0,
    end: source.length,
    i: 0,
    schema: rootSchema?.schema,
    keySchema: defaultKeySchema,
  } as ParseTJSONState;
  skipWhiteSpaceAndComments(source, state);
  const result = parseTJSONEntity(source, state);
  skipWhiteSpaceAndComments(source, state);
  if (state.i < source.length) {
    const schema = (state.schema ?? ANY_SCHEMA) as AnySchema;
    throw new TJSONParseError(
      source,
      schema.errors?.syntax ?? "Extra tokens at the end",
      !schema.errors?.syntax,
      state.i,
      state.i + 1,
    );
  }
  return result as T;
};

const getNullSchema_ = <S extends Schema | ReadonlySchema>(
  data: null | undefined,
  schema: (Schema | ReadonlySchema) | undefined,
): S => {
  if (schema == null) {
    return ANY_SCHEMA as S;
  } else if (schema.nullable) {
    return schema as S;
  } else if (schema.type === "<any>") {
    const schemaTypes = schema.types;
    for (const oneSchema of schemaTypes) {
      if (oneSchema.nullable) {
        return oneSchema as S;
      }
    }
    // no match. so, throw allowed types
    let message;
    if (schema.errors?.type) {
      message = schema.errors.type;
    } else {
      let eitherOfTypes: string = schemaTypes[0].type ?? "<none>";
      if (schemaTypes.length > 1) {
        const len_1 = schemaTypes.length - 1;
        for (let i = 1; i < len_1; i++) {
          eitherOfTypes = `${eitherOfTypes}, ${schemaTypes[i].type}`;
        }
        if (len_1 > 0) {
          eitherOfTypes = `${eitherOfTypes} or ${schemaTypes[len_1].type}`;
        }
      }
      message = `Expected non-null type: ${eitherOfTypes}`;
    }
    throw new TJSONValidateError(message, data);
  } else {
    throw new TJSONValidateError(
      schema.errors?.type ?? `Expected none-null type: ${schema.type}`,
      data,
    );
  }
};

const getSchema_ = <S extends Schema | ReadonlySchema>(
  data: ValidData | (ValidData | ValidData[])[],
  schema: (Schema | ReadonlySchema) | undefined,
  type: (Schema | ReadonlySchema)["type"],
): S => {
  if (schema == null) {
    return ANY_SCHEMA as S;
  }
  switch (schema.type) {
    case type:
      return schema as S;
    case "any":
      return schema as S;
    case "<any>": {
      const schemaTypes = schema.types;
      for (const oneSchema of schemaTypes) {
        if (oneSchema.type === type) {
          return oneSchema as S;
        }
      }
      // no match. so, throw allowed types
      let message;
      if (schema.errors?.type) {
        message = schema.errors.type;
      } else {
        let eitherOfTypes: string = schemaTypes[0].type ?? "<none>";
        if (schemaTypes.length > 1) {
          const len_1 = schemaTypes.length - 1;
          for (let i = 1; i < len_1; i++) {
            eitherOfTypes = `${eitherOfTypes}, ${schemaTypes[i].type}`;
          }
          if (len_1 > 0) {
            eitherOfTypes = `${eitherOfTypes} or ${schemaTypes[len_1].type}`;
          }
        }
        message = `Expected type: ${eitherOfTypes}`;
      }
      throw new TJSONValidateError(message, data);
    }
    case "<not>": {
      const schemaTypes = schema.types;
      const not = Array.isArray(schemaTypes) ? schemaTypes : [schemaTypes];
      for (const notSchemaType of not) {
        if (notSchemaType === type) {
          throw new TJSONValidateError(
            schema.errors?.type ?? `Unexpected type: ${notSchemaType}`,
            data,
          );
        }
      }
      return ANY_SCHEMA as S;
    }
    default:
      throw new TJSONValidateError(
        schema.errors?.type ?? `Expected type: ${schema.type}`,
        data,
      );
  }
};

const getEitherSchema_ = <S extends Schema | ReadonlySchema>(
  data: ValidData | (ValidData | ValidData[])[],
  schema: (Schema | ReadonlySchema) | undefined,
  type1: (Schema | ReadonlySchema)["type"],
  type2: (Schema | ReadonlySchema)["type"],
): S => {
  if (schema == null) {
    return ANY_SCHEMA as S;
  }
  switch (schema.type) {
    case type1:
    case type2:
      return schema as S;
    case "any":
      return schema as S;
    case "<any>": {
      const schemaTypes = schema.types;
      for (const oneSchema of schemaTypes) {
        if (oneSchema.type === type1 || oneSchema.type === type2) {
          return oneSchema as S;
        }
      }
      // no match. so, throw allowed types
      let message;
      if (schema.errors?.type) {
        message = schema.errors.type;
      } else {
        let eitherOfTypes: string = schemaTypes[0].type ?? "<none>";
        if (schemaTypes.length > 1) {
          const len_1 = schemaTypes.length - 1;
          for (let i = 1; i < len_1; i++) {
            eitherOfTypes = `${eitherOfTypes}, ${schemaTypes[i].type}`;
          }
          if (len_1 > 0) {
            eitherOfTypes = `${eitherOfTypes} or ${schemaTypes[len_1].type}`;
          }
        }
        message = `Expected type: ${eitherOfTypes}`;
      }
      throw new TJSONValidateError(message, data);
    }
    case "<not>": {
      const schemaTypes = schema.types;
      const not = Array.isArray(schemaTypes) ? schemaTypes : [schemaTypes];
      for (const notSchemaType of not) {
        if (notSchemaType === type1 || notSchemaType === type2) {
          throw new TJSONValidateError(
            schema.errors?.type ?? `Unexpected type: ${notSchemaType}`,
            data,
          );
        }
      }
      return ANY_SCHEMA as S;
    }
    default:
      throw new TJSONValidateError(
        schema.errors?.type ?? `Expected type: ${schema.type}`,
        data,
      );
  }
};

const validateArray = (
  data: (ValidData | ValidData[])[],
  schema_: Schema | ReadonlySchema,
) => {
  const schema = getSchema_<ArraySchema>(data, schema_, "array");
  if (schema.items) {
    for (const e of data) {
      validateEntity(e, schema.items);
    }
  }
};

const validateObject = (
  data: Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
  schema_: Schema | ReadonlySchema,
) => {
  const schema = getSchema_<ObjectSchema>(data, schema_, "object");
  const anyType = (schema as any).type === "any";
  if (anyType) {
    return;
  }
  const additionalProperties = Boolean(schema.additionalProperties);
  const additionalPropertiesSchema =
    typeof schema.additionalProperties === "object"
      ? schema.additionalProperties
      : undefined;
  const properties = schema.properties;
  const propertyKeys = schema.properties && Object.keys(schema.properties);
  const props = Object.keys(data);
  const propsCount = props.length;
  if (schema.maxProperties && propsCount > schema.maxProperties) {
    throw new TJSONValidateError(
      schema.errors?.maxProperties ??
        `Expected at most ${schema.maxProperties} properties, got ${propsCount} properties`,
      data,
    );
  }
  if (schema.minProperties && propsCount < schema.minProperties) {
    throw new TJSONValidateError(
      schema.errors?.minProperties ??
        `Expected at least ${schema.minProperties} properties, got ${propsCount} properties`,
      data,
    );
  }
  const { text: textSchema } = (schema.key ?? ANY_SCHEMA) as KeySchema;
  for (const key of props) {
    // validate key
    if (textSchema) {
      const { errors, noEmpty, noText, noDots } = (textSchema ??
        ANY_SCHEMA) as TextKeySchema;
      if (noEmpty && !key) {
        throw new TJSONValidateError(
          errors?.syntax ?? "Empty key forbidden",
          data,
        );
      }
      if (noDots && key.includes(".")) {
        throw new TJSONValidateError(
          errors?.syntax ?? "Dots in key forbidden",
          data,
        );
      }
      if (noText && key && !isValidIdentifier(key)) {
        throw new TJSONValidateError(
          errors?.syntax ?? "Text key forbidden",
          data,
        );
      }
      if (textSchema.minLength != null && key.length < textSchema.minLength) {
        throw new TJSONValidateError(
          errors?.minLength ??
            `Expected key with minimum length of ${textSchema.minLength}, got ${key.length}`,
          data,
        );
      }
      if (textSchema.maxLength != null && key.length > textSchema.maxLength) {
        throw new TJSONValidateError(
          errors?.maxLength ??
            `Expected key with maximum length of ${textSchema.maxLength}, got ${key.length}`,
          data,
        );
      }
      if (textSchema.pattern && !getKeyPatternRegex(textSchema).test(key)) {
        throw new TJSONValidateError(
          schema.errors?.minProperties ??
            errors?.pattern ??
            `Expected key with pattern /${textSchema.pattern}/ for key ${key}`,
          data,
        );
      }
    }
    // validate prop
    const propSchema =
      (properties && properties[key]) || additionalPropertiesSchema;
    const unexpectedProp =
      !additionalProperties &&
      (properties
        ? !properties[key]
        : schema.keys && !schema.keys.includes(key));
    if (unexpectedProp) {
      throw new TJSONValidateError(
        schema.errors?.additionalProperty ?? `Unexpected property: ${key}`,
        data,
      );
    }
    if (propSchema) {
      validateEntity(data[key], propSchema);
    }
  }
  const required = schema.required === true ? propertyKeys : schema.required;
  if (required) {
    for (const key of required) {
      if (!(key in data)) {
        const propSchema =
          (properties && properties[key]) ?? additionalPropertiesSchema;
        const defaultDefined = propSchema && "default" in propSchema;
        if (defaultDefined) {
          const default_ = (propSchema as any).default;
          data[key] = typeof default_ === "function" ? default_() : default_;
        } else {
          throw new TJSONValidateError(
            schema.errors?.additionalProperty ??
              schema.errors?.required ??
              `Expected required property: ${key}`,
            data,
            key,
          );
        }
      }
    }
  }
};

const validateText = (data: string, schema_: Schema | ReadonlySchema) => {
  const schema = getSchema_<TextSchema>(data, schema_, "string");
  const anyType = (schema as any).type === "any";
  if (!anyType) {
    if (schema.minLength != null && data.length < schema.minLength) {
      throw new TJSONValidateError(
        schema.errors?.minLength ??
          `Expected string with minimum length of ${schema.minLength}, got ${data.length}`,
        data,
      );
    }
    if (schema.maxLength != null && data.length > schema.maxLength) {
      throw new TJSONValidateError(
        schema.errors?.maxLength ??
          `Expected string with maximum length of ${schema.maxLength}, got ${data.length}`,
        data,
      );
    }
    if (schema.pattern && !getStringPatternRegex(schema).test(data)) {
      throw new TJSONValidateError(
        schema.errors?.pattern ??
          `Expected string with pattern /${schema.pattern}/`,
        data,
      );
    }
    if (schema.format) {
      const pattern = stringPatterns[schema.format];
      if (!pattern) {
        throw new Error(`Invalid string format in schema: ${schema.format}`);
      }
      if (!pattern.test(data)) {
        throw new TJSONValidateError(
          schema.errors?.format ??
            `Expected string of format: ${schema.format}`,
          data,
        );
      }
    }
    if (schema.enum && !schema.enum.includes(data)) {
      throw new TJSONValidateError(
        schema.errors?.enum ??
          `Expected string enum: ${schema.enum.join(", ")}`,
        data,
      );
    }
  }
};

const validateNumber = (data: number, schema_: Schema | ReadonlySchema) => {
  const schema = getEitherSchema_<NumberSchema | IntegerSchema>(
    data,
    schema_,
    "number",
    "integer",
  );
  const anyType = (schema as any).type === "any";
  if (!anyType) {
    const isIntegerType =
      (schema as any).type === "<any>"
        ? schema.type === "integer" && !hasSchema(schema, "number")
        : schema.type === "integer";
    if (isIntegerType && Math.trunc(data) !== data) {
      throw new TJSONValidateError(
        schema.errors?.type ?? `Expected type: integer`,
        data,
      );
    }
    if (isNaN(data)) {
      if (!schema.nan) {
        throw new TJSONValidateError(
          schema.errors?.nan ?? `Expected valid number that is not NaN`,
          data,
        );
      }
    } else if (isFinite(data)) {
      if (schema.minimum != null && data < schema.minimum) {
        throw new TJSONValidateError(
          schema.errors?.minimum ??
            `Expected ${schema.type} that is at least ${schema.minimum}`,
          data,
        );
      }
      if (schema.maximum != null && data > schema.maximum) {
        throw new TJSONValidateError(
          schema.errors?.maximum ??
            `Expected ${schema.type} that is at most ${schema.maximum}`,
          data,
        );
      }
      if (schema.exclusiveMinimum != null && data <= schema.exclusiveMinimum) {
        throw new TJSONValidateError(
          schema.errors?.exclusiveMinimum ??
            `Expected ${schema.type} greater than ${schema.exclusiveMinimum}`,
          data,
        );
      }
      if (schema.exclusiveMaximum != null && data >= schema.exclusiveMaximum) {
        throw new TJSONValidateError(
          schema.errors?.exclusiveMaximum ??
            `Expected ${schema.type} less than ${schema.exclusiveMaximum}`,
          data,
        );
      }
      if (schema.multipleOf != null && data % schema.multipleOf !== 0) {
        throw new TJSONValidateError(
          schema.errors?.multipleOf ??
            `Expected ${schema.type} that is multiple of ${schema.multipleOf}`,
          data,
        );
      }
    } else if (!schema.infinite) {
      throw new TJSONValidateError(
        schema.errors?.infinite ?? `Expected valid number that is not infinite`,
        data,
      );
    } else if (
      typeof schema.infinite === "number" &&
      ((schema.infinite > 0 && data === -Infinity) ||
        (schema.infinite < 0 && data === Infinity))
    ) {
      throw new TJSONValidateError(
        schema.errors?.infinite ??
          (data > 0
            ? `Expected valid number that is not positive infinity`
            : `Expected valid number that is not negative infinity`),
        data,
      );
    }
  }
};

const validateInteger = (data: number, schema_: Schema | ReadonlySchema) => {
  const schema = getSchema_<IntegerSchema>(data, schema_, "integer");
  const anyType = (schema as any).type === "any";
  if (!anyType) {
    if (isNaN(data)) {
      if (!schema.nan) {
        throw new TJSONValidateError(
          schema.errors?.nan ?? `Expected valid number that is not NaN`,
          data,
        );
      }
    } else if (isFinite(data)) {
      if (schema.minimum != null && data < schema.minimum) {
        throw new TJSONValidateError(
          schema.errors?.minimum ??
            `Expected ${schema.type} that is at least ${schema.minimum}`,
          data,
        );
      }
      if (schema.maximum != null && data > schema.maximum) {
        throw new TJSONValidateError(
          schema.errors?.maximum ??
            `Expected ${schema.type} that is at most ${schema.maximum}`,
          data,
        );
      }
      if (schema.exclusiveMinimum != null && data <= schema.exclusiveMinimum) {
        throw new TJSONValidateError(
          schema.errors?.exclusiveMinimum ??
            `Expected ${schema.type} greater than ${schema.exclusiveMinimum}`,
          data,
        );
      }
      if (schema.exclusiveMaximum != null && data >= schema.exclusiveMaximum) {
        throw new TJSONValidateError(
          schema.errors?.exclusiveMaximum ??
            `Expected ${schema.type} less than ${schema.exclusiveMaximum}`,
          data,
        );
      }
      if (schema.multipleOf != null && data % schema.multipleOf !== 0) {
        throw new TJSONValidateError(
          schema.errors?.multipleOf ??
            `Expected ${schema.type} that is multiple of ${schema.multipleOf}`,
          data,
        );
      }
      if (schema.enum != null && !schema.enum.includes(data)) {
        throw new TJSONValidateError(
          schema.errors?.enum ??
            `Expected integer enum: ${schema.enum.join(", ")}`,
          data,
        );
      }
    } else if (!schema.infinite) {
      throw new TJSONValidateError(
        schema.errors?.infinite ?? `Expected valid number that is not infinite`,
        data,
      );
    } else if (
      typeof schema.infinite === "number" &&
      ((schema.infinite > 0 && data === -Infinity) ||
        (schema.infinite < 0 && data === Infinity))
    ) {
      throw new TJSONValidateError(
        (schema.errors?.infinite ?? data > 0)
          ? `Expected valid number that is not positive infinity`
          : `Expected valid number that is not negative infinity`,
        data,
      );
    }
  }
};

const validateBoolean = (data: boolean, schema_: Schema | ReadonlySchema) => {
  const schema = getSchema_<BooleanSchema>(data, schema_, "boolean");
  if (schema.value !== undefined && data !== schema.value) {
    throw new TJSONValidateError(
      schema.errors?.value ?? `Expected ${schema.value} ${schema.type}`,
      data,
    );
  }
};

const validateEntity = (
  data: ValidData | (ValidData | ValidData[])[],
  schema_: Schema | ReadonlySchema,
) => {
  if (data === undefined && "default" in schema_) {
    const default_ = (schema_ as TextSchema).default;
    data = typeof default_ === "function" ? default_() : default_;
  } else if (data == null) {
    const schema = getNullSchema_(data, schema_);
    if (!schema.nullable) {
      throw new TJSONValidateError(
        schema.errors?.null ?? schema.errors?.type ?? "Expected non-null value",
        data,
      );
    }
    return;
  }
  switch (typeof data) {
    case "object":
      return Array.isArray(data)
        ? validateArray(data, schema_)
        : validateObject(
            data as Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
            schema_,
          );
    case "string":
      return validateText(data, schema_);
    case "number":
      if (schema_.type === "integer") {
        return validateInteger(data, schema_);
      }
      return validateNumber(data, schema_);
    case "boolean":
      return validateBoolean(data, schema_);
    default:
      return validateText(String(data), schema_);
  }
};

/**
 * Validates the data according to the given schema
 *
 * @param data The data to validate
 * @param rootSchema The schema to validate with
 * @returns The data after validation
 * @throws {TJSONValidateError} on validation failure
 */
export const validateTJSON = <
  T extends ValidData | (ValidData | ValidData[])[] = never,
>(
  data: T,
  rootSchema?: JSONSchema,
): T => {
  if (rootSchema && rootSchema.version !== "1.0") {
    throw new Error(`Unsupported schema version: ${rootSchema.version}`);
  }
  if (rootSchema?.schema) {
    validateEntity(data, rootSchema.schema);
  }
  return data;
};

/**
 * Serializes a string into an TJSON key format. Adds quotes if needed.
 *
 * @param key - The string to serialize.
 * @returns TJSON string representing the key.
 *
 * @example
 * stringifyTJSONKey("name");
 * // -> "\"name\""
 *
 */
export const stringifyTJSONKey = (key: ValidKey): string => {
  if (!key) {
    return '""';
  }
  return `"${escapeDoubleQuotes(key)}"`;
};

const stringifyTJSONArray_ = (data: (ValidData | ValidData[])[]): string => {
  if (data.length === 0) return "[]";
  const e0 = data[0];
  let s = `[${e0 === undefined ? "" : stringifyTJSON_(e0)}`;
  const lastElement =
    data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
  for (let i = 1; i < data.length; i++) {
    const e = data[i];
    s = `${s},${e === undefined ? "" : stringifyTJSON_(e)}`;
  }
  s = `${s}${lastElement}]`;
  return s;
};

const stringifyTJSONArray_replacer = (
  data: (ValidData | ValidData[])[],
  replacer: Replacer,
): string => {
  if (data.length === 0) return "[]";
  const e0 = data[0];
  let s = `[${e0 === undefined ? "" : stringifyTJSON_replacer(e0, replacer)}`;
  const lastElement =
    data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
  for (let i = 1; i < data.length; i++) {
    const e = data[i];
    s = `${s},${e === undefined ? "" : stringifyTJSON_replacer(e, replacer)}`;
  }
  s = `${s}${lastElement}]`;
  return s;
};

export const stringifyTJSONArray__ = (
  data: (ValidData | ValidData[])[],
  indent: string,
  prevIndent: string,
): string => {
  if (data.length === 0) return "[]";
  const noIndent =
    data.length <= MAX_NO_INDENT_LENGTH &&
    data.findIndex((e) => typeof e === "object") < 0;
  const ind = prevIndent + indent;
  const nlInd = noIndent ? " " : "\n" + ind;
  const e0 = data[0];
  let s = `[${nlInd}${e0 === undefined ? "" : stringifyTJSON__(e0, indent, ind)}`;
  const lastElement =
    data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
  for (let i = 1; i < data.length; i++) {
    const e = data[i];
    s = `${s},${nlInd}${e === undefined ? "" : stringifyTJSON__(e, indent, ind)}`;
  }
  s = `${s}${lastElement}${noIndent ? " " : "\n" + prevIndent}]`;
  return s;
};

export const stringifyTJSONArray__replacer = (
  data: (ValidData | ValidData[])[],
  replacer: Replacer,
  indent: string,
  prevIndent: string,
): string => {
  if (data.length === 0) return "[]";
  const noIndent =
    data.length <= MAX_NO_INDENT_LENGTH &&
    data.findIndex((e) => typeof e === "object") < 0;
  const ind = prevIndent + indent;
  const nlInd = noIndent ? " " : "\n" + ind;
  const e0 = data[0];
  let s = `[${nlInd}${e0 === undefined ? "" : stringifyTJSON__replacer(e0, replacer, indent, ind)}`;
  const lastElement =
    data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
  for (let i = 1; i < data.length; i++) {
    const e = data[i];
    s = `${s},${nlInd}${e === undefined ? "" : stringifyTJSON__replacer(e, replacer, indent, ind)}`;
  }
  s = `${s}${lastElement}${noIndent ? " " : "\n" + prevIndent}]`;
  return s;
};

/**
 * Serializes a JavaScript array into TJSON array format `[ ... ]`.
 *
 * @param data - The array to serialize.
 * @param indent - Indent string for formatting. Something like "  " or "\t"
 * @returns TJSON string representing the array.
 *
 * @example
 * stringifyTJSONArray([1, "hello", true]);
 * // -> "[1,'hello',T]"
 * @example
 * stringifyTJSONArray([1, "hello", true], "  ");
 * // -> `[
 * //   1,
 * //   'hello',
 * //   T
 * // ]`
 */
export const stringifyTJSONArray = (
  data: (ValidData | ValidData[])[],
  replacer?: Replacer | null,
  indent?: string,
): string => {
  switch ((Number(replacer != null) << 1) | Number(indent != null)) {
    case 0x00:
      return stringifyTJSONArray_(data);
    case 0x01:
      return stringifyTJSONArray__(data, indent!, "");
    case 0x10:
      return stringifyTJSONArray_replacer(data, replacer!);
    case 0x11:
    default:
      return stringifyTJSONArray__replacer(data, replacer!, indent!, "");
  }
};

/**
 * Serializes a plain JavaScript object into TJSON object format `( ... )`.
 *
 * @param data - The object to serialize.
 * @param replacer - A replacer function for each property of the object
 * @returns TJSON string representing the object.
 *
 * @example
 * stringifyTJSONObject({ a: 1, b: "test" });
 * // -> "(a:1,b:'test')"
 */
export const stringifyTJSONObject = (
  data: Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
  replacer?: Replacer | null,
  indent?: string,
): string => {
  switch ((Number(replacer != null) << 1) | Number(indent != null)) {
    case 0x00:
      return stringifyTJSONObject_(data);
    case 0x01:
      return stringifyTJSONObject__(data, indent!, "");
    case 0x10:
      return stringifyTJSONObject_replacer(data, replacer!);
    case 0x11:
    default:
      return stringifyTJSONObject__replacer(data, replacer!, indent!, "");
  }
};

const stringifyTJSONObject_ = (
  data: Record<string, ValidData | (ValidData | ValidData[])[]>,
): string => {
  const keys = Object.keys(data);
  if (keys.length === 0) return "{}";
  const k0 = keys[0];
  const v0 = data[k0];
  let s = `{${stringifyTJSONKey(k0)}:${stringifyTJSON_(v0)}`;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    const v = data[k];
    if (v === undefined) {
      continue;
    }
    s = `${s},${stringifyTJSONKey(k)}:${stringifyTJSON_(v)}`;
  }
  s = `${s}}`;
  return s;
};

const stringifyTJSONObject_replacer = (
  data: Record<string, ValidData | (ValidData | ValidData[])[]>,
  replacer: Replacer,
): string => {
  const keys = Object.keys(data);
  if (keys.length === 0) return "{}";
  const getValue =
    typeof replacer === "function"
      ? (key: ValidKey) => replacer(key, data[key])
      : Array.isArray(replacer)
        ? (key: ValidKey) => (replacer.includes(key) ? data[key] : Skip)
        : (key: ValidKey) => data[key];
  let s = "{";
  let sep = "";
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const v = getValue(k);
    if (v === undefined || v === Skip) {
      continue;
    }
    s = `${s}${sep}${stringifyTJSONKey(k)}:${stringifyTJSON_(v)}`;
    if (sep.length === 0) {
      sep = ",";
    }
  }
  s = `${s}}`;
  return s;
};

const stringifyTJSONObject__ = (
  data: Record<string, ValidData | (ValidData | ValidData[])[]>,
  indent: string,
  prevIndent: string,
): string => {
  const keys = Object.keys(data);
  if (keys.length === 0) return "{}";
  const noIndent =
    keys.length <= MAX_NO_INDENT_KEY_LENGTH &&
    Object.values(data).findIndex(
      (e) => typeof e === "object" || (typeof e === "string" && e.length >= 5),
    ) < 0;
  const ind = prevIndent + indent;
  const nlInd = noIndent ? " " : "\n" + ind;
  let s = "{";
  let sep = "";
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const v = data[k];
    if (v === undefined) {
      continue;
    }
    s = `${s}${sep}${nlInd}${stringifyTJSONKey(k)}: ${stringifyTJSON__(v, indent, ind)}`;
    if (sep.length === 0) {
      sep = ",";
    }
  }
  s = `${s}${noIndent ? " " : "\n" + prevIndent}}`;
  return s;
};

const stringifyTJSONObject__replacer = (
  data: Record<string, ValidData | (ValidData | ValidData[])[]>,
  replacer: Replacer,
  indent: string,
  prevIndent: string,
): string => {
  const keys = Object.keys(data);
  if (keys.length === 0) return "{}";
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
  let s = "{";
  let sep = "";
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    const v = getValue(k);
    if (v === undefined || v === Skip) {
      continue;
    }
    s = `${s}${sep}${nlInd}${stringifyTJSONKey(k)}: ${stringifyTJSON__(v, indent, ind)}`;
    if (sep.length === 1) {
      sep = ",\n";
    }
  }
  s = `${s}${noIndent ? " " : "\n" + prevIndent}}`;
  return s;
};

/**
 * Serializes a string into an TJSON string literal.
 * Chooses the most efficient quote character (single, double, or backtick)
 * and escapes if necessary.
 *
 * @param data - The string to serialize.
 * @returns TJSON string literal.
 *
 * @example
 * stringifyTJSONText("It's fine");  // -> '"It's fine"'
 */
export const stringifyTJSONText = (data: string): string => {
  if (!data) return '""';
  return `"${escapeDoubleQuotes(data)}"`;
};

/**
 * Serializes a number into TJSON format.
 * Uses decimal notation when shorter, otherwise exponential notation.
 * Non‑finite numbers (Infinity, NaN) become `"N"`.
 * Zero sign is preserved for -0
 *
 * @param data - The number to serialize.
 * @returns TJSON numeric representation.
 *
 * @example
 * stringifyTJSONNumber(123.456); // -> "123.456"
 * stringifyTJSONNumber(1e20);    // -> "1e+20" (if exponential is shorter)
 * stringifyTJSONNumber(NaN);     // -> "null"
 * stringifyTJSONNumber(-0);     // -> "-0"
 */
export const stringifyTJSONNumber = (data: number): string => {
  if (Number.isFinite(data)) {
    if (data === 0) {
      return Object.is(data, -0) ? "-0" : "0";
    } else {
      return data.toString();
    }
  } else {
    return "null";
  }
};

/**
 * Serializes a boolean value into TJSON.
 *
 * @param data - The boolean to serialize.
 * @returns `"true"` for `true`, `"false"` for `false`.
 *
 * @example
 * stringifyTJSONBoolean(true);  // -> "true"
 * stringifyTJSONBoolean(false);  // -> "false"
 */
export const stringifyTJSONBoolean = (data: boolean): string => {
  return data ? "true" : "false";
};

/**
 * Main serialization function for any JavaScript value to TJSON.
 * Dispatches to the appropriate type‑specific serializer.
 *
 * Mappings:
 *
 *   Object: {key:value,...}
 *   Array: [a,b,c,...]
 *   Text: "hello" | "your's" | "they said \"hi\""
 *   Number: 0 | -123 | 3.1415 | 2.8e+100
 *   Boolean: true | false
 *   Undefined: ""
 *   Null: null
 *   NaN: null
 *   Infinity: null
 *  -Infinity: null
 *
 * @param data - The value to serialize (optional; `undefined` becomes `"U"`).
 * @param replacer - A replacer function for each property of the object
 * @param indent - Indent string for formatting. Something like "  " or "\t"
 * @returns TJSON string representation.
 *
 * @example
 * stringifyTJSON({ answer: 123, flag: true });
 * // -> "{answer:123,flag:true}"
 *
 * @example
 * stringifyTJSON(undefined);   // -> ""
 * stringifyTJSON(null);        // -> "null"
 */
export const stringifyTJSON = (
  data?: ValidData | (ValidData | ValidData[])[],
  replacer?: Replacer | null,
  indent?: string | number,
): string => {
  if (data === undefined) {
    return "";
  } else if (data === null) {
    return "null";
  }
  switch (typeof data) {
    case "object":
      return Array.isArray(data)
        ? stringifyTJSONArray(
            data,
            replacer,
            typeof indent === "number" ? " ".repeat(indent) : indent,
          )
        : typeof data.toJSON === "function"
          ? stringifyTJSON(data.toJSON(), replacer, indent)
          : stringifyTJSONObject(
              data as Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
              replacer,
              typeof indent === "number" ? " ".repeat(indent) : indent,
            );
    case "string":
      return stringifyTJSONText(data);
    case "number":
      return stringifyTJSONNumber(data);
    case "boolean":
      return stringifyTJSONBoolean(data);
    default:
      return stringifyTJSONText(String(data));
  }
};

const stringifyTJSON_ = (
  data: ValidData | (ValidData | ValidData[])[],
): string => {
  if (data === undefined) {
    return "";
  } else if (data === null) {
    return "null";
  }
  switch (typeof data) {
    case "object":
      return Array.isArray(data)
        ? stringifyTJSONArray_(data)
        : typeof data.toJSON === "function"
          ? stringifyTJSON(data.toJSON())
          : stringifyTJSONObject_(
              data as Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
            );
    case "string":
      return stringifyTJSONText(data);
    case "number":
      return stringifyTJSONNumber(data);
    case "boolean":
      return stringifyTJSONBoolean(data);
    default:
      return stringifyTJSONText(String(data));
  }
};

const stringifyTJSON_replacer = (
  data: ValidData | (ValidData | ValidData[])[],
  replacer: Replacer,
): string => {
  if (data === undefined) {
    return "";
  } else if (data === null) {
    return "null";
  }
  switch (typeof data) {
    case "object":
      return Array.isArray(data)
        ? stringifyTJSONArray_replacer(data, replacer)
        : typeof data.toJSON === "function"
          ? stringifyTJSON_replacer(data.toJSON(), replacer)
          : stringifyTJSONObject_replacer(
              data as Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
              replacer,
            );
    case "string":
      return stringifyTJSONText(data);
    case "number":
      return stringifyTJSONNumber(data);
    case "boolean":
      return stringifyTJSONBoolean(data);
    default:
      return stringifyTJSONText(String(data));
  }
};

const stringifyTJSON__ = (
  data: ValidData | (ValidData | ValidData[])[],
  indent: string,
  prevIndent: string,
): string => {
  if (data === undefined) {
    return "";
  } else if (data === null) {
    return "null";
  }
  switch (typeof data) {
    case "object":
      return Array.isArray(data)
        ? stringifyTJSONArray__(data, indent, prevIndent)
        : typeof data.toJSON === "function"
          ? stringifyTJSON__(data.toJSON(), indent, prevIndent)
          : stringifyTJSONObject__(
              data as Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
              indent,
              prevIndent,
            );
    case "string":
      return stringifyTJSONText(data);
    case "number":
      return stringifyTJSONNumber(data);
    case "boolean":
      return stringifyTJSONBoolean(data);
    default:
      return stringifyTJSONText(String(data));
  }
};

const stringifyTJSON__replacer = (
  data: ValidData | (ValidData | ValidData[])[],
  replacer: Replacer,
  indent: string,
  prevIndent: string,
): string => {
  if (data === undefined) {
    return "";
  } else if (data === null) {
    return "null";
  }
  switch (typeof data) {
    case "object":
      return Array.isArray(data)
        ? stringifyTJSONArray__replacer(data, replacer, indent, prevIndent)
        : typeof data.toJSON === "function"
          ? stringifyTJSON__replacer(
              data.toJSON(),
              replacer,
              indent,
              prevIndent,
            )
          : stringifyTJSONObject__replacer(
              data as Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
              replacer,
              indent,
              prevIndent,
            );
    case "string":
      return stringifyTJSONText(data);
    case "number":
      return stringifyTJSONNumber(data);
    case "boolean":
      return stringifyTJSONBoolean(data);
    default:
      return stringifyTJSONText(String(data));
  }
};

/**
 * Namespace containing all TJSON parsing and serialization functions.
 */
export const TJSON = {
  Skip,
  parse: parseTJSON,
  validate: validateTJSON,
  stringify: stringifyTJSON,
  stringifyKey: stringifyTJSONKey,
  stringifyObject: stringifyTJSONObject,
  stringifyArray: stringifyTJSONArray,
  stringifyText: stringifyTJSONText,
  stringifyNumber: stringifyTJSONNumber,
  stringifyBoolean: stringifyTJSONBoolean,
};

/**
 * TJSON Parse Error
 */
export class TJSONParseError extends Error {
  token: string;
  lineStr: string;
  line: number;
  offset: number;
  constructor(
    source: string,
    message: string,
    withLineAndOffset: boolean,
    start: number,
    end: number,
  ) {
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
    const message_ = withLineAndOffset
      ? `${message}. on line ${line}:${offset}`
      : message;
    // const message_ = `${message}. on line ${line}:${offset}`;
    super(message_);
    this.token = token;
    this.lineStr = lineStr;
    this.line = line;
    this.offset = offset;
  }
}

/**
 * TJSON Validate Error
 */
export class TJSONValidateError extends Error {
  data: ValidData | (ValidData | ValidData[])[];
  key?: ValidKey;

  constructor(
    message: string,
    data: ValidData | (ValidData | ValidData[])[],
    key?: ValidKey,
  ) {
    super(message);
    this.data = data;
    this.key = key;
  }
}

/**
 * Character codes
 */

const CCObjectStart = "{".charCodeAt(0);
const CCObjectEnd = "}".charCodeAt(0);
const CCArrayStart = "[".charCodeAt(0);
const CCArrayEnd = "]".charCodeAt(0);
const CCSTRSDouble = '"'.charCodeAt(0);
const CCEscape = "\\".charCodeAt(0);
const CCFSlash = "/".charCodeAt(0);
const CC0 = "0".charCodeAt(0);
const CC9 = "9".charCodeAt(0);
const CCE = "E".charCodeAt(0);
const CCe = "e".charCodeAt(0);
const CCMinus = "-".charCodeAt(0);
const CCPlus = "+".charCodeAt(0);
const CCDecimalPoint = ".".charCodeAt(0);
const CCKeyValueSeparator = ":".charCodeAt(0);
const CCValueSeparator = ",".charCodeAt(0);
const CCTrue0 = "t".charCodeAt(0);
const CCFalse0 = "f".charCodeAt(0);
const CCNull0 = "n".charCodeAt(0);
const CCSpace = " ".charCodeAt(0);
const CCNewLine = "\n".charCodeAt(0);
const CCCarrRet = "\r".charCodeAt(0);
const CCTab = "\t".charCodeAt(0);
