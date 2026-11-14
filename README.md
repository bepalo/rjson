# 🏆 @bepalo/rjson

![hero](./assets/hero.png)

[![npm version](https://img.shields.io/npm/v/@bepalo/rjson.svg)](https://www.npmjs.com/package/@bepalo/rjson)
[![CI](https://img.shields.io/github/actions/workflow/status/bepalo/rjson/ci.yaml?label=ci)](https://github.com/bepalo/rjson/actions/workflows/ci.yaml)
[![tests](https://img.shields.io/github/actions/workflow/status/bepalo/rjson/testing.yaml?label=tests)](https://github.com/bepalo/rjson/actions/workflows/testing.yaml)
[![license](https://img.shields.io/npm/l/@bepalo/rjson.svg)](LICENSE)

<!-- ![Benchmarked](https://img.shields.io/badge/benchmarked-yes-green) -->

[![Vitest](https://img.shields.io/badge/vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)](test-result.md)

**A compact, URL-friendly serialization format that is smaller than JSON while remaining human-readable and fast to parse.**

RJSON (Remote JavaScript Object Notation) is a specification and implementation inspired by RISON and it was originally designed for better frontend-to-backend communication via search parameters.

Currently RJSON, TRJSON, TJSON parsing are provided by this library.

- **RJSON**: The base RJSON parser and stringifier.
- **TRJSON**: The typed RJSON parser and stringifier which validates while parsing based on the given schema.
- **TJSON**: The Typed JSON parser and stringifier which validates while parsing based on the given schema.

## 🎯 Why RJSON?

JSON is an excellent interchange format, but:

- It is not as compressed as it can be
- It is not url friendly
- It cannot represent several JavaScript runtime values: `undefined` `NaN` `Infinity` `-Infinity` `-0`
- It does not support mapped arrays such as `~T(a,b,c)~` -> `{a:true,b:true,c:true}`

RJSON preserves these values while remaining compact, human-readable, and URL-friendly. Now is typed and validated via a schema.

```ts
const value = {
  active: true,
  deletedAt: undefined,
  score: NaN,
  null: null,
  "limit.upper": Infinity,
  "limit.lower": -Infinity,
};

const text = RJSON.stringify(value);
```

Output:

```txt
(active:T,deletedAt:U,score:X,null:N,limit.upper:I,limit.lower:-I)
```

An example of the TRJSON (Typed RJSON) parser.

```ts
import { TRJSON } from "@bepalo/rjson/typed";

const parsed = TRJSON.parse(
  `(
    id: "u-1234",
    name: "Adam El",
    email: "adam@gmail.com",
    age: 30,
    // additional properties
    "more-data": "Thank God and The Holy Virgin Mary!",
    account.balance: 1000.50, // line-comments are now added
    :N
  )`,
  {
    version: "1.0",
    schema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          pattern: "^u-\\d{4}$",
          errors: {
            syntax: "Invalid id",
            type: "Invalid id type",
            pattern: "Invalid id pattern",
          },
        },
        name: {
          type: "string",
          pattern: "^[A-Z][a-zA-Z]+ [A-Z][a-zA-Z]+$",
          minLength: 5,
          maxLength: 30,
          errors: {
            syntax: "Invalid name",
            type: "Invalid name type",
            pattern: "Invalid name format. Expected 'Firstname Lastname'",
            minLength: "name too short",
            maxLength: "name too long",
          },
        },
        email: {
          type: "string",
          format: "email",
          maxLength: 30,
          errors: {
            syntax: "Invalid email",
            type: "Invalid email type",
            maxLength: "Email too long",
          },
        },
        age: {
          type: "integer",
          minimum: 18,
          maximum: 90,
          errors: {
            syntax: "Invalid age",
            type: "Invalid age type",
            minimum: "Age below 18",
            maximum: "Age above 90",
          },
        },
        flags: {
          type: "<any>",
          types: [
            { type: "object", maxProperties: 5 },
            { type: "mapped", maxKeys: 5 },
          ],
        },
        "more-data": {
          type: "<not>",
          types: ["object", "array", "mapped"],
        },
      },
      // required: ["id", "name", "email", "age"],
      required: true,
      optional: ["flags", "more-data"],
      maxProperties: 7,
      additionalProperties: true,
      // additionalProperties: {
      //   type: "any",
      //   nullable: false
      // },
      // keyOptions: {
      //   noDots: true,
      //   noText: true,
      //   noEmpty: true,
      // },
      errors: {
        syntax: "Malformed data",
        type: "Invalid data type",
        keySyntax: "Invalid data property",
        null: "Null data",
        additionalProperty: "Extra property",
        required: "Missing required properties",
      },
    },
  },
);
```

Output:

```sh
{
  id: "u-1234",
  name: "Adam",
  email: "adam@gmail.com",
  age: 30,
  "more-data": "Thank God and The Holy Virgin Mary!",
  "account.balance": 1000.5,
  "": null,
}
```

An example of the TJSON (Typed JSON) parser.

```ts
import { TJSON } from "@bepalo/rjson/typed-json";

const parsed = TJSON.parse(
  `{
    "id": "u-1234",
    "name": "Adam El",
    "email": "adam@gmail.com",
    "age": 30,
    // additional properties
    "more-data": "Thank God and The Holy Virgin Mary!",
    "account.balance": 1000.50, // line-comments are now added
    "": null
  }`,
  {
    version: "1.0",
    schema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          pattern: "^u-\\d{4}$",
          errors: {
            syntax: "Invalid id",
            type: "Invalid id type",
            pattern: "Invalid id pattern",
          },
        },
        name: {
          type: "string",
          pattern: "^[A-Z][a-zA-Z]+ [A-Z][a-zA-Z]+$",
          minLength: 5,
          maxLength: 30,
          errors: {
            syntax: "Invalid name",
            type: "Invalid name type",
            pattern: "Invalid name format. Expected 'Firstname Lastname'",
            minLength: "name too short",
            maxLength: "name too long",
          },
        },
        email: {
          type: "string",
          format: "email",
          maxLength: 30,
          errors: {
            syntax: "Invalid email",
            type: "Invalid email type",
            maxLength: "Email too long",
          },
        },
        age: {
          type: "integer",
          minimum: 18,
          maximum: 90,
          errors: {
            syntax: "Invalid age",
            type: "Invalid age type",
            minimum: "Age below 18",
            maximum: "Age above 90",
          },
        },
        flags: {
          type: "<any>",
          types: [
            { type: "object", maxProperties: 5 },
            { type: "mapped", maxKeys: 5 },
          ],
        },
        "more-data": {
          type: "<not>",
          types: ["object", "array", "mapped"],
        },
      },
      // required: ["id", "name", "email", "age"],
      required: true,
      optional: ["flags", "more-data"],
      maxProperties: 7,
      additionalProperties: true,
      errors: {
        syntax: "Malformed data",
        type: "Invalid data type",
        keySyntax: "Invalid data property",
        null: "Null data",
        additionalProperty: "Extra property",
        required: "Missing required properties",
      },
    },
  },
);
```

Output:

```sh
{
  id: "u-1234",
  name: "Adam El",
  email: "adam@gmail.com",
  age: 30,
  "more-data": "Thank God and The Holy Virgin Mary!",
  "account.balance": 1000.5,
  "": null,
}
```

## ✨ Features

- ✨ Support for type validated parsing for both RJSON and JSON.
- ⚡ Fast parser with direct character scanning (recursive descent parsing).
- 📦 Smaller than JSON for many real-world payloads
- 🌐 URL-friendly syntax
- 🧩 Supports objects, arrays, strings, numbers, booleans
- 🔐 Supports `null`, `undefined`, `-0`, `NaN`, `Infinity`, `-Infinity`
- 🗜️ Built-in mapped-array compression `~T(id,title,body)~` -> `{ id:true, title:true, body:true }`
- 🔄 Value-preserving roundtrip. `RJSON.parse(RJSON.stringify(value))` preserves JavaScript value semantics.
- 📝 Tagged template support
- ☑️ Whitespace support (starting from v2.1.11)
- 🚀 Runtime agnostic (Node.js, Bun, Deno, Browser)
- 🟦 TypeScript ready
- 🔧 Zero dependencies

## 📑 Table of Contents

- [🎯 Why RJSON?](#-why-rjson)
- [✨ Features](#-features)
- [🚀 Get Started](#-get-started)
  - [📥 Installation](#-installation)
- [📦 Quick Start](#-quick-start)
  - [Parse RJSON](#parse-rjson)
  - [Stringify Objects](#stringify-objects)
  - [Stringify arrays](#stringify-arrays)
  - [Stringify mapped-arrays](#stringify-mapped-arrays)
  - [Tagged Template Helper](#tagged-template-helper)
- [🔧 Performance](#-performance)
- [📚 Syntax Overview](#-syntax-overview)
- [📚 Core Types](#-core-types)
  - [Objects](#objects)
  - [Arrays](#arrays)
  - [Nested Structures](#nested-structures)
  - [Strings](#strings)
  - [Numbers](#numbers)
  - [Booleans](#booleans)
  - [Null](#null)
  - [Undefined](#undefined)
- [🗜️ Mapped Arrays](#️-mapped-arrays)
- [🔧 API Reference](#-api-reference)
  - [parseRJSON](#parserjson)
  - [stringifyRJSON](#stringifyrjson)
  - [stringifyRJSONMappedArray](#stringifyrjsonmappedarray)
  - [rjson](#rjson)
- [📄 License](#-license)
- [🕊️ Thanks and Enjoy](#️-thanks-and-enjoy)
- [💖 Be a Sponsor](#-be-a-sponsor)

## 🚀 Get Started

### 📥 Installation

#### bun

```bash
bun add @bepalo/rjson
```

#### npm

```bash
npm install @bepalo/rjson
```

#### pnpm

```bash
pnpm add @bepalo/rjson
```

#### deno

```ts
import { RJSON } from "jsr:@bepalo/rjson";
```

---

You can also benchmark using these scripts.

```sh
pnpm run benchmark:node
bun run benchmark:bun
```

## 📦 Quick Start

### Parse RJSON

```ts
import { RJSON } from "@bepalo/rjson";

const user = RJSON.parse(
  "(name:'Adam',age:30,active:T,tasks:_('push','deploy','sleep')_)",
);

console.log(user);
```

Output:

```js
{
  name: "Adam",
  age: 30,
  active: true,
  tasks: [ "push", "deploy", "sleep" ],
}
```

### Stringify Objects

```ts
import { RJSON } from "@bepalo/rjson";

const text = RJSON.stringify({
  name: "Adam",
  age: 30,
  active: true,
});

console.log(text);
```

Output:

```txt
(name:'Adam',age:30,active:T)
```

### Stringify arrays

```ts
import { RJSON } from "@bepalo/rjson";

const text = RJSON.stringify([1, 3.1415, null, undefined, true, "hello"]);

console.log(text);
```

Output:

```txt
_(1,3.1415,N,,T,'hello')_
```

### Stringify mapped-arrays

```ts
import { RJSON } from "@bepalo/rjson";

const text = RJSON.stringifyMappedArray(true, ["id", "title", "body"]);

console.log(text);
```

Output:

```txt
~T(id,title,body)~
```

### Tagged Template Helper

```ts
import { rjson } from "@bepalo/rjson";

const name = "Adam";
const age = 30;

const user = rjson`(name:'${name}',age:${age},active:T)`;

console.log(user);
```

Output:

```js
{
  name: "Adam",
  age: 30,
  active: true,
}
```

## 🔧 Performance

### Operations Benchmark

| Operation                 | RJSON          | JSON           | RJSON vs JSON   |
| ------------------------- | -------------- | -------------- | --------------- |
| Stringify (mixed data)    | 14,466 ops/sec | 13,440 ops/sec | 1.08x faster ✅ |
| Parse (mixed data)        | 4,835 ops/sec  | 14,093 ops/sec | 2.91x slower    |
| Stringify (numbers)       | 3,670 ops/sec  | 2,898 ops/sec  | 1.27x faster ✅ |
| Parse (numbers)           | 1,457 ops/sec  | 6,736 ops/sec  | 4.63x slower    |
| Stringify (strings)       | 4,544 ops/sec  | 10,706 ops/sec | 2.35x slower    |
| Parse (strings)           | 4,294 ops/sec  | 10,125 ops/sec | 2.36x slower    |
| Stringify (nested)        | 25,089 ops/sec | 29,571 ops/sec | 1.18x slower    |
| Parse (nested)            | 7,727 ops/sec  | 19,597 ops/sec | 2.53x slower    |
| Stringify (large dataset) | 484 ops/sec    | 536 ops/sec    | 1.07x slower    |
| Parse (large dataset)     | 239 ops/sec    | 673 ops/sec    | 2.80x slower    |

### Size Comparison

| Dataset                    | RJSON Size | JSON Size | Compression |
| -------------------------- | ---------- | --------- | ----------- |
| Mixed (100 records)        | 8,318 B    | 9,666 B   | -13.9% ✅   |
| Numbers (500 values)       | 33,667 B   | 33,592 B  | +0.2%       |
| Strings (100 records)      | 21,363 B   | 22,361 B  | -4.5% ✅    |
| Nested (depth 4)           | 4,305 B    | 5,029 B   | -14.4% ✅   |
| Large mixed (2000 records) | 175,110 B  | 202,108 B | -13.4% ✅   |

### Summary

| Aspect               | RJSON                                 | JSON                                  |
| -------------------- | ------------------------------------- | ------------------------------------- |
| **Implementation**   | Pure JavaScript                       | Native C++                            |
| **Payload Size**     | ✅ 4-14% smaller                      | ❌ Larger                             |
| **Stringify Speed**  | ✅ Up to 1.27x faster (mixed/numeric) | ❌ 1.07-3.19x faster (strings/nested) |
| **Parse Speed**      | ❌ 2.5-5.95x slower                   | ✅ Significantly faster               |
| **Non-JSON Support** | ✅ NaN, Infinity, undefined           | ❌ Not supported                      |
| **Key Format**       | ✅ Unquoted by default                | ❌ Always quoted                      |
| **Memory Usage**     | ✅ Smaller strings                    | ❌ Larger strings                     |

![benchmark](./assets/benchmark.png)

### Key Takeaways

#### ✅ Strengths

- Better compression: RJSON produces 4-14% smaller payloads for typical data
- Faster stringification for mixed and numeric data (up to 1.27x faster)
- Supports non-JSON values: NaN, Infinity, -Infinity, undefined
- More compact syntax: No quotes around object keys by default

#### ⚠️ Trade-offs

- Parse is 2.5-5x slower than JSON.parse (pure JS vs native C++)
- String-heavy data is slower to stringify (2.35x slower)
- Larger datasets show the performance gap more clearly

## 📚 Syntax Overview

| Type         | RJSON                         | JSON                         |
| ------------ | ----------------------------- | ---------------------------- |
| Object       | `(name:'John')`               | `{"name":"John"}`            |
| Array        | `_(1,2,3)_`                   | `[1,2,3]`                    |
| Mapped Array | `~T(admin,user)~`             | `{"admin":true,"user":true}` |
| String       | `'hello'` `"hello"` \`hello\` | `"hello"`                    |
| Number       | `123`                         | `123`                        |
| Boolean      | `T` / `F`                     | `true` / `false`             |
| Null         | `N`                           | `null`                       |
| Undefined    | `U`                           | Not supported                |
| NaN          | `X`                           | Not Supported                |
| Infinity     | `I`                           | Not Supported                |
| -Infinity    | `-I`                          | Not Supported                |
| -0           | `-0`                          | Not Supported                |

### 📚 Core Types

#### Objects

```txt
(name:'John',age:30)
```

Produces:

```js
{
  name: "John",
  age: 30
}
```

#### Arrays

```txt
_(1,2,3,4)_
```

Produces:

```js
[1, 2, 3, 4];
```

#### Nested Structures

```txt
(user:(name:'John',age:30),active:T)
```

Produces:

```js
{
  user: {
    name: "John",
    age: 30
  },
  active: true
}
```

#### Strings

RJSON supports three string delimiters: `'` `"` `

```txt
'hello'
"hello"
`hello`
```

The serializer automatically chooses the delimiter that requires the least escaping.

```ts
RJSON.stringify(`'"hello"'`);
```

Output:

```txt
`'"hello"'`
```

This keeps serialized output compact and readable.

#### Numbers

Supported formats:

```txt
123
-123
+123
12.5
1e10
1e-10
-0
X -> NaN
I -> Infinity
-I -> -Infinity
```

Examples:

```txt
age:30
price:19.99
distance:1.5e6
```

#### Booleans

```txt
_( T, F )_
```

Produces:

```js
[true, false];
```

#### Null

```txt
N
```

Produces:

```js
null;
```

#### Undefined

```txt
(name:U)
```

Produces:

```js
{
  name: undefined;
}
```

Empty values are also treated as undefined:

```txt
(name:,array:_(,)_,mapped:~(a)~,empty:(),end:)
```

Produces:

```js
{
  name: undefined,
  array: [ undefined ],
  mapped: {
    a: undefined,
  },
  empty: {},
  end: undefined,
}
```

### 🗜️ Mapped Arrays

Mapped arrays compress repeated values.

Instead of doing:

```js
{
  admin: true,
  editor: true,
  user: true
}
```

Use:

```txt
~T(admin,editor,user)~
```

Produces:

```js
{
  admin: true,
  editor: true,
  user: true
}
```

---

The value can be any valid RJSON type. However, to have an object as value
its start token `(` has to be escaped.

_NOTE: Allowed whitespace positions. Also whitespaces are not required._

```txt
~ \(roles:_('admin','user')_) (create,update,delete)~

~ F (create,update,delete)~

~ ~ F (admin,user)~ (create,update,delete)~
```

## 🔧 API Reference

### parseRJSON

Parses RJSON from string.

```ts
const value = parseRJSON("(name:'John',active:T)");
```

### stringifyRJSON

Serializes JavaScript values to RJSON format.

```ts
const text = stringifyRJSON({
  name: "John",
  active: true,
});
```

Result:

```txt
(name:'John',active:T)
```

### stringifyRJSONMappedArray

Creates mapped-array expressions.

```ts
stringifyRJSONMappedArray(true, ["read", "write", "delete"]);
```

Result:

```txt
~T(read,write,delete)~
```

### rjson

Tagged-template parser.

```ts
const data = rjson`
(name:'John')
`;
```

## 🔄 Migration Guide

### Upgrading from v1.0.10 to v2.1.11

RJSON `v2.x` introduces a fully optimized grammar layout that treats explicit `null` and implicit `undefined` as independent, native values. If you are migrating an existing application from a `v1.x` runtime, use the matrix below to audit changes to your network transport footprints and api surface.

#### Serialization Footprint Matrix

| Value / API Reference       | Target v1.0.10          | Target v2.1.11        | Notes / Semantic Shifts                                                            |
| :-------------------------- | :---------------------- | :-------------------- | :--------------------------------------------------------------------------------- |
| **`null`**                  | `""`                    | `"N"`                 | Now serialized explicitly to prevent collision with missing properties.            |
| **`undefined`**             | `"U"`                   | `""` \| `"U"`         | Evaluates to an empty slot inside collection layouts; returns `"U"` if standalone. |
| **`[1, undefined, 3]`**     | `_(1,U,3)_`             | `_(1,,3)_`            | Array holes leverage highly efficient conditional trailing comma notation.         |
| **`[,]`** **`[,,]`**        | `_()_` `_(,)_`          | `_(,)_` `_(,,)_`      | Empty array elements are now handled properly and treated as `undefined`.          |
| **`NaN`**                   | `null`                  | `X`                   | Native support added for IEEE 754 special values.                                  |
| **`Infinity`**              | `null`                  | `I`                   | Native positive infinity tracking.                                                 |
| **`-Infinity`**             | `null`                  | `-I`                  | Native negative infinity tracking.                                                 |
| **`-0`**                    | `0`                     | `-0`                  | Sign-bit fidelity preserved during serialization loops.                            |
| **`stringifyRJSONString`**  | `stringifyRJSONString`  | `stringifyRJSONText`  | Utility renamed to clear naming collision with global `String`.                    |
| **`RJSON.stringifyString`** | `RJSON.stringifyString` | `RJSON.stringifyText` | Namespace reference updated to point to the text subsystem encoder.                |

## 📄 License

MIT

## 🕊️ Thanks and Enjoy

If you find RJSON useful, please consider starring the repository and sharing it with others.

## 💖 Be a Sponsor

Support development and future improvements.

<a href="https://ko-fi.com/natieshzed">
  <img height="32" src="https://img.shields.io/badge/Ko--fi-donate-orange?style=for-the-badge&logo=ko-fi&logoColor=white">
</a>
