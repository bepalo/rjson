export declare const Skip: Readonly<{}>;
export type ValidKey = string;
export type ValidData = Record<string, unknown> | string | number | boolean | null | undefined;
export type ValidValue = string | number | boolean | null | undefined;
export type Replacer = ValidKey[] | ((key: ValidKey, value: ValidData | (ValidData | ValidData[])[]) => ValidData | (ValidData | ValidData[])[]);
export declare enum DataType {
    Unknown = 0,
    Object = 1,
    Array = 2,
    String = 3,
    Number = 4,
    Boolean = 5,
    Key = 6
}
export type ColorNone = "";
export type ColorReset = "\x1b[0m";
export type ColorBold = "\x1b[1m";
export type ColorDim = "\x1b[2m";
export type ColorItalic = "\x1b[3m";
export type ColorUnderline = "\x1b[4m";
export type ColorDoubleUnderline = "\x1b[21m";
export type ColorOverline = "\x1b[53m";
export type ColorBlink = "\x1b[5m";
export type ColorSwap = "\x1b[7m";
export type ColorInvisible = "\x1b[8m";
export type ColorStrike = "\x1b[9m";
export type ColorBlack = "\x1b[30m";
export type ColorRed = "\x1b[31m";
export type ColorGreen = "\x1b[32m";
export type ColorYellow = "\x1b[33m";
export type ColorBlue = "\x1b[34m";
export type ColorMagenta = "\x1b[35m";
export type ColorCyan = "\x1b[36m";
export type ColorGray = "\x1b[37m";
export type ColorWhite = "\x1b[97m";
export type ColorBGBlack = "\x1b[40m";
export type ColorBGRed = "\x1b[41m";
export type ColorBGGreen = "\x1b[42m";
export type ColorBGYellow = "\x1b[43m";
export type ColorBGBlue = "\x1b[44m";
export type ColorBGMagenta = "\x1b[45m";
export type ColorBGCyan = "\x1b[46m";
export type ColorBGGray = "\x1b[47m";
export type ColorBGWhite = "\x1b[107m";
export type ColorDarkBlack = "\x1b[90m";
export type ColorDarkRed = "\x1b[91m";
export type ColorDarkGreen = "\x1b[92m";
export type ColorDarkYellow = "\x1b[93m";
export type ColorDarkBlue = "\x1b[94m";
export type ColorDarkMagenta = "\x1b[95m";
export type ColorDarkCyan = "\x1b[96m";
export type ColorDarkWhite = "\x1b[97m";
export type ColorBGDarkBlack = "\x1b[100m";
export type ColorBGDarkRed = "\x1b[101m";
export type ColorBGDarkGreen = "\x1b[102m";
export type ColorBGDarkYellow = "\x1b[103m";
export type ColorBGDarkBlue = "\x1b[104m";
export type ColorBGDarkMagenta = "\x1b[105m";
export type ColorBGDarkCyan = "\x1b[106m";
export type ColorBrightBlack = "\x1b[90m";
export type ColorBrightRed = "\x1b[91m";
export type ColorBrightGreen = "\x1b[92m";
export type ColorBrightYellow = "\x1b[93m";
export type ColorBrightBlue = "\x1b[94m";
export type ColorBrightMagenta = "\x1b[95m";
export type ColorBrightCyan = "\x1b[96m";
export type ColorBGBrightBlack = "\x1b[100m";
export type ColorBGBrightRed = "\x1b[101m";
export type ColorBGBrightGreen = "\x1b[102m";
export type ColorBGBrightYellow = "\x1b[103m";
export type ColorBGBrightBlue = "\x1b[104m";
export type ColorBGBrightMagenta = "\x1b[105m";
export type ColorBGBrightCyan = "\x1b[106m";
export type Color = ColorNone | ColorReset | ColorBold | ColorDim | ColorItalic | ColorUnderline | ColorDoubleUnderline | ColorOverline | ColorBlink | ColorSwap | ColorInvisible | ColorStrike | ColorBlack | ColorRed | ColorGreen | ColorYellow | ColorBlue | ColorMagenta | ColorCyan | ColorGray | ColorWhite | ColorBGBlack | ColorBGRed | ColorBGGreen | ColorBGYellow | ColorBGBlue | ColorBGMagenta | ColorBGCyan | ColorBGGray | ColorBGWhite | ColorDarkBlack | ColorDarkRed | ColorDarkGreen | ColorDarkYellow | ColorDarkBlue | ColorDarkMagenta | ColorDarkCyan | ColorBGDarkBlack | ColorBGDarkRed | ColorBGDarkGreen | ColorBGDarkYellow | ColorBGDarkBlue | ColorBGDarkMagenta | ColorBGDarkCyan | ColorBrightBlack | ColorBrightRed | ColorBrightGreen | ColorBrightYellow | ColorBrightBlue | ColorBrightMagenta | ColorBrightCyan | ColorBGBrightBlack | ColorBGBrightRed | ColorBGBrightGreen | ColorBGBrightYellow | ColorBGBrightBlue | ColorBGBrightMagenta | ColorBGBrightCyan;
export declare enum Colors {
    None = "",
    Reset = "\u001B[0m",
    Bold = "\u001B[1m",
    Dim = "\u001B[2m",
    Italic = "\u001B[3m",
    Underline = "\u001B[4m",
    DoubleUnderline = "\u001B[21m",
    Overline = "\u001B[53m",
    Blink = "\u001B[5m",
    Swap = "\u001B[7m",
    Invisible = "\u001B[8m",
    Strike = "\u001B[9m",
    Black = "\u001B[30m",
    Red = "\u001B[31m",
    Green = "\u001B[32m",
    Yellow = "\u001B[33m",
    Blue = "\u001B[34m",
    Magenta = "\u001B[35m",
    Cyan = "\u001B[36m",
    Gray = "\u001B[37m",
    White = "\u001B[97m",
    BGBlack = "\u001B[40m",
    BGRed = "\u001B[41m",
    BGGreen = "\u001B[42m",
    BGYellow = "\u001B[43m",
    BGBlue = "\u001B[44m",
    BGMagenta = "\u001B[45m",
    BGCyan = "\u001B[46m",
    DarkBlack = "\u001B[30m",
    DarkRed = "\u001B[31m",
    DarkGreen = "\u001B[32m",
    DarkYellow = "\u001B[33m",
    DarkBlue = "\u001B[34m",
    DarkMagenta = "\u001B[35m",
    DarkCyan = "\u001B[36m",
    BGDarkBlack = "\u001B[40m",
    BGDarkRed = "\u001B[41m",
    BGDarkGreen = "\u001B[42m",
    BGDarkYellow = "\u001B[43m",
    BGDarkBlue = "\u001B[44m",
    BGDarkMagenta = "\u001B[45m",
    BGDarkCyan = "\u001B[46m",
    BrightBlack = "\u001B[90m",
    BrightRed = "\u001B[91m",
    BrightGreen = "\u001B[92m",
    BrightYellow = "\u001B[93m",
    BrightBlue = "\u001B[94m",
    BrightMagenta = "\u001B[95m",
    BrightCyan = "\u001B[96m",
    BGBrightBlack = "\u001B[100m",
    BGBrightRed = "\u001B[101m",
    BGBrightGreen = "\u001B[102m",
    BGBrightYellow = "\u001B[103m",
    BGBrightBlue = "\u001B[104m",
    BGBrightMagenta = "\u001B[105m",
    BGBrightCyan = "\u001B[106m"
}
export interface ColorSettings {
    reset: Color;
    escape: Color;
    quote: Color;
    text: Color;
    text_key: Color;
    key: Color;
    number: Color;
    boolean: Color;
    null: Color;
    undefined: Color;
    object_open: Color;
    object_close: Color;
    array_open: Color;
    array_close: Color;
    mapped_open: Color;
    mapped_close: Color;
    array_value_separator: Color;
    object_entry_separator: Color;
    object_key_value_separator: Color;
}
export interface StringifyOptions {
    maxLineLength: number;
    colors?: ColorSettings;
}
export type RegExPattern = string;
export type SchemaType = "object" | "array" | "value" | "string" | "number" | "integer" | "boolean" | "null" | "any";
export type SchemaStringType = "date" | "date-time" | "time" | "password" | "email" | "hostname" | "ipv4" | "ipv6" | "byte" | "base64" | "binary" | "uri" | "uuid" | "url";
export interface TextKeySchema {
    noText?: boolean;
    noEmpty?: boolean;
    noDots?: boolean;
    pattern?: RegExPattern;
    minLength?: number;
    maxLength?: number;
    errors?: {
        syntax?: string;
        type?: string;
        pattern?: string;
        minLength?: string;
        maxLength?: string;
    };
}
export interface IndexKeySchema {
    errors?: {
        syntax?: string;
        type?: string;
        range?: string;
    };
}
export interface KeySchema {
    text?: TextKeySchema | null;
    index?: IndexKeySchema | null;
}
export interface ObjectSchema<Props extends string = string, Required extends Props = Props> {
    type: "object";
    properties?: Record<Props, Schema>;
    required?: boolean | Required[];
    additionalProperties?: boolean | Schema;
    minProperties?: number;
    maxProperties?: number;
    nullable?: boolean;
    keys?: Props[];
    key?: KeySchema;
    errors?: {
        syntax?: string;
        type?: string;
        additionalProperty?: string;
        required?: string;
        minProperties?: string;
        maxProperties?: string;
        null?: string;
    };
}
export interface ArraySchema<Items extends Schema | ReadonlySchema = Schema | ReadonlySchema> {
    type: "array";
    items?: Items;
    minItems?: number;
    maxItems?: number;
    nullable?: boolean;
    errors?: {
        syntax?: string;
        type?: string;
        item?: string;
        minItems?: string;
        maxItems?: string;
        null?: string;
    };
}
export interface MappedArraySchema<Keys extends string = string, Required extends Keys = Keys> {
    type: "mapped";
    value?: Schema;
    keys?: Keys[];
    required?: boolean | Required[];
    additionalKeys?: boolean | RegExPattern;
    minKeys?: number;
    maxKeys?: number;
    nullable?: boolean;
    key?: KeySchema;
    errors?: {
        syntax?: string;
        type?: string;
        value?: string;
        required?: string;
        additionalKey?: string;
        minKeys?: string;
        maxKeys?: string;
        null?: string;
    };
}
export interface ConstantSchema {
    type: "constant";
    enum?: string[];
    pattern?: RegExPattern;
    format?: SchemaStringType;
    minLength?: number;
    maxLength?: number;
    nullable?: boolean;
    default?: string | (() => string);
    errors?: {
        syntax?: string;
        type?: string;
        enum?: string;
        pattern?: string;
        format?: string;
        minLength?: string;
        maxLength?: string;
        null?: string;
    };
}
export interface TextSchema {
    type: "string";
    enum?: string[];
    pattern?: RegExPattern;
    format?: SchemaStringType;
    minLength?: number;
    maxLength?: number;
    nullable?: boolean;
    default?: string | (() => string);
    errors?: {
        syntax?: string;
        type?: string;
        enum?: string;
        pattern?: string;
        format?: string;
        minLength?: string;
        maxLength?: string;
        null?: string;
    };
}
export interface NumberSchema {
    type: "number";
    minimum?: number;
    maximum?: number;
    exclusiveMinimum?: number;
    exclusiveMaximum?: number;
    nan?: boolean;
    infinite?: boolean | 1 | -1 | 0;
    multipleOf?: number;
    nullable?: boolean;
    default?: number | (() => number);
    errors?: {
        syntax?: string;
        type?: string;
        minimum?: string;
        maximum?: string;
        exclusiveMinimum?: string;
        exclusiveMaximum?: string;
        nan?: string;
        infinite?: string;
        multipleOf?: string;
        null?: string;
    };
}
export interface IntegerSchema {
    type: "integer";
    minimum?: number;
    maximum?: number;
    exclusiveMinimum?: number;
    exclusiveMaximum?: number;
    enum?: number[];
    nan?: boolean;
    infinite?: boolean | 1 | -1 | 0;
    multipleOf?: number;
    nullable?: boolean;
    default?: number | (() => number);
    errors?: {
        syntax?: string;
        type?: string;
        minimum?: string;
        maximum?: string;
        exclusiveMinimum?: string;
        exclusiveMaximum?: string;
        enum?: string;
        nan?: string;
        infinite?: string;
        multipleOf?: string;
        null?: string;
    };
}
export interface BooleanSchema {
    type: "boolean";
    value?: boolean;
    nullable?: boolean;
    default?: boolean | (() => boolean);
    errors?: {
        syntax?: string;
        type?: string;
        value?: string;
        null?: string;
    };
}
export interface AnySchema {
    type: "any";
    nullable?: boolean;
    errors?: {
        syntax?: string;
        type?: string;
        null?: string;
    };
}
export interface ExclusiveSchema {
    type: "<not>";
    types: Schema["type"] | Schema["type"][];
    nullable?: boolean;
    errors?: {
        syntax?: string;
        type?: string;
        null?: string;
    };
}
export interface InclusiveSchema {
    type: "<any>";
    types: Schema[];
    nullable?: boolean;
    errors?: {
        syntax?: string;
        type?: string;
        null?: string;
    };
}
export interface ReadonlyObjectSchema<Props extends string = string, Required extends Props = Props> {
    type: "object";
    properties?: Readonly<Record<Props, Schema | ReadonlySchema>>;
    required?: boolean | Readonly<Required[]>;
    additionalProperties?: boolean | Schema | ReadonlySchema;
    minProperties?: number;
    maxProperties?: number;
    nullable?: boolean;
    keys?: Readonly<Props[]>;
    key?: KeySchema;
    errors?: {
        syntax?: string;
        type?: string;
        additionalProperty?: string;
        required?: string;
        minProperties?: string;
        maxProperties?: string;
        null?: string;
    };
}
export interface ReadonlyArraySchema<Items extends Schema | ReadonlySchema = Schema | ReadonlySchema> {
    type: "array";
    items?: Items;
    minItems?: number;
    maxItems?: number;
    nullable?: boolean;
    errors?: {
        syntax?: string;
        type?: string;
        item?: string;
        minItems?: string;
        maxItems?: string;
        null?: string;
    };
}
export interface ReadonlyMappedArraySchema<Keys extends string = string, Required extends Keys = Keys> {
    type: "mapped";
    value?: Schema | ReadonlySchema;
    keys?: Readonly<Keys[]>;
    required?: boolean | Readonly<Required[]>;
    additionalKeys?: boolean | RegExPattern;
    minKeys?: number;
    maxKeys?: number;
    nullable?: boolean;
    key?: KeySchema;
    errors?: {
        syntax?: string;
        type?: string;
        value?: string;
        required?: string;
        additionalKey?: string;
        minKeys?: string;
        maxKeys?: string;
        null?: string;
    };
}
export interface ReadonlyConstantSchema {
    type: "constant";
    enum?: Readonly<string[]>;
    pattern?: RegExPattern;
    format?: SchemaStringType;
    minLength?: number;
    maxLength?: number;
    nullable?: boolean;
    default?: string | (() => string);
    errors?: {
        syntax?: string;
        type?: string;
        enum?: string;
        pattern?: string;
        format?: string;
        minLength?: string;
        maxLength?: string;
        null?: string;
    };
}
export interface ReadonlyTextSchema {
    type: "string";
    enum?: Readonly<string[]>;
    pattern?: RegExPattern;
    format?: SchemaStringType;
    minLength?: number;
    maxLength?: number;
    nullable?: boolean;
    default?: string | (() => string);
    errors?: {
        syntax?: string;
        type?: string;
        enum?: string;
        pattern?: string;
        format?: string;
        minLength?: string;
        maxLength?: string;
        null?: string;
    };
}
export interface ReadonlyNumberSchema {
    type: "number";
    minimum?: number;
    maximum?: number;
    exclusiveMinimum?: number;
    exclusiveMaximum?: number;
    nan?: boolean;
    infinite?: boolean | 1 | -1 | 0;
    multipleOf?: number;
    nullable?: boolean;
    default?: number | (() => number);
    errors?: {
        syntax?: string;
        type?: string;
        minimum?: string;
        maximum?: string;
        exclusiveMinimum?: string;
        exclusiveMaximum?: string;
        nan?: string;
        infinite?: string;
        multipleOf?: string;
        null?: string;
    };
}
export interface ReadonlyIntegerSchema {
    type: "integer";
    minimum?: number;
    maximum?: number;
    exclusiveMinimum?: number;
    exclusiveMaximum?: number;
    enum?: number[];
    nan?: boolean;
    infinite?: boolean | 1 | -1 | 0;
    multipleOf?: number;
    nullable?: boolean;
    default?: number | (() => number);
    errors?: {
        syntax?: string;
        type?: string;
        minimum?: string;
        maximum?: string;
        exclusiveMinimum?: string;
        exclusiveMaximum?: string;
        enum?: string;
        nan?: string;
        infinite?: string;
        multipleOf?: string;
        null?: string;
    };
}
export interface ReadonlyBooleanSchema {
    type: "boolean";
    value?: boolean;
    nullable?: boolean;
    default?: boolean | (() => boolean);
    errors?: {
        syntax?: string;
        type?: string;
        value?: string;
        null?: string;
    };
}
export interface ReadonlyAnySchema {
    type: "any";
    nullable?: boolean;
    errors?: {
        syntax?: string;
        type?: string;
        null?: string;
    };
}
export interface ReadonlyExclusiveSchema {
    type: "<not>";
    types: Readonly<(Schema | ReadonlySchema)["type"] | (Schema | ReadonlySchema)["type"][]>;
    nullable?: boolean;
    errors?: {
        syntax?: string;
        type?: string;
        null?: string;
    };
}
export interface ReadonlyInclusiveSchema {
    type: "<any>";
    types: Readonly<(Schema | ReadonlySchema)[]>;
    nullable?: boolean;
    errors?: {
        syntax?: string;
        type?: string;
        null?: string;
    };
}
export type Schema = ObjectSchema | ArraySchema | MappedArraySchema | ConstantSchema | TextSchema | NumberSchema | IntegerSchema | BooleanSchema | AnySchema | ExclusiveSchema | InclusiveSchema;
export type ReadonlySchema = ReadonlyObjectSchema | ReadonlyArraySchema | ReadonlyMappedArraySchema | ReadonlyConstantSchema | ReadonlyTextSchema | ReadonlyNumberSchema | ReadonlyIntegerSchema | ReadonlyBooleanSchema | ReadonlyAnySchema | ReadonlyExclusiveSchema | ReadonlyInclusiveSchema;
export type CertainSchema = ObjectSchema | ArraySchema | MappedArraySchema | ConstantSchema | TextSchema | NumberSchema | IntegerSchema | BooleanSchema;
export type ReadonlyCertainSchema = ReadonlyObjectSchema | ReadonlyArraySchema | ReadonlyMappedArraySchema | ReadonlyConstantSchema | ReadonlyTextSchema | ReadonlyNumberSchema | ReadonlyIntegerSchema | ReadonlyBooleanSchema;
export interface RJSONSchema<S extends Schema | ReadonlySchema = Schema | ReadonlySchema> {
    version: "1.0";
    schema: S;
}
type TypeNullable_<T, Nullable extends boolean> = Nullable extends true ? T | null : T;
type TypeofObjectProp_<Properties, K extends keyof Properties> = TypeNullable_<Properties[K] extends {
    type: "object";
} | {
    type: "mapped";
} | {
    type: "array";
} ? TypeOfSchema<Properties[K]> : Properties[K] extends {
    type: "constant";
} | {
    type: "string";
} ? string : Properties[K] extends {
    type: "number";
} | {
    type: "integer";
} ? number : Properties[K] extends {
    type: "boolean";
} ? boolean : any, Properties[K] extends {
    nullable: true;
} ? true : false>;
export type TypeOfSchema<S extends CertainSchema | ReadonlyCertainSchema = never> = S extends {
    type: "mapped";
    value?: infer ValSchema extends CertainSchema | ReadonlyCertainSchema;
    keys?: (infer Keys extends string)[];
    required?: infer ReqAll extends string[] | boolean | undefined;
} ? TypeNullable_<S extends {
    required: any;
} ? ReqAll extends (infer Req extends string)[] ? {
    [K in Keys as K extends Req ? K : never]: K extends Req ? TypeOfSchema<ValSchema> : never;
} & {
    [K in Keys as K extends Req ? never : K]?: K extends Req ? never : TypeOfSchema<ValSchema>;
} : ReqAll extends true ? {
    [K in Keys]: TypeOfSchema<ValSchema>;
} : ReqAll extends false ? {
    [K in Keys]?: TypeOfSchema<ValSchema>;
} : {
    [K in Keys]?: TypeOfSchema<ValSchema>;
} : {
    [K in Keys]?: TypeOfSchema<ValSchema>;
}, S extends {
    nullable: true;
} ? true : false> : S extends {
    type: "object";
    properties?: infer Properties extends Record<string, any>;
    required?: infer ReqAll extends string[] | boolean | undefined;
} ? TypeNullable_<Properties extends Record<infer Props extends string, any> ? S extends {
    required: any;
} ? ReqAll extends (infer Req extends string)[] ? {
    [K in Props as K extends Req ? K : never]: K extends Req ? TypeofObjectProp_<Properties, K> : never;
} & {
    [K in Props as K extends Req ? never : K]?: K extends Req ? never : TypeofObjectProp_<Properties, K>;
} : ReqAll extends true ? {
    [K in Props]: TypeofObjectProp_<Properties, K>;
} : ReqAll extends false ? {
    [K in Props]?: TypeofObjectProp_<Properties, K>;
} : {
    [K in Props]?: TypeofObjectProp_<Properties, K>;
} : {
    [K in Props]?: TypeofObjectProp_<Properties, K>;
} : Record<string, never>, S extends {
    nullable: true;
} ? true : false> : S extends {
    type: "array";
    items?: infer ItemsSchema extends CertainSchema | ReadonlyCertainSchema;
} ? TypeNullable_<S["items"] extends undefined ? any : TypeOfSchema<ItemsSchema>[], S extends {
    nullable: true;
} ? true : false> : S extends {
    type: "constant";
} | {
    type: "string";
} ? TypeNullable_<string, S extends {
    nullable: true;
} ? true : false> : S extends {
    type: "number";
} | {
    type: "integer";
} ? TypeNullable_<number, S extends {
    nullable: true;
} ? true : false> : S extends {
    type: "boolean";
} ? TypeNullable_<boolean, S extends {
    nullable: true;
} ? true : false> : TypeNullable_<any, S extends {
    nullable: true;
} ? true : false>;
export type TypeOfRJSONSchema<S extends {
    version: string;
    schema: CertainSchema | ReadonlyCertainSchema;
} | Readonly<{
    version: string;
    schema: CertainSchema | ReadonlyCertainSchema;
}>> = TypeOfSchema<S["schema"]>;
export declare const ANY_SCHEMA: AnySchema;
export {};
//# sourceMappingURL=types.d.ts.map