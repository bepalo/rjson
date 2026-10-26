/**
 * @bepalo/rjson/typed-json
 * A validated JSON parser
 *
 * @author Natnael Eshetu
 *
 */
import { ValidKey, ValidData, Replacer, MappedArraySchema, Schema, RJSONSchema, ReadonlySchema, ReadonlyMappedArraySchema, ConstantSchema, ReadonlyConstantSchema, TypeOfSchema, CertainSchema } from "./types.ts";
export * from "./types.ts";
export type JSONSchema = {
    version: RJSONSchema["version"];
    schema: Exclude<RJSONSchema["schema"], MappedArraySchema | ReadonlyMappedArraySchema | ConstantSchema | ReadonlyConstantSchema>;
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
export declare const parseTJSON: <RSch extends {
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
 * Validates the data according to the given schema
 *
 * @param data The data to validate
 * @param rootSchema The schema to validate with
 * @returns The data after validation
 * @throws {TJSONValidateError} on validation failure
 */
export declare const validateTJSON: <T extends ValidData | (ValidData | ValidData[])[] = never>(data: T, rootSchema?: JSONSchema) => T;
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
export declare const stringifyTJSONKey: (key: ValidKey) => string;
export declare const stringifyTJSONArray__: (data: (ValidData | ValidData[])[], indent: string, prevIndent: string) => string;
export declare const stringifyTJSONArray__replacer: (data: (ValidData | ValidData[])[], replacer: Replacer, indent: string, prevIndent: string) => string;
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
export declare const stringifyTJSONArray: (data: (ValidData | ValidData[])[], replacer?: Replacer | null, indent?: string) => string;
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
export declare const stringifyTJSONObject: (data: Record<ValidKey, ValidData | (ValidData | ValidData[])[]>, replacer?: Replacer | null, indent?: string) => string;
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
export declare const stringifyTJSONText: (data: string) => string;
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
export declare const stringifyTJSONNumber: (data: number) => string;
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
export declare const stringifyTJSONBoolean: (data: boolean) => string;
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
export declare const stringifyTJSON: (data?: ValidData | (ValidData | ValidData[])[], replacer?: Replacer | null, indent?: string | number) => string;
/**
 * Namespace containing all TJSON parsing and serialization functions.
 */
export declare const TJSON: {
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
    validate: <T extends ValidData | (ValidData | ValidData[])[] = never>(data: T, rootSchema?: JSONSchema) => T;
    stringify: (data?: ValidData | (ValidData | ValidData[])[], replacer?: Replacer | null, indent?: string | number) => string;
    stringifyKey: (key: ValidKey) => string;
    stringifyObject: (data: Record<ValidKey, ValidData | (ValidData | ValidData[])[]>, replacer?: Replacer | null, indent?: string) => string;
    stringifyArray: (data: (ValidData | ValidData[])[], replacer?: Replacer | null, indent?: string) => string;
    stringifyText: (data: string) => string;
    stringifyNumber: (data: number) => string;
    stringifyBoolean: (data: boolean) => string;
};
/**
 * TJSON Parse Error
 */
export declare class TJSONParseError extends Error {
    token: string;
    lineStr: string;
    line: number;
    offset: number;
    constructor(source: string, message: string, withLineAndOffset: boolean, start: number, end: number);
}
/**
 * TJSON Validate Error
 */
export declare class TJSONValidateError extends Error {
    data: ValidData | (ValidData | ValidData[])[];
    key?: ValidKey;
    constructor(message: string, data: ValidData | (ValidData | ValidData[])[], key?: ValidKey);
}
//# sourceMappingURL=typed-json.d.ts.map