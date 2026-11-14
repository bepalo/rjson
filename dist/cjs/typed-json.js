"use strict";
// src/typed-json.ts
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
exports.TJSONValidateError = exports.TJSONParseError = exports.TJSON = exports.stringifyTJSON = exports.stringifyTJSONBoolean = exports.stringifyTJSONNumber = exports.stringifyTJSONText = exports.stringifyTJSONObject = exports.stringifyTJSONArray = exports.stringifyTJSONArray__replacer = exports.stringifyTJSONArray__ = exports.stringifyTJSONKey = exports.validateTJSON = exports.parseTJSON = void 0;
/**
 * @bepalo/rjson/typed-json
 * A validated JSON parser
 *
 * @author Natnael Eshetu
 *
 */
const types_ts_1 = require("./types.js");
const common_ts_1 = require("./common.js");
__exportStar(require("./types.js"), exports);
const defaultKeySchema = Object.freeze({
    noEmpty: false,
    noText: false,
    noDots: false,
});
const hasSchema = (schema, type) => {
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
    }
    else if (schema.type === "<not>") {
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
const getNullSchema = (schema, source, state) => {
    if (schema == null) {
        return types_ts_1.ANY_SCHEMA;
    }
    else if (schema.nullable) {
        return schema;
    }
    else if (schema.type === "<any>") {
        const schemaTypes = schema.types;
        for (const oneSchema of schemaTypes) {
            if (oneSchema.nullable) {
                return oneSchema;
            }
        }
        // no match. so, throw allowed types
        let message;
        if (schema.errors?.type) {
            message = schema.errors.type;
        }
        else {
            let eitherOfTypes = schemaTypes[0].type ?? "<none>";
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
        throw new TJSONParseError(source, message, !schema.errors?.type, state.i, state.i + 1);
    }
    else {
        throw new TJSONParseError(source, schema.errors?.type ?? `Expected none-null type: ${schema.type}`, !schema.errors?.type, state.i, state.i + 1);
    }
};
const getSchema = (schema, type, source, state) => {
    if (schema == null) {
        return types_ts_1.ANY_SCHEMA;
    }
    switch (schema.type) {
        case type:
            return schema;
        case "any":
            return schema;
        case "<any>": {
            const schemaTypes = schema.types;
            for (const oneSchema of schemaTypes) {
                if (oneSchema.type === type) {
                    return oneSchema;
                }
            }
            // no match. so, throw allowed types
            let message;
            if (schema.errors?.type) {
                message = schema.errors.type;
            }
            else {
                let eitherOfTypes = schemaTypes[0].type ?? "<none>";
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
            throw new TJSONParseError(source, message, !schema.errors?.type, state.i, state.i + 1);
        }
        case "<not>": {
            const schemaTypes = schema.types;
            const not = Array.isArray(schemaTypes) ? schemaTypes : [schemaTypes];
            for (const notSchemaType of not) {
                if (notSchemaType === type) {
                    throw new TJSONParseError(source, schema.errors?.type ?? `Unexpected type: ${notSchemaType}`, !schema.errors?.type, state.i, state.i + 1);
                }
            }
            return types_ts_1.ANY_SCHEMA;
        }
        default:
            throw new TJSONParseError(source, schema.errors?.type ?? `Expected type: ${schema.type}`, !schema.errors?.type, state.i, state.i + 1);
    }
};
const getEitherSchema = (schema, type1, type2, source, state) => {
    if (schema == null) {
        return types_ts_1.ANY_SCHEMA;
    }
    switch (schema.type) {
        case type1:
        case type2:
            return schema;
        case "any":
            return schema;
        case "<any>": {
            const schemaTypes = schema.types;
            for (const oneSchema of schemaTypes) {
                if (oneSchema.type === type1 || oneSchema.type === type2) {
                    return oneSchema;
                }
            }
            // no match. so, throw allowed types
            let message;
            if (schema.errors?.type) {
                message = schema.errors.type;
            }
            else {
                let eitherOfTypes = schemaTypes[0].type ?? "<none>";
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
            throw new TJSONParseError(source, message, !schema.errors?.type, state.i, state.i + 1);
        }
        case "<not>": {
            const schemaTypes = schema.types;
            const not = Array.isArray(schemaTypes) ? schemaTypes : [schemaTypes];
            for (const notSchemaType of not) {
                if (notSchemaType === type1 || notSchemaType === type2) {
                    throw new TJSONParseError(source, schema.errors?.type ?? `Unexpected type: ${notSchemaType}`, !schema.errors?.type, state.i, state.i + 1);
                }
            }
            return types_ts_1.ANY_SCHEMA;
        }
        default:
            throw new TJSONParseError(source, schema.errors?.type ?? `Expected type: ${schema.type}`, !schema.errors?.type, state.i, state.i + 1);
    }
};
/**
 * Skip whitespaces and comments
 */
const skipWhiteSpaceAndComments = (source, state) => {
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
const keyPatternCache = new Map();
const getKeyPatternRegex = (schema) => {
    let regex = keyPatternCache.get(schema);
    if (!regex) {
        regex = new RegExp(schema.pattern);
        keyPatternCache.set(schema, regex);
    }
    return regex;
};
/**
 * Parse Key
 */
const parseTJSONKey = (keys, isObject, source, state, separatorCharCode) => {
    const schema = (state.schema ?? types_ts_1.ANY_SCHEMA);
    const { index: indexSchema, text: textSchema } = schema.key ?? defaultKeySchema;
    const defaultError = !textSchema && indexSchema ? indexSchema.errors : textSchema?.errors;
    // first char
    let i = state.i;
    let charCode = source.charCodeAt(i);
    switch (charCode) {
        case CCSTRSDouble:
            state.i = ++i;
            break;
        default:
            throw new TJSONParseError(source, defaultError?.syntax ?? "Invalid key start token", !defaultError?.syntax, i, i + 1);
    }
    // check first char if it is a digit
    charCode = source.charCodeAt(i);
    const indexedKeys = indexSchema && (0, common_ts_1.isDigit)(charCode) ? keys : undefined;
    let key;
    if (textSchema === null && !indexedKeys) {
        throw new TJSONParseError(source, indexSchema?.errors?.syntax ?? "Invalid index key start token", !indexSchema?.errors?.syntax, i, i + 1);
    }
    else if (!indexedKeys) {
        key = parseTextKey(textSchema, source, state);
    }
    else {
        if (indexSchema && !keys) {
            throw new TJSONParseError(source, isObject
                ? "keys nor properties provided for index key in object schema"
                : "keys not provided for index key in mapped schema", true, i, i + 1);
        }
        else if (textSchema === null && !indexedKeys) {
            throw new TJSONParseError(source, "Expected index key only", true, i, i + 1);
        }
        key = parseTJSONIndexKey(indexedKeys, source, state, separatorCharCode, CCSTRSDouble);
        i = state.i;
        charCode = source.charCodeAt(i);
        if (charCode !== CCSTRSDouble) {
            throw new TJSONParseError(source, defaultError?.syntax ?? "Invalid key end token", !defaultError?.syntax, i, i + 1);
        }
        state.i = ++i;
    }
    return key;
};
/**
 * Parse Text Key
 */
const parseTextKey = (textSchema, source, state) => {
    let i = state.i;
    // parse key string
    let key = "";
    const s = i;
    let j = s;
    if (source.charCodeAt(i + 1) === CCSTRSDouble) {
        if (textSchema?.noEmpty) {
            throw new TJSONParseError(source, textSchema.errors?.syntax ?? "Empty key forbidden", !textSchema.errors?.syntax, i, i + 1);
        }
        state.i = ++i;
    }
    else {
        const noText = textSchema?.noText;
        if (noText && !(0, common_ts_1.isIdentifier0)(source.charCodeAt(i))) {
            throw new TJSONParseError(source, textSchema?.errors?.syntax ?? "Invalid key start token", !textSchema?.errors?.syntax, i, i + 1);
        }
        const noDots = textSchema?.noDots;
        const _ccDot = noDots ? 0 : common_ts_1.CCDot;
        const _ccNoDot = noDots ? common_ts_1.CCDot : 0;
        const maxLengthI = textSchema?.maxLength == null
            ? Number.MAX_SAFE_INTEGER
            : s + textSchema.maxLength;
        away: for (; i < state.end; i++) {
            if (i > maxLengthI && textSchema?.maxLength != null) {
                const length = i - s;
                throw new TJSONParseError(source, textSchema.errors?.maxLength ??
                    `Expected key with maximum length of ${textSchema.maxLength}, got ${length}`, !textSchema.errors?.maxLength, s, s + length);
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
                    throw new TJSONParseError(source, textSchema?.errors?.syntax ?? "Dots in key forbidden", !textSchema?.errors?.syntax, i, i + 1);
                case CCSTRSDouble:
                    key += source.substring(j, i);
                    break away;
                default:
                    if (noText && !(0, common_ts_1.isIdentifier1)(charCode)) {
                        throw new TJSONParseError(source, textSchema?.errors?.syntax ?? "Text key forbidden", !textSchema?.errors?.syntax, i, i + 1);
                    }
            }
        }
        if (source.charCodeAt(i) !== CCSTRSDouble) {
            throw new TJSONParseError(source, textSchema?.errors?.syntax ?? "Invalid key end token", !textSchema?.errors?.syntax, i, i + 1);
        }
        state.i = ++i;
    }
    if (textSchema) {
        const { errors } = textSchema;
        if (textSchema.minLength != null && key.length < textSchema.minLength) {
            throw new TJSONParseError(source, errors?.minLength ??
                `Expected key with minimum length of ${textSchema.minLength}, got ${key.length}`, !errors?.minLength, s, s + key.length);
        }
        if (textSchema.pattern && !getKeyPatternRegex(textSchema).test(key)) {
            throw new TJSONParseError(source, errors?.pattern ??
                `Expected key with pattern /${textSchema.pattern}/ for key: ${key}`, !errors?.pattern, s, s + key.length);
        }
    }
    return key;
};
/**
 * Parse Index Key
 */
const parseTJSONIndexKey = (keys, source, state, separatorCharCode, endCharCode) => {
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
        throw new TJSONParseError(source, indexSchema?.errors?.syntax ?? "Invalid index value token", !indexSchema?.errors?.syntax, i, i + 1);
    }
    state.i = i;
    const index = Number.parseInt(source.substring(s, i));
    if (index < 0) {
        throw new TJSONParseError(source, indexSchema?.errors?.range ?? `Expected index that is at least 0`, !indexSchema?.errors?.range, s, i);
    }
    else if (index > keys.length) {
        throw new TJSONParseError(source, indexSchema?.errors?.range ??
            `Expected index that is at most ${keys.length}`, !indexSchema?.errors?.range, s, i);
    }
    const key = keys[index];
    return key;
};
const stringPatternCache = new Map();
const getStringPatternRegex = (schema) => {
    let regex = stringPatternCache.get(schema);
    if (!regex) {
        regex = new RegExp(schema.pattern);
        stringPatternCache.set(schema, regex);
    }
    return regex;
};
/**
 * Parse Text
 */
const parseTJSONText = (source, state) => {
    const schema = getSchema(state.schema, "string", source, state);
    const anyType = schema.type === "any";
    skipWhiteSpaceAndComments(source, state);
    let i = state.i;
    let charCode = source.charCodeAt(i);
    switch (charCode) {
        case CCSTRSDouble:
            break;
        default:
            throw new TJSONParseError(source, schema.errors?.syntax ?? "Invalid string start delimiter token", !schema.errors?.syntax, i, i + 1);
    }
    const textDelimiter = CCSTRSDouble;
    const s = ++i;
    let j = s;
    let result = "";
    const maxLengthI = schema?.maxLength == null ? Number.MAX_SAFE_INTEGER : s + schema.maxLength;
    away: for (; i < state.end; i++) {
        if (i > maxLengthI && schema?.maxLength != null) {
            const length = i - s;
            throw new TJSONParseError(source, schema.errors?.maxLength ??
                `Expected string with maximum length of ${schema.maxLength}, got ${length}`, !schema.errors?.maxLength, s, s + length);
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
        }
        else if (charCode === textDelimiter) {
            result += source.substring(j, i);
            charCode = source.charCodeAt(i);
            i++;
            break;
        }
    }
    if (charCode !== textDelimiter) {
        throw new TJSONParseError(source, schema.errors?.syntax ?? "Invalid string end delimiter token", !schema.errors?.syntax, i, i + 1);
    }
    state.i = i;
    if (!anyType) {
        if (schema.minLength != null && result.length < schema.minLength) {
            throw new TJSONParseError(source, schema.errors?.minLength ??
                `Expected string with minimum length of ${schema.minLength}, got ${result.length}`, !schema.errors?.minLength, s, s + result.length);
        }
        if (schema.pattern && !getStringPatternRegex(schema).test(result)) {
            throw new TJSONParseError(source, schema.errors?.pattern ??
                `Expected string with pattern /${schema.pattern}/`, !schema.errors?.pattern, s, s + result.length);
        }
        if (schema.format) {
            const pattern = common_ts_1.stringPatterns[schema.format];
            if (!pattern) {
                throw new Error(`Invalid string format in schema: ${schema.format}`);
            }
            if (!pattern.test(result)) {
                throw new TJSONParseError(source, schema.errors?.format ??
                    `Expected string of format: ${schema.format}`, !schema.errors?.format, s, s + result.length);
            }
        }
        if (schema.enum && !schema.enum.includes(result)) {
            throw new TJSONParseError(source, schema.errors?.enum ??
                `Expected string enum: ${schema.enum.join(", ")}`, !schema.errors?.enum, s, s + result.length);
        }
    }
    return result;
};
/**
 * Parse Number
 */
const parseTJSONNumber = (source, state, endCharCode) => {
    const schema = getEitherSchema(state.schema, "number", "integer", source, state);
    const anyType = schema.type === "any";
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
                    throw new TJSONParseError(source, schema.errors?.syntax ?? "Invalid decimal token", !schema.errors?.syntax, i, i + 1);
                }
                decimalPointsCount++;
                isFloating = true;
                continue away;
            case CCE:
            case CCe:
                if (eCount > 0) {
                    throw new TJSONParseError(source, schema.errors?.syntax ?? "Invalid 'e' token", !schema.errors?.syntax, i, i + 1);
                }
                eCount++;
                isFloating = true;
                continue away;
            case CCMinus:
            case CCPlus:
                if (i > s && eCount === 0) {
                    throw new TJSONParseError(source, schema.errors?.syntax ?? "Invalid sign token", !schema.errors?.syntax, i, i + 1);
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
        throw new TJSONParseError(source, schema.errors?.syntax ?? "Invalid numeric value token", !schema.errors?.syntax, i, i + 1);
    }
    // check for incomplete values like 1e+
    if (eCount > 0 && digitsAfterE === 0) {
        throw new TJSONParseError(source, schema.errors?.syntax ?? "Invalid end of exponential numeric value", !schema.errors?.syntax, i, i + 1);
    }
    state.i = i;
    const isIntegerType = schema.type === "<any>"
        ? schema.type === "integer" && !hasSchema(schema, "number")
        : schema.type === "integer";
    if (isIntegerType && (eCount > 0 || decimalPointsCount > 0)) {
        throw new TJSONParseError(source, schema.errors?.type ?? `Expected integer`, !schema.errors?.type, s, i);
    }
    const number = isFloating
        ? Number.parseFloat(source.substring(s, i))
        : Number.parseInt(source.substring(s, i));
    if (!anyType) {
        if (schema.minimum != null && number < schema.minimum) {
            throw new TJSONParseError(source, schema.errors?.minimum ??
                `Expected ${schema.type} that is at least ${schema.minimum}`, !schema.errors?.minimum, s, i);
        }
        if (schema.maximum != null && number > schema.maximum) {
            throw new TJSONParseError(source, schema.errors?.maximum ??
                `Expected ${schema.type} that is at most ${schema.maximum}`, !schema.errors?.maximum, s, i);
        }
        if (schema.exclusiveMinimum != null && number <= schema.exclusiveMinimum) {
            throw new TJSONParseError(source, schema.errors?.exclusiveMinimum ??
                `Expected ${schema.type} greater than ${schema.exclusiveMinimum}`, !schema.errors?.exclusiveMinimum, s, i);
        }
        if (schema.exclusiveMaximum != null && number >= schema.exclusiveMaximum) {
            throw new TJSONParseError(source, schema.errors?.exclusiveMaximum ??
                `Expected ${schema.type} less than ${schema.exclusiveMaximum}`, !schema.errors?.exclusiveMaximum, s, i);
        }
        if (schema.multipleOf != null && number % schema.multipleOf !== 0) {
            throw new TJSONParseError(source, schema.errors?.multipleOf ??
                `Expected ${schema.type} that is multiple of ${schema.multipleOf}`, !schema.errors?.multipleOf, s, i);
        }
    }
    return number;
};
/**
 * Parse Integer
 */
const parseTJSONInteger = (source, state, endCharCode) => {
    const schema = getSchema(state.schema, "integer", source, state);
    const anyType = schema.type === "any";
    skipWhiteSpaceAndComments(source, state);
    let i = state.i;
    let s = i;
    away: for (; i < state.end; i++) {
        const charCode = source.charCodeAt(i);
        switch (charCode) {
            case CCMinus:
            case CCPlus:
                if (i > s) {
                    throw new TJSONParseError(source, schema.errors?.syntax ?? "Invalid sign token", !schema.errors?.syntax, i, i + 1);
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
        throw new TJSONParseError(source, schema.errors?.syntax ?? "Invalid integer value token", !schema.errors?.syntax, i, i + 1);
    }
    state.i = i;
    const number = Number.parseInt(source.substring(s, i));
    if (!anyType) {
        if (schema.minimum != null && number < schema.minimum) {
            throw new TJSONParseError(source, schema.errors?.minimum ??
                `Expected integer that is at least ${schema.minimum}`, !schema.errors?.minimum, s, i);
        }
        if (schema.maximum != null && number > schema.maximum) {
            throw new TJSONParseError(source, schema.errors?.maximum ??
                `Expected integer that is at most ${schema.maximum}`, !schema.errors?.maximum, s, i);
        }
        if (schema.exclusiveMinimum != null && number <= schema.exclusiveMinimum) {
            throw new TJSONParseError(source, schema.errors?.exclusiveMinimum ??
                `Expected integer greater than ${schema.exclusiveMinimum}`, !schema.errors?.exclusiveMinimum, s, i);
        }
        if (schema.exclusiveMaximum != null && number >= schema.exclusiveMaximum) {
            throw new TJSONParseError(source, schema.errors?.exclusiveMaximum ??
                `Expected integer less than ${schema.exclusiveMaximum}`, !schema.errors?.exclusiveMaximum, s, i);
        }
        if (schema.multipleOf != null && number % schema.multipleOf !== 0) {
            throw new TJSONParseError(source, schema.errors?.multipleOf ??
                `Expected integer that is multiple of ${schema.multipleOf}`, !schema.errors?.multipleOf, s, i);
        }
        if (schema.enum != null && !schema.enum.includes(number)) {
            throw new TJSONParseError(source, schema.errors?.enum ??
                `Expected integer enum: ${schema.enum.join(", ")}`, !schema.errors?.enum, s, i);
        }
    }
    return number;
};
/**
 * Parse Value
 */
const parseTJSONValue = (source, state, endCharCode) => {
    skipWhiteSpaceAndComments(source, state);
    let i = state.i;
    const charCode = source.charCodeAt(i);
    switch (charCode) {
        case CCValueSeparator:
        case CCObjectEnd:
        case CCArrayEnd: {
            const schema = state.schema ?? types_ts_1.ANY_SCHEMA;
            if (!schema.nullable) {
                throw new TJSONParseError(source, schema.errors?.null ??
                    schema.errors?.type ??
                    `Expected non-null: ${schema.type}`, !(schema.errors?.null ?? schema.errors?.type), i, i + 1);
            }
            return undefined;
        }
        case CCNull0: {
            const schema = state.schema ?? types_ts_1.ANY_SCHEMA;
            const result = source.slice(i, i + 4);
            const isNull = result === "null";
            if (!isNull) {
                throw new TJSONParseError(source, schema.errors?.syntax ?? `Invalid null token`, !schema.errors?.syntax, i, i + result.length);
                break;
            }
            if (!schema.nullable) {
                throw new TJSONParseError(source, schema.errors?.null ??
                    schema.errors?.type ??
                    `Expected non-null: ${schema.type}`, !(schema.errors?.null ?? schema.errors?.type), i, i + result.length);
            }
            state.i = i + result.length;
            return null;
        }
        case CCTrue0:
        case CCFalse0: {
            const schema = getSchema(state.schema, "boolean", source, state);
            const result = source.slice(i, charCode === CCTrue0 ? i + 4 : i + 5);
            const isTrue = result === "true";
            const isFalse = result === "false";
            if (!isTrue && !isFalse) {
                throw new TJSONParseError(source, schema.errors?.syntax ?? `Invalid boolean token`, !schema.errors?.syntax, i, i + result.length);
            }
            const value = isTrue;
            if (schema.value !== undefined && value !== schema.value) {
                throw new TJSONParseError(source, schema.errors?.value ?? `Expected ${schema.value} ${schema.type}`, !schema.errors?.value, i, i + result.length);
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
            if ((0, common_ts_1.isDigit)(charCode)) {
                if (state.schema?.type === "integer") {
                    return parseTJSONInteger(source, state, endCharCode);
                }
                return parseTJSONNumber(source, state, endCharCode);
            }
            else if (charCode === endCharCode || i >= state.end) {
                return undefined;
            }
            throw new TJSONParseError(source, state.schema?.errors?.syntax ?? "Invalid token", !state.schema?.errors?.syntax, i, i + 1);
        }
    }
};
/**
 * Parse Array
 */
const parseTJSONArray = (source, state) => {
    const schema = getSchema(state.schema, "array", source, state);
    state.schema = schema;
    skipWhiteSpaceAndComments(source, state);
    let i = state.i;
    let charCode = source.charCodeAt(i);
    if (charCode !== CCArrayStart) {
        throw new TJSONParseError(source, schema.errors?.syntax ?? "Invalid array start token", !schema.errors?.syntax, i, i + 1);
    }
    const s = i;
    const result = [];
    for (i++; i < state.end; i++) {
        state.i = i;
        skipWhiteSpaceAndComments(source, state);
        i = state.i;
        charCode = source.charCodeAt(i);
        if (charCode === CCArrayEnd)
            break;
        state.schema = schema.items;
        const value = parseTJSONEntity(source, state, CCArrayEnd);
        i = state.i;
        state.schema = schema;
        result.push(value);
        if (schema.maxItems != null && result.length > schema.maxItems) {
            throw new TJSONParseError(source, schema.errors?.maxItems ??
                `Expected an array of maximum ${schema.maxItems} items, had ${result.length} items`, !schema.errors?.maxItems, s, i + 2);
        }
        skipWhiteSpaceAndComments(source, state);
        i = state.i;
        charCode = source.charCodeAt(i);
        if (charCode === CCArrayEnd) {
            break;
        }
        if (charCode !== CCValueSeparator) {
            throw new TJSONParseError(source, schema.errors?.syntax ?? "Invalid array value separator or end token", !schema.errors?.syntax, i, i + 1);
        }
    }
    if (charCode !== CCArrayEnd) {
        throw new TJSONParseError(source, schema.errors?.syntax ?? "Invalid array end token", !schema.errors?.syntax, i, i + 1);
    }
    state.i = ++i;
    if (schema.minItems != null && result.length < schema.minItems) {
        throw new TJSONParseError(source, schema.errors?.minItems ??
            `Expected an array of minimum ${schema.minItems} items, had ${result.length} items`, !schema.errors?.minItems, s, i);
    }
    return result;
};
/**
 * Parse Object
 */
const parseTJSONObject = (source, state) => {
    const schema = getSchema(state.schema, "object", source, state);
    state.schema = schema;
    skipWhiteSpaceAndComments(source, state);
    let i = state.i;
    let charCode = source.charCodeAt(i);
    if (charCode !== CCObjectStart) {
        throw new TJSONParseError(source, schema.errors?.syntax ?? "Invalid object start token", !schema.errors?.syntax, i, i + 1);
    }
    const s = i++;
    const additionalProperties = Boolean(schema.additionalProperties);
    const additionalPropertiesSchema = typeof schema.additionalProperties === "object"
        ? schema.additionalProperties
        : undefined;
    const properties = schema.properties;
    const propertyKeys = properties && Object.keys(properties);
    const result = {};
    let propsCount = 0;
    if (charCode === CCObjectEnd) {
        state.i = ++i;
    }
    else {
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
            const key = parseTJSONKey(schema.keys ?? propertyKeys, true, source, state, CCKeyValueSeparator);
            skipWhiteSpaceAndComments(source, state);
            i = state.i;
            charCode = source.charCodeAt(i);
            if (charCode !== CCKeyValueSeparator) {
                throw new TJSONParseError(source, schema.errors?.syntax ?? "Invalid object key-value separator token", !schema.errors?.syntax, i, i + 1);
            }
            state.i = ++i;
            propsCount++;
            const unexpectedProp = !additionalProperties &&
                (properties
                    ? !properties[key]
                    : schema.keys && !schema.keys.includes(key));
            if (unexpectedProp) {
                throw new TJSONParseError(source, schema.errors?.additionalProperty ?? `Unexpected property: ${key}`, !schema.errors?.additionalProperty, ks, i);
            }
            if (schema.maxProperties && propsCount > schema.maxProperties) {
                throw new TJSONParseError(source, schema.errors?.maxProperties ??
                    `Expected at most ${schema.maxProperties} properties, got ${propsCount} properties`, !schema.errors?.maxProperties, ks, i);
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
                throw new TJSONParseError(source, schema.errors?.syntax ??
                    "Invalid object entry separator or end token", !schema.errors?.syntax, i, i + 1);
            }
        }
        state.i = i;
    }
    // skipWhiteSpaceAndComments(source, state);
    if (schema.minProperties && propsCount < schema.minProperties) {
        throw new TJSONParseError(source, schema.errors?.minProperties ??
            `Expected at least ${schema.minProperties} properties, got ${propsCount} properties`, !schema.errors?.minProperties, s, i);
    }
    const required = schema.required === true ? propertyKeys : schema.required;
    if (required) {
        for (const property of required) {
            if (!(property in result)) {
                const propSchema = (properties && properties[property]) ?? additionalPropertiesSchema;
                const defaultDefined = propSchema && "default" in propSchema;
                if (defaultDefined) {
                    const default_ = propSchema.default;
                    result[property] =
                        typeof default_ === "function" ? default_() : default_;
                }
                else {
                    throw new TJSONParseError(source, schema.errors?.required ??
                        `Expected required property: ${property}`, !schema.errors?.required, s, i);
                }
            }
        }
    }
    return result;
};
/**
 * Parse Entity
 */
const parseTJSONEntity = (source, state, endCharCode) => {
    const i = state.i;
    const charCode = state.i >= state.end ? endCharCode : source.charCodeAt(i);
    switch (charCode) {
        case endCharCode: {
            const schema_ = state.schema;
            if (schema_ && "default" in schema_) {
                const default_ = schema_.default;
                return typeof default_ === "function" ? default_() : default_;
            }
            const schema = getNullSchema(schema_, source, state);
            if (!schema.nullable) {
                throw new TJSONParseError(source, schema.errors?.null ??
                    schema.errors?.type ??
                    `Expected non-null value`, !(schema.errors?.null ?? schema.errors?.type), i, i + 1);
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
const parseTJSON = (source, rootSchema) => {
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
    };
    skipWhiteSpaceAndComments(source, state);
    const result = parseTJSONEntity(source, state);
    skipWhiteSpaceAndComments(source, state);
    if (state.i < source.length) {
        const schema = (state.schema ?? types_ts_1.ANY_SCHEMA);
        throw new TJSONParseError(source, schema.errors?.syntax ?? "Extra tokens at the end", !schema.errors?.syntax, state.i, state.i + 1);
    }
    return result;
};
exports.parseTJSON = parseTJSON;
const getNullSchema_ = (data, schema) => {
    if (schema == null) {
        return types_ts_1.ANY_SCHEMA;
    }
    else if (schema.nullable) {
        return schema;
    }
    else if (schema.type === "<any>") {
        const schemaTypes = schema.types;
        for (const oneSchema of schemaTypes) {
            if (oneSchema.nullable) {
                return oneSchema;
            }
        }
        // no match. so, throw allowed types
        let message;
        if (schema.errors?.type) {
            message = schema.errors.type;
        }
        else {
            let eitherOfTypes = schemaTypes[0].type ?? "<none>";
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
    }
    else {
        throw new TJSONValidateError(schema.errors?.type ?? `Expected none-null type: ${schema.type}`, data);
    }
};
const getSchema_ = (data, schema, type) => {
    if (schema == null) {
        return types_ts_1.ANY_SCHEMA;
    }
    switch (schema.type) {
        case type:
            return schema;
        case "any":
            return schema;
        case "<any>": {
            const schemaTypes = schema.types;
            for (const oneSchema of schemaTypes) {
                if (oneSchema.type === type) {
                    return oneSchema;
                }
            }
            // no match. so, throw allowed types
            let message;
            if (schema.errors?.type) {
                message = schema.errors.type;
            }
            else {
                let eitherOfTypes = schemaTypes[0].type ?? "<none>";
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
                    throw new TJSONValidateError(schema.errors?.type ?? `Unexpected type: ${notSchemaType}`, data);
                }
            }
            return types_ts_1.ANY_SCHEMA;
        }
        default:
            throw new TJSONValidateError(schema.errors?.type ?? `Expected type: ${schema.type}`, data);
    }
};
const getEitherSchema_ = (data, schema, type1, type2) => {
    if (schema == null) {
        return types_ts_1.ANY_SCHEMA;
    }
    switch (schema.type) {
        case type1:
        case type2:
            return schema;
        case "any":
            return schema;
        case "<any>": {
            const schemaTypes = schema.types;
            for (const oneSchema of schemaTypes) {
                if (oneSchema.type === type1 || oneSchema.type === type2) {
                    return oneSchema;
                }
            }
            // no match. so, throw allowed types
            let message;
            if (schema.errors?.type) {
                message = schema.errors.type;
            }
            else {
                let eitherOfTypes = schemaTypes[0].type ?? "<none>";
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
                    throw new TJSONValidateError(schema.errors?.type ?? `Unexpected type: ${notSchemaType}`, data);
                }
            }
            return types_ts_1.ANY_SCHEMA;
        }
        default:
            throw new TJSONValidateError(schema.errors?.type ?? `Expected type: ${schema.type}`, data);
    }
};
const validateArray = (data, schema_) => {
    const schema = getSchema_(data, schema_, "array");
    if (schema.items) {
        for (const e of data) {
            validateEntity(e, schema.items);
        }
    }
};
const validateObject = (data, schema_) => {
    const schema = getSchema_(data, schema_, "object");
    const anyType = schema.type === "any";
    if (anyType) {
        return;
    }
    const additionalProperties = Boolean(schema.additionalProperties);
    const additionalPropertiesSchema = typeof schema.additionalProperties === "object"
        ? schema.additionalProperties
        : undefined;
    const properties = schema.properties;
    const propertyKeys = schema.properties && Object.keys(schema.properties);
    const props = Object.keys(data);
    const propsCount = props.length;
    if (schema.maxProperties && propsCount > schema.maxProperties) {
        throw new TJSONValidateError(schema.errors?.maxProperties ??
            `Expected at most ${schema.maxProperties} properties, got ${propsCount} properties`, data);
    }
    if (schema.minProperties && propsCount < schema.minProperties) {
        throw new TJSONValidateError(schema.errors?.minProperties ??
            `Expected at least ${schema.minProperties} properties, got ${propsCount} properties`, data);
    }
    const { text: textSchema } = (schema.key ?? types_ts_1.ANY_SCHEMA);
    for (const key of props) {
        // validate key
        if (textSchema) {
            const { errors, noEmpty, noText, noDots } = (textSchema ??
                types_ts_1.ANY_SCHEMA);
            if (noEmpty && !key) {
                throw new TJSONValidateError(errors?.syntax ?? "Empty key forbidden", data);
            }
            if (noDots && key.includes(".")) {
                throw new TJSONValidateError(errors?.syntax ?? "Dots in key forbidden", data);
            }
            if (noText && key && !(0, common_ts_1.isValidIdentifier)(key)) {
                throw new TJSONValidateError(errors?.syntax ?? "Text key forbidden", data);
            }
            if (textSchema.minLength != null && key.length < textSchema.minLength) {
                throw new TJSONValidateError(errors?.minLength ??
                    `Expected key with minimum length of ${textSchema.minLength}, got ${key.length}`, data);
            }
            if (textSchema.maxLength != null && key.length > textSchema.maxLength) {
                throw new TJSONValidateError(errors?.maxLength ??
                    `Expected key with maximum length of ${textSchema.maxLength}, got ${key.length}`, data);
            }
            if (textSchema.pattern && !getKeyPatternRegex(textSchema).test(key)) {
                throw new TJSONValidateError(schema.errors?.minProperties ??
                    errors?.pattern ??
                    `Expected key with pattern /${textSchema.pattern}/ for key ${key}`, data);
            }
        }
        // validate prop
        const propSchema = (properties && properties[key]) || additionalPropertiesSchema;
        const unexpectedProp = !additionalProperties &&
            (properties
                ? !properties[key]
                : schema.keys && !schema.keys.includes(key));
        if (unexpectedProp) {
            throw new TJSONValidateError(schema.errors?.additionalProperty ?? `Unexpected property: ${key}`, data);
        }
        if (propSchema) {
            validateEntity(data[key], propSchema);
        }
    }
    const required = schema.required === true ? propertyKeys : schema.required;
    if (required) {
        for (const key of required) {
            if (!(key in data)) {
                const propSchema = (properties && properties[key]) ?? additionalPropertiesSchema;
                const defaultDefined = propSchema && "default" in propSchema;
                if (defaultDefined) {
                    const default_ = propSchema.default;
                    data[key] = typeof default_ === "function" ? default_() : default_;
                }
                else {
                    throw new TJSONValidateError(schema.errors?.additionalProperty ??
                        schema.errors?.required ??
                        `Expected required property: ${key}`, data, key);
                }
            }
        }
    }
};
const validateText = (data, schema_) => {
    const schema = getSchema_(data, schema_, "string");
    const anyType = schema.type === "any";
    if (!anyType) {
        if (schema.minLength != null && data.length < schema.minLength) {
            throw new TJSONValidateError(schema.errors?.minLength ??
                `Expected string with minimum length of ${schema.minLength}, got ${data.length}`, data);
        }
        if (schema.maxLength != null && data.length > schema.maxLength) {
            throw new TJSONValidateError(schema.errors?.maxLength ??
                `Expected string with maximum length of ${schema.maxLength}, got ${data.length}`, data);
        }
        if (schema.pattern && !getStringPatternRegex(schema).test(data)) {
            throw new TJSONValidateError(schema.errors?.pattern ??
                `Expected string with pattern /${schema.pattern}/`, data);
        }
        if (schema.format) {
            const pattern = common_ts_1.stringPatterns[schema.format];
            if (!pattern) {
                throw new Error(`Invalid string format in schema: ${schema.format}`);
            }
            if (!pattern.test(data)) {
                throw new TJSONValidateError(schema.errors?.format ??
                    `Expected string of format: ${schema.format}`, data);
            }
        }
        if (schema.enum && !schema.enum.includes(data)) {
            throw new TJSONValidateError(schema.errors?.enum ??
                `Expected string enum: ${schema.enum.join(", ")}`, data);
        }
    }
};
const validateNumber = (data, schema_) => {
    const schema = getEitherSchema_(data, schema_, "number", "integer");
    const anyType = schema.type === "any";
    if (!anyType) {
        const isIntegerType = schema.type === "<any>"
            ? schema.type === "integer" && !hasSchema(schema, "number")
            : schema.type === "integer";
        if (isIntegerType && Math.trunc(data) !== data) {
            throw new TJSONValidateError(schema.errors?.type ?? `Expected type: integer`, data);
        }
        if (isNaN(data)) {
            if (!schema.nan) {
                throw new TJSONValidateError(schema.errors?.nan ?? `Expected valid number that is not NaN`, data);
            }
        }
        else if (isFinite(data)) {
            if (schema.minimum != null && data < schema.minimum) {
                throw new TJSONValidateError(schema.errors?.minimum ??
                    `Expected ${schema.type} that is at least ${schema.minimum}`, data);
            }
            if (schema.maximum != null && data > schema.maximum) {
                throw new TJSONValidateError(schema.errors?.maximum ??
                    `Expected ${schema.type} that is at most ${schema.maximum}`, data);
            }
            if (schema.exclusiveMinimum != null && data <= schema.exclusiveMinimum) {
                throw new TJSONValidateError(schema.errors?.exclusiveMinimum ??
                    `Expected ${schema.type} greater than ${schema.exclusiveMinimum}`, data);
            }
            if (schema.exclusiveMaximum != null && data >= schema.exclusiveMaximum) {
                throw new TJSONValidateError(schema.errors?.exclusiveMaximum ??
                    `Expected ${schema.type} less than ${schema.exclusiveMaximum}`, data);
            }
            if (schema.multipleOf != null && data % schema.multipleOf !== 0) {
                throw new TJSONValidateError(schema.errors?.multipleOf ??
                    `Expected ${schema.type} that is multiple of ${schema.multipleOf}`, data);
            }
        }
        else if (!schema.infinite) {
            throw new TJSONValidateError(schema.errors?.infinite ?? `Expected valid number that is not infinite`, data);
        }
        else if (typeof schema.infinite === "number" &&
            ((schema.infinite > 0 && data === -Infinity) ||
                (schema.infinite < 0 && data === Infinity))) {
            throw new TJSONValidateError(schema.errors?.infinite ??
                (data > 0
                    ? `Expected valid number that is not positive infinity`
                    : `Expected valid number that is not negative infinity`), data);
        }
    }
};
const validateInteger = (data, schema_) => {
    const schema = getSchema_(data, schema_, "integer");
    const anyType = schema.type === "any";
    if (!anyType) {
        if (isNaN(data)) {
            if (!schema.nan) {
                throw new TJSONValidateError(schema.errors?.nan ?? `Expected valid number that is not NaN`, data);
            }
        }
        else if (isFinite(data)) {
            if (schema.minimum != null && data < schema.minimum) {
                throw new TJSONValidateError(schema.errors?.minimum ??
                    `Expected ${schema.type} that is at least ${schema.minimum}`, data);
            }
            if (schema.maximum != null && data > schema.maximum) {
                throw new TJSONValidateError(schema.errors?.maximum ??
                    `Expected ${schema.type} that is at most ${schema.maximum}`, data);
            }
            if (schema.exclusiveMinimum != null && data <= schema.exclusiveMinimum) {
                throw new TJSONValidateError(schema.errors?.exclusiveMinimum ??
                    `Expected ${schema.type} greater than ${schema.exclusiveMinimum}`, data);
            }
            if (schema.exclusiveMaximum != null && data >= schema.exclusiveMaximum) {
                throw new TJSONValidateError(schema.errors?.exclusiveMaximum ??
                    `Expected ${schema.type} less than ${schema.exclusiveMaximum}`, data);
            }
            if (schema.multipleOf != null && data % schema.multipleOf !== 0) {
                throw new TJSONValidateError(schema.errors?.multipleOf ??
                    `Expected ${schema.type} that is multiple of ${schema.multipleOf}`, data);
            }
            if (schema.enum != null && !schema.enum.includes(data)) {
                throw new TJSONValidateError(schema.errors?.enum ??
                    `Expected integer enum: ${schema.enum.join(", ")}`, data);
            }
        }
        else if (!schema.infinite) {
            throw new TJSONValidateError(schema.errors?.infinite ?? `Expected valid number that is not infinite`, data);
        }
        else if (typeof schema.infinite === "number" &&
            ((schema.infinite > 0 && data === -Infinity) ||
                (schema.infinite < 0 && data === Infinity))) {
            throw new TJSONValidateError((schema.errors?.infinite ?? data > 0)
                ? `Expected valid number that is not positive infinity`
                : `Expected valid number that is not negative infinity`, data);
        }
    }
};
const validateBoolean = (data, schema_) => {
    const schema = getSchema_(data, schema_, "boolean");
    if (schema.value !== undefined && data !== schema.value) {
        throw new TJSONValidateError(schema.errors?.value ?? `Expected ${schema.value} ${schema.type}`, data);
    }
};
const validateEntity = (data, schema_) => {
    if (data === undefined && "default" in schema_) {
        const default_ = schema_.default;
        data = typeof default_ === "function" ? default_() : default_;
    }
    else if (data == null) {
        const schema = getNullSchema_(data, schema_);
        if (!schema.nullable) {
            throw new TJSONValidateError(schema.errors?.null ?? schema.errors?.type ?? "Expected non-null value", data);
        }
        return;
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? validateArray(data, schema_)
                : validateObject(data, schema_);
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
const validateTJSON = (data, rootSchema) => {
    if (rootSchema && rootSchema.version !== "1.0") {
        throw new Error(`Unsupported schema version: ${rootSchema.version}`);
    }
    if (rootSchema?.schema) {
        validateEntity(data, rootSchema.schema);
    }
    return data;
};
exports.validateTJSON = validateTJSON;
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
const stringifyTJSONKey = (key) => {
    if (!key) {
        return '""';
    }
    return `"${(0, common_ts_1.escapeDoubleQuotes)(key)}"`;
};
exports.stringifyTJSONKey = stringifyTJSONKey;
const stringifyTJSONArray_ = (data) => {
    if (data.length === 0)
        return "[]";
    const e0 = data[0];
    let s = `[${e0 === undefined ? "" : stringifyTJSON_(e0)}`;
    const lastElement = data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
    for (let i = 1; i < data.length; i++) {
        const e = data[i];
        s = `${s},${e === undefined ? "" : stringifyTJSON_(e)}`;
    }
    s = `${s}${lastElement}]`;
    return s;
};
const stringifyTJSONArray_replacer = (data, replacer) => {
    if (data.length === 0)
        return "[]";
    const e0 = data[0];
    let s = `[${e0 === undefined ? "" : stringifyTJSON_replacer(e0, replacer)}`;
    const lastElement = data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
    for (let i = 1; i < data.length; i++) {
        const e = data[i];
        s = `${s},${e === undefined ? "" : stringifyTJSON_replacer(e, replacer)}`;
    }
    s = `${s}${lastElement}]`;
    return s;
};
const stringifyTJSONArray__ = (data, indent, prevIndent) => {
    if (data.length === 0)
        return "[]";
    const noIndent = data.length <= common_ts_1.MAX_NO_INDENT_LENGTH &&
        data.findIndex((e) => typeof e === "object") < 0;
    const ind = prevIndent + indent;
    const nlInd = noIndent ? " " : "\n" + ind;
    const e0 = data[0];
    let s = `[${nlInd}${e0 === undefined ? "" : stringifyTJSON__(e0, indent, ind)}`;
    const lastElement = data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
    for (let i = 1; i < data.length; i++) {
        const e = data[i];
        s = `${s},${nlInd}${e === undefined ? "" : stringifyTJSON__(e, indent, ind)}`;
    }
    s = `${s}${lastElement}${noIndent ? " " : "\n" + prevIndent}]`;
    return s;
};
exports.stringifyTJSONArray__ = stringifyTJSONArray__;
const stringifyTJSONArray__replacer = (data, replacer, indent, prevIndent) => {
    if (data.length === 0)
        return "[]";
    const noIndent = data.length <= common_ts_1.MAX_NO_INDENT_LENGTH &&
        data.findIndex((e) => typeof e === "object") < 0;
    const ind = prevIndent + indent;
    const nlInd = noIndent ? " " : "\n" + ind;
    const e0 = data[0];
    let s = `[${nlInd}${e0 === undefined ? "" : stringifyTJSON__replacer(e0, replacer, indent, ind)}`;
    const lastElement = data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
    for (let i = 1; i < data.length; i++) {
        const e = data[i];
        s = `${s},${nlInd}${e === undefined ? "" : stringifyTJSON__replacer(e, replacer, indent, ind)}`;
    }
    s = `${s}${lastElement}${noIndent ? " " : "\n" + prevIndent}]`;
    return s;
};
exports.stringifyTJSONArray__replacer = stringifyTJSONArray__replacer;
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
const stringifyTJSONArray = (data, replacer, indent) => {
    switch ((Number(replacer != null) << 1) | Number(indent != null)) {
        case 0x00:
            return stringifyTJSONArray_(data);
        case 0x01:
            return (0, exports.stringifyTJSONArray__)(data, indent, "");
        case 0x10:
            return stringifyTJSONArray_replacer(data, replacer);
        case 0x11:
        default:
            return (0, exports.stringifyTJSONArray__replacer)(data, replacer, indent, "");
    }
};
exports.stringifyTJSONArray = stringifyTJSONArray;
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
const stringifyTJSONObject = (data, replacer, indent) => {
    switch ((Number(replacer != null) << 1) | Number(indent != null)) {
        case 0x00:
            return stringifyTJSONObject_(data);
        case 0x01:
            return stringifyTJSONObject__(data, indent, "");
        case 0x10:
            return stringifyTJSONObject_replacer(data, replacer);
        case 0x11:
        default:
            return stringifyTJSONObject__replacer(data, replacer, indent, "");
    }
};
exports.stringifyTJSONObject = stringifyTJSONObject;
const stringifyTJSONObject_ = (data) => {
    const keys = Object.keys(data);
    if (keys.length === 0)
        return "{}";
    const k0 = keys[0];
    const v0 = data[k0];
    let s = `{${(0, exports.stringifyTJSONKey)(k0)}:${stringifyTJSON_(v0)}`;
    for (let i = 1; i < keys.length; i++) {
        const k = keys[i];
        const v = data[k];
        if (v === undefined) {
            continue;
        }
        s = `${s},${(0, exports.stringifyTJSONKey)(k)}:${stringifyTJSON_(v)}`;
    }
    s = `${s}}`;
    return s;
};
const stringifyTJSONObject_replacer = (data, replacer) => {
    const keys = Object.keys(data);
    if (keys.length === 0)
        return "{}";
    const getValue = typeof replacer === "function"
        ? (key) => replacer(key, data[key])
        : Array.isArray(replacer)
            ? (key) => (replacer.includes(key) ? data[key] : types_ts_1.Skip)
            : (key) => data[key];
    let s = "{";
    let sep = "";
    for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const v = getValue(k);
        if (v === undefined || v === types_ts_1.Skip) {
            continue;
        }
        s = `${s}${sep}${(0, exports.stringifyTJSONKey)(k)}:${stringifyTJSON_(v)}`;
        if (sep.length === 0) {
            sep = ",";
        }
    }
    s = `${s}}`;
    return s;
};
const stringifyTJSONObject__ = (data, indent, prevIndent) => {
    const keys = Object.keys(data);
    if (keys.length === 0)
        return "{}";
    const noIndent = keys.length <= common_ts_1.MAX_NO_INDENT_KEY_LENGTH &&
        Object.values(data).findIndex((e) => typeof e === "object" || (typeof e === "string" && e.length >= 5)) < 0;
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
        s = `${s}${sep}${nlInd}${(0, exports.stringifyTJSONKey)(k)}: ${stringifyTJSON__(v, indent, ind)}`;
        if (sep.length === 0) {
            sep = ",";
        }
    }
    s = `${s}${noIndent ? " " : "\n" + prevIndent}}`;
    return s;
};
const stringifyTJSONObject__replacer = (data, replacer, indent, prevIndent) => {
    const keys = Object.keys(data);
    if (keys.length === 0)
        return "{}";
    const getValue = typeof replacer === "function"
        ? (key) => replacer(key, data[key])
        : Array.isArray(replacer)
            ? (key) => (replacer.includes(key) ? data[key] : types_ts_1.Skip)
            : (key) => data[key];
    const noIndent = keys.length <= common_ts_1.MAX_NO_INDENT_KEY_LENGTH &&
        Object.values(data).findIndex((e) => typeof e === "object" || (typeof e === "string" && e.length >= 5)) < 0;
    const ind = prevIndent + indent;
    const nlInd = noIndent ? " " : "\n" + ind;
    let s = "{";
    let sep = "";
    for (let i = 1; i < keys.length; i++) {
        const k = keys[i];
        const v = getValue(k);
        if (v === undefined || v === types_ts_1.Skip) {
            continue;
        }
        s = `${s}${sep}${nlInd}${(0, exports.stringifyTJSONKey)(k)}: ${stringifyTJSON__(v, indent, ind)}`;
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
const stringifyTJSONText = (data) => {
    if (!data)
        return '""';
    return `"${(0, common_ts_1.escapeDoubleQuotes)(data)}"`;
};
exports.stringifyTJSONText = stringifyTJSONText;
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
const stringifyTJSONNumber = (data) => {
    if (Number.isFinite(data)) {
        if (data === 0) {
            return Object.is(data, -0) ? "-0" : "0";
        }
        else {
            return data.toString();
        }
    }
    else {
        return "null";
    }
};
exports.stringifyTJSONNumber = stringifyTJSONNumber;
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
const stringifyTJSONBoolean = (data) => {
    return data ? "true" : "false";
};
exports.stringifyTJSONBoolean = stringifyTJSONBoolean;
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
const stringifyTJSON = (data, replacer, indent) => {
    if (data === undefined) {
        return "";
    }
    else if (data === null) {
        return "null";
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? (0, exports.stringifyTJSONArray)(data, replacer, typeof indent === "number" ? " ".repeat(indent) : indent)
                : typeof data.toJSON === "function"
                    ? (0, exports.stringifyTJSON)(data.toJSON(), replacer, indent)
                    : (0, exports.stringifyTJSONObject)(data, replacer, typeof indent === "number" ? " ".repeat(indent) : indent);
        case "string":
            return (0, exports.stringifyTJSONText)(data);
        case "number":
            return (0, exports.stringifyTJSONNumber)(data);
        case "boolean":
            return (0, exports.stringifyTJSONBoolean)(data);
        default:
            return (0, exports.stringifyTJSONText)(String(data));
    }
};
exports.stringifyTJSON = stringifyTJSON;
const stringifyTJSON_ = (data) => {
    if (data === undefined) {
        return "";
    }
    else if (data === null) {
        return "null";
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? stringifyTJSONArray_(data)
                : typeof data.toJSON === "function"
                    ? (0, exports.stringifyTJSON)(data.toJSON())
                    : stringifyTJSONObject_(data);
        case "string":
            return (0, exports.stringifyTJSONText)(data);
        case "number":
            return (0, exports.stringifyTJSONNumber)(data);
        case "boolean":
            return (0, exports.stringifyTJSONBoolean)(data);
        default:
            return (0, exports.stringifyTJSONText)(String(data));
    }
};
const stringifyTJSON_replacer = (data, replacer) => {
    if (data === undefined) {
        return "";
    }
    else if (data === null) {
        return "null";
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? stringifyTJSONArray_replacer(data, replacer)
                : typeof data.toJSON === "function"
                    ? stringifyTJSON_replacer(data.toJSON(), replacer)
                    : stringifyTJSONObject_replacer(data, replacer);
        case "string":
            return (0, exports.stringifyTJSONText)(data);
        case "number":
            return (0, exports.stringifyTJSONNumber)(data);
        case "boolean":
            return (0, exports.stringifyTJSONBoolean)(data);
        default:
            return (0, exports.stringifyTJSONText)(String(data));
    }
};
const stringifyTJSON__ = (data, indent, prevIndent) => {
    if (data === undefined) {
        return "";
    }
    else if (data === null) {
        return "null";
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? (0, exports.stringifyTJSONArray__)(data, indent, prevIndent)
                : typeof data.toJSON === "function"
                    ? stringifyTJSON__(data.toJSON(), indent, prevIndent)
                    : stringifyTJSONObject__(data, indent, prevIndent);
        case "string":
            return (0, exports.stringifyTJSONText)(data);
        case "number":
            return (0, exports.stringifyTJSONNumber)(data);
        case "boolean":
            return (0, exports.stringifyTJSONBoolean)(data);
        default:
            return (0, exports.stringifyTJSONText)(String(data));
    }
};
const stringifyTJSON__replacer = (data, replacer, indent, prevIndent) => {
    if (data === undefined) {
        return "";
    }
    else if (data === null) {
        return "null";
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? (0, exports.stringifyTJSONArray__replacer)(data, replacer, indent, prevIndent)
                : typeof data.toJSON === "function"
                    ? stringifyTJSON__replacer(data.toJSON(), replacer, indent, prevIndent)
                    : stringifyTJSONObject__replacer(data, replacer, indent, prevIndent);
        case "string":
            return (0, exports.stringifyTJSONText)(data);
        case "number":
            return (0, exports.stringifyTJSONNumber)(data);
        case "boolean":
            return (0, exports.stringifyTJSONBoolean)(data);
        default:
            return (0, exports.stringifyTJSONText)(String(data));
    }
};
/**
 * Namespace containing all TJSON parsing and serialization functions.
 */
exports.TJSON = {
    Skip: types_ts_1.Skip,
    parse: exports.parseTJSON,
    validate: exports.validateTJSON,
    stringify: exports.stringifyTJSON,
    stringifyKey: exports.stringifyTJSONKey,
    stringifyObject: exports.stringifyTJSONObject,
    stringifyArray: exports.stringifyTJSONArray,
    stringifyText: exports.stringifyTJSONText,
    stringifyNumber: exports.stringifyTJSONNumber,
    stringifyBoolean: exports.stringifyTJSONBoolean,
};
/**
 * TJSON Parse Error
 */
class TJSONParseError extends Error {
    constructor(source, message, withLineAndOffset, start, end) {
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
exports.TJSONParseError = TJSONParseError;
/**
 * TJSON Validate Error
 */
class TJSONValidateError extends Error {
    constructor(message, data, key) {
        super(message);
        this.data = data;
        this.key = key;
    }
}
exports.TJSONValidateError = TJSONValidateError;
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
//# sourceMappingURL=typed-json.js.map