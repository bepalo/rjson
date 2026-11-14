"use strict";
// src/typed.ts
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
exports.TRJSONValidateError = exports.TRJSONParseError = exports.TRJSON = exports.stringifyTRJSON = exports.stringifyTRJSONBoolean = exports.stringifyTRJSONNumber = exports.stringifyTRJSONText = exports.stringifyTRJSONMappedArray = exports.stringifyTRJSONObject = exports.stringifyTRJSONArray = exports.stringifyTRJSONArray__replacer = exports.stringifyTRJSONArray__ = exports.stringifyTRJSONKey = exports.validateTRJSON = exports.parseTRJSONSearch = exports.parseTRJSON = void 0;
/**
 * @bepalo/rjson/typed
 * A compact, URL-friendly serialization format that is smaller than JSON while remaining human-readable and fast to parse.
 *
 * @author Natnael Eshetu
 *
 */
const types_ts_1 = require("./types.js");
const common_ts_1 = require("./common.js");
__exportStar(require("./types.js"), exports);
const defaultKeySchema = Object.freeze({
    text: {
        noEmpty: false,
        noText: false,
        noDots: false,
    },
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
        throw new TRJSONParseError(source, message, !schema.errors?.type, state.i, state.i + 1);
    }
    else {
        throw new TRJSONParseError(source, schema.errors?.type ?? `Expected none-null type: ${schema.type}`, !schema.errors?.type, state.i, state.i + 1);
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
            throw new TRJSONParseError(source, message, !schema.errors?.type, state.i, state.i + 1);
        }
        case "<not>": {
            const schemaTypes = schema.types;
            const not = Array.isArray(schemaTypes) ? schemaTypes : [schemaTypes];
            for (const notSchemaType of not) {
                if (notSchemaType === type) {
                    throw new TRJSONParseError(source, schema.errors?.type ?? `Unexpected type: ${notSchemaType}`, !schema.errors?.type, state.i, state.i + 1);
                }
            }
            return types_ts_1.ANY_SCHEMA;
        }
        default:
            throw new TRJSONParseError(source, schema.errors?.type ?? `Expected type: ${schema.type}`, !schema.errors?.type, state.i, state.i + 1);
    }
};
const getAllSchema = (schema, type, source, state) => {
    if (schema == null) {
        return [types_ts_1.ANY_SCHEMA];
    }
    switch (schema.type) {
        case type:
            return [schema];
        case "any":
            return [schema];
        case "<any>": {
            const schemaTypes = schema.types;
            const schemas = [];
            for (const oneSchema of schemaTypes) {
                if (oneSchema.type === type) {
                    schemas.push(oneSchema);
                }
            }
            if (schemas.length === 0) {
                return schemas;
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
            throw new TRJSONParseError(source, message, !schema.errors?.type, state.i, state.i + 1);
        }
        case "<not>": {
            const schemaTypes = schema.types;
            const not = Array.isArray(schemaTypes) ? schemaTypes : [schemaTypes];
            for (const notSchemaType of not) {
                if (notSchemaType === type) {
                    throw new TRJSONParseError(source, schema.errors?.type ?? `Unexpected type: ${notSchemaType}`, !schema.errors?.type, state.i, state.i + 1);
                }
            }
            return [types_ts_1.ANY_SCHEMA];
        }
        default:
            throw new TRJSONParseError(source, schema.errors?.type ?? `Expected type: ${schema.type}`, !schema.errors?.type, state.i, state.i + 1);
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
            throw new TRJSONParseError(source, message, !schema.errors?.type, state.i, state.i + 1);
        }
        case "<not>": {
            const schemaTypes = schema.types;
            const not = Array.isArray(schemaTypes) ? schemaTypes : [schemaTypes];
            for (const notSchemaType of not) {
                if (notSchemaType === type1 || notSchemaType === type2) {
                    throw new TRJSONParseError(source, schema.errors?.type ?? `Unexpected type: ${notSchemaType}`, !schema.errors?.type, state.i, state.i + 1);
                }
            }
            return types_ts_1.ANY_SCHEMA;
        }
        default:
            throw new TRJSONParseError(source, schema.errors?.type ?? `Expected type: ${schema.type}`, !schema.errors?.type, state.i, state.i + 1);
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
            case common_ts_1.CCNewLine:
            case common_ts_1.CCCarrRet:
            case common_ts_1.CCSpace:
            case common_ts_1.CCTab:
                continue away;
            case common_ts_1.CCFSlash: {
                if (source.charCodeAt(i + 1) === common_ts_1.CCFSlash) {
                    for (i = i + 2; i < state.end; i++) {
                        const nextCharCode = source.charCodeAt(i);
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
const parseTRJSONKey = (keys, isObject, source, state, separatorCharCode, endCharCode) => {
    const schema = (state.schema ?? types_ts_1.ANY_SCHEMA);
    const { index: indexSchema, text: textSchema } = schema.key ?? defaultKeySchema;
    // check first char if it is a digit
    const i = state.i;
    const charCode = source.charCodeAt(i);
    const indexedKeys = indexSchema && (0, common_ts_1.isDigit)(charCode) ? keys : undefined;
    let key;
    if (textSchema === null && !indexedKeys) {
        throw new TRJSONParseError(source, indexSchema?.errors?.syntax ?? "Invalid index key start token", !indexSchema?.errors?.syntax, i, i + 1);
    }
    else if (!indexedKeys) {
        key = parseTextKey(textSchema, source, state, separatorCharCode, endCharCode);
    }
    else {
        if (indexSchema && !keys) {
            throw new TRJSONParseError(source, isObject
                ? "keys nor properties provided for index key in object schema"
                : "keys not provided for index key in mapped schema", true, i, i + 1);
        }
        else if (textSchema === null && !indexedKeys) {
            throw new TRJSONParseError(source, "Expected index key only", true, i, i + 1);
        }
        key = parseTRJSONIndexKey(indexedKeys, source, state, separatorCharCode, endCharCode);
    }
    return key;
};
/**
 * Parse Text Key
 */
const parseTextKey = (textSchema, source, state, separatorCharCode, endCharCode) => {
    const { errors, noEmpty, noText, noDots } = (textSchema ??
        types_ts_1.ANY_SCHEMA);
    // first char
    let i = state.i;
    let s = i;
    let key = "";
    let parsed = false;
    const _ccDot = noDots ? 0 : common_ts_1.CCDot;
    const _ccNoDot = noDots ? common_ts_1.CCDot : 0;
    {
        const charCode = source.charCodeAt(i);
        switch (charCode) {
            case separatorCharCode:
            case endCharCode:
                if (noEmpty) {
                    throw new TRJSONParseError(source, errors?.syntax ?? "Empty key forbidden", !errors?.syntax, i, i + 1);
                }
                parsed = true;
                break;
            case common_ts_1.CCSTRSSingle:
            case common_ts_1.CCSTRSDouble:
            case common_ts_1.CCSTRSTick: {
                parsed = true;
                const delim = charCode;
                s = ++i;
                if (source.charCodeAt(i) === delim) {
                    if (noEmpty) {
                        throw new TRJSONParseError(source, errors?.syntax ?? "Empty key forbidden", !errors?.syntax, i, i + 1);
                    }
                    state.i = ++i;
                    break;
                }
                else {
                    let j = s;
                    const maxLengthI = textSchema?.maxLength == null
                        ? Number.MAX_SAFE_INTEGER
                        : s + textSchema.maxLength;
                    if (noText && !(0, common_ts_1.isIdentifier0)(source.charCodeAt(i))) {
                        throw new TRJSONParseError(source, errors?.syntax ?? "Invalid key start token", !errors?.syntax, i, i + 1);
                    }
                    away: for (; i < state.end; i++) {
                        if (i > maxLengthI && textSchema?.maxLength != null) {
                            const length = i - s;
                            throw new TRJSONParseError(source, errors?.maxLength ??
                                `Expected key with maximum length of ${textSchema.maxLength}, got ${length}`, !errors?.maxLength, s, s + length);
                        }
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
                                throw new TRJSONParseError(source, errors?.syntax ?? "Dots in key forbidden", !errors?.syntax, i, i + 1);
                            case delim:
                                key += source.substring(j, i);
                                break away;
                            default:
                                if (noText && !(0, common_ts_1.isIdentifier1)(charCode)) {
                                    throw new TRJSONParseError(source, textSchema?.errors?.syntax ?? "Text key forbidden", !textSchema?.errors?.syntax, i, i + 1);
                                }
                        }
                    }
                }
                if (source.charCodeAt(i) !== delim) {
                    throw new TRJSONParseError(source, errors?.syntax ?? "Invalid key end string delimiter token", !errors?.syntax, i, i + 1);
                }
                state.i = ++i;
            }
        }
    }
    if (!parsed) {
        if (!(0, common_ts_1.isIdentifier0)(source.charCodeAt(i))) {
            throw new TRJSONParseError(source, errors?.syntax ?? "Invalid key start token", !errors?.syntax, i, i + 1);
        }
        // rest
        s = i;
        const maxLengthI = textSchema?.maxLength == null
            ? Number.MAX_SAFE_INTEGER
            : s + textSchema.maxLength;
        away: for (i++; i < state.end; i++) {
            if (i > maxLengthI && textSchema?.maxLength != null) {
                const length = i - s;
                throw new TRJSONParseError(source, errors?.maxLength ??
                    `Expected key with maximum length of ${textSchema.maxLength}, got ${length}`, !errors?.maxLength, s, s + length);
            }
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
                    throw new TRJSONParseError(source, errors?.syntax ?? "Dots in key forbidden", !errors?.syntax, i, i + 1);
                default:
                    if (!(0, common_ts_1.isIdentifier1)(charCode)) {
                        throw new TRJSONParseError(source, errors?.syntax ?? "Invalid key token", !errors?.syntax, i, i + 1);
                    }
            }
        }
        state.i = i;
        key = source.substring(s, i);
    }
    if (textSchema) {
        const { errors, minLength, pattern } = textSchema;
        if (minLength != null && key.length < minLength) {
            throw new TRJSONParseError(source, errors?.minLength ??
                `Expected key with minimum length of ${minLength}, got ${key.length}`, !errors?.minLength, s, s + key.length);
        }
        if (pattern && !getKeyPatternRegex(textSchema).test(key)) {
            throw new TRJSONParseError(source, errors?.pattern ??
                `Expected key with pattern /${pattern}/ for key: ${key}`, !errors?.pattern, s, s + key.length);
        }
    }
    return key;
};
/**
 * Parse Index Key
 */
const parseTRJSONIndexKey = (keys, source, state, separatorCharCode, endCharCode) => {
    const indexSchema = state.keySchema?.index;
    skipWhiteSpaceAndComments(source, state);
    let i = state.i;
    let s = i;
    away: for (; i < state.end; i++) {
        const charCode = source.charCodeAt(i);
        switch (charCode) {
            case common_ts_1.CCSpace:
            case common_ts_1.CCNewLine:
            case common_ts_1.CCCarrRet:
            case common_ts_1.CCTab:
            case common_ts_1.CCFSlash:
                state.i = i;
                skipWhiteSpaceAndComments(source, state);
                i = state.i;
                break away;
            case separatorCharCode:
            case endCharCode:
                break away;
            default:
                if (charCode >= common_ts_1.CC0 && charCode <= common_ts_1.CC9) {
                    continue away;
                }
        }
        throw new TRJSONParseError(source, indexSchema?.errors?.syntax ?? "Invalid index value token", !indexSchema?.errors?.syntax, i, i + 1);
    }
    state.i = i;
    const index = Number.parseInt(source.substring(s, i));
    if (index < 0) {
        throw new TRJSONParseError(source, indexSchema?.errors?.range ?? `Expected index that is at least 0`, !indexSchema?.errors?.range, s, i);
    }
    else if (index > keys.length) {
        throw new TRJSONParseError(source, indexSchema?.errors?.range ??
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
 * Parse Constant
 */
const parseTRJSONConstant = (source, state, endCharCode) => {
    const schema = getSchema(state.schema, "constant", source, state);
    const anyType = schema.type === "any";
    skipWhiteSpaceAndComments(source, state);
    let i = state.i;
    let charCode = source.charCodeAt(i);
    if (charCode === endCharCode || i > state.end) {
        throw new TRJSONParseError(source, schema.errors?.syntax ?? "Empty constant", !schema.errors?.syntax, i, i + 1);
    }
    const s = i;
    // let j = s;
    // let result = "";
    const maxLengthI = schema?.maxLength == null ? Number.MAX_SAFE_INTEGER : s + schema.maxLength;
    away: for (; i < state.end; i++) {
        if (i > maxLengthI && schema?.maxLength != null) {
            const length = i - s;
            throw new TRJSONParseError(source, schema.errors?.maxLength ??
                `Expected constant with maximum length of ${schema.maxLength}, got ${length}`, !schema.errors?.maxLength, s, s + length);
        }
        charCode = source.charCodeAt(i);
        switch (charCode) {
            case endCharCode:
                break away;
            case common_ts_1.CCSpace:
            case common_ts_1.CCNewLine:
            case common_ts_1.CCCarrRet:
            case common_ts_1.CCTab:
                throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid constant token: whitespace", !schema.errors?.syntax, i, i + 1);
            case common_ts_1.CCKeyValueSeparator:
            case common_ts_1.CCSearchEntrySeparator:
            case common_ts_1.CCSearchKeyValueSeparator:
            case common_ts_1.CCValueSeparator:
                throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid constant token: separator", !schema.errors?.syntax, i, i + 1);
            case common_ts_1.CCObjectStart:
            case common_ts_1.CCObjectEnd:
            case common_ts_1.CCArrayStart0:
            case common_ts_1.CCArrayStart1:
            case common_ts_1.CCArrayEnd0:
            case common_ts_1.CCArrayEnd1:
            case common_ts_1.CCMappedStart0:
            case common_ts_1.CCMappedStart1:
            case common_ts_1.CCMappedEnd0:
            case common_ts_1.CCMappedEnd1:
            case common_ts_1.CCSTRSDouble:
            case common_ts_1.CCSTRSSingle:
            case common_ts_1.CCSTRSTick:
            case common_ts_1.CCEscape:
                throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid constant token: reserved symbol", !schema.errors?.syntax, i, i + 1);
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
        throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid constant end token", !schema.errors?.syntax, i, i + 1);
    }
    const result = source.slice(s, i);
    state.i = i;
    if (!anyType) {
        if (schema.minLength != null && result.length < schema.minLength) {
            throw new TRJSONParseError(source, schema.errors?.minLength ??
                `Expected constant with minimum length of ${schema.minLength}, got ${result.length}`, !schema.errors?.minLength, s, s + result.length);
        }
        if (schema.pattern && !getStringPatternRegex(schema).test(result)) {
            throw new TRJSONParseError(source, schema.errors?.pattern ??
                `Expected constant with pattern /${schema.pattern}/`, !schema.errors?.pattern, s, s + result.length);
        }
        if (schema.enum && !schema.enum.includes(result)) {
            throw new TRJSONParseError(source, schema.errors?.enum ??
                `Expected constant enum: ${schema.enum.join(", ")}`, !schema.errors?.enum, s, s + result.length);
        }
    }
    return result;
};
/**
 * Parse Text
 */
const parseTRJSONText = (source, state) => {
    const schema = getSchema(state.schema, "string", source, state);
    const anyType = schema.type === "any";
    skipWhiteSpaceAndComments(source, state);
    let i = state.i;
    let charCode = source.charCodeAt(i);
    switch (charCode) {
        case common_ts_1.CCSTRSSingle:
        case common_ts_1.CCSTRSDouble:
        case common_ts_1.CCSTRSTick:
            break;
        default:
            throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid string start delimiter token", !schema.errors?.syntax, i, i + 1);
    }
    const textDelimiter = charCode;
    const s = ++i;
    let j = s;
    let result = "";
    const maxLengthI = schema?.maxLength == null ? Number.MAX_SAFE_INTEGER : s + schema.maxLength;
    away: for (; i < state.end; i++) {
        if (i > maxLengthI && schema?.maxLength != null) {
            const length = i - s;
            throw new TRJSONParseError(source, schema.errors?.maxLength ??
                `Expected string with maximum length of ${schema.maxLength}, got ${length}`, !schema.errors?.maxLength, s, s + length);
        }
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
                i++;
                break away;
            }
        }
    }
    if (charCode !== textDelimiter) {
        throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid string end delimiter token", !schema.errors?.syntax, i, i + 1);
    }
    state.i = i;
    if (!anyType) {
        if (schema.minLength != null && result.length < schema.minLength) {
            throw new TRJSONParseError(source, schema.errors?.minLength ??
                `Expected string with minimum length of ${schema.minLength}, got ${result.length}`, !schema.errors?.minLength, s, s + result.length);
        }
        if (schema.pattern && !getStringPatternRegex(schema).test(result)) {
            throw new TRJSONParseError(source, schema.errors?.pattern ??
                `Expected string with pattern /${schema.pattern}/`, !schema.errors?.pattern, s, s + result.length);
        }
        if (schema.format) {
            const pattern = common_ts_1.stringPatterns[schema.format];
            if (!pattern) {
                throw new Error(`Invalid string format in schema: ${schema.format}`);
            }
            if (!pattern.test(result)) {
                throw new TRJSONParseError(source, schema.errors?.format ??
                    `Expected string of format: ${schema.format}`, !schema.errors?.format, s, s + result.length);
            }
        }
        if (schema.enum && !schema.enum.includes(result)) {
            throw new TRJSONParseError(source, schema.errors?.enum ??
                `Expected string enum: ${schema.enum.join(", ")}`, !schema.errors?.enum, s, s + result.length);
        }
    }
    return result;
};
/**
 * Parse Number
 */
const parseTRJSONNumber = (source, state, endCharCode) => {
    const schema = getEitherSchema(state.schema, "number", "integer", source, state);
    const anyType = schema.type === "any";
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
            case common_ts_1.CCInf: {
                const numberSetting = typeof schema.infinite === "number";
                const negInfinite = numberSetting
                    ? schema.infinite < 0
                    : schema.infinite;
                if (schema.type !== "any" && !negInfinite) {
                    throw new TRJSONParseError(source, schema.errors?.infinite ??
                        (numberSetting
                            ? `Expected valid number that is not negative infinity`
                            : `Expected valid number that is not infinite`), !schema.errors?.infinite, i, i + 1);
                }
                i++;
                state.i = i;
                return sign < 0 ? -Infinity : Infinity;
            }
            case common_ts_1.CCDecimalPoint:
                if (decimalPointsCount > 0) {
                    throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid decimal token", !schema.errors?.syntax, i, i + 1);
                }
                decimalPointsCount++;
                isFloating = true;
                continue away;
            case common_ts_1.CCE:
            case common_ts_1.CCe:
                if (eCount > 0) {
                    throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid 'e' token", !schema.errors?.syntax, i, i + 1);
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
                    throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid sign token", !schema.errors?.syntax, i, i + 1);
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
        throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid numeric value token", !schema.errors?.syntax, i, i + 1);
    }
    // check for incomplete values like 1e+
    if (eCount > 0 && digitsAfterE === 0) {
        throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid end of exponential numeric value", !schema.errors?.syntax, i, i + 1);
    }
    state.i = i;
    const isIntegerType = schema.type === "<any>"
        ? schema.type === "integer" && !hasSchema(schema, "number")
        : schema.type === "integer";
    if (isIntegerType && (eCount > 0 || decimalPointsCount > 0)) {
        throw new TRJSONParseError(source, schema.errors?.type ?? `Expected integer`, !schema.errors?.type, s, i);
    }
    const number = isFloating
        ? Number.parseFloat(source.substring(s, i))
        : Number.parseInt(source.substring(s, i));
    if (!anyType) {
        if (schema.minimum != null && number < schema.minimum) {
            throw new TRJSONParseError(source, schema.errors?.minimum ??
                `Expected ${schema.type} that is at least ${schema.minimum}`, !schema.errors?.minimum, s, i);
        }
        if (schema.maximum != null && number > schema.maximum) {
            throw new TRJSONParseError(source, schema.errors?.maximum ??
                `Expected ${schema.type} that is at most ${schema.maximum}`, !schema.errors?.maximum, s, i);
        }
        if (schema.exclusiveMinimum != null && number <= schema.exclusiveMinimum) {
            throw new TRJSONParseError(source, schema.errors?.exclusiveMinimum ??
                `Expected ${schema.type} greater than ${schema.exclusiveMinimum}`, !schema.errors?.exclusiveMinimum, s, i);
        }
        if (schema.exclusiveMaximum != null && number >= schema.exclusiveMaximum) {
            throw new TRJSONParseError(source, schema.errors?.exclusiveMaximum ??
                `Expected ${schema.type} less than ${schema.exclusiveMaximum}`, !schema.errors?.exclusiveMaximum, s, i);
        }
        if (schema.multipleOf != null && number % schema.multipleOf !== 0) {
            throw new TRJSONParseError(source, schema.errors?.multipleOf ??
                `Expected ${schema.type} that is multiple of ${schema.multipleOf}`, !schema.errors?.multipleOf, s, i);
        }
    }
    return number;
};
/**
 * Parse Integer
 */
const parseTRJSONInteger = (source, state, endCharCode) => {
    const schema = getSchema(state.schema, "integer", source, state);
    const anyType = schema.type === "any";
    skipWhiteSpaceAndComments(source, state);
    let i = state.i;
    let s = i;
    away: for (; i < state.end; i++) {
        const charCode = source.charCodeAt(i);
        switch (charCode) {
            case common_ts_1.CCMinus:
            case common_ts_1.CCPlus:
                if (i > s) {
                    throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid sign token", !schema.errors?.syntax, i, i + 1);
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
                    continue away;
                }
        }
        throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid integer value token", !schema.errors?.syntax, i, i + 1);
    }
    state.i = i;
    const number = Number.parseInt(source.substring(s, i));
    if (!anyType) {
        if (schema.minimum != null && number < schema.minimum) {
            throw new TRJSONParseError(source, schema.errors?.minimum ??
                `Expected integer that is at least ${schema.minimum}`, !schema.errors?.minimum, s, i);
        }
        if (schema.maximum != null && number > schema.maximum) {
            throw new TRJSONParseError(source, schema.errors?.maximum ??
                `Expected integer that is at most ${schema.maximum}`, !schema.errors?.maximum, s, i);
        }
        if (schema.exclusiveMinimum != null && number <= schema.exclusiveMinimum) {
            throw new TRJSONParseError(source, schema.errors?.exclusiveMinimum ??
                `Expected integer greater than ${schema.exclusiveMinimum}`, !schema.errors?.exclusiveMinimum, s, i);
        }
        if (schema.exclusiveMaximum != null && number >= schema.exclusiveMaximum) {
            throw new TRJSONParseError(source, schema.errors?.exclusiveMaximum ??
                `Expected integer less than ${schema.exclusiveMaximum}`, !schema.errors?.exclusiveMaximum, s, i);
        }
        if (schema.multipleOf != null && number % schema.multipleOf !== 0) {
            throw new TRJSONParseError(source, schema.errors?.multipleOf ??
                `Expected integer that is multiple of ${schema.multipleOf}`, !schema.errors?.multipleOf, s, i);
        }
        if (schema.enum != null && !schema.enum.includes(number)) {
            throw new TRJSONParseError(source, schema.errors?.enum ??
                `Expected integer enum: ${schema.enum.join(", ")}`, !schema.errors?.enum, s, i);
        }
    }
    return number;
};
/**
 * Parse Value
 */
const parseTRJSONValue = (source, state, endCharCode) => {
    skipWhiteSpaceAndComments(source, state);
    const charCode = source.charCodeAt(state.i);
    switch (charCode) {
        case common_ts_1.CCValueSeparator:
        case common_ts_1.CCObjectEnd:
        case common_ts_1.CCArrayEnd0: {
            const schema = state.schema ?? types_ts_1.ANY_SCHEMA;
            if (!schema.nullable) {
                throw new TRJSONParseError(source, schema.errors?.null ??
                    schema.errors?.type ??
                    `Expected non-null: ${schema.type}`, !(schema.errors?.null ?? schema.errors?.type), state.i, state.i + 1);
            }
            return undefined;
        }
        case common_ts_1.CCNull: {
            const schema = state.schema ?? types_ts_1.ANY_SCHEMA;
            if (!schema.nullable) {
                throw new TRJSONParseError(source, schema.errors?.null ??
                    schema.errors?.type ??
                    `Expected non-null: ${schema.type}`, !(schema.errors?.null ?? schema.errors?.type), state.i, state.i + 1);
            }
            state.i++;
            return null;
        }
        case common_ts_1.CCUndefined: {
            const schema = state.schema ?? types_ts_1.ANY_SCHEMA;
            if (!schema.nullable) {
                throw new TRJSONParseError(source, schema.errors?.null ??
                    schema.errors?.type ??
                    `Expected non-null: ${schema.type}`, !(schema.errors?.null ?? schema.errors?.type), state.i, state.i + 1);
            }
            state.i++;
            return undefined;
        }
        case common_ts_1.CCTrue:
        case common_ts_1.CCFalse: {
            const schema = getSchema(state.schema, "boolean", source, state);
            const value = charCode === common_ts_1.CCTrue;
            if (schema.value !== undefined && value !== schema.value) {
                throw new TRJSONParseError(source, schema.errors?.value ?? `Expected ${schema.value} ${schema.type}`, !schema.errors?.value, state.i, state.i + 1);
            }
            state.i++;
            return value;
        }
        case common_ts_1.CCNaN: {
            const schema = getEitherSchema(state.schema, "number", "integer", source, state);
            if (schema.type !== "any" && !schema.nan) {
                throw new TRJSONParseError(source, schema.errors?.nan ?? `Expected valid number that is not NaN`, !schema.errors?.nan, state.i, state.i + 1);
            }
            state.i++;
            return NaN;
        }
        case common_ts_1.CCInf: {
            const schema = getEitherSchema(state.schema, "number", "integer", source, state);
            const numberSetting = typeof schema.infinite === "number";
            const infinite = numberSetting
                ? schema.infinite > 0
                : schema.infinite;
            if (schema.type !== "any" && !infinite) {
                throw new TRJSONParseError(source, schema.errors?.infinite ??
                    (numberSetting
                        ? `Expected valid number that is not positive infinity`
                        : `Expected valid number that is not infinite`), !schema.errors?.infinite, state.i, state.i + 1);
            }
            state.i++;
            return Infinity;
        }
        case common_ts_1.CCMinus:
        case common_ts_1.CCPlus: {
            if (state.schema?.type === "integer") {
                return parseTRJSONInteger(source, state, endCharCode);
            }
            return parseTRJSONNumber(source, state, endCharCode);
        }
        default: {
            if ((0, common_ts_1.isDigit)(charCode)) {
                if (state.schema?.type === "integer") {
                    return parseTRJSONInteger(source, state, endCharCode);
                }
                return parseTRJSONNumber(source, state, endCharCode);
            }
            else if (charCode === endCharCode || state.i >= state.end) {
                return undefined;
            }
            throw new TRJSONParseError(source, state.schema?.errors?.syntax ?? "Invalid token", !state.schema?.errors?.syntax, state.i, state.i + 1);
        }
    }
};
/**
 * Parse Array
 */
const parseTRJSONArray = (source, state) => {
    const schema = getSchema(state.schema, "array", source, state);
    state.schema = schema;
    skipWhiteSpaceAndComments(source, state);
    let i = state.i;
    let charCode = source.charCodeAt(i);
    if (charCode !== common_ts_1.CCArrayStart0) {
        throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid array start token", !schema.errors?.syntax, i, i + 1);
    }
    charCode = source.charCodeAt(++i);
    if (charCode !== common_ts_1.CCArrayStart1) {
        throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid array start token", !schema.errors?.syntax, i, i + 1);
    }
    const s = i - 1;
    const result = [];
    for (i++; i < state.end; i++) {
        state.i = i;
        skipWhiteSpaceAndComments(source, state);
        i = state.i;
        charCode = source.charCodeAt(i);
        if (charCode === common_ts_1.CCArrayEnd0)
            break;
        state.schema = schema.items;
        const value = parseTRJSONEntity(source, state, common_ts_1.CCArrayEnd0);
        i = state.i;
        state.schema = schema;
        result.push(value);
        if (schema.maxItems != null && result.length > schema.maxItems) {
            throw new TRJSONParseError(source, schema.errors?.maxItems ??
                `Expected an array of maximum ${schema.maxItems} items, had ${result.length} items`, !schema.errors?.maxItems, s, i + 2);
        }
        skipWhiteSpaceAndComments(source, state);
        i = state.i;
        charCode = source.charCodeAt(i);
        if (charCode === common_ts_1.CCArrayEnd0) {
            break;
        }
        if (charCode !== common_ts_1.CCValueSeparator) {
            throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid array value separator or end token", !schema.errors?.syntax, i, i + 1);
        }
    }
    if (charCode !== common_ts_1.CCArrayEnd0) {
        throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid array end token", !schema.errors?.syntax, i, i + 1);
    }
    charCode = source.charCodeAt(++i);
    if (charCode !== common_ts_1.CCArrayEnd1) {
        throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid array end token", !schema.errors?.syntax, i, i + 1);
    }
    state.i = ++i;
    if (schema.minItems != null && result.length < schema.minItems) {
        throw new TRJSONParseError(source, schema.errors?.minItems ??
            `Expected an array of minimum ${schema.minItems} items, had ${result.length} items`, !schema.errors?.minItems, s, i);
    }
    return result;
};
const additionalKeysCache = new Map();
const getAdditionalKeysRegex = (schema) => {
    let regex = additionalKeysCache.get(schema);
    if (!regex) {
        regex = new RegExp(schema.additionalKeys);
        additionalKeysCache.set(schema, regex);
    }
    return regex;
};
/**
 * Parse Mapped Array
 */
const parseTRJSONMappedArray = (source, state) => {
    const schema = getSchema(state.schema, "mapped", source, state);
    state.schema = schema;
    const anyType = schema.type === "any";
    skipWhiteSpaceAndComments(source, state);
    let i = state.i;
    let charCode = source.charCodeAt(i);
    if (charCode !== common_ts_1.CCMappedStart0) {
        throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid mapped array start token", !schema.errors?.syntax, i, i + 1);
    }
    const s = i;
    state.i = ++i;
    skipWhiteSpaceAndComments(source, state);
    i = state.i;
    charCode = source.charCodeAt(i);
    let escapeValue = false;
    if (charCode === common_ts_1.CCEscape) {
        escapeValue = true;
        state.i = ++i;
        skipWhiteSpaceAndComments(source, state);
    }
    state.schema = schema.value ?? types_ts_1.ANY_SCHEMA;
    const value = parseTRJSONEntity(source, state, escapeValue ? undefined : common_ts_1.CCMappedStart1);
    state.schema = schema;
    skipWhiteSpaceAndComments(source, state);
    i = state.i;
    charCode = source.charCodeAt(i);
    if (charCode !== common_ts_1.CCMappedStart1) {
        throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid mapped array start token", !schema.errors?.syntax, i, i + 1);
    }
    const additionalKeys = Boolean(schema.additionalKeys);
    const keyPattern = typeof schema.additionalKeys === "string"
        ? getAdditionalKeysRegex(schema)
        : undefined;
    const result = {};
    let keyCount = 0;
    for (i++; i < state.end; i++) {
        state.i = i;
        skipWhiteSpaceAndComments(source, state);
        i = state.i;
        charCode = source.charCodeAt(i);
        if (charCode === common_ts_1.CCMappedEnd0) {
            break;
        }
        const ks = i;
        const key = parseTRJSONKey(schema.keys, false, source, state, common_ts_1.CCValueSeparator, common_ts_1.CCMappedEnd0);
        skipWhiteSpaceAndComments(source, state);
        i = state.i;
        charCode = source.charCodeAt(i);
        if (!anyType) {
            keyCount++;
            const keyNotFound = schema.keys && !schema.keys.includes(key);
            if (!additionalKeys && keyNotFound) {
                throw new TRJSONParseError(source, schema.errors?.additionalKey ?? `Unexpected key: ${key}`, !schema.errors?.additionalKey, ks, i);
            }
            else if (keyNotFound && keyPattern && !keyPattern.test(key)) {
                throw new TRJSONParseError(source, schema.errors?.additionalKey ??
                    `Expected additional key with pattern /${schema.additionalKeys}/, for key: ${key}`, !schema.errors?.additionalKey, ks, i);
            }
            if (schema.maxKeys && keyCount > schema.maxKeys) {
                throw new TRJSONParseError(source, schema.errors?.maxKeys ??
                    `Expected at most ${schema.maxKeys} keys, got ${keyCount} keys`, !schema.errors?.maxKeys, ks, i);
            }
        }
        result[key] = value;
        if (charCode === common_ts_1.CCMappedEnd0) {
            break;
        }
        if (charCode !== common_ts_1.CCValueSeparator) {
            throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid mapped array value separator token", !schema.errors?.syntax, i, i + 1);
        }
    }
    state.i = i;
    skipWhiteSpaceAndComments(source, state);
    i = state.i;
    charCode = source.charCodeAt(i);
    if (charCode !== common_ts_1.CCMappedEnd0) {
        throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid mapped array end token", !schema.errors?.syntax, i, i + 1);
    }
    charCode = source.charCodeAt(++i);
    if (charCode !== common_ts_1.CCMappedEnd1) {
        throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid mapped array end token", !schema.errors?.syntax, i, i + 1);
    }
    state.i = ++i;
    if (!anyType) {
        if (schema.minKeys && keyCount < schema.minKeys) {
            throw new TRJSONParseError(source, schema.errors?.minKeys ??
                `Expected at least ${schema.minKeys} keys, got ${keyCount} keys`, !schema.errors?.minKeys, s, i);
        }
        const required = schema.required === true ? schema.keys : schema.required;
        if (required) {
            const defaultDefined = schema.value && "default" in schema.value;
            const default_ = defaultDefined
                ? schema.value.default
                : undefined;
            for (const key of required) {
                if (!(key in result)) {
                    if (defaultDefined) {
                        result[key] =
                            typeof default_ === "function" ? default_() : default_;
                    }
                    else {
                        throw new TRJSONParseError(source, schema.errors?.required ?? `Expected required key: ${key}`, !schema.errors?.required, s, i);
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
const parseTRJSONObject = (source, state) => {
    const schema = getSchema(state.schema, "object", source, state);
    state.schema = schema;
    skipWhiteSpaceAndComments(source, state);
    let i = state.i;
    let charCode = source.charCodeAt(i);
    if (charCode !== common_ts_1.CCObjectStart) {
        throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid object start token", !schema.errors?.syntax, i, i + 1);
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
    if (charCode === common_ts_1.CCObjectEnd) {
        state.i = ++i;
    }
    else {
        for (; i < state.end; i++) {
            state.i = i;
            skipWhiteSpaceAndComments(source, state);
            i = state.i;
            charCode = source.charCodeAt(i);
            if (charCode === common_ts_1.CCObjectEnd) {
                i++;
                break;
            }
            const ks = i;
            const key = parseTRJSONKey(schema.keys ?? propertyKeys, true, source, state, common_ts_1.CCKeyValueSeparator, common_ts_1.CCObjectEnd);
            skipWhiteSpaceAndComments(source, state);
            i = state.i;
            charCode = source.charCodeAt(i);
            if (charCode !== common_ts_1.CCKeyValueSeparator) {
                throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid object key-value separator token", !schema.errors?.syntax, i, i + 1);
            }
            state.i = ++i;
            propsCount++;
            const unexpectedProp = !additionalProperties &&
                (properties
                    ? !properties[key]
                    : schema.keys && !schema.keys.includes(key));
            if (unexpectedProp) {
                throw new TRJSONParseError(source, schema.errors?.additionalProperty ?? `Unexpected property: ${key}`, !schema.errors?.additionalProperty, ks, i);
            }
            if (schema.maxProperties && propsCount > schema.maxProperties) {
                throw new TRJSONParseError(source, schema.errors?.maxProperties ??
                    `Expected at most ${schema.maxProperties} properties, got ${propsCount} properties`, !schema.errors?.maxProperties, ks, i);
            }
            // charCode = source.charCodeAt(++i);
            skipWhiteSpaceAndComments(source, state);
            i = state.i;
            state.schema =
                (properties && properties[key]) ?? additionalPropertiesSchema;
            const value = parseTRJSONEntity(source, state, common_ts_1.CCObjectEnd);
            result[key] = value;
            state.schema = schema;
            skipWhiteSpaceAndComments(source, state);
            i = state.i;
            charCode = source.charCodeAt(i);
            if (charCode === common_ts_1.CCObjectEnd) {
                i++;
                break;
            }
            if (charCode !== common_ts_1.CCValueSeparator) {
                throw new TRJSONParseError(source, schema.errors?.syntax ??
                    "Invalid object entry separator or end token", !schema.errors?.syntax, i, i + 1);
            }
        }
        state.i = i;
    }
    // skipWhiteSpaceAndComments(source, state);
    if (schema.minProperties && propsCount < schema.minProperties) {
        throw new TRJSONParseError(source, schema.errors?.minProperties ??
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
                    throw new TRJSONParseError(source, schema.errors?.required ??
                        `Expected required property: ${property}`, !schema.errors?.required, s, i);
                }
            }
        }
    }
    return result;
};
/**
 * Parse URL-Search string
 */
const parseTRJSONSearch_ = (source, state) => {
    const schema = getSchema(state.schema, "object", source, state);
    // skipWhiteSpaceAndComments(source, state);
    let i = state.i;
    let charCode = source.charCodeAt(i);
    if (charCode !== common_ts_1.CCSearchStart) {
        throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid url-search start token", !schema.errors?.syntax, i, i + 1);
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
    for (; i < state.end; i++) {
        // state.i = i;
        // skipWhiteSpaceAndComments(source, state);
        // i = state.i;
        state.i = i;
        const ks = i;
        const key = parseTRJSONKey(schema.keys ?? propertyKeys, true, source, state, common_ts_1.CCSearchKeyValueSeparator, common_ts_1.CCSearchEntrySeparator);
        // skipWhiteSpaceAndComments(source, state);
        i = state.i;
        charCode = source.charCodeAt(i);
        const noValue = charCode === common_ts_1.CCSearchEntrySeparator || i >= state.end;
        if (charCode !== common_ts_1.CCSearchKeyValueSeparator && !noValue) {
            throw new TRJSONParseError(source, schema.errors?.syntax ?? "Invalid url-search key-value separator token", !schema.errors?.syntax, i, i + 1);
        }
        propsCount++;
        const unexpectedProp = !additionalProperties &&
            (properties
                ? !properties[key]
                : schema.keys && !schema.keys.includes(key));
        if (unexpectedProp) {
            throw new TRJSONParseError(source, schema.errors?.additionalProperty ??
                `Unexpected url-search property: ${key}`, !schema.errors?.additionalProperty, ks, i);
        }
        if (schema.maxProperties && propsCount > schema.maxProperties) {
            throw new TRJSONParseError(source, schema.errors?.maxProperties ??
                `Expected at most ${schema.maxProperties} url-search properties, got ${propsCount} properties`, !schema.errors?.maxProperties, ks, i);
        }
        if (noValue) {
            state.schema =
                (properties && properties[key]) ?? additionalPropertiesSchema;
            const value = parseTRJSONEntity(source, state, common_ts_1.CCSearchEntrySeparator);
            result[key] = value;
            state.schema = schema;
        }
        else {
            state.i = ++i;
            // skipWhiteSpaceAndComments(source, state);
            // i = state.i;
            state.schema =
                (properties && properties[key]) ?? additionalPropertiesSchema;
            const value = parseTRJSONEntity(source, state, common_ts_1.CCSearchEntrySeparator);
            result[key] = value;
            state.schema = schema;
            // skipWhiteSpaceAndComments(source, state);
            i = state.i;
            charCode = source.charCodeAt(i);
            if (i < state.end && charCode !== common_ts_1.CCSearchEntrySeparator) {
                throw new TRJSONParseError(source, schema.errors?.syntax ??
                    "Invalid url-search entry separator or end token", !schema.errors?.syntax, i, i + 1);
            }
        }
    }
    state.i = i;
    // skipWhiteSpaceAndComments(source, state);
    if (schema.minProperties && propsCount < schema.minProperties) {
        throw new TRJSONParseError(source, schema.errors?.minProperties ??
            `Expected at least ${schema.minProperties} url-search properties, got ${propsCount} properties`, !schema.errors?.minProperties, s, i);
    }
    const required = Array.isArray(schema.required)
        ? schema.required
        : schema.required === true
            ? propertyKeys
            : undefined;
    if (required) {
        for (const property of required) {
            if (!(property in result)) {
                const propSchema = (properties && properties[property]) ?? additionalPropertiesSchema;
                const defaultFn = propSchema.default;
                if (defaultFn !== undefined) {
                    result[property] =
                        typeof defaultFn === "function" ? defaultFn() : defaultFn;
                }
                else {
                    throw new TRJSONParseError(source, schema.errors?.required ??
                        `Expected required url-search property: ${property}`, !schema.errors?.required, s, i);
                }
            }
        }
    }
    return result;
};
/**
 * Parse Entity
 */
const parseTRJSONEntity = (source, state, endCharCode) => {
    const charCode = state.i >= state.end ? endCharCode : source.charCodeAt(state.i);
    switch (charCode) {
        case endCharCode: {
            const schema_ = state.schema;
            if (schema_ && "default" in schema_) {
                const default_ = schema_.default;
                return typeof default_ === "function" ? default_() : default_;
            }
            const schema = getNullSchema(state.schema, source, state);
            if (!schema.nullable) {
                throw new TRJSONParseError(source, schema.errors?.null ??
                    schema.errors?.type ??
                    `Expected non-null value`, !(schema.errors?.null ?? schema.errors?.type), state.i, state.i + 1);
            }
            return undefined;
        }
        case common_ts_1.CCArrayStart0:
            return parseTRJSONArray(source, state);
        case common_ts_1.CCObjectStart:
            return parseTRJSONObject(source, state);
        case common_ts_1.CCMappedStart0:
            return parseTRJSONMappedArray(source, state);
        case common_ts_1.CCSTRSSingle:
        case common_ts_1.CCSTRSDouble:
        case common_ts_1.CCSTRSTick:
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
const parseTRJSON = (source, rootSchema) => {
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
    const result = parseTRJSONEntity(source, state);
    skipWhiteSpaceAndComments(source, state);
    if (state.i < source.length) {
        const schema = (state.schema ?? types_ts_1.ANY_SCHEMA);
        throw new TRJSONParseError(source, schema.errors?.syntax ?? "Extra tokens at the end", !schema.errors?.syntax, state.i, state.i + 1);
    }
    return result;
};
exports.parseTRJSON = parseTRJSON;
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
const parseTRJSONSearch = (source, rootSchema) => {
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
    // skipWhiteSpaceAndComments(source, state);
    const result = parseTRJSONSearch_(source, state);
    // skipWhiteSpaceAndComments(source, state);
    if (state.i < source.length) {
        const schema = (state.schema ?? types_ts_1.ANY_SCHEMA);
        throw new TRJSONParseError(source, schema.errors?.syntax ?? "Extra tokens at the end", !schema.errors?.syntax, state.i, state.i + 1);
    }
    return result;
};
exports.parseTRJSONSearch = parseTRJSONSearch;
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
        throw new TRJSONValidateError(message, data);
    }
    else {
        throw new TRJSONValidateError(schema.errors?.type ?? `Expected none-null type: ${schema.type}`, data);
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
            throw new TRJSONValidateError(message, data);
        }
        case "<not>": {
            const schemaTypes = schema.types;
            const not = Array.isArray(schemaTypes) ? schemaTypes : [schemaTypes];
            for (const notSchemaType of not) {
                if (notSchemaType === type) {
                    throw new TRJSONValidateError(schema.errors?.type ?? `Unexpected type: ${notSchemaType}`, data);
                }
            }
            return types_ts_1.ANY_SCHEMA;
        }
        default:
            throw new TRJSONValidateError(schema.errors?.type ?? `Expected type: ${schema.type}`, data);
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
            throw new TRJSONValidateError(message, data);
        }
        case "<not>": {
            const schemaTypes = schema.types;
            const not = Array.isArray(schemaTypes) ? schemaTypes : [schemaTypes];
            for (const notSchemaType of not) {
                if (notSchemaType === type1 || notSchemaType === type2) {
                    throw new TRJSONValidateError(schema.errors?.type ?? `Unexpected type: ${notSchemaType}`, data);
                }
            }
            return types_ts_1.ANY_SCHEMA;
        }
        default:
            throw new TRJSONValidateError(schema.errors?.type ?? `Expected type: ${schema.type}`, data);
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
    const schema = getEitherSchema_(data, schema_, "object", "mapped");
    const anyType = schema.type === "any";
    if (anyType) {
        return;
    }
    const { text: textSchema } = (schema.key ?? types_ts_1.ANY_SCHEMA);
    if (schema.type === "object") {
        const additionalProperties = Boolean(schema.additionalProperties);
        const additionalPropertiesSchema = typeof schema.additionalProperties === "object"
            ? schema.additionalProperties
            : undefined;
        const properties = schema.properties;
        const propertyKeys = schema.properties && Object.keys(schema.properties);
        const props = Object.keys(data);
        const propsCount = props.length;
        if (schema.maxProperties && propsCount > schema.maxProperties) {
            throw new TRJSONValidateError(schema.errors?.maxProperties ??
                `Expected at most ${schema.maxProperties} properties, got ${propsCount} properties`, data);
        }
        if (schema.minProperties && propsCount < schema.minProperties) {
            throw new TRJSONValidateError(schema.errors?.minProperties ??
                `Expected at least ${schema.minProperties} properties, got ${propsCount} properties`, data);
        }
        for (const key of props) {
            // validate key
            if (textSchema) {
                const { errors, noEmpty, noText, noDots } = (textSchema ??
                    types_ts_1.ANY_SCHEMA);
                if (noEmpty && !key) {
                    throw new TRJSONValidateError(errors?.syntax ?? "Empty key forbidden", data, key);
                }
                if (noDots && key.includes(".")) {
                    throw new TRJSONValidateError(errors?.syntax ?? "Dots in key forbidden", data, key);
                }
                if (noText && key && !(0, common_ts_1.isValidIdentifier)(key)) {
                    throw new TRJSONValidateError(errors?.syntax ?? "Text key forbidden", data, key);
                }
                if (textSchema.minLength != null && key.length < textSchema.minLength) {
                    throw new TRJSONValidateError(errors?.minLength ??
                        `Expected key with minimum length of ${textSchema.minLength}, got ${key.length}`, data, key);
                }
                if (textSchema.maxLength != null && key.length > textSchema.maxLength) {
                    throw new TRJSONValidateError(errors?.maxLength ??
                        `Expected key with maximum length of ${textSchema.maxLength}, got ${key.length}`, data, key);
                }
                if (textSchema.pattern && !getKeyPatternRegex(textSchema).test(key)) {
                    throw new TRJSONValidateError(errors?.pattern ??
                        `Expected key with pattern /${textSchema.pattern}/ for property: ${key}`, data, key);
                }
            }
            // validate prop
            const propSchema = (properties && properties[key]) || additionalPropertiesSchema;
            const unexpectedProp = !additionalProperties &&
                (properties
                    ? !properties[key]
                    : schema.keys && !schema.keys.includes(key));
            if (unexpectedProp) {
                throw new TRJSONValidateError(schema.errors?.additionalProperty ?? `Unexpected property: ${key}`, data, key);
            }
            // validate value
            if (propSchema) {
                validateEntity(data[key], propSchema);
            }
        }
        const required = schema.required === true ? propertyKeys : schema.required;
        if (required) {
            for (const key of required) {
                const propSchema = (properties && properties[key]) ?? additionalPropertiesSchema;
                const defaultDefined = propSchema && "default" in propSchema;
                if (!(key in data)) {
                    if (defaultDefined) {
                        const default_ = propSchema.default;
                        data[key] = typeof default_ === "function" ? default_() : default_;
                    }
                    else {
                        throw new TRJSONValidateError(schema.errors?.additionalProperty ??
                            schema.errors?.required ??
                            `Expected required property: ${key}`, data, key);
                    }
                }
            }
        }
    }
    else {
        // mapped
        const valueSchema = schema.value;
        const props = Object.keys(data);
        const propsCount = props.length;
        if (schema.maxKeys && propsCount > schema.maxKeys) {
            throw new TRJSONValidateError(schema.errors?.maxKeys ??
                `Expected at most ${schema.maxKeys} keys, got ${propsCount} keys`, data);
        }
        if (schema.minKeys && propsCount < schema.minKeys) {
            throw new TRJSONValidateError(schema.errors?.minKeys ??
                `Expected at least ${schema.minKeys} keys, got ${propsCount} keys`, data);
        }
        const additionalKeys = Boolean(schema.additionalKeys);
        const keyPattern = typeof schema.additionalKeys === "string"
            ? getAdditionalKeysRegex(schema)
            : undefined;
        for (const key of props) {
            const keyNotFound = schema.keys && !schema.keys.includes(key);
            if (!additionalKeys && keyNotFound) {
                throw new TRJSONValidateError(schema.errors?.additionalKey ?? `Unexpected key: ${key}`, data, key);
            }
            else if (keyNotFound && keyPattern && !keyPattern.test(key)) {
                throw new TRJSONValidateError(schema.errors?.additionalKey ??
                    `Expected additional key with pattern /${schema.additionalKeys} for key: ${key}`, data, key);
            }
            // validate key
            if (textSchema) {
                const { errors, noEmpty, noText, noDots } = (textSchema ??
                    types_ts_1.ANY_SCHEMA);
                if (noEmpty && !key) {
                    throw new TRJSONValidateError(errors?.syntax ?? "Empty key forbidden", data, key);
                }
                if (noDots && key.includes(".")) {
                    throw new TRJSONValidateError(errors?.syntax ?? "Dots in key forbidden", data, key);
                }
                if (noText && key && !(0, common_ts_1.isValidIdentifier)(key)) {
                    throw new TRJSONValidateError(errors?.syntax ?? "Text key forbidden", data, key);
                }
                if (textSchema.minLength != null && key.length < textSchema.minLength) {
                    throw new TRJSONValidateError(errors?.minLength ??
                        `Expected key with minimum length of ${textSchema.minLength}, got ${key.length}`, data, key);
                }
                if (textSchema.maxLength != null && key.length > textSchema.maxLength) {
                    throw new TRJSONValidateError(errors?.maxLength ??
                        `Expected key with maximum length of ${textSchema.maxLength}, got ${key.length}`, data, key);
                }
                if (textSchema.pattern && !getKeyPatternRegex(textSchema).test(key)) {
                    throw new TRJSONValidateError(errors?.pattern ??
                        `Expected key with pattern /${textSchema.pattern}/ for key: ${key}`, data, key);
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
                ? schema.value.default
                : undefined;
            for (const key of required) {
                if (!(key in data)) {
                    if (defaultDefined) {
                        data[key] = typeof default_ === "function" ? default_() : default_;
                    }
                    else {
                        throw new TRJSONValidateError(schema.errors?.additionalKey ??
                            schema.errors?.required ??
                            `Expected required key: ${key}`, data, key);
                    }
                }
            }
        }
    }
};
const validateText = (data, schema_) => {
    const schema = getEitherSchema_(data, schema_, "string", "constant");
    const anyType = schema.type === "any";
    if (!anyType) {
        if (schema.minLength != null && data.length < schema.minLength) {
            throw new TRJSONValidateError(schema.errors?.minLength ??
                `Expected string with minimum length of ${schema.minLength}, got ${data.length}`, data);
        }
        if (schema.maxLength != null && data.length > schema.maxLength) {
            throw new TRJSONValidateError(schema.errors?.maxLength ??
                `Expected string with maximum length of ${schema.maxLength}, got ${data.length}`, data);
        }
        if (schema.pattern && !getStringPatternRegex(schema).test(data)) {
            throw new TRJSONValidateError(schema.errors?.pattern ??
                `Expected string with pattern /${schema.pattern}/`, data);
        }
        if (schema.format) {
            const pattern = common_ts_1.stringPatterns[schema.format];
            if (!pattern) {
                throw new Error(`Invalid string format in schema: ${schema.format}`);
            }
            if (!pattern.test(data)) {
                throw new TRJSONValidateError(schema.errors?.format ??
                    `Expected string of format: ${schema.format}`, data);
            }
        }
        if (schema.enum && !schema.enum.includes(data)) {
            throw new TRJSONValidateError(schema.errors?.enum ??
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
            throw new TRJSONValidateError(schema.errors?.type ?? `Expected type: integer`, data);
        }
        if (isNaN(data)) {
            if (!schema.nan) {
                throw new TRJSONValidateError(schema.errors?.nan ?? `Expected valid number that is not NaN`, data);
            }
        }
        else if (isFinite(data)) {
            if (schema.minimum != null && data < schema.minimum) {
                throw new TRJSONValidateError(schema.errors?.minimum ??
                    `Expected ${schema.type} that is at least ${schema.minimum}`, data);
            }
            if (schema.maximum != null && data > schema.maximum) {
                throw new TRJSONValidateError(schema.errors?.maximum ??
                    `Expected ${schema.type} that is at most ${schema.maximum}`, data);
            }
            if (schema.exclusiveMinimum != null && data <= schema.exclusiveMinimum) {
                throw new TRJSONValidateError(schema.errors?.exclusiveMinimum ??
                    `Expected ${schema.type} greater than ${schema.exclusiveMinimum}`, data);
            }
            if (schema.exclusiveMaximum != null && data >= schema.exclusiveMaximum) {
                throw new TRJSONValidateError(schema.errors?.exclusiveMaximum ??
                    `Expected ${schema.type} less than ${schema.exclusiveMaximum}`, data);
            }
            if (schema.multipleOf != null && data % schema.multipleOf !== 0) {
                throw new TRJSONValidateError(schema.errors?.multipleOf ??
                    `Expected ${schema.type} that is multiple of ${schema.multipleOf}`, data);
            }
        }
        else if (!schema.infinite) {
            throw new TRJSONValidateError(schema.errors?.infinite ?? `Expected valid number that is not infinite`, data);
        }
        else if (typeof schema.infinite === "number" &&
            ((schema.infinite > 0 && data === -Infinity) ||
                (schema.infinite < 0 && data === Infinity))) {
            throw new TRJSONValidateError((schema.errors?.infinite ?? data > 0)
                ? `Expected valid number that is not positive infinity`
                : `Expected valid number that is not negative infinity`, data);
        }
    }
};
const validateInteger = (data, schema_) => {
    const schema = getSchema_(data, schema_, "integer");
    const anyType = schema.type === "any";
    if (!anyType) {
        if (isNaN(data)) {
            if (!schema.nan) {
                throw new TRJSONValidateError(schema.errors?.nan ?? `Expected valid number that is not NaN`, data);
            }
        }
        else if (isFinite(data)) {
            if (schema.minimum != null && data < schema.minimum) {
                throw new TRJSONValidateError(schema.errors?.minimum ??
                    `Expected ${schema.type} that is at least ${schema.minimum}`, data);
            }
            if (schema.maximum != null && data > schema.maximum) {
                throw new TRJSONValidateError(schema.errors?.maximum ??
                    `Expected ${schema.type} that is at most ${schema.maximum}`, data);
            }
            if (schema.exclusiveMinimum != null && data <= schema.exclusiveMinimum) {
                throw new TRJSONValidateError(schema.errors?.exclusiveMinimum ??
                    `Expected ${schema.type} greater than ${schema.exclusiveMinimum}`, data);
            }
            if (schema.exclusiveMaximum != null && data >= schema.exclusiveMaximum) {
                throw new TRJSONValidateError(schema.errors?.exclusiveMaximum ??
                    `Expected ${schema.type} less than ${schema.exclusiveMaximum}`, data);
            }
            if (schema.multipleOf != null && data % schema.multipleOf !== 0) {
                throw new TRJSONValidateError(schema.errors?.multipleOf ??
                    `Expected ${schema.type} that is multiple of ${schema.multipleOf}`, data);
            }
            if (schema.enum != null && !schema.enum.includes(data)) {
                throw new TRJSONValidateError(schema.errors?.enum ??
                    `Expected integer enum: ${schema.enum.join(", ")}`, data);
            }
        }
        else if (!schema.infinite) {
            throw new TRJSONValidateError(schema.errors?.infinite ?? `Expected valid number that is not infinite`, data);
        }
        else if (typeof schema.infinite === "number" &&
            ((schema.infinite > 0 && data === -Infinity) ||
                (schema.infinite < 0 && data === Infinity))) {
            throw new TRJSONValidateError((schema.errors?.infinite ?? data > 0)
                ? `Expected valid number that is not positive infinity`
                : `Expected valid number that is not negative infinity`, data);
        }
    }
};
const validateBoolean = (data, schema_) => {
    const schema = getSchema_(data, schema_, "boolean");
    if (schema.value !== undefined && data !== schema.value) {
        throw new TRJSONValidateError(schema.errors?.value ?? `Expected ${schema.value} ${schema.type}`, data);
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
            throw new TRJSONValidateError(schema.errors?.null ?? schema.errors?.type ?? "Expected non-null value", data);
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
 * @throws {TRJSONValidateError} on validation failure
 */
const validateTRJSON = (data, rootSchema) => {
    if (rootSchema && rootSchema.version !== "1.0") {
        throw new Error(`Unsupported schema version: ${rootSchema.version}`);
    }
    if (rootSchema?.schema) {
        validateEntity(data, rootSchema.schema);
    }
    return data;
};
exports.validateTRJSON = validateTRJSON;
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
const stringifyTRJSONKey = (key) => {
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
exports.stringifyTRJSONKey = stringifyTRJSONKey;
const stringifyTRJSONArray_ = (data) => {
    if (data.length === 0)
        return "_()_";
    const e0 = data[0];
    let s = `_(${e0 === undefined ? "" : stringifyTRJSON_(e0)}`;
    const lastElement = data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
    for (let i = 1; i < data.length; i++) {
        const e = data[i];
        s = `${s},${e === undefined ? "" : stringifyTRJSON_(e)}`;
    }
    s = `${s}${lastElement})_`;
    return s;
};
const stringifyTRJSONArray__ = (data, indent, prevIndent) => {
    if (data.length === 0)
        return "_()_";
    const noIndent = data.length <= common_ts_1.MAX_NO_INDENT_LENGTH &&
        data.findIndex((e) => typeof e === "object") < 0;
    const ind = prevIndent + indent;
    const nlInd = noIndent ? " " : "\n" + ind;
    const e0 = data[0];
    let s = `_(${nlInd}${e0 === undefined ? "" : stringifyTRJSON__(e0, indent, ind)}`;
    const lastElement = data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
    for (let i = 1; i < data.length; i++) {
        const e = data[i];
        s = `${s},${nlInd}${e === undefined ? "" : stringifyTRJSON__(e, indent, ind)}`;
    }
    s = `${s}${lastElement}${noIndent ? " " : "\n" + prevIndent})_`;
    return s;
};
exports.stringifyTRJSONArray__ = stringifyTRJSONArray__;
const stringifyTRJSONArray_replacer = (data, replacer) => {
    if (data.length === 0)
        return "_()_";
    const e0 = data[0];
    let s = `_(${e0 === undefined ? "" : stringifyTRJSON_replacer(e0, replacer)}`;
    const lastElement = data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
    for (let i = 1; i < data.length; i++) {
        const e = data[i];
        s = `${s},${e === undefined ? "" : stringifyTRJSON_replacer(e, replacer)}`;
    }
    s = `${s}${lastElement})_`;
    return s;
};
const stringifyTRJSONArray__replacer = (data, replacer, indent, prevIndent) => {
    if (data.length === 0)
        return "_()_";
    const noIndent = data.length <= common_ts_1.MAX_NO_INDENT_LENGTH &&
        data.findIndex((e) => typeof e === "object") < 0;
    const ind = prevIndent + indent;
    const nlInd = noIndent ? " " : "\n" + ind;
    const e0 = data[0];
    let s = `_(${nlInd}${e0 === undefined ? "" : stringifyTRJSON__replacer(e0, replacer, indent, ind)}`;
    const lastElement = data.length >= 1 && data[data.length - 1] === undefined ? "," : "";
    for (let i = 1; i < data.length; i++) {
        const e = data[i];
        s = `${s},${nlInd}${e === undefined ? "" : stringifyTRJSON__replacer(e, replacer, indent, ind)}`;
    }
    s = `${s}${lastElement}${noIndent ? " " : "\n" + prevIndent})_`;
    return s;
};
exports.stringifyTRJSONArray__replacer = stringifyTRJSONArray__replacer;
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
const stringifyTRJSONArray = (data, replacer, indent) => {
    switch ((Number(replacer != null) << 1) | Number(indent != null)) {
        case 0x00:
            return stringifyTRJSONArray_(data);
        case 0x01:
            return (0, exports.stringifyTRJSONArray__)(data, indent, "");
        case 0x10:
            return stringifyTRJSONArray_replacer(data, replacer);
        case 0x11:
        default:
            return (0, exports.stringifyTRJSONArray__replacer)(data, replacer, indent, "");
    }
};
exports.stringifyTRJSONArray = stringifyTRJSONArray;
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
const stringifyTRJSONObject = (data, replacer, indent) => {
    switch ((Number(replacer != null) << 1) | Number(indent != null)) {
        case 0x00:
            return stringifyTRJSONObject_(data);
        case 0x01:
            return stringifyTRJSONObject__(data, indent, "");
        case 0x10:
            return stringifyTRJSONObject_replacer(data, replacer);
        case 0x11:
        default:
            return stringifyTRJSONObject__replacer(data, replacer, indent, "");
    }
};
exports.stringifyTRJSONObject = stringifyTRJSONObject;
const stringifyTRJSONObject_ = (data) => {
    const keys = Object.keys(data);
    if (keys.length === 0)
        return "()";
    const k0 = keys[0];
    const v0 = data[k0];
    let s = `(${(0, exports.stringifyTRJSONKey)(k0)}:${stringifyTRJSON_(v0)}`;
    for (let i = 1; i < keys.length; i++) {
        const k = keys[i];
        const v = data[k];
        s = `${s},${(0, exports.stringifyTRJSONKey)(k)}:${stringifyTRJSON_(v)}`;
    }
    s = `${s})`;
    return s;
};
const stringifyTRJSONObject_replacer = (data, replacer) => {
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
        s = `${s}${sep}${(0, exports.stringifyTRJSONKey)(k)}:${stringifyTRJSON_(v)}`;
        if (sep.length === 0) {
            sep = ",";
        }
    }
    s = `${s})`;
    return s;
};
const stringifyTRJSONObject__ = (data, indent, prevIndent) => {
    const keys = Object.keys(data);
    if (keys.length === 0)
        return "()";
    const noIndent = keys.length <= common_ts_1.MAX_NO_INDENT_KEY_LENGTH &&
        Object.values(data).findIndex((e) => typeof e === "object" || (typeof e === "string" && e.length >= 5)) < 0;
    const ind = prevIndent + indent;
    const nlInd = noIndent ? " " : "\n" + ind;
    const k0 = keys[0];
    const v0 = data[k0];
    let s = `(${nlInd}${(0, exports.stringifyTRJSONKey)(k0)}: ${stringifyTRJSON__(v0, indent, ind)}`;
    for (let i = 1; i < keys.length; i++) {
        const k = keys[i];
        const v = data[k];
        s = `${s},${nlInd}${(0, exports.stringifyTRJSONKey)(k)}: ${stringifyTRJSON__(v, indent, ind)}`;
    }
    s = `${s}${noIndent ? " " : "\n" + prevIndent})`;
    return s;
};
const stringifyTRJSONObject__replacer = (data, replacer, indent, prevIndent) => {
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
        s = `${s}${sep}${nlInd}${(0, exports.stringifyTRJSONKey)(k)}: ${stringifyTRJSON__(v, indent, ind)}`;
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
const stringifyTRJSONMappedArray = (value, data) => {
    const escape = typeof value === "object" && !Array.isArray(value) ? "\\" : "";
    if (data.length === 0) {
        return `~${escape}${(0, exports.stringifyTRJSON)(value)}()~`;
    }
    let s = `~${escape}${(0, exports.stringifyTRJSON)(value)}(${(0, exports.stringifyTRJSONKey)(String(data[0]))}`;
    for (let i = 1; i < data.length; i++) {
        s += "," + (0, exports.stringifyTRJSONKey)(String(data[i]));
    }
    s += ")~";
    return s;
    // return `~${escape}${stringifyTRJSON(value)}(${data.map((d) => stringifyTRJSONKey(String(d))).join(",")})~`;
};
exports.stringifyTRJSONMappedArray = stringifyTRJSONMappedArray;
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
const stringifyTRJSONText = (data) => {
    if (!data)
        return '""';
    return `"${(0, common_ts_1.escapeDoubleQuotes)(data)}"`;
};
exports.stringifyTRJSONText = stringifyTRJSONText;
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
const stringifyTRJSONNumber = (data) => {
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
exports.stringifyTRJSONNumber = stringifyTRJSONNumber;
/**
 * Serializes a boolean value into RJSON.
 *
 * @param data - The boolean to serialize.
 * @returns `"T"` for `true`, `"F"` for `false`.
 *
 * @example
 * stringifyTRJSONBoolean(true);  // -> "T"
 */
const stringifyTRJSONBoolean = (data) => {
    return data ? "T" : "F";
};
exports.stringifyTRJSONBoolean = stringifyTRJSONBoolean;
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
const stringifyTRJSON = (data, replacer, indent) => {
    if (data === undefined) {
        return "U";
    }
    else if (data === null) {
        return "N";
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? (0, exports.stringifyTRJSONArray)(data, replacer, typeof indent === "number" ? " ".repeat(indent) : indent)
                : typeof data.toJSON === "function"
                    ? (0, exports.stringifyTRJSON)(data.toJSON(), replacer, indent)
                    : (0, exports.stringifyTRJSONObject)(data, replacer, typeof indent === "number" ? " ".repeat(indent) : indent);
        case "string":
            return (0, exports.stringifyTRJSONText)(data);
        case "number":
            return (0, exports.stringifyTRJSONNumber)(data);
        case "boolean":
            return (0, exports.stringifyTRJSONBoolean)(data);
        default:
            return (0, exports.stringifyTRJSONText)(String(data));
    }
};
exports.stringifyTRJSON = stringifyTRJSON;
const stringifyTRJSON_ = (data) => {
    if (data === undefined) {
        return "U";
    }
    else if (data === null) {
        return "N";
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? stringifyTRJSONArray_(data)
                : typeof data.toJSON === "function"
                    ? stringifyTRJSON_(data.toJSON())
                    : stringifyTRJSONObject_(data);
        case "string":
            return (0, exports.stringifyTRJSONText)(data);
        case "number":
            return (0, exports.stringifyTRJSONNumber)(data);
        case "boolean":
            return (0, exports.stringifyTRJSONBoolean)(data);
        default:
            return (0, exports.stringifyTRJSONText)(String(data));
    }
};
const stringifyTRJSON_replacer = (data, replacer) => {
    if (data === undefined) {
        return "U";
    }
    else if (data === null) {
        return "N";
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? stringifyTRJSONArray_replacer(data, replacer)
                : typeof data.toJSON === "function"
                    ? stringifyTRJSON_replacer(data.toJSON(), replacer)
                    : stringifyTRJSONObject_replacer(data, replacer);
        case "string":
            return (0, exports.stringifyTRJSONText)(data);
        case "number":
            return (0, exports.stringifyTRJSONNumber)(data);
        case "boolean":
            return (0, exports.stringifyTRJSONBoolean)(data);
        default:
            return (0, exports.stringifyTRJSONText)(String(data));
    }
};
const stringifyTRJSON__ = (data, indent, prevIndent) => {
    if (data === undefined) {
        return "U";
    }
    else if (data === null) {
        return "N";
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? (0, exports.stringifyTRJSONArray__)(data, indent, prevIndent)
                : typeof data.toJSON === "function"
                    ? stringifyTRJSON__(data.toJSON(), indent, prevIndent)
                    : stringifyTRJSONObject__(data, indent, prevIndent);
        case "string":
            return (0, exports.stringifyTRJSONText)(data);
        case "number":
            return (0, exports.stringifyTRJSONNumber)(data);
        case "boolean":
            return (0, exports.stringifyTRJSONBoolean)(data);
        default:
            return (0, exports.stringifyTRJSONText)(String(data));
    }
};
const stringifyTRJSON__replacer = (data, replacer, indent, prevIndent) => {
    if (data === undefined) {
        return "U";
    }
    else if (data === null) {
        return "N";
    }
    switch (typeof data) {
        case "object":
            return Array.isArray(data)
                ? (0, exports.stringifyTRJSONArray__replacer)(data, replacer, indent, prevIndent)
                : typeof data.toJSON === "function"
                    ? stringifyTRJSON__replacer(data.toJSON(), replacer, indent, prevIndent)
                    : stringifyTRJSONObject__replacer(data, replacer, indent, prevIndent);
        case "string":
            return (0, exports.stringifyTRJSONText)(data);
        case "number":
            return (0, exports.stringifyTRJSONNumber)(data);
        case "boolean":
            return (0, exports.stringifyTRJSONBoolean)(data);
        default:
            return (0, exports.stringifyTRJSONText)(String(data));
    }
};
/**
 * Namespace containing all RJSON parsing and serialization functions.
 */
exports.TRJSON = {
    Skip: types_ts_1.Skip,
    parse: exports.parseTRJSON,
    parseSearch: exports.parseTRJSONSearch,
    validate: exports.validateTRJSON,
    stringify: exports.stringifyTRJSON,
    stringifyKey: exports.stringifyTRJSONKey,
    stringifyObject: exports.stringifyTRJSONObject,
    stringifyMappedArray: exports.stringifyTRJSONMappedArray,
    stringifyArray: exports.stringifyTRJSONArray,
    stringifyText: exports.stringifyTRJSONText,
    stringifyNumber: exports.stringifyTRJSONNumber,
    stringifyBoolean: exports.stringifyTRJSONBoolean,
};
/**
 * RJSON Parse Error
 */
class TRJSONParseError extends Error {
    constructor(source, message, withLineAndOffset, start, end) {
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
exports.TRJSONParseError = TRJSONParseError;
/**
 * RJSON Validate Error
 */
class TRJSONValidateError extends Error {
    constructor(message, data, key) {
        super(message);
        this.data = data;
        this.key = key;
    }
}
exports.TRJSONValidateError = TRJSONValidateError;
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
//# sourceMappingURL=typed.js.map