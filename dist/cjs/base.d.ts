/**
 * @bepalo/rjson
 * A compact, URL-friendly serialization format that is smaller than JSON while remaining human-readable and fast to parse.
 *
 * @author Natnael Eshetu
 *
 */
import { ValidKey, ValidData, Replacer } from "./types.ts";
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
export declare const parseRJSON: <T extends ValidData | (ValidData | ValidData[])[]>(source: string, options?: ParseRJSONOptions) => T;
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
export declare const parseRJSONSearch: <T extends ValidData | (ValidData | ValidData[])[]>(source: string, options?: ParseRJSONOptions) => T;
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
export declare function rjson<T extends ValidData | (ValidData | ValidData[])[]>(strings: TemplateStringsArray, ...values: unknown[]): T;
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
export declare const stringifyRJSONKey: (key: ValidKey) => string;
export declare const stringifyRJSONArray__: (data: (ValidData | ValidData[])[], indent: string, prevIndent: string) => string;
export declare const stringifyRJSONArray__replacer: (data: (ValidData | ValidData[])[], replacer: Replacer, indent: string, prevIndent: string) => string;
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
export declare const stringifyRJSONArray: (data: (ValidData | ValidData[])[], replacer?: Replacer | null, indent?: string) => string;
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
export declare const stringifyRJSONObject: (data: Record<ValidKey, ValidData | (ValidData | ValidData[])[]>, replacer?: Replacer | null, indent?: string) => string;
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
export declare const stringifyRJSONMappedArray: (value: ValidData | (ValidData | ValidData[])[], data: ValidKey[]) => string;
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
export declare const stringifyRJSONText: (data: string) => string;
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
export declare const stringifyRJSONNumber: (data: number) => string;
/**
 * Serializes a boolean value into RJSON.
 *
 * @param data - The boolean to serialize.
 * @returns `"T"` for `true`, `"F"` for `false`.
 *
 * @example
 * stringifyRJSONBoolean(true);  // -> "T"
 */
export declare const stringifyRJSONBoolean: (data: boolean) => string;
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
export declare const stringifyRJSON: (data?: ValidData | (ValidData | ValidData[])[], replacer?: Replacer | null, indent?: string | number) => string;
/**
 * Namespace containing all RJSON parsing and serialization functions.
 */
export declare const RJSON: {
    Skip: Readonly<{}>;
    parse: <T extends ValidData | (ValidData | ValidData[])[]>(source: string, options?: ParseRJSONOptions) => T;
    parseSearch: <T extends ValidData | (ValidData | ValidData[])[]>(source: string, options?: ParseRJSONOptions) => T;
    stringify: (data?: ValidData | (ValidData | ValidData[])[], replacer?: Replacer | null, indent?: string | number) => string;
    stringifyKey: (key: ValidKey) => string;
    stringifyObject: (data: Record<ValidKey, ValidData | (ValidData | ValidData[])[]>, replacer?: Replacer | null, indent?: string) => string;
    stringifyMappedArray: (value: ValidData | (ValidData | ValidData[])[], data: ValidKey[]) => string;
    stringifyArray: (data: (ValidData | ValidData[])[], replacer?: Replacer | null, indent?: string) => string;
    stringifyText: (data: string) => string;
    stringifyNumber: (data: number) => string;
    stringifyBoolean: (data: boolean) => string;
};
/**
 * RJSON Parse Error
 */
export declare class RJSONParseError extends Error {
    token: string;
    lineStr: string;
    line: number;
    offset: number;
    constructor(source: string, message: string, start: number, end: number);
}
//# sourceMappingURL=base.d.ts.map