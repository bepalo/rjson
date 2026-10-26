import { SchemaStringType, StringifyOptions } from "./types";
export declare const MAX_NO_INDENT_LENGTH = 10;
export declare const MAX_NO_INDENT_KEY_LENGTH = 5;
export declare const DEFAULT_STRINGIFY_OPTIONS: Readonly<Required<StringifyOptions>>;
export declare const stringPatterns: Record<SchemaStringType, RegExp>;
export declare function escapeDoubleQuotes(target: string): string;
/**
 * Check if charCode is alpha numeric
 */
export declare const isAlpha: (charCode: number) => boolean;
/**
 * Check if charCode is digit
 */
export declare const isDigit: (charCode: number) => boolean;
/**
 * Check if charCode is valid initial identifier
 */
export declare const isIdentifier0: (charCode: number) => boolean;
/**
 * Check if charCode is valid non-initial identifier
 */
export declare const isIdentifier1: (charCode: number) => boolean;
/**
 * Check if key is valid identifier string. NOTE: matches dots too
 */
export declare const isValidIdentifier: (key: string) => boolean;
/**
 * Character codes
 */
export declare const CCSearchStart: number;
export declare const CCSearchKeyValueSeparator: number;
export declare const CCSearchEntrySeparator: number;
export declare const CCObjectStart: number;
export declare const CCObjectEnd: number;
export declare const CCArrayStart0: number;
export declare const CCArrayStart1: number;
export declare const CCArrayEnd0: number;
export declare const CCArrayEnd1: number;
export declare const CCMappedStart0: number;
export declare const CCMappedStart1: number;
export declare const CCMappedEnd0: number;
export declare const CCMappedEnd1: number;
export declare const CCSTRSSingle: number;
export declare const CCSTRSDouble: number;
export declare const CCSTRSTick: number;
export declare const CCEscape: number;
export declare const CCFSlash: number;
export declare const CCA: number;
export declare const CCZ: number;
export declare const CCa: number;
export declare const CCz: number;
export declare const CCUnderScore: number;
export declare const CCDot: number;
export declare const CC0: number;
export declare const CC9: number;
export declare const CCE: number;
export declare const CCe: number;
export declare const CCMinus: number;
export declare const CCPlus: number;
export declare const CCDecimalPoint: number;
export declare const CCKeyValueSeparator: number;
export declare const CCValueSeparator: number;
export declare const CCTrue: number;
export declare const CCFalse: number;
export declare const CCNull: number;
export declare const CCUndefined: number;
export declare const CCNaN: number;
export declare const CCInf: number;
export declare const CCSpace: number;
export declare const CCNewLine: number;
export declare const CCCarrRet: number;
export declare const CCTab: number;
//# sourceMappingURL=common.d.ts.map