/**
 * @bepalo/rjson/typed
 * A compact, URL-friendly serialization format that is smaller than JSON while remaining human-readable and fast to parse.
 *
 * @author Natnael Eshetu
 *
 */
import { ValidKey, ValidData, Replacer, Schema, RJSONSchema, TypeOfSchema, CertainSchema, ReadonlyCertainSchema, ReadonlySchema } from "./types.ts";
export * from "./types.ts";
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
export declare const parseTRJSON: <RSch extends {
    version: string;
    schema: Schema | ReadonlySchema;
} | Readonly<{
    version: string;
    schema: Schema | ReadonlySchema;
}> | undefined, T = RSch extends {
    version: "1.0";
    schema: infer Sch extends CertainSchema;
} | Readonly<{
    version: "1.0";
    schema: infer Sch extends CertainSchema;
}> ? TypeOfSchema<Sch> : ValidData | (ValidData | ValidData[])[]>(source: string, rootSchema?: RSch) => T;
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
export declare const parseTRJSONSearch: <RSch extends {
    version: string;
    schema: Schema | ReadonlySchema | CertainSchema | ReadonlyCertainSchema;
} | Readonly<{
    version: string;
    schema: Schema | ReadonlySchema | CertainSchema | ReadonlyCertainSchema;
}> | undefined, T = RSch extends {
    version: "1.0";
    schema: infer Sch extends Schema | ReadonlySchema | CertainSchema | ReadonlyCertainSchema;
} | Readonly<{
    version: "1.0";
    schema: infer Sch extends Schema | ReadonlySchema | CertainSchema | ReadonlyCertainSchema;
}> ? Sch extends CertainSchema | ReadonlyCertainSchema ? TypeOfSchema<Sch> : any : ValidData | (ValidData | ValidData[])[]>(source: string, rootSchema?: RSch) => T;
/**
 * Validates the data according to the given schema
 *
 * @param data The data to validate
 * @param rootSchema The schema to validate with
 * @returns The data after validation
 * @throws {TRJSONValidateError} on validation failure
 */
export declare const validateTRJSON: <T extends ValidData | (ValidData | ValidData[])[] = never>(data: T, rootSchema?: RJSONSchema) => T;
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
export declare const stringifyTRJSONKey: (key: ValidKey) => string;
export declare const stringifyTRJSONArray__: (data: (ValidData | ValidData[])[], indent: string, prevIndent: string) => string;
export declare const stringifyTRJSONArray__replacer: (data: (ValidData | ValidData[])[], replacer: Replacer, indent: string, prevIndent: string) => string;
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
export declare const stringifyTRJSONArray: (data: (ValidData | ValidData[])[], replacer?: Replacer | null, indent?: string) => string;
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
export declare const stringifyTRJSONObject: (data: Record<ValidKey, ValidData | (ValidData | ValidData[])[]>, replacer?: Replacer | null, indent?: string) => string;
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
export declare const stringifyTRJSONMappedArray: (value: ValidData | (ValidData | ValidData[])[], data: ValidKey[]) => string;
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
export declare const stringifyTRJSONText: (data: string) => string;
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
export declare const stringifyTRJSONNumber: (data: number) => string;
/**
 * Serializes a boolean value into RJSON.
 *
 * @param data - The boolean to serialize.
 * @returns `"T"` for `true`, `"F"` for `false`.
 *
 * @example
 * stringifyTRJSONBoolean(true);  // -> "T"
 */
export declare const stringifyTRJSONBoolean: (data: boolean) => string;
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
export declare const stringifyTRJSON: (data?: ValidData | (ValidData | ValidData[])[], replacer?: Replacer | null, indent?: string | number) => string;
/**
 * Namespace containing all RJSON parsing and serialization functions.
 */
export declare const TRJSON: {
    Skip: Readonly<{}>;
    parse: <RSch extends {
        version: string;
        schema: Schema | ReadonlySchema;
    } | Readonly<{
        version: string;
        schema: Schema | ReadonlySchema;
    }> | undefined, T = RSch extends {
        version: "1.0";
        schema: infer Sch extends CertainSchema;
    } | Readonly<{
        version: "1.0";
        schema: infer Sch extends CertainSchema;
    }> ? TypeOfSchema<Sch> : ValidData | (ValidData | ValidData[])[]>(source: string, rootSchema?: RSch) => T;
    parseSearch: <RSch extends {
        version: string;
        schema: Schema | ReadonlySchema | CertainSchema | ReadonlyCertainSchema;
    } | Readonly<{
        version: string;
        schema: Schema | ReadonlySchema | CertainSchema | ReadonlyCertainSchema;
    }> | undefined, T = RSch extends {
        version: "1.0";
        schema: infer Sch extends Schema | ReadonlySchema | CertainSchema | ReadonlyCertainSchema;
    } | Readonly<{
        version: "1.0";
        schema: infer Sch extends Schema | ReadonlySchema | CertainSchema | ReadonlyCertainSchema;
    }> ? Sch extends CertainSchema | ReadonlyCertainSchema ? TypeOfSchema<Sch> : any : ValidData | (ValidData | ValidData[])[]>(source: string, rootSchema?: RSch) => T;
    validate: <T extends ValidData | (ValidData | ValidData[])[] = never>(data: T, rootSchema?: RJSONSchema) => T;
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
export declare class TRJSONParseError extends Error {
    token: string;
    lineStr: string;
    line: number;
    offset: number;
    constructor(source: string, message: string, withLineAndOffset: boolean, start: number, end: number);
}
/**
 * RJSON Validate Error
 */
export declare class TRJSONValidateError extends Error {
    data: ValidData | (ValidData | ValidData[])[];
    key?: ValidKey;
    constructor(message: string, data: ValidData | (ValidData | ValidData[])[], key?: ValidKey);
}
//# sourceMappingURL=typed.d.ts.map