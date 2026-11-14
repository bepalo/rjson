// src/typed.ts

/**
 * @bepalo/rjson/typed
 * A compact, URL-friendly serialization format that is smaller than JSON while remaining human-readable and fast to parse.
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
  AnySchema,
  KeySchema,
  Schema,
  RJSONSchema,
  ANY_SCHEMA,
  TextKeySchema,
  TypeOfSchema,
  CertainSchema,
  ReadonlyCertainSchema,
  ReadonlySchema,
  ConstantSchema,
} from "./types.ts";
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
  stringPatterns,
  isDigit,
  isIdentifier0,
  isIdentifier1,
  isValidIdentifier,
  CCSearchStart,
  CCSearchKeyValueSeparator,
  CCSearchEntrySeparator,
  escapeDoubleQuotes,
  MAX_NO_INDENT_LENGTH,
  MAX_NO_INDENT_KEY_LENGTH,
} from "./common.ts";
export * from "./types.ts";

/**
 * Configuration state for the RJSON parser.
 * @type {Object} ParseTRJSONState
 * @property {number} start - Start index in the source string (inclusive).
 * @property {number} end - End index in the source string (exclusive).
 * @property {number} i - Current parsing position.
 */
interface ParseTRJSONState {
  schema: Schema | ReadonlySchema | undefined;
  schemas: (Schema | ReadonlySchema)[] | undefined;
  keySchema: KeySchema;
  start: number;
  end: number;
  i: number;
}

const defaultKeySchema = Object.freeze({
  text: {
    noEmpty: false,
    noText: false,
    noDots: false,
  },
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
  state: ParseTRJSONState,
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
    throw new TRJSONParseError(
      source,
      message,
      !schema.errors?.type,
      state.i,
      state.i + 1,
    );
  } else {
    throw new TRJSONParseError(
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
  state: ParseTRJSONState,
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
      throw new TRJSONParseError(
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
          throw new TRJSONParseError(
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
      throw new TRJSONParseError(
        source,
        schema.errors?.type ?? `Expected type: ${schema.type}`,
        !schema.errors?.type,
        state.i,
        state.i + 1,
      );
  }
};

const getAllSchema = <S extends Schema | ReadonlySchema>(
  schema: (Schema | ReadonlySchema) | undefined,
  type: (Schema | ReadonlySchema)["type"],
  source: string,
  state: ParseTRJSONState,
): S[] => {
  if (schema == null) {
    return [ANY_SCHEMA as S];
  }
  switch (schema.type) {
    case type:
      return [schema as S];
    case "any":
      return [schema as S];
    case "<any>": {
      const schemaTypes = schema.types;
      const schemas: S[] = [];
      for (const oneSchema of schemaTypes) {
        if (oneSchema.type === type) {
          schemas.push(oneSchema as S);
        }
      }
      if (schemas.length === 0) {
        return schemas;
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
      throw new TRJSONParseError(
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
          throw new TRJSONParseError(
            source,
            schema.errors?.type ?? `Unexpected type: ${notSchemaType}`,
            !schema.errors?.type,
            state.i,
            state.i + 1,
          );
        }
      }
      return [ANY_SCHEMA as S];
    }
    default:
      throw new TRJSONParseError(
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
  state: ParseTRJSONState,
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
      throw new TRJSONParseError(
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
          throw new TRJSONParseError(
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
      throw new TRJSONParseError(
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
const skipWhiteSpaceAndComments = (source: string, state: ParseTRJSONState) => {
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
const parseTRJSONKey = (
  keys: string[] | undefined,
  isObject: boolean,
  source: string,
  state: ParseTRJSONState,
  separatorCharCode: number,
  endCharCode: number,
): ValidKey => {
  const schema = (state.schema ?? ANY_SCHEMA) as
    | ObjectSchema
    | MappedArraySchema;
  const { index: indexSchema, text: textSchema } =
    schema.key ?? defaultKeySchema;
  // check first char if it is a digit
  const i = state.i;
  const charCode = source.charCodeAt(i);
  const indexedKeys = indexSchema && isDigit(charCode) ? keys : undefined;
  let key;
  if (textSchema === null && !indexedKeys) {
    throw new TRJSONParseError(
      source,
      indexSchema?.errors?.syntax ?? "Invalid index key start token",
      !indexSchema?.errors?.syntax,
      i,
      i + 1,
    );
  } else if (!indexedKeys) {
    key = parseTextKey(
      textSchema,
      source,
      state,
      separatorCharCode,
      endCharCode,
    );
  } else {
    if (indexSchema && !keys) {
      throw new TRJSONParseError(
        source,
        isObject
          ? "keys nor properties provided for index key in object schema"
          : "keys not provided for index key in mapped schema",
        true,
        i,
        i + 1,
      );
    } else if (textSchema === null && !indexedKeys) {
      throw new TRJSONParseError(
        source,
        "Expected index key only",
        true,
        i,
        i + 1,
      );
    }
    key = parseTRJSONIndexKey(
      indexedKeys,
      source,
      state,
      separatorCharCode,
      endCharCode,
    );
  }
  return key;
};

/**
 * Parse Text Key
 */
const parseTextKey = (
  textSchema: TextKeySchema | undefined | null,
  source: string,
  state: ParseTRJSONState,
  separatorCharCode?: number,
  endCharCode?: number,
): string => {
  const { errors, noEmpty, noText, noDots } = (textSchema ??
    ANY_SCHEMA) as TextKeySchema;
  // first char
  let i = state.i;
  let s = i;
  let key = "";
  let parsed = false;
  const _ccDot = noDots ? 0 : CCDot;
  const _ccNoDot = noDots ? CCDot : 0;
  {
    const charCode = source.charCodeAt(i);
    switch (charCode) {
      case separatorCharCode:
      case endCharCode:
        if (noEmpty) {
          throw new TRJSONParseError(
            source,
            errors?.syntax ?? "Empty key forbidden",
            !errors?.syntax,
            i,
            i + 1,
          );
        }
        parsed = true;
        break;
      case CCSTRSSingle:
      case CCSTRSDouble:
      case CCSTRSTick: {
        parsed = true;
        const delim = charCode;
        s = ++i;
        if (source.charCodeAt(i) === delim) {
          if (noEmpty) {
            throw new TRJSONParseError(
              source,
              errors?.syntax ?? "Empty key forbidden",
              !errors?.syntax,
              i,
              i + 1,
            );
          }
          state.i = ++i;
          break;
        } else {
          let j = s;
          const maxLengthI =
            textSchema?.maxLength == null
              ? Number.MAX_SAFE_INTEGER
              : s + textSchema.maxLength;
          if (noText && !isIdentifier0(source.charCodeAt(i))) {
            throw new TRJSONParseError(
              source,
              errors?.syntax ?? "Invalid key start token",
              !errors?.syntax,
              i,
              i + 1,
            );
          }
          away: for (; i < state.end; i++) {
            if (i > maxLengthI && textSchema?.maxLength != null) {
              const length = i - s;
              throw new TRJSONParseError(
                source,
                errors?.maxLength ??
                  `Expected key with maximum length of ${textSchema.maxLength}, got ${length}`,
                !errors?.maxLength,
                s,
                s + length,
              );
            }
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
                throw new TRJSONParseError(
                  source,
                  errors?.syntax ?? "Dots in key forbidden",
                  !errors?.syntax,
                  i,
                  i + 1,
                );
              case delim:
                key += source.substring(j, i);
                break away;
              default:
                if (noText && !isIdentifier1(charCode)) {
                  throw new TRJSONParseError(
                    source,
                    textSchema?.errors?.syntax ?? "Text key forbidden",
                    !textSchema?.errors?.syntax,
                    i,
                    i + 1,
                  );
                }
            }
          }
        }
        if (source.charCodeAt(i) !== delim) {
          throw new TRJSONParseError(
            source,
            errors?.syntax ?? "Invalid key end string delimiter token",
            !errors?.syntax,
            i,
            i + 1,
          );
        }
        state.i = ++i;
      }
    }
  }
  if (!parsed) {
    if (!isIdentifier0(source.charCodeAt(i))) {
      throw new TRJSONParseError(
        source,
        errors?.syntax ?? "Invalid key start token",
        !errors?.syntax,
        i,
        i + 1,
      );
    }
    // rest
    s = i;
    const maxLengthI =
      textSchema?.maxLength == null
        ? Number.MAX_SAFE_INTEGER
        : s + textSchema.maxLength;
    away: for (i++; i < state.end; i++) {
      if (i > maxLengthI && textSchema?.maxLength != null) {
        const length = i - s;
        throw new TRJSONParseError(
          source,
          errors?.maxLength ??
            `Expected key with maximum length of ${textSchema.maxLength}, got ${length}`,
          !errors?.maxLength,
          s,
          s + length,
        );
      }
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
          throw new TRJSONParseError(
            source,
            errors?.syntax ?? "Dots in key forbidden",
            !errors?.syntax,
            i,
            i + 1,
          );
        default:
          if (!isIdentifier1(charCode)) {
            throw new TRJSONParseError(
              source,
              errors?.syntax ?? "Invalid key token",
              !errors?.syntax,
              i,
              i + 1,
            );
          }
      }
    }
    state.i = i;
    key = source.substring(s, i);
  }
  if (textSchema) {
    const { errors, minLength, pattern } = textSchema;
    if (minLength != null && key.length < minLength) {
      throw new TRJSONParseError(
        source,
        errors?.minLength ??
          `Expected key with minimum length of ${minLength}, got ${key.length}`,
        !errors?.minLength,
        s,
        s + key.length,
      );
    }
    if (pattern && !getKeyPatternRegex(textSchema).test(key)) {
      throw new TRJSONParseError(
        source,
        errors?.pattern ??
          `Expected key with pattern /${pattern}/ for key: ${key}`,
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
const parseTRJSONIndexKey = (
  keys: string[],
  source: string,
  state: ParseTRJSONState,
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
    throw new TRJSONParseError(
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
    throw new TRJSONParseError(
      source,
      indexSchema?.errors?.range ?? `Expected index that is at least 0`,
      !indexSchema?.errors?.range,
      s,
      i,
    );
  } else if (index > keys.length) {
    throw new TRJSONParseError(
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
const getStringPatternRegex = (schema: TextSchema | ConstantSchema) => {
  let regex = stringPatternCache.get(schema);
  if (!regex) {
    regex = new RegExp(schema.pattern as string);
    stringPatternCache.set(schema, regex);
  }
  return regex;
};

/**
 * Parse Constant
 */
const parseTRJSONConstant = (
  source: string,
  state: ParseTRJSONState,
  endCharCode?: number,
): string => {
  const schema = getSchema<ConstantSchema>(
    state.schema,
    "constant",
    source,
    state,
  );
  const anyType = (schema as any).type === "any";
  skipWhiteSpaceAndComments(source, state);
  let i = state.i;
  let charCode = source.charCodeAt(i);
  if (charCode === endCharCode || i > state.end) {
    throw new TRJSONParseError(
      source,
      schema.errors?.syntax ?? "Empty constant",
      !schema.errors?.syntax,
      i,
      i + 1,
    );
  }
  const s = i;
  // let j = s;
  // let result = "";
  const maxLengthI =
    schema?.maxLength == null ? Number.MAX_SAFE_INTEGER : s + schema.maxLength;
  away: for (; i < state.end; i++) {
    if (i > maxLengthI && schema?.maxLength != null) {
      const length = i - s;
      throw new TRJSONParseError(
        source,
        schema.errors?.maxLength ??
          `Expected constant with maximum length of ${schema.maxLength}, got ${length}`,
        !schema.errors?.maxLength,
        s,
        s + length,
      );
    }
    charCode = source.charCodeAt(i);
    switch (charCode) {
      case endCharCode:
        break away;
      case CCSpace:
      case CCNewLine:
      case CCCarrRet:
      case CCTab:
        throw new TRJSONParseError(
          source,
          schema.errors?.syntax ?? "Invalid constant token: whitespace",
          !schema.errors?.syntax,
          i,
          i + 1,
        );
      case CCKeyValueSeparator:
      case CCSearchEntrySeparator:
      case CCSearchKeyValueSeparator:
      case CCValueSeparator:
        throw new TRJSONParseError(
          source,
          schema.errors?.syntax ?? "Invalid constant token: separator",
          !schema.errors?.syntax,
          i,
          i + 1,
        );
      case CCObjectStart:
      case CCObjectEnd:
      case CCArrayStart0:
      case CCArrayStart1:
      case CCArrayEnd0:
      case CCArrayEnd1:
      case CCMappedStart0:
      case CCMappedStart1:
      case CCMappedEnd0:
      case CCMappedEnd1:
      case CCSTRSDouble:
      case CCSTRSSingle:
      case CCSTRSTick:
      case CCEscape:
        throw new TRJSONParseError(
          source,
          schema.errors?.syntax ?? "Invalid constant token: reserved symbol",
          !schema.errors?.syntax,
          i,
          i + 1,
        );
      // case CCEscape:
      //   {
      //     const i_1 = i + 1;
      //     const nextChCode = source.charCodeAt(i_1);
      //     if (nextChCode === endCharCode || nextChCode === CCEscape) {
      //       result += source.slice(j, i);
      //       j = i_1;
      //     }
      //     ++i;
      //   }
      //   continue away;
      // case endCharCode: {
      //   result += source.slice(j, i);
      //   i++;
      //   break away;
      // }
    }
  }
  if (i < state.end && charCode !== endCharCode) {
    throw new TRJSONParseError(
      source,
      schema.errors?.syntax ?? "Invalid constant end token",
      !schema.errors?.syntax,
      i,
      i + 1,
    );
  }
  const result = source.slice(s, i);
  state.i = i;
  if (!anyType) {
    if (schema.minLength != null && result.length < schema.minLength) {
      throw new TRJSONParseError(
        source,
        schema.errors?.minLength ??
          `Expected constant with minimum length of ${schema.minLength}, got ${result.length}`,
        !schema.errors?.minLength,
        s,
        s + result.length,
      );
    }
    if (schema.pattern && !getStringPatternRegex(schema).test(result)) {
      throw new TRJSONParseError(
        source,
        schema.errors?.pattern ??
          `Expected constant with pattern /${schema.pattern}/`,
        !schema.errors?.pattern,
        s,
        s + result.length,
      );
    }
    if (schema.enum && !schema.enum.includes(result)) {
      throw new TRJSONParseError(
        source,
        schema.errors?.enum ??
          `Expected constant enum: ${schema.enum.join(", ")}`,
        !schema.errors?.enum,
        s,
        s + result.length,
      );
    }
  }
  return result;
};

/**
 * Parse Text
 */
const parseTRJSONText = (source: string, state: ParseTRJSONState): string => {
  const schema = getSchema<TextSchema>(state.schema, "string", source, state);
  const anyType = (schema as any).type === "any";
  skipWhiteSpaceAndComments(source, state);
  let i = state.i;
  let charCode = source.charCodeAt(i);
  switch (charCode) {
    case CCSTRSSingle:
    case CCSTRSDouble:
    case CCSTRSTick:
      break;
    default:
      throw new TRJSONParseError(
        source,
        schema.errors?.syntax ?? "Invalid string start delimiter token",
        !schema.errors?.syntax,
        i,
        i + 1,
      );
  }
  const textDelimiter = charCode;
  const s = ++i;
  let j = s;
  let result = "";
  const maxLengthI =
    schema?.maxLength == null ? Number.MAX_SAFE_INTEGER : s + schema.maxLength;
  away: for (; i < state.end; i++) {
    if (i > maxLengthI && schema?.maxLength != null) {
      const length = i - s;
      throw new TRJSONParseError(
        source,
        schema.errors?.maxLength ??
          `Expected string with maximum length of ${schema.maxLength}, got ${length}`,
        !schema.errors?.maxLength,
        s,
        s + length,
      );
    }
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
        i++;
        break away;
      }
    }
  }
  if (charCode !== textDelimiter) {
    throw new TRJSONParseError(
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
      throw new TRJSONParseError(
        source,
        schema.errors?.minLength ??
          `Expected string with minimum length of ${schema.minLength}, got ${result.length}`,
        !schema.errors?.minLength,
        s,
        s + result.length,
      );
    }
    if (schema.pattern && !getStringPatternRegex(schema).test(result)) {
      throw new TRJSONParseError(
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
        throw new TRJSONParseError(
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
      throw new TRJSONParseError(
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
const parseTRJSONNumber = (
  source: string,
  state: ParseTRJSONState,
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
  let sign: number = 1;
  let decimalPointsCount = 0;
  let eCount = 0;
  let digitsAfterE = 0;
  let isFloating = false;
  away: for (; i < state.end; i++) {
    const charCode = source.charCodeAt(i);
    switch (charCode) {
      case CCInf: {
        const numberSetting = typeof schema.infinite === "number";
        const negInfinite = numberSetting
          ? (schema.infinite as number) < 0
          : schema.infinite;
        if ((schema as any).type !== "any" && !negInfinite) {
          throw new TRJSONParseError(
            source,
            schema.errors?.infinite ??
              (numberSetting
                ? `Expected valid number that is not negative infinity`
                : `Expected valid number that is not infinite`),
            !schema.errors?.infinite,
            i,
            i + 1,
          );
        }
        i++;
        state.i = i;
        return sign < 0 ? -Infinity : Infinity;
      }
      case CCDecimalPoint:
        if (decimalPointsCount > 0) {
          throw new TRJSONParseError(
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
          throw new TRJSONParseError(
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
        if (i === s) {
          sign = -1;
        }
      case CCPlus:
        if (i > s && eCount === 0) {
          throw new TRJSONParseError(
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
    throw new TRJSONParseError(
      source,
      schema.errors?.syntax ?? "Invalid numeric value token",
      !schema.errors?.syntax,
      i,
      i + 1,
    );
  }
  // check for incomplete values like 1e+
  if (eCount > 0 && digitsAfterE === 0) {
    throw new TRJSONParseError(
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
    throw new TRJSONParseError(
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
      throw new TRJSONParseError(
        source,
        schema.errors?.minimum ??
          `Expected ${schema.type} that is at least ${schema.minimum}`,
        !schema.errors?.minimum,
        s,
        i,
      );
    }
    if (schema.maximum != null && number > schema.maximum) {
      throw new TRJSONParseError(
        source,
        schema.errors?.maximum ??
          `Expected ${schema.type} that is at most ${schema.maximum}`,
        !schema.errors?.maximum,
        s,
        i,
      );
    }
    if (schema.exclusiveMinimum != null && number <= schema.exclusiveMinimum) {
      throw new TRJSONParseError(
        source,
        schema.errors?.exclusiveMinimum ??
          `Expected ${schema.type} greater than ${schema.exclusiveMinimum}`,
        !schema.errors?.exclusiveMinimum,
        s,
        i,
      );
    }
    if (schema.exclusiveMaximum != null && number >= schema.exclusiveMaximum) {
      throw new TRJSONParseError(
        source,
        schema.errors?.exclusiveMaximum ??
          `Expected ${schema.type} less than ${schema.exclusiveMaximum}`,
        !schema.errors?.exclusiveMaximum,
        s,
        i,
      );
    }
    if (schema.multipleOf != null && number % schema.multipleOf !== 0) {
      throw new TRJSONParseError(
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
const parseTRJSONInteger = (
  source: string,
  state: ParseTRJSONState,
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
          throw new TRJSONParseError(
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
    throw new TRJSONParseError(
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
      throw new TRJSONParseError(
        source,
        schema.errors?.minimum ??
          `Expected integer that is at least ${schema.minimum}`,
        !schema.errors?.minimum,
        s,
        i,
      );
    }
    if (schema.maximum != null && number > schema.maximum) {
      throw new TRJSONParseError(
        source,
        schema.errors?.maximum ??
          `Expected integer that is at most ${schema.maximum}`,
        !schema.errors?.maximum,
        s,
        i,
      );
    }
    if (schema.exclusiveMinimum != null && number <= schema.exclusiveMinimum) {
      throw new TRJSONParseError(
        source,
        schema.errors?.exclusiveMinimum ??
          `Expected integer greater than ${schema.exclusiveMinimum}`,
        !schema.errors?.exclusiveMinimum,
        s,
        i,
      );
    }
    if (schema.exclusiveMaximum != null && number >= schema.exclusiveMaximum) {
      throw new TRJSONParseError(
        source,
        schema.errors?.exclusiveMaximum ??
          `Expected integer less than ${schema.exclusiveMaximum}`,
        !schema.errors?.exclusiveMaximum,
        s,
        i,
      );
    }
    if (schema.multipleOf != null && number % schema.multipleOf !== 0) {
      throw new TRJSONParseError(
        source,
        schema.errors?.multipleOf ??
          `Expected integer that is multiple of ${schema.multipleOf}`,
        !schema.errors?.multipleOf,
        s,
        i,
      );
    }
    if (schema.enum != null && !schema.enum.includes(number)) {
      throw new TRJSONParseError(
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
const parseTRJSONValue = (
  source: string,
  state: ParseTRJSONState,
  endCharCode?: number,
): ValidValue => {
  skipWhiteSpaceAndComments(source, state);
  const charCode = source.charCodeAt(state.i);
  switch (charCode) {
    case CCValueSeparator:
    case CCObjectEnd:
    case CCArrayEnd0: {
      const schema = state.schema ?? ANY_SCHEMA;
      if (!schema.nullable) {
        throw new TRJSONParseError(
          source,
          schema.errors?.null ??
            schema.errors?.type ??
            `Expected non-null: ${schema.type}`,
          !(schema.errors?.null ?? schema.errors?.type),
          state.i,
          state.i + 1,
        );
      }
      return undefined;
    }
    case CCNull: {
      const schema = state.schema ?? ANY_SCHEMA;
      if (!schema.nullable) {
        throw new TRJSONParseError(
          source,
          schema.errors?.null ??
            schema.errors?.type ??
            `Expected non-null: ${schema.type}`,
          !(schema.errors?.null ?? schema.errors?.type),
          state.i,
          state.i + 1,
        );
      }
      state.i++;
      return null;
    }
    case CCUndefined: {
      const schema = state.schema ?? ANY_SCHEMA;
      if (!schema.nullable) {
        throw new TRJSONParseError(
          source,
          schema.errors?.null ??
            schema.errors?.type ??
            `Expected non-null: ${schema.type}`,
          !(schema.errors?.null ?? schema.errors?.type),
          state.i,
          state.i + 1,
        );
      }
      state.i++;
      return undefined;
    }
    case CCTrue:
    case CCFalse: {
      const schema = getSchema<BooleanSchema>(
        state.schema,
        "boolean",
        source,
        state,
      );
      const value = charCode === CCTrue;
      if (schema.value !== undefined && value !== schema.value) {
        throw new TRJSONParseError(
          source,
          schema.errors?.value ?? `Expected ${schema.value} ${schema.type}`,
          !schema.errors?.value,
          state.i,
          state.i + 1,
        );
      }
      state.i++;
      return value;
    }
    case CCNaN: {
      const schema = getEitherSchema<NumberSchema | IntegerSchema>(
        state.schema,
        "number",
        "integer",
        source,
        state,
      );
      if ((schema as any).type !== "any" && !schema.nan) {
        throw new TRJSONParseError(
          source,
          schema.errors?.nan ?? `Expected valid number that is not NaN`,
          !schema.errors?.nan,
          state.i,
          state.i + 1,
        );
      }
      state.i++;
      return NaN;
    }
    case CCInf: {
      const schema = getEitherSchema<NumberSchema | IntegerSchema>(
        state.schema,
        "number",
        "integer",
        source,
        state,
      );
      const numberSetting = typeof schema.infinite === "number";
      const infinite = numberSetting
        ? (schema.infinite as number) > 0
        : schema.infinite;
      if ((schema as any).type !== "any" && !infinite) {
        throw new TRJSONParseError(
          source,
          schema.errors?.infinite ??
            (numberSetting
              ? `Expected valid number that is not positive infinity`
              : `Expected valid number that is not infinite`),
          !schema.errors?.infinite,
          state.i,
          state.i + 1,
        );
      }
      state.i++;
      return Infinity;
    }
    case CCMinus:
    case CCPlus: {
      if (state.schema?.type === "integer") {
        return parseTRJSONInteger(source, state, endCharCode);
      }
      return parseTRJSONNumber(source, state, endCharCode);
    }
    default: {
      if (isDigit(charCode)) {
        if (state.schema?.type === "integer") {
          return parseTRJSONInteger(source, state, endCharCode);
        }
        return parseTRJSONNumber(source, state, endCharCode);
      } else if (charCode === endCharCode || state.i >= state.end) {
        return undefined;
      }
      throw new TRJSONParseError(
        source,
        state.schema?.errors?.syntax ?? "Invalid token",
        !state.schema?.errors?.syntax,
        state.i,
        state.i + 1,
      );
    }
  }
};

/**
 * Parse Array
 */
const parseTRJSONArray = (
  source: string,
  state: ParseTRJSONState,
): (ValidData | ValidData[])[] => {
  const schema = getSchema<ArraySchema>(state.schema, "array", source, state);
  state.schema = schema;
  skipWhiteSpaceAndComments(source, state);
  let i = state.i;
  let charCode = source.charCodeAt(i);
  if (charCode !== CCArrayStart0) {
    throw new TRJSONParseError(
      source,
      schema.errors?.syntax ?? "Invalid array start token",
      !schema.errors?.syntax,
      i,
      i + 1,
    );
  }
  charCode = source.charCodeAt(++i);
  if (charCode !== CCArrayStart1) {
    throw new TRJSONParseError(
      source,
      schema.errors?.syntax ?? "Invalid array start token",
      !schema.errors?.syntax,
      i,
      i + 1,
    );
  }
  const s = i - 1;
  const result: Array<ValidData | ValidData[]> = [];
  for (i++; i < state.end; i++) {
    state.i = i;
    skipWhiteSpaceAndComments(source, state);
    i = state.i;
    charCode = source.charCodeAt(i);
    if (charCode === CCArrayEnd0) break;
    state.schema = schema.items;
    const value = parseTRJSONEntity(source, state, CCArrayEnd0);
    i = state.i;
    state.schema = schema;
    result.push(value as ValidData | ValidData[]);
    if (schema.maxItems != null && result.length > schema.maxItems) {
      throw new TRJSONParseError(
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
    if (charCode === CCArrayEnd0) {
      break;
    }
    if (charCode !== CCValueSeparator) {
      throw new TRJSONParseError(
        source,
        schema.errors?.syntax ?? "Invalid array value separator or end token",
        !schema.errors?.syntax,
        i,
        i + 1,
      );
    }
  }
  if (charCode !== CCArrayEnd0) {
    throw new TRJSONParseError(
      source,
      schema.errors?.syntax ?? "Invalid array end token",
      !schema.errors?.syntax,
      i,
      i + 1,
    );
  }
  charCode = source.charCodeAt(++i);
  if (charCode !== CCArrayEnd1) {
    throw new TRJSONParseError(
      source,
      schema.errors?.syntax ?? "Invalid array end token",
      !schema.errors?.syntax,
      i,
      i + 1,
    );
  }
  state.i = ++i;
  if (schema.minItems != null && result.length < schema.minItems) {
    throw new TRJSONParseError(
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

const additionalKeysCache = new Map<any, RegExp>();
const getAdditionalKeysRegex = (schema: MappedArraySchema) => {
  let regex = additionalKeysCache.get(schema);
  if (!regex) {
    regex = new RegExp(schema.additionalKeys as string);
    additionalKeysCache.set(schema, regex);
  }
  return regex;
};

/**
 * Parse Mapped Array
 */
const parseTRJSONMappedArray = (
  source: string,
  state: ParseTRJSONState,
): Record<ValidKey, ValidData | (ValidData | ValidData[])[]> => {
  const schema = getSchema<MappedArraySchema>(
    state.schema,
    "mapped",
    source,
    state,
  );
  state.schema = schema;
  const anyType = (schema as any).type === "any";
  skipWhiteSpaceAndComments(source, state);
  let i = state.i;
  let charCode = source.charCodeAt(i);
  if (charCode !== CCMappedStart0) {
    throw new TRJSONParseError(
      source,
      schema.errors?.syntax ?? "Invalid mapped array start token",
      !schema.errors?.syntax,
      i,
      i + 1,
    );
  }
  const s = i;
  state.i = ++i;
  skipWhiteSpaceAndComments(source, state);
  i = state.i;
  charCode = source.charCodeAt(i);
  let escapeValue = false;
  if (charCode === CCEscape) {
    escapeValue = true;
    state.i = ++i;
    skipWhiteSpaceAndComments(source, state);
  }
  state.schema = schema.value ?? ANY_SCHEMA;
  const value = parseTRJSONEntity(
    source,
    state,
    escapeValue ? undefined : CCMappedStart1,
  );
  state.schema = schema;
  skipWhiteSpaceAndComments(source, state);
  i = state.i;
  charCode = source.charCodeAt(i);
  if (charCode !== CCMappedStart1) {
    throw new TRJSONParseError(
      source,
      schema.errors?.syntax ?? "Invalid mapped array start token",
      !schema.errors?.syntax,
      i,
      i + 1,
    );
  }
  const additionalKeys = Boolean(schema.additionalKeys);
  const keyPattern =
    typeof schema.additionalKeys === "string"
      ? getAdditionalKeysRegex(schema)
      : undefined;
  const result: Record<ValidKey, ValidData | (ValidData | ValidData[])[]> = {};
  let keyCount = 0;
  for (i++; i < state.end; i++) {
    state.i = i;
    skipWhiteSpaceAndComments(source, state);
    i = state.i;
    charCode = source.charCodeAt(i);
    if (charCode === CCMappedEnd0) {
      break;
    }
    const ks = i;
    const key = parseTRJSONKey(
      schema.keys,
      false,
      source,
      state,
      CCValueSeparator,
      CCMappedEnd0,
    );
    skipWhiteSpaceAndComments(source, state);
    i = state.i;
    charCode = source.charCodeAt(i);
    if (!anyType) {
      keyCount++;
      const keyNotFound = schema.keys && !schema.keys.includes(key);
      if (!additionalKeys && keyNotFound) {
        throw new TRJSONParseError(
          source,
          schema.errors?.additionalKey ?? `Unexpected key: ${key}`,
          !schema.errors?.additionalKey,
          ks,
          i,
        );
      } else if (keyNotFound && keyPattern && !keyPattern.test(key)) {
        throw new TRJSONParseError(
          source,
          schema.errors?.additionalKey ??
            `Expected additional key with pattern /${schema.additionalKeys}/, for key: ${key}`,
          !schema.errors?.additionalKey,
          ks,
          i,
        );
      }
      if (schema.maxKeys && keyCount > schema.maxKeys) {
        throw new TRJSONParseError(
          source,
          schema.errors?.maxKeys ??
            `Expected at most ${schema.maxKeys} keys, got ${keyCount} keys`,
          !schema.errors?.maxKeys,
          ks,
          i,
        );
      }
    }
    result[key] = value;
    if (charCode === CCMappedEnd0) {
      break;
    }
    if (charCode !== CCValueSeparator) {
      throw new TRJSONParseError(
        source,
        schema.errors?.syntax ?? "Invalid mapped array value separator token",
        !schema.errors?.syntax,
        i,
        i + 1,
      );
    }
  }
  state.i = i;
  skipWhiteSpaceAndComments(source, state);
  i = state.i;
  charCode = source.charCodeAt(i);
  if (charCode !== CCMappedEnd0) {
    throw new TRJSONParseError(
      source,
      schema.errors?.syntax ?? "Invalid mapped array end token",
      !schema.errors?.syntax,
      i,
      i + 1,
    );
  }
  charCode = source.charCodeAt(++i);
  if (charCode !== CCMappedEnd1) {
    throw new TRJSONParseError(
      source,
      schema.errors?.syntax ?? "Invalid mapped array end token",
      !schema.errors?.syntax,
      i,
      i + 1,
    );
  }
  state.i = ++i;
  if (!anyType) {
    if (schema.minKeys && keyCount < schema.minKeys) {
      throw new TRJSONParseError(
        source,
        schema.errors?.minKeys ??
          `Expected at least ${schema.minKeys} keys, got ${keyCount} keys`,
        !schema.errors?.minKeys,
        s,
        i,
      );
    }
    const required = schema.required === true ? schema.keys : schema.required;
    if (required) {
      const defaultDefined = schema.value && "default" in schema.value;
      const default_ = defaultDefined
        ? (schema.value as any).default
        : undefined;
      for (const key of required) {
        if (!(key in result)) {
          if (defaultDefined) {
            result[key] =
              typeof default_ === "function" ? default_() : default_;
          } else {
            throw new TRJSONParseError(
              source,
              schema.errors?.required ?? `Expected required key: ${key}`,
              !schema.errors?.required,
              s,
              i,
            );
          }
        }
      }
    }
  }
  return result;
};

/**
 * Parse Object
 */
const parseTRJSONObject = (
  source: string,
  state: ParseTRJSONState,
): Record<ValidKey, ValidData | (ValidData | ValidData[])[]> => {
  const schema = getSchema<ObjectSchema>(state.schema, "object", source, state);
  state.schema = schema;
  skipWhiteSpaceAndComments(source, state);
  let i = state.i;
  let charCode = source.charCodeAt(i);
  if (charCode !== CCObjectStart) {
    throw new TRJSONParseError(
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
      const key = parseTRJSONKey(
        schema.keys ?? propertyKeys,
        true,
        source,
        state,
        CCKeyValueSeparator,
        CCObjectEnd,
      );
      skipWhiteSpaceAndComments(source, state);
      i = state.i;
      charCode = source.charCodeAt(i);
      if (charCode !== CCKeyValueSeparator) {
        throw new TRJSONParseError(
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
        throw new TRJSONParseError(
          source,
          schema.errors?.additionalProperty ?? `Unexpected property: ${key}`,
          !schema.errors?.additionalProperty,
          ks,
          i,
        );
      }
      if (schema.maxProperties && propsCount > schema.maxProperties) {
        throw new TRJSONParseError(
          source,
          schema.errors?.maxProperties ??
            `Expected at most ${schema.maxProperties} properties, got ${propsCount} properties`,
          !schema.errors?.maxProperties,
          ks,
          i,
        );
      }
      // charCode = source.charCodeAt(++i);
      skipWhiteSpaceAndComments(source, state);
      i = state.i;
      state.schema =
        (properties && properties[key]) ?? additionalPropertiesSchema;
      const value = parseTRJSONEntity(source, state, CCObjectEnd);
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
        throw new TRJSONParseError(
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
    throw new TRJSONParseError(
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
          throw new TRJSONParseError(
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
 * Parse URL-Search string
 */
const parseTRJSONSearch_ = (
  source: string,
  state: ParseTRJSONState,
): Record<ValidKey, ValidData | (ValidData | ValidData[])[]> => {
  const schema = getSchema<ObjectSchema>(state.schema, "object", source, state);
  // skipWhiteSpaceAndComments(source, state);
  let i = state.i;
  let charCode = source.charCodeAt(i);
  if (charCode !== CCSearchStart) {
    throw new TRJSONParseError(
      source,
      schema.errors?.syntax ?? "Invalid url-search start token",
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
  for (; i < state.end; i++) {
    // state.i = i;
    // skipWhiteSpaceAndComments(source, state);
    // i = state.i;
    state.i = i;
    const ks = i;
    const key = parseTRJSONKey(
      schema.keys ?? propertyKeys,
      true,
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
      throw new TRJSONParseError(
        source,
        schema.errors?.syntax ?? "Invalid url-search key-value separator token",
        !schema.errors?.syntax,
        i,
        i + 1,
      );
    }
    propsCount++;
    const unexpectedProp =
      !additionalProperties &&
      (properties
        ? !properties[key]
        : schema.keys && !schema.keys.includes(key));
    if (unexpectedProp) {
      throw new TRJSONParseError(
        source,
        schema.errors?.additionalProperty ??
          `Unexpected url-search property: ${key}`,
        !schema.errors?.additionalProperty,
        ks,
        i,
      );
    }
    if (schema.maxProperties && propsCount > schema.maxProperties) {
      throw new TRJSONParseError(
        source,
        schema.errors?.maxProperties ??
          `Expected at most ${schema.maxProperties} url-search properties, got ${propsCount} properties`,
        !schema.errors?.maxProperties,
        ks,
        i,
      );
    }
    if (noValue) {
      state.schema =
        (properties && properties[key]) ?? additionalPropertiesSchema;
      const value = parseTRJSONEntity(source, state, CCSearchEntrySeparator);
      result[key] = value;
      state.schema = schema;
    } else {
      state.i = ++i;
      // skipWhiteSpaceAndComments(source, state);
      // i = state.i;
      state.schema =
        (properties && properties[key]) ?? additionalPropertiesSchema;
      const value = parseTRJSONEntity(source, state, CCSearchEntrySeparator);
      result[key] = value;
      state.schema = schema;
      // skipWhiteSpaceAndComments(source, state);
      i = state.i;
      charCode = source.charCodeAt(i);
      if (i < state.end && charCode !== CCSearchEntrySeparator) {
        throw new TRJSONParseError(
          source,
          schema.errors?.syntax ??
            "Invalid url-search entry separator or end token",
          !schema.errors?.syntax,
          i,
          i + 1,
        );
      }
    }
  }
  state.i = i;
  // skipWhiteSpaceAndComments(source, state);
  if (schema.minProperties && propsCount < schema.minProperties) {
    throw new TRJSONParseError(
      source,
      schema.errors?.minProperties ??
        `Expected at least ${schema.minProperties} url-search properties, got ${propsCount} properties`,
      !schema.errors?.minProperties,
      s,
      i,
    );
  }
  const required = Array.isArray(schema.required)
    ? schema.required
    : schema.required === true
      ? propertyKeys
      : undefined;
  if (required) {
    for (const property of required) {
      if (!(property in result)) {
        const propSchema =
          (properties && properties[property]) ?? additionalPropertiesSchema;
        const defaultFn = (propSchema as any).default;
        if (defaultFn !== undefined) {
          result[property] =
            typeof defaultFn === "function" ? defaultFn() : defaultFn;
        } else {
          throw new TRJSONParseError(
            source,
            schema.errors?.required ??
              `Expected required url-search property: ${property}`,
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
const parseTRJSONEntity = (
  source: string,
  state: ParseTRJSONState,
  endCharCode?: number,
): ValidData | (ValidData | ValidData[])[] => {
  const charCode =
    state.i >= state.end ? endCharCode : source.charCodeAt(state.i);
  switch (charCode) {
    case endCharCode: {
      const schema_ = state.schema;
      if (schema_ && "default" in schema_) {
        const default_ = (schema_ as TextSchema).default;
        return typeof default_ === "function" ? default_() : default_;
      }
      const schema = getNullSchema(state.schema, source, state);
      if (!schema.nullable) {
        throw new TRJSONParseError(
          source,
          schema.errors?.null ??
            schema.errors?.type ??
            `Expected non-null value`,
          !(schema.errors?.null ?? schema.errors?.type),
          state.i,
          state.i + 1,
        );
      }
      return undefined;
    }
    case CCArrayStart0:
      return parseTRJSONArray(source, state);
    case CCObjectStart:
      return parseTRJSONObject(source, state);
    case CCMappedStart0:
      return parseTRJSONMappedArray(source, state);
    case CCSTRSSingle:
    case CCSTRSDouble:
    case CCSTRSTick:
      return parseTRJSONText(source, state);
    default: {
      if (hasSchema(state.schema, "constant")) {
        return parseTRJSONConstant(source, state, endCharCode);
      }
      return parseTRJSONValue(source, state, endCharCode);
    }
  }
};

/**
 * Parses an RJSON string into a JavaScript value with type validation.
 *
 * @param source - The RJSON string to parse.
 * @property {RJSONSchema} schema - A validation schema to validate with. It is similar to openapi-3 with more features and some differences.
 * @returns The parsed JavaScript value (could be `null`, `undefined`, boolean, number, string, array, or plain object).
 * @throws {TRJSONParseError} When the source contains invalid RJSON syntax.
 * @throws {Error} When the schema is invalid or unsupported.
 *
 * @example
 * TRJSON.parse('_(1,2,3)_', { version: "1.0", schema: { type: "array" } });
 * // -> [1, 2, 3]
 *
 * @example
 * TRJSON.parse('_(1,2,3)_', {
 *  version: "1.0",
 *  schema: { type: "array", items: { type: "number" } } }
 * );
 * // -> [1, 2, 3]
 *
 * @example
 * TRJSON.parse('(name:"John",age:30)', {
 *   version: "1.0",
 *   schema: { type: "object" } ,
 * });
 * // -> { name: "John", age: 30 }
 *
 * @example
 * TRJSON.parse('(name:"John",age:30)', {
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
 * TRJSON.parse('~T(id,title,body)~', {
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
export const parseTRJSON = <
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
  } as ParseTRJSONState;
  skipWhiteSpaceAndComments(source, state);
  const result = parseTRJSONEntity(source, state);
  skipWhiteSpaceAndComments(source, state);
  if (state.i < source.length) {
    const schema = (state.schema ?? ANY_SCHEMA) as AnySchema;
    throw new TRJSONParseError(
      source,
      schema.errors?.syntax ?? "Extra tokens at the end",
      !schema.errors?.syntax,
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
 * TRJSON.parseSearch("?count&select=~T(id,name,age)~&offset=10", {
 *   version: "1.0",
 *   schema: {
 *     type: "object",
 *     properties: {
 *       count: {
 *         type: "boolean",
 *         default: false,
 *         nullable: true,
 *       },
 *       offset: {
 *         type: "integer",
 *         minimum: 0,
 *       },
 *       select: {
 *         type: "mapped",
 *         keys: ["id", "name", "email", "age"],
 *         required: ["id", "name", "age"],
 *       },
 *     },
 *   },
 * }),
 */
export const parseTRJSONSearch = <
  RSch extends
    | {
        version: string;
        schema: Schema | ReadonlySchema | CertainSchema | ReadonlyCertainSchema;
      }
    | Readonly<{
        version: string;
        schema: Schema | ReadonlySchema | CertainSchema | ReadonlyCertainSchema;
      }>
    | undefined,
  T = RSch extends
    | {
        version: "1.0";
        schema: infer Sch extends
          | Schema
          | ReadonlySchema
          | CertainSchema
          | ReadonlyCertainSchema;
      }
    | Readonly<{
        version: "1.0";
        schema: infer Sch extends
          | Schema
          | ReadonlySchema
          | CertainSchema
          | ReadonlyCertainSchema;
      }>
    ? Sch extends CertainSchema | ReadonlyCertainSchema
      ? TypeOfSchema<Sch>
      : any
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
  } as ParseTRJSONState;
  // skipWhiteSpaceAndComments(source, state);
  const result = parseTRJSONSearch_(source, state);
  // skipWhiteSpaceAndComments(source, state);
  if (state.i < source.length) {
    const schema = (state.schema ?? ANY_SCHEMA) as AnySchema;
    throw new TRJSONParseError(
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
    throw new TRJSONValidateError(message, data);
  } else {
    throw new TRJSONValidateError(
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
      throw new TRJSONValidateError(message, data);
    }
    case "<not>": {
      const schemaTypes = schema.types;
      const not = Array.isArray(schemaTypes) ? schemaTypes : [schemaTypes];
      for (const notSchemaType of not) {
        if (notSchemaType === type) {
          throw new TRJSONValidateError(
            schema.errors?.type ?? `Unexpected type: ${notSchemaType}`,
            data,
          );
        }
      }
      return ANY_SCHEMA as S;
    }
    default:
      throw new TRJSONValidateError(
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
      throw new TRJSONValidateError(message, data);
    }
    case "<not>": {
      const schemaTypes = schema.types;
      const not = Array.isArray(schemaTypes) ? schemaTypes : [schemaTypes];
      for (const notSchemaType of not) {
        if (notSchemaType === type1 || notSchemaType === type2) {
          throw new TRJSONValidateError(
            schema.errors?.type ?? `Unexpected type: ${notSchemaType}`,
            data,
          );
        }
      }
      return ANY_SCHEMA as S;
    }
    default:
      throw new TRJSONValidateError(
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
  const schema = getEitherSchema_<ObjectSchema | MappedArraySchema>(
    data,
    schema_,
    "object",
    "mapped",
  );
  const anyType = (schema as any).type === "any";
  if (anyType) {
    return;
  }
  const { text: textSchema } = (schema.key ?? ANY_SCHEMA) as KeySchema;
  if (schema.type === "object") {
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
      throw new TRJSONValidateError(
        schema.errors?.maxProperties ??
          `Expected at most ${schema.maxProperties} properties, got ${propsCount} properties`,
        data,
      );
    }
    if (schema.minProperties && propsCount < schema.minProperties) {
      throw new TRJSONValidateError(
        schema.errors?.minProperties ??
          `Expected at least ${schema.minProperties} properties, got ${propsCount} properties`,
        data,
      );
    }
    for (const key of props) {
      // validate key
      if (textSchema) {
        const { errors, noEmpty, noText, noDots } = (textSchema ??
          ANY_SCHEMA) as TextKeySchema;
        if (noEmpty && !key) {
          throw new TRJSONValidateError(
            errors?.syntax ?? "Empty key forbidden",
            data,
            key,
          );
        }
        if (noDots && key.includes(".")) {
          throw new TRJSONValidateError(
            errors?.syntax ?? "Dots in key forbidden",
            data,
            key,
          );
        }
        if (noText && key && !isValidIdentifier(key)) {
          throw new TRJSONValidateError(
            errors?.syntax ?? "Text key forbidden",
            data,
            key,
          );
        }
        if (textSchema.minLength != null && key.length < textSchema.minLength) {
          throw new TRJSONValidateError(
            errors?.minLength ??
              `Expected key with minimum length of ${textSchema.minLength}, got ${key.length}`,
            data,
            key,
          );
        }
        if (textSchema.maxLength != null && key.length > textSchema.maxLength) {
          throw new TRJSONValidateError(
            errors?.maxLength ??
              `Expected key with maximum length of ${textSchema.maxLength}, got ${key.length}`,
            data,
            key,
          );
        }
        if (textSchema.pattern && !getKeyPatternRegex(textSchema).test(key)) {
          throw new TRJSONValidateError(
            errors?.pattern ??
              `Expected key with pattern /${textSchema.pattern}/ for property: ${key}`,
            data,
            key,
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
        throw new TRJSONValidateError(
          schema.errors?.additionalProperty ?? `Unexpected property: ${key}`,
          data,
          key,
        );
      }
      // validate value
      if (propSchema) {
        validateEntity(data[key], propSchema);
      }
    }
    const required = schema.required === true ? propertyKeys : schema.required;
    if (required) {
      for (const key of required) {
        const propSchema =
          (properties && properties[key]) ?? additionalPropertiesSchema;
        const defaultDefined = propSchema && "default" in propSchema;
        if (!(key in data)) {
          if (defaultDefined) {
            const default_ = (propSchema as any).default;
            data[key] = typeof default_ === "function" ? default_() : default_;
          } else {
            throw new TRJSONValidateError(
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
  } else {
    // mapped
    const valueSchema = schema.value;
    const props = Object.keys(data);
    const propsCount = props.length;
    if (schema.maxKeys && propsCount > schema.maxKeys) {
      throw new TRJSONValidateError(
        schema.errors?.maxKeys ??
          `Expected at most ${schema.maxKeys} keys, got ${propsCount} keys`,
        data,
      );
    }
    if (schema.minKeys && propsCount < schema.minKeys) {
      throw new TRJSONValidateError(
        schema.errors?.minKeys ??
          `Expected at least ${schema.minKeys} keys, got ${propsCount} keys`,
        data,
      );
    }
    const additionalKeys = Boolean(schema.additionalKeys);
    const keyPattern =
      typeof schema.additionalKeys === "string"
        ? getAdditionalKeysRegex(schema)
        : undefined;
    for (const key of props) {
      const keyNotFound = schema.keys && !schema.keys.includes(key);
      if (!additionalKeys && keyNotFound) {
        throw new TRJSONValidateError(
          schema.errors?.additionalKey ?? `Unexpected key: ${key}`,
          data,
          key,
        );
      } else if (keyNotFound && keyPattern && !keyPattern.test(key)) {
        throw new TRJSONValidateError(
          schema.errors?.additionalKey ??
            `Expected additional key with pattern /${schema.additionalKeys} for key: ${key}`,
          data,
          key,
        );
      }
      // validate key
      if (textSchema) {
        const { errors, noEmpty, noText, noDots } = (textSchema ??
          ANY_SCHEMA) as TextKeySchema;
        if (noEmpty && !key) {
          throw new TRJSONValidateError(
            errors?.syntax ?? "Empty key forbidden",
            data,
            key,
          );
        }
        if (noDots && key.includes(".")) {
          throw new TRJSONValidateError(
            errors?.syntax ?? "Dots in key forbidden",
            data,
            key,
          );
        }
        if (noText && key && !isValidIdentifier(key)) {
          throw new TRJSONValidateError(
            errors?.syntax ?? "Text key forbidden",
            data,
            key,
          );
        }
        if (textSchema.minLength != null && key.length < textSchema.minLength) {
          throw new TRJSONValidateError(
            errors?.minLength ??
              `Expected key with minimum length of ${textSchema.minLength}, got ${key.length}`,
            data,
            key,
          );
        }
        if (textSchema.maxLength != null && key.length > textSchema.maxLength) {
          throw new TRJSONValidateError(
            errors?.maxLength ??
              `Expected key with maximum length of ${textSchema.maxLength}, got ${key.length}`,
            data,
            key,
          );
        }
        if (textSchema.pattern && !getKeyPatternRegex(textSchema).test(key)) {
          throw new TRJSONValidateError(
            errors?.pattern ??
              `Expected key with pattern /${textSchema.pattern}/ for key: ${key}`,
            data,
            key,
          );
        }
      }
      // validate value
      if (valueSchema) {
        validateEntity(data[key], valueSchema);
      }
    }
    const required = schema.required === true ? schema.keys : schema.required;
    if (required) {
      const defaultDefined = schema.value && "default" in schema.value;
      const default_ = defaultDefined
        ? (schema.value as any).default
        : undefined;
      for (const key of required) {
        if (!(key in data)) {
          if (defaultDefined) {
            data[key] = typeof default_ === "function" ? default_() : default_;
          } else {
            throw new TRJSONValidateError(
              schema.errors?.additionalKey ??
                schema.errors?.required ??
                `Expected required key: ${key}`,
              data,
              key,
            );
          }
        }
      }
    }
  }
};

const validateText = (data: string, schema_: Schema | ReadonlySchema) => {
  const schema = getEitherSchema_<TextSchema | ConstantSchema>(
    data,
    schema_,
    "string",
    "constant",
  );
  const anyType = (schema as any).type === "any";
  if (!anyType) {
    if (schema.minLength != null && data.length < schema.minLength) {
      throw new TRJSONValidateError(
        schema.errors?.minLength ??
          `Expected string with minimum length of ${schema.minLength}, got ${data.length}`,
        data,
      );
    }
    if (schema.maxLength != null && data.length > schema.maxLength) {
      throw new TRJSONValidateError(
        schema.errors?.maxLength ??
          `Expected string with maximum length of ${schema.maxLength}, got ${data.length}`,
        data,
      );
    }
    if (schema.pattern && !getStringPatternRegex(schema).test(data)) {
      throw new TRJSONValidateError(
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
        throw new TRJSONValidateError(
          schema.errors?.format ??
            `Expected string of format: ${schema.format}`,
          data,
        );
      }
    }
    if (schema.enum && !schema.enum.includes(data)) {
      throw new TRJSONValidateError(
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
      throw new TRJSONValidateError(
        schema.errors?.type ?? `Expected type: integer`,
        data,
      );
    }
    if (isNaN(data)) {
      if (!schema.nan) {
        throw new TRJSONValidateError(
          schema.errors?.nan ?? `Expected valid number that is not NaN`,
          data,
        );
      }
    } else if (isFinite(data)) {
      if (schema.minimum != null && data < schema.minimum) {
        throw new TRJSONValidateError(
          schema.errors?.minimum ??
            `Expected ${schema.type} that is at least ${schema.minimum}`,
          data,
        );
      }
      if (schema.maximum != null && data > schema.maximum) {
        throw new TRJSONValidateError(
          schema.errors?.maximum ??
            `Expected ${schema.type} that is at most ${schema.maximum}`,
          data,
        );
      }
      if (schema.exclusiveMinimum != null && data <= schema.exclusiveMinimum) {
        throw new TRJSONValidateError(
          schema.errors?.exclusiveMinimum ??
            `Expected ${schema.type} greater than ${schema.exclusiveMinimum}`,
          data,
        );
      }
      if (schema.exclusiveMaximum != null && data >= schema.exclusiveMaximum) {
        throw new TRJSONValidateError(
          schema.errors?.exclusiveMaximum ??
            `Expected ${schema.type} less than ${schema.exclusiveMaximum}`,
          data,
        );
      }
      if (schema.multipleOf != null && data % schema.multipleOf !== 0) {
        throw new TRJSONValidateError(
          schema.errors?.multipleOf ??
            `Expected ${schema.type} that is multiple of ${schema.multipleOf}`,
          data,
        );
      }
    } else if (!schema.infinite) {
      throw new TRJSONValidateError(
        schema.errors?.infinite ?? `Expected valid number that is not infinite`,
        data,
      );
    } else if (
      typeof schema.infinite === "number" &&
      ((schema.infinite > 0 && data === -Infinity) ||
        (schema.infinite < 0 && data === Infinity))
    ) {
      throw new TRJSONValidateError(
        (schema.errors?.infinite ?? data > 0)
          ? `Expected valid number that is not positive infinity`
          : `Expected valid number that is not negative infinity`,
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
        throw new TRJSONValidateError(
          schema.errors?.nan ?? `Expected valid number that is not NaN`,
          data,
        );
      }
    } else if (isFinite(data)) {
      if (schema.minimum != null && data < schema.minimum) {
        throw new TRJSONValidateError(
          schema.errors?.minimum ??
            `Expected ${schema.type} that is at least ${schema.minimum}`,
          data,
        );
      }
      if (schema.maximum != null && data > schema.maximum) {
        throw new TRJSONValidateError(
          schema.errors?.maximum ??
            `Expected ${schema.type} that is at most ${schema.maximum}`,
          data,
        );
      }
      if (schema.exclusiveMinimum != null && data <= schema.exclusiveMinimum) {
        throw new TRJSONValidateError(
          schema.errors?.exclusiveMinimum ??
            `Expected ${schema.type} greater than ${schema.exclusiveMinimum}`,
          data,
        );
      }
      if (schema.exclusiveMaximum != null && data >= schema.exclusiveMaximum) {
        throw new TRJSONValidateError(
          schema.errors?.exclusiveMaximum ??
            `Expected ${schema.type} less than ${schema.exclusiveMaximum}`,
          data,
        );
      }
      if (schema.multipleOf != null && data % schema.multipleOf !== 0) {
        throw new TRJSONValidateError(
          schema.errors?.multipleOf ??
            `Expected ${schema.type} that is multiple of ${schema.multipleOf}`,
          data,
        );
      }
      if (schema.enum != null && !schema.enum.includes(data)) {
        throw new TRJSONValidateError(
          schema.errors?.enum ??
            `Expected integer enum: ${schema.enum.join(", ")}`,
          data,
        );
      }
    } else if (!schema.infinite) {
      throw new TRJSONValidateError(
        schema.errors?.infinite ?? `Expected valid number that is not infinite`,
        data,
      );
    } else if (
      typeof schema.infinite === "number" &&
      ((schema.infinite > 0 && data === -Infinity) ||
        (schema.infinite < 0 && data === Infinity))
    ) {
      throw new TRJSONValidateError(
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
    throw new TRJSONValidateError(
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
      throw new TRJSONValidateError(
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
 * @throws {TRJSONValidateError} on validation failure
 */
export const validateTRJSON = <
  T extends ValidData | (ValidData | ValidData[])[] = never,
>(
  data: T,
  rootSchema?: RJSONSchema,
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
 * Serializes a string into an RJSON key format. Adds quotes if needed.
 *
 * @param key - The string to serialize.
 * @returns RJSON string representing the key.
 *
 * @example
 * stringifyTRJSONKey("name");
 * // -> "name"
 *
 * @example
 * stringifyTRJSONKey("user.id");
 * // -> "user.id"
 *
 * @example
 * stringifyTRJSONKey("4user.name");
 * // -> "'4user.name'"
 */
export const stringifyTRJSONKey = (key: ValidKey): string => {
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

const stringifyTRJSONArray_ = (data: (ValidData | ValidData[])[]): string => {
  if (data.length === 0) return "_()_";
  const e0 = data[0];
  let s = `_(${e0 === undefined ? "" : stringifyTRJSON_(e0)}`;
  const lastElement =
    data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
  for (let i = 1; i < data.length; i++) {
    const e = data[i];
    s = `${s},${e === undefined ? "" : stringifyTRJSON_(e)}`;
  }
  s = `${s}${lastElement})_`;
  return s;
};

export const stringifyTRJSONArray__ = (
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
  let s = `_(${nlInd}${e0 === undefined ? "" : stringifyTRJSON__(e0, indent, ind)}`;
  const lastElement =
    data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
  for (let i = 1; i < data.length; i++) {
    const e = data[i];
    s = `${s},${nlInd}${e === undefined ? "" : stringifyTRJSON__(e, indent, ind)}`;
  }
  s = `${s}${lastElement}${noIndent ? " " : "\n" + prevIndent})_`;
  return s;
};

const stringifyTRJSONArray_replacer = (
  data: (ValidData | ValidData[])[],
  replacer: Replacer,
): string => {
  if (data.length === 0) return "_()_";
  const e0 = data[0];
  let s = `_(${e0 === undefined ? "" : stringifyTRJSON_replacer(e0, replacer)}`;
  const lastElement =
    data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
  for (let i = 1; i < data.length; i++) {
    const e = data[i];
    s = `${s},${e === undefined ? "" : stringifyTRJSON_replacer(e, replacer)}`;
  }
  s = `${s}${lastElement})_`;
  return s;
};

export const stringifyTRJSONArray__replacer = (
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
  let s = `_(${nlInd}${e0 === undefined ? "" : stringifyTRJSON__replacer(e0, replacer!, indent, ind)}`;
  const lastElement =
    data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
  for (let i = 1; i < data.length; i++) {
    const e = data[i];
    s = `${s},${nlInd}${e === undefined ? "" : stringifyTRJSON__replacer(e, replacer!, indent, ind)}`;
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
 * stringifyTRJSONArray([1, "hello", true]);
 * // -> "_(1,'hello',T)_"
 * @example
 * stringifyTRJSONArray([1, "hello", true], "  ");
 * // -> `_(
 * //   1,
 * //   'hello',
 * //   T
 * // )_`
 */
export const stringifyTRJSONArray = (
  data: (ValidData | ValidData[])[],
  replacer?: Replacer | null,
  indent?: string,
): string => {
  switch ((Number(replacer != null) << 1) | Number(indent != null)) {
    case 0x00:
      return stringifyTRJSONArray_(data);
    case 0x01:
      return stringifyTRJSONArray__(data, indent!, "");
    case 0x10:
      return stringifyTRJSONArray_replacer(data, replacer!);
    case 0x11:
    default:
      return stringifyTRJSONArray__replacer(data, replacer!, indent!, "");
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
 * stringifyTRJSONObject({ a: 1, b: "test" });
 * // -> "(a:1,b:'test')"
 */
export const stringifyTRJSONObject = (
  data: Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
  replacer?: Replacer | null,
  indent?: string,
): string => {
  switch ((Number(replacer != null) << 1) | Number(indent != null)) {
    case 0x00:
      return stringifyTRJSONObject_(data);
    case 0x01:
      return stringifyTRJSONObject__(data, indent!, "");
    case 0x10:
      return stringifyTRJSONObject_replacer(data, replacer!);
    case 0x11:
    default:
      return stringifyTRJSONObject__replacer(data, replacer!, indent!, "");
  }
};

const stringifyTRJSONObject_ = (
  data: Record<string, ValidData | (ValidData | ValidData[])[]>,
): string => {
  const keys = Object.keys(data);
  if (keys.length === 0) return "()";
  const k0 = keys[0];
  const v0 = data[k0];
  let s = `(${stringifyTRJSONKey(k0)}:${stringifyTRJSON_(v0)}`;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    const v = data[k];
    s = `${s},${stringifyTRJSONKey(k)}:${stringifyTRJSON_(v)}`;
  }
  s = `${s})`;
  return s;
};

const stringifyTRJSONObject_replacer = (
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
    s = `${s}${sep}${stringifyTRJSONKey(k)}:${stringifyTRJSON_(v)}`;
    if (sep.length === 0) {
      sep = ",";
    }
  }
  s = `${s})`;
  return s;
};

const stringifyTRJSONObject__ = (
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
  let s = `(${nlInd}${stringifyTRJSONKey(k0)}: ${stringifyTRJSON__(v0, indent, ind)}`;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    const v = data[k];
    s = `${s},${nlInd}${stringifyTRJSONKey(k)}: ${stringifyTRJSON__(v, indent, ind)}`;
  }
  s = `${s}${noIndent ? " " : "\n" + prevIndent})`;
  return s;
};

const stringifyTRJSONObject__replacer = (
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
    s = `${s}${sep}${nlInd}${stringifyTRJSONKey(k)}: ${stringifyTRJSON__(v, indent, ind)}`;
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
 * @param data - Array of keys (will be stringified using `stringifyTRJSONKey`).
 * @returns RJSON string for the mapped array.
 *
 * @example
 * stringifyTRJSONMappedArray(true, ["x", "y", "z"]);
 * // -> "~T(x,y,z)~"
 *
 * @example
 * stringifyTRJSONMappedArray({ a: true, b: 1 }, ["read", "write", "delete"]);
 * // -> "~\(a:T,b:1)(read,write,delete)~"
 *
 * @example
 * stringifyTRJSONMappedArray(['admin','moderator'], ["read", "write", "delete"]);
 * // -> "~_('admin','moderator')_(read,write,delete)~"
 *
 */
export const stringifyTRJSONMappedArray = (
  value: ValidData | (ValidData | ValidData[])[],
  data: ValidKey[],
): string => {
  const escape = typeof value === "object" && !Array.isArray(value) ? "\\" : "";
  if (data.length === 0) {
    return `~${escape}${stringifyTRJSON(value)}()~`;
  }
  let s = `~${escape}${stringifyTRJSON(value)}(${stringifyTRJSONKey(String(data[0]))}`;
  for (let i = 1; i < data.length; i++) {
    s += "," + stringifyTRJSONKey(String(data[i]));
  }
  s += ")~";
  return s;
  // return `~${escape}${stringifyTRJSON(value)}(${data.map((d) => stringifyTRJSONKey(String(d))).join(",")})~`;
};

/**
 * Serializes a string into an RJSON string literal.
 * Result is enclosed in the double quotes and escaped properly.
 *
 * @param data - The string to serialize.
 * @returns RJSON string literal.
 *
 * @example
 * stringifyTRJSONText("It's fine");  // -> '"It's fine"'
 */
export const stringifyTRJSONText = (data: string): string => {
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
 * stringifyTRJSONNumber(123.456); // -> "123.456"
 * stringifyTRJSONNumber(1e20);    // -> "1e+20" (if exponential is shorter)
 * stringifyTRJSONNumber(NaN);     // -> "N"
 * stringifyTRJSONNumber(-0);     // -> "-0"
 */
export const stringifyTRJSONNumber = (data: number): string => {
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
 * stringifyTRJSONBoolean(true);  // -> "T"
 */
export const stringifyTRJSONBoolean = (data: boolean): string => {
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
 *   Text: "hello" | "your's" | "they said \"hi\""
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
 * @param indent - Indent string for formatting. Something like "  " or "\t"
 * @returns RJSON string representation.
 *
 * @example
 * stringifyTRJSON({ answer: 123, flag: true });
 * // -> "(answer:123,flag:T)"
 *
 * @example
 * stringifyTRJSON(undefined);   // -> "U"
 * stringifyTRJSON(null);        // -> ""
 */
export const stringifyTRJSON = (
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
        ? stringifyTRJSONArray(
            data,
            replacer,
            typeof indent === "number" ? " ".repeat(indent) : indent,
          )
        : typeof data.toJSON === "function"
          ? stringifyTRJSON(data.toJSON(), replacer, indent)
          : stringifyTRJSONObject(
            data as Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
            replacer,
            typeof indent === "number" ? " ".repeat(indent) : indent,
          );
    case "string":
      return stringifyTRJSONText(data);
    case "number":
      return stringifyTRJSONNumber(data);
    case "boolean":
      return stringifyTRJSONBoolean(data);
    default:
      return stringifyTRJSONText(String(data));
  }
};

const stringifyTRJSON_ = (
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
        ? stringifyTRJSONArray_(data)
        : typeof data.toJSON === "function"
          ? stringifyTRJSON_(data.toJSON())
          : stringifyTRJSONObject_(
              data as Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
            );
    case "string":
      return stringifyTRJSONText(data);
    case "number":
      return stringifyTRJSONNumber(data);
    case "boolean":
      return stringifyTRJSONBoolean(data);
    default:
      return stringifyTRJSONText(String(data));
  }
};

const stringifyTRJSON_replacer = (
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
        ? stringifyTRJSONArray_replacer(data, replacer)
        : typeof data.toJSON === "function"
          ? stringifyTRJSON_replacer(data.toJSON(), replacer)
          : stringifyTRJSONObject_replacer(
              data as Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
              replacer,
            );
    case "string":
      return stringifyTRJSONText(data);
    case "number":
      return stringifyTRJSONNumber(data);
    case "boolean":
      return stringifyTRJSONBoolean(data);
    default:
      return stringifyTRJSONText(String(data));
  }
};

const stringifyTRJSON__ = (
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
        ? stringifyTRJSONArray__(data, indent, prevIndent)
        : typeof data.toJSON === "function"
          ? stringifyTRJSON__(data.toJSON(), indent, prevIndent)
          : stringifyTRJSONObject__(
              data as Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
              indent,
              prevIndent,
            );
    case "string":
      return stringifyTRJSONText(data);
    case "number":
      return stringifyTRJSONNumber(data);
    case "boolean":
      return stringifyTRJSONBoolean(data);
    default:
      return stringifyTRJSONText(String(data));
  }
};

const stringifyTRJSON__replacer = (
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
        ? stringifyTRJSONArray__replacer(data, replacer, indent, prevIndent)
        : typeof data.toJSON === "function"
          ? stringifyTRJSON__replacer(
              data.toJSON(),
              replacer,
              indent,
              prevIndent,
            )
          : stringifyTRJSONObject__replacer(
              data as Record<ValidKey, ValidData | (ValidData | ValidData[])[]>,
              replacer,
              indent,
              prevIndent,
            );
    case "string":
      return stringifyTRJSONText(data);
    case "number":
      return stringifyTRJSONNumber(data);
    case "boolean":
      return stringifyTRJSONBoolean(data);
    default:
      return stringifyTRJSONText(String(data));
  }
};

/**
 * Namespace containing all RJSON parsing and serialization functions.
 */
export const TRJSON = {
  Skip,
  parse: parseTRJSON,
  parseSearch: parseTRJSONSearch,
  validate: validateTRJSON,
  stringify: stringifyTRJSON,
  stringifyKey: stringifyTRJSONKey,
  stringifyObject: stringifyTRJSONObject,
  stringifyMappedArray: stringifyTRJSONMappedArray,
  stringifyArray: stringifyTRJSONArray,
  stringifyText: stringifyTRJSONText,
  stringifyNumber: stringifyTRJSONNumber,
  stringifyBoolean: stringifyTRJSONBoolean,
};

/**
 * RJSON Parse Error
 */
export class TRJSONParseError extends Error {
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
 * RJSON Validate Error
 */
export class TRJSONValidateError extends Error {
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

// function escapeDoubleQuotes(target: string) {
//   let s = '"';
//   let j = 0;
//   away: for (let i = 0; i < target.length; i++) {
//     const chCode = target.charCodeAt(i);
//     const i_1 = i + 1;
//     switch (chCode) {
//       case CCSTRSDouble:
//         s = `${s}${target.slice(j, i)}\\"`;
//         j = i_1;
//         continue away;
//       case CCEscape: {
//         s = `${s}${target.slice(j, i)}\\\\`;
//         j = i_1;
//         continue away;
//       }
//     }
//   }
//   s = `${s}${target.slice(j)}"`;
//   return s;
// }
