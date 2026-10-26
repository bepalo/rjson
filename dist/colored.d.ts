/**
 * @bepalo/rjson
 * A compact, URL-friendly serialization format that is smaller than JSON while remaining human-readable and fast to parse.
 *
 * @author Natnael Eshetu
 *
 */
import { ValidKey, ValidData, Replacer, StringifyOptions } from "./types.ts";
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
export declare const stringifyCRJSONKey: (key: ValidKey, options: Required<StringifyOptions>) => string;
export declare const stringifyCRJSONArray__: (data: (ValidData | ValidData[])[], indent: string, prevIndent: string, options: Required<StringifyOptions>) => string;
export declare const stringifyCRJSONArray__replacer: (data: (ValidData | ValidData[])[], replacer: Replacer, indent: string, prevIndent: string, options: Required<StringifyOptions>) => string;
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
export declare const stringifyCRJSONArray: (data: (ValidData | ValidData[])[], replacer?: Replacer | null, indent?: string, options?: StringifyOptions) => string;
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
export declare const stringifyCRJSONObject: (data: Record<ValidKey, ValidData | (ValidData | ValidData[])[]>, replacer?: Replacer | null, indent?: string, options?: StringifyOptions) => string;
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
export declare const stringifyCRJSONMappedArray: (value: ValidData | (ValidData | ValidData[])[], data: ValidKey[], options?: StringifyOptions) => string;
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
export declare const stringifyCRJSONText: (data: string, options?: StringifyOptions) => string;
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
export declare const stringifyCRJSONNumber: (data: number, options?: StringifyOptions) => string;
/**
 * Serializes a boolean value into RJSON.
 *
 * @param data - The boolean to serialize.
 * @returns `"T"` for `true`, `"F"` for `false`.
 *
 * @example
 * stringifyCRJSONBoolean(true);  // -> "T"
 */
export declare const stringifyCRJSONBoolean: (data: boolean, options?: StringifyOptions) => string;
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
export declare const stringifyCRJSON: (data?: ValidData | (ValidData | ValidData[])[], replacer?: Replacer | null, indent?: string | number, options?: StringifyOptions) => string;
/**
 * Namespace containing all Colored RJSON parsing and serialization functions.
 */
export declare const CRJSON: {
    Skip: Readonly<{}>;
    stringify: (data?: ValidData | (ValidData | ValidData[])[], replacer?: Replacer | null, indent?: string | number, options?: StringifyOptions) => string;
    stringifyKey: (key: ValidKey, options: Required<StringifyOptions>) => string;
    stringifyObject: (data: Record<ValidKey, ValidData | (ValidData | ValidData[])[]>, replacer?: Replacer | null, indent?: string, options?: StringifyOptions) => string;
    stringifyMappedArray: (value: ValidData | (ValidData | ValidData[])[], data: ValidKey[], options?: StringifyOptions) => string;
    stringifyArray: (data: (ValidData | ValidData[])[], replacer?: Replacer | null, indent?: string, options?: StringifyOptions) => string;
    stringifyText: (data: string, options?: StringifyOptions) => string;
    stringifyNumber: (data: number, options?: StringifyOptions) => string;
    stringifyBoolean: (data: boolean, options?: StringifyOptions) => string;
};
//# sourceMappingURL=colored.d.ts.map