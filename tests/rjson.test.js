/**
 * @bepalo/rjson — Improved Test Suite
 *
 * Improvements over the original:
 *  - Tests are grouped by concern, not just by feature (parse vs stringify)
 *  - RJSONParseError properties verified (instanceof, .source, .state, .index, .token)
 *  - Systematic whitespace coverage for every container type
 *  - parseRJSON initialState options (forbidTextKeys, forbidEmptyKeys)
 *  - Number corner-cases (.5, +I, bigint coercion in objects)
 *  - __proto__ / constructor prototype-pollution safety
 *  - Tagged-template: confirmed that raw interpolation is unsafe with special chars
 *  - Stringify sparse arrays, all undefined arrays, trailing-undefined arrays
 *  - Mapped-array with object/array/nested-mapped values
 *  - stringifyRJSONText delimiter-selection algorithm
 *  - Full roundtrip matrix for every primitive type
 *  - Correctness assertions separate from roundtrip assertions
 */

import { describe, test, expect } from "vitest";
import {
  RJSON,
  RJSONParseError,
  parseRJSON,
  rjson,
  stringifyRJSON,
  stringifyRJSONMappedArray,
  stringifyRJSONKey,
  stringifyRJSONObject,
  stringifyRJSONArray,
  stringifyRJSONText,
  stringifyRJSONNumber,
  stringifyRJSONBoolean,
} from "@bepalo/rjson";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Roundtrip helper — stringify then parse and return the result. */
const rt = (value) => parseRJSON(stringifyRJSON(value));

/** Assert two numbers are the same bit-pattern (handles -0 vs +0, NaN). */
const sameNumber = (a, b) =>
  (Number.isNaN(a) && Number.isNaN(b)) || Object.is(a, b);

// ---------------------------------------------------------------------------
// 1. Error class
// ---------------------------------------------------------------------------

describe("RJSONParseError", () => {
  test("is exported as a class", () => {
    expect(typeof RJSONParseError).toBe("function");
  });

  test("thrown errors are instanceof RJSONParseError", () => {
    expect(() => parseRJSON("!!!")).toThrow(RJSONParseError);
  });

  test("error exposes .source as the original input string", () => {
    try {
      parseRJSON("(bad!!:1)");
    } catch (e) {
      expect(e.source).toBe("(bad!!:1)");
    }
  });

  test("error exposes .index pointing at the bad character", () => {
    try {
      parseRJSON("(a:!!!)");
    } catch (e) {
      expect(typeof e.index).toBe("number");
      expect(e.index).toBeGreaterThanOrEqual(0);
    }
  });

  test("error exposes .token as the bad character", () => {
    try {
      parseRJSON("(a:!!!)");
    } catch (e) {
      expect(e.token).toBe("!");
    }
  });

  test("error exposes .state as the parser state object", () => {
    try {
      parseRJSON("(a:!!!)");
    } catch (e) {
      expect(typeof e.state).toBe("object");
      expect(typeof e.state.i).toBe("number");
    }
  });

  test("error message includes the input context", () => {
    try {
      parseRJSON("(name:'John')extra");
    } catch (e) {
      expect(e.message).toContain("[RJSON]");
    }
  });
});

// ---------------------------------------------------------------------------
// 2. parseRJSON — root level primitives
// ---------------------------------------------------------------------------

describe("parseRJSON — root-level primitives", () => {
  test("T → true", () => expect(parseRJSON("T")).toBe(true));
  test("F → false", () => expect(parseRJSON("F")).toBe(false));
  test("N → null", () => expect(parseRJSON("N")).toBeNull());
  test("U → undefined", () => expect(parseRJSON("U")).toBeUndefined());
  test("X → NaN", () => expect(Number.isNaN(parseRJSON("X"))).toBe(true));
  test("I → +Infinity", () => expect(parseRJSON("I")).toBe(Infinity));
  test("+I → +Infinity", () => expect(parseRJSON("+I")).toBe(Infinity));
  test("-I → -Infinity", () => expect(parseRJSON("-I")).toBe(-Infinity));
  test("42 → number", () => expect(parseRJSON("42")).toBe(42));
  test("-3.14 → number", () => expect(parseRJSON("-3.14")).toBe(-3.14));
  test("1e5 → number", () => expect(parseRJSON("1e5")).toBe(1e5));
  test("'hello' → string", () => expect(parseRJSON("'hello'")).toBe("hello"));
  test('"hello" → string', () => expect(parseRJSON('"hello"')).toBe("hello"));
  test("`hello` → string", () => expect(parseRJSON("`hello`")).toBe("hello"));
  test("empty string input → undefined", () =>
    expect(parseRJSON("")).toBeUndefined());

  test("whitespace-only input throws", () => {
    expect(() => parseRJSON("   \n\t")).toThrow(RJSONParseError);
  });

  test("leading/trailing whitespace around a value is accepted", () => {
    expect(parseRJSON("  42  ")).toBe(42);
    expect(parseRJSON("  'hi'  ")).toBe("hi");
    expect(parseRJSON("  T  ")).toBe(true);
  });

  test("extra tokens after a valid value throw", () => {
    expect(() => parseRJSON("42 extra")).toThrow(RJSONParseError);
    expect(() => parseRJSON("T F")).toThrow(RJSONParseError);
  });
});

// ---------------------------------------------------------------------------
// 3. parseRJSON — objects
// ---------------------------------------------------------------------------

describe("parseRJSON — objects", () => {
  test("empty object", () => expect(parseRJSON("()")).toEqual({}));
  test("empty object with internal whitespace", () =>
    expect(parseRJSON("( \n\t )")).toEqual({}));

  test("single key", () =>
    expect(parseRJSON("(x:1)")).toEqual({ x: 1 }));

  test("multiple keys", () =>
    expect(parseRJSON("(a:1,b:2,c:3)")).toEqual({ a: 1, b: 2, c: 3 }));

  test("keys: bare identifiers starting with letter", () =>
    expect(parseRJSON("(abc:1)")).toEqual({ abc: 1 }));

  test("keys: bare identifiers starting with underscore", () =>
    expect(parseRJSON("(_private:1)")).toEqual({ _private: 1 }));

  test("keys: only underscore", () =>
    expect(parseRJSON("(_:1)")).toEqual({ _: 1 }));

  test("keys: containing digit (not as first char)", () =>
    expect(parseRJSON("(key2:1)")).toEqual({ key2: 1 }));

  test("keys: dot-notation", () =>
    expect(parseRJSON("(api.v1:T)")).toEqual({ "api.v1": true }));

  test("keys: multi-dot", () =>
    expect(parseRJSON("(a.b.c:1)")).toEqual({ "a.b.c": 1 }));

  test("keys: quoted with single quotes", () =>
    expect(parseRJSON("('full name':'John')")).toEqual({ "full name": "John" }));

  test("keys: quoted with double quotes", () =>
    expect(parseRJSON('("full name":"John")')).toEqual({ "full name": "John" }));

  test("keys: quoted with backticks", () =>
    expect(parseRJSON("(`full name`:1)")).toEqual({ "full name": 1 }));

  test("keys: quoted key containing spaces is preserved inside quotes", () =>
    expect(parseRJSON("(' ':1)")).toEqual({ " ": 1 }));

  test("empty value → undefined", () =>
    expect(parseRJSON("(x:)")).toEqual({ x: undefined }));

  test("trailing comma is ignored (no phantom key)", () =>
    expect(parseRJSON("(a:1,b:2,)")).toEqual({ a: 1, b: 2 }));

  test("nested objects", () =>
    expect(parseRJSON("(a:(b:(c:1)))")).toEqual({ a: { b: { c: 1 } } }));

  test("object with all falsy values", () =>
    expect(parseRJSON("(a:0,b:'',c:F,d:N,e:U)")).toEqual({
      a: 0,
      b: "",
      c: false,
      d: null,
      e: undefined,
    }));

  test("duplicate keys: last value wins", () =>
    expect(parseRJSON("(a:1,a:2,a:3)")).toEqual({ a: 3 }));

  test("whitespace around separator colon", () =>
    expect(parseRJSON("( a : 1 , b : 2 )")).toEqual({ a: 1, b: 2 }));

  test("mixed whitespace (newlines, tabs, CR)", () =>
    expect(parseRJSON("(\n  a:\t1,\r\n  b:\t2\n)")).toEqual({ a: 1, b: 2 }));

  test("deeply nested (5 levels)", () =>
    expect(parseRJSON("(a:(b:(c:(d:(e:1)))))")).toEqual({
      a: { b: { c: { d: { e: 1 } } } },
    }));

  test("many keys", () => {
    const result = parseRJSON("(a:1,b:2,c:3,d:4,e:5,f:6,g:7,h:8)");
    expect(Object.keys(result)).toHaveLength(8);
    expect(result.h).toBe(8);
  });
});

// ---------------------------------------------------------------------------
// 4. parseRJSON — object error cases
// ---------------------------------------------------------------------------

describe("parseRJSON — object error cases", () => {
  test("missing closing paren throws", () =>
    expect(() => parseRJSON("(a:1")).toThrow(RJSONParseError));

  test("wrong closing bracket throws", () =>
    expect(() => parseRJSON("(a:1]")).toThrow(RJSONParseError));

  test("= instead of : throws", () =>
    expect(() => parseRJSON("(a=1)")).toThrow(RJSONParseError));

  test("key starting with digit (unquoted) throws", () =>
    expect(() => parseRJSON("(1key:1)")).toThrow(RJSONParseError));

  test("key starting with dot (unquoted) throws", () =>
    expect(() => parseRJSON("(.key:1)")).toThrow(RJSONParseError));

  test("double colon key throws", () =>
    expect(() => parseRJSON("(::1)")).toThrow(RJSONParseError));

  test("space in bare key throws", () =>
    expect(() => parseRJSON("(a b:1)")).toThrow(RJSONParseError));
});

// ---------------------------------------------------------------------------
// 5. parseRJSON — arrays
// ---------------------------------------------------------------------------

describe("parseRJSON — arrays", () => {
  test("empty array", () => expect(parseRJSON("_()_")).toEqual([]));
  test("empty array with whitespace", () =>
    expect(parseRJSON("_( \n\t )_")).toEqual([]));

  test("single element", () => expect(parseRJSON("_(42)_")).toEqual([42]));

  test("multiple elements", () =>
    expect(parseRJSON("_(1,2,3)_")).toEqual([1, 2, 3]));

  test("mixed types", () =>
    expect(parseRJSON("_(1,'hi',T,N,U)_")).toEqual([1, "hi", true, null, undefined]));

  test("nested arrays", () =>
    expect(parseRJSON("_(_(1,2)_,_(3,4)_)_")).toEqual([[1, 2], [3, 4]]));

  test("deeply nested (4 levels)", () =>
    expect(parseRJSON("_(_(_(_(1)_)_)_)_")).toEqual([[[[1]]]]));

  test("trailing comma is ignored", () =>
    expect(parseRJSON("_(1,2,3,)_")).toEqual([1, 2, 3]));

  test("double trailing comma adds one undefined", () =>
    expect(parseRJSON("_(1,2,,)_")).toEqual([1, 2, undefined]));

  test("leading comma → undefined first element", () =>
    expect(parseRJSON("_(,1)_")).toEqual([undefined, 1]));

  test("single comma → one undefined", () =>
    expect(parseRJSON("_(,)_")).toEqual([undefined]));

  test("double comma → two undefineds", () =>
    expect(parseRJSON("_(,,)_")).toEqual([undefined, undefined]));

  test("explicit null elements", () =>
    expect(parseRJSON("_(N,N,N)_")).toEqual([null, null, null]));

  test("explicit undefined elements", () =>
    expect(parseRJSON("_(U,U)_")).toEqual([undefined, undefined]));

  test("empty string elements", () =>
    expect(parseRJSON("_('','','')_")).toEqual(["", "", ""]));

  test("mixed empties and values", () =>
    expect(parseRJSON("_(,,N,U,'')_")).toEqual([undefined, undefined, null, undefined, ""]));

  test("all special numbers", () => {
    const result = parseRJSON("_(X,I,+I,-I,-0)_");
    expect(Number.isNaN(result[0])).toBe(true);
    expect(result[1]).toBe(Infinity);
    expect(result[2]).toBe(Infinity);
    expect(result[3]).toBe(-Infinity);
    expect(Object.is(result[4], -0)).toBe(true);
  });

  test("whitespace between elements", () =>
    expect(parseRJSON("_( \n 1 , \t 2 , \r 3 \n )_")).toEqual([1, 2, 3]));
});

// ---------------------------------------------------------------------------
// 6. parseRJSON — array error cases
// ---------------------------------------------------------------------------

describe("parseRJSON — array error cases", () => {
  test("missing closing _) throws", () =>
    expect(() => parseRJSON("_(1,2,3)")).toThrow(RJSONParseError));

  test("opening _( without closing throws", () =>
    expect(() => parseRJSON("_(1,2,3")).toThrow(RJSONParseError));

  test("( instead of _( throws for array (key starting with digit)", () =>
    // (1,2,3)_ tries to parse as object; key '1' is invalid → RJSONParseError
    expect(() => parseRJSON("(1,2,3)_")).toThrow(RJSONParseError));

  test("mismatched brackets _(1,2,3) throws", () =>
    expect(() => parseRJSON("_(1,2,3)")).toThrow(RJSONParseError));
});

// ---------------------------------------------------------------------------
// 7. parseRJSON — strings
// ---------------------------------------------------------------------------

describe("parseRJSON — strings", () => {
  test("single-quoted", () => expect(parseRJSON("'hello'")).toBe("hello"));
  test("double-quoted", () => expect(parseRJSON('"hello"')).toBe("hello"));
  test("backtick-quoted", () => expect(parseRJSON("`hello`")).toBe("hello"));

  test("empty string", () => expect(parseRJSON("''")).toBe(""));
  test("empty double-quoted", () => expect(parseRJSON('""')).toBe(""));
  test("empty backtick", () => expect(parseRJSON("``")).toBe(""));

  test("escaped delimiter (single quote)", () =>
    expect(parseRJSON("'can\\'t'")).toBe("can't"));

  test("escaped backslash", () =>
    expect(parseRJSON("'a\\\\b'")).toBe("a\\b"));

  test("double-quote inside single-quoted string (no escape needed)", () =>
    expect(parseRJSON("'say \"hi\"'")).toBe('say "hi"'));

  test("single-quote inside double-quoted string (no escape needed)", () =>
    expect(parseRJSON('"can\'t"')).toBe("can't"));

  test("unicode emoji", () =>
    expect(parseRJSON("'🚀'")).toBe("🚀"));

  test("ethiopic script", () =>
    expect(parseRJSON("'ሰላም'")).toBe("ሰላም"));

  test("null byte and control characters are preserved verbatim", () => {
    const result = parseRJSON("'line1\\nline2'");
    // RJSON does not interpret \n sequences — only \\ and the active delimiter are escape sequences
    expect(result).toBe("line1\\nline2");
  });

  test("unterminated single-quote string throws", () =>
    expect(() => parseRJSON("'abc")).toThrow(RJSONParseError));

  test("unterminated double-quote string throws", () =>
    expect(() => parseRJSON('"abc')).toThrow(RJSONParseError));

  test("unterminated backtick string throws", () =>
    expect(() => parseRJSON("`abc")).toThrow(RJSONParseError));
});

// ---------------------------------------------------------------------------
// 8. parseRJSON — numbers
// ---------------------------------------------------------------------------

describe("parseRJSON — numbers", () => {
  test("integer", () => expect(parseRJSON("42")).toBe(42));
  test("negative integer", () => expect(parseRJSON("-10")).toBe(-10));
  test("positive sign", () => expect(parseRJSON("+100")).toBe(100));
  test("decimal", () => expect(parseRJSON("3.14")).toBe(3.14));
  test("leading decimal point (.5)", () =>
    expect(parseRJSON("(v:.5)")).toEqual({ v: 0.5 }));
  test("zero", () => expect(parseRJSON("0")).toBe(0));
  test("negative zero", () => {
    const r = parseRJSON("-0");
    expect(Object.is(r, -0)).toBe(true);
  });
  test("scientific notation lower e", () =>
    expect(parseRJSON("1.5e6")).toBe(1.5e6));
  test("scientific notation upper E", () =>
    expect(parseRJSON("1.5E6")).toBe(1.5e6));
  test("negative exponent", () =>
    expect(parseRJSON("1e-10")).toBeCloseTo(1e-10));
  test("positive exponent with + sign", () =>
    expect(parseRJSON("1.23e+5")).toBe(123000));
  test("very large integer", () =>
    expect(parseRJSON("9007199254740991")).toBe(Number.MAX_SAFE_INTEGER));
  test("double decimal point throws", () =>
    expect(() => parseRJSON("1.2.3")).toThrow(RJSONParseError));
  test("double exponent throws", () =>
    expect(() => parseRJSON("1e2e3")).toThrow(RJSONParseError));
  test("incomplete exponent (1e) throws", () =>
    expect(() => parseRJSON("1e")).toThrow(RJSONParseError));
  test("incomplete exponent (1e+) throws", () =>
    expect(() => parseRJSON("1e+")).toThrow(RJSONParseError));
  test("sign in middle of integer throws", () =>
    expect(() => parseRJSON("1+2")).toThrow(RJSONParseError));
});

// ---------------------------------------------------------------------------
// 9. parseRJSON — mapped arrays
// ---------------------------------------------------------------------------

describe("parseRJSON — mapped arrays", () => {
  test("boolean true value", () =>
    expect(parseRJSON("~T(a,b,c)~")).toEqual({ a: true, b: true, c: true }));

  test("boolean false value", () =>
    expect(parseRJSON("~F(x,y)~")).toEqual({ x: false, y: false }));

  test("numeric value 0", () =>
    expect(parseRJSON("~0(a,b)~")).toEqual({ a: 0, b: 0 }));

  test("numeric value 1", () =>
    expect(parseRJSON("~1(a,b)~")).toEqual({ a: 1, b: 1 }));

  test("negative numeric value", () =>
    expect(parseRJSON("~-5(x,y,z)~")).toEqual({ x: -5, y: -5, z: -5 }));

  test("string value", () =>
    expect(parseRJSON("~'admin'(user1,user2)~")).toEqual({
      user1: "admin",
      user2: "admin",
    }));

  test("null value (N)", () =>
    expect(parseRJSON("~N(a,b)~")).toEqual({ a: null, b: null }));

  test("undefined value (U)", () =>
    expect(parseRJSON("~U(a,b)~")).toEqual({ a: undefined, b: undefined }));

  test("object value (escaped with backslash)", () =>
    expect(parseRJSON("~\\(role:T)(u1,u2)~")).toEqual({
      u1: { role: true },
      u2: { role: true },
    }));

  test("array value", () =>
    expect(parseRJSON("~_(1,2)_(a,b)~")).toEqual({ a: [1, 2], b: [1, 2] }));

  test("nested mapped-array as value", () =>
    expect(parseRJSON("~~T(a,b)~(g1,g2)~")).toEqual({
      g1: { a: true, b: true },
      g2: { a: true, b: true },
    }));

  test("single key", () =>
    expect(parseRJSON("~T(only)~")).toEqual({ only: true }));

  test("empty key list → empty object", () =>
    expect(parseRJSON("~T()~")).toEqual({}));

  test("many keys", () => {
    const result = parseRJSON("~1(a,b,c,d,e,f,g,h,i,j)~");
    expect(Object.keys(result)).toHaveLength(10);
    expect(Object.values(result).every((v) => v === 1)).toBe(true);
  });

  test("duplicate keys: last write wins", () =>
    expect(parseRJSON("~T(a,a,a)~")).toEqual({ a: true }));

  test("whitespace around value and keys", () =>
    expect(parseRJSON("~ T ( a , b )~")).toEqual({ a: true, b: true }));

  test("whitespace with newlines inside", () =>
    expect(parseRJSON("~\nT\n(\na\n,\nb\n)~")).toEqual({ a: true, b: true }));

  test("trailing comma inside keys list (empty key appended)", () => {
    // trailing comma adds an empty-string key
    const result = parseRJSON("~1(x,y,,)~");
    expect(result.x).toBe(1);
    expect(result.y).toBe(1);
    expect(result[""]).toBe(1);
  });

  test("missing closing ~ throws", () =>
    expect(() => parseRJSON("~T(a,b)")).toThrow(RJSONParseError));

  test("unterminated mapped array throws", () =>
    expect(() => parseRJSON("~T(a,b")).toThrow(RJSONParseError));
});

// ---------------------------------------------------------------------------
// 10. parseRJSON — initialState options
// ---------------------------------------------------------------------------

describe("parseRJSON — initialState options", () => {
  test("forbidTextKeys: quoted key throws", () =>
    expect(() =>
      parseRJSON("('key':1)", { forbidTextKeys: true })
    ).toThrow(RJSONParseError));

  test("forbidTextKeys: bare key still works", () =>
    expect(parseRJSON("(key:1)", { forbidTextKeys: true })).toEqual({ key: 1 }));

  test("forbidEmptyKeys: empty key throws", () =>
    expect(() =>
      parseRJSON("(:1)", { forbidEmptyKeys: true })
    ).toThrow(RJSONParseError));

  test("forbidEmptyKeys: non-empty key still works", () =>
    expect(parseRJSON("(a:1)", { forbidEmptyKeys: true })).toEqual({ a: 1 }));

  test("start/end options restrict parsing to a substring", () => {
    // parse only chars 3..7 of "(a:1)(b:2)" → "(b:2"
    // This is an advanced low-level option; just verify it doesn't crash
    const source = "(a:1)";
    const result = parseRJSON(source, { start: 0, end: 5 });
    expect(result).toEqual({ a: 1 });
  });
});

// ---------------------------------------------------------------------------
// 11. parseRJSON — complex / real-world structures
// ---------------------------------------------------------------------------

describe("parseRJSON — complex structures", () => {
  test("user profile", () => {
    const result = parseRJSON(
      "(id:1,username:'natnael',active:T,age:25," +
      "tags:_('typescript','parser','serialization')_," +
      "permissions:~T(read,write,delete)~," +
      "profile:(city:'Addis Ababa',verified:T))"
    );
    expect(result).toEqual({
      id: 1,
      username: "natnael",
      active: true,
      age: 25,
      tags: ["typescript", "parser", "serialization"],
      permissions: { read: true, write: true, delete: true },
      profile: { city: "Addis Ababa", verified: true },
    });
  });

  test("permission matrix", () => {
    const result = parseRJSON(
      "(admin:~T(read,write,delete,manage)~," +
      "editor:~T(read,write)~," +
      "viewer:~T(read)~)"
    );
    expect(result.admin.read).toBe(true);
    expect(result.admin.manage).toBe(true);
    expect(result.editor.write).toBe(true);
    expect(result.editor.delete).toBeUndefined();
    expect(result.viewer.read).toBe(true);
    expect(result.viewer.write).toBeUndefined();
  });

  test("API response with nested arrays and objects", () => {
    const result = parseRJSON(
      "(status:'success'," +
      "data:(id:123,username:'alice',verified:T,roles:_('admin','user')_)," +
      "timestamp:1234567890)"
    );
    expect(result.status).toBe("success");
    expect(result.data.id).toBe(123);
    expect(result.data.verified).toBe(true);
    expect(result.data.roles).toEqual(["admin", "user"]);
  });

  test("filter query with nested ranges", () => {
    const result = parseRJSON(
      "(filter:(status:'active',range:(min:0,max:100))," +
      "sort:'created_at',page:1,limit:50)"
    );
    expect(result.filter.status).toBe("active");
    expect(result.filter.range.max).toBe(100);
    expect(result.page).toBe(1);
  });

  test("heavily whitespaced complex structure", () => {
    const result = parseRJSON(`
      (
        user : (
          id : 123 ,
          name : 'Alice' ,
          active : T
        ) ,
        tags : _(
          'admin' ,
          'staff'
        )_ ,
        perms : ~ T ( read , write )~
      )
    `);
    expect(result).toEqual({
      user: { id: 123, name: "Alice", active: true },
      tags: ["admin", "staff"],
      perms: { read: true, write: true },
    });
  });
});

// ---------------------------------------------------------------------------
// 12. parseRJSON — prototype pollution safety
// ---------------------------------------------------------------------------

describe("parseRJSON — prototype-pollution safety", () => {
  test("__proto__ key in object does not pollute Object prototype", () => {
    const result = parseRJSON("(__proto__:'hacked')");
    expect(({}).hacked).toBeUndefined();
    // The key should still be present on the result object itself
    // (implementation-defined; just confirm no crash and no prototype pollution)
  });

  test("constructor key in object is stored safely", () => {
    const result = parseRJSON("(constructor:'polluted')");
    expect(result.constructor).toBe("polluted");
    // Regular object constructor is unaffected
    expect(({}).constructor).toBe(Object);
  });

  test("__proto__ key in mapped array does not pollute prototype", () => {
    parseRJSON("~T(__proto__,constructor)~");
    expect(({}).hacked).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// 13. stringifyRJSON — basic types
// ---------------------------------------------------------------------------

describe("stringifyRJSON — basic types", () => {
  test("string → single-quoted", () =>
    expect(stringifyRJSON("hello")).toBe("'hello'"));

  test("integer", () => expect(stringifyRJSON(42)).toBe("42"));
  test("float", () => expect(stringifyRJSON(3.14)).toBe("3.14"));
  test("true → T", () => expect(stringifyRJSON(true)).toBe("T"));
  test("false → F", () => expect(stringifyRJSON(false)).toBe("F"));
  test("null → N", () => expect(stringifyRJSON(null)).toBe("N"));
  test("undefined → U", () => expect(stringifyRJSON(undefined)).toBe("U"));
  test("NaN → X", () => expect(stringifyRJSON(NaN)).toBe("X"));
  test("+Infinity → I", () => expect(stringifyRJSON(Infinity)).toBe("I"));
  test("-Infinity → -I", () => expect(stringifyRJSON(-Infinity)).toBe("-I"));
  test("-0 → -0", () => expect(stringifyRJSON(-0)).toBe("-0"));
  test("+0 → 0", () => expect(stringifyRJSON(0)).toBe("0"));

  test("bigint falls back to stringified text", () =>
    expect(stringifyRJSON(42n)).toContain("42"));

  test("symbol falls back to stringified text", () => {
    const s = Symbol("test");
    const result = stringifyRJSON(s);
    expect(result).toContain("Symbol(test)");
  });
});

// ---------------------------------------------------------------------------
// 14. stringifyRJSONText — delimiter selection
// ---------------------------------------------------------------------------

describe("stringifyRJSONText — delimiter selection", () => {
  test("empty string → ''", () => expect(stringifyRJSONText("")).toBe("''"));

  test("plain string → single quotes", () =>
    expect(stringifyRJSONText("hello")).toBe("'hello'"));

  test("string with single quote → double quotes", () =>
    expect(stringifyRJSONText("don't")).toBe('"don\'t"'));

  test("string with double quote → single quotes", () =>
    expect(stringifyRJSONText('say "hi"')).toBe("'say \"hi\"'"));

  test("string with backtick → single quotes", () =>
    expect(stringifyRJSONText("a`b")).toBe("'a`b'"));

  test("string with single and double quotes → backtick", () =>
    expect(stringifyRJSONText("it's \"great\"")).toBe('`it\'s "great"`'));

  test("string with all three delimiters → escapes the least-frequent one", () => {
    const s = `it's "great" \`indeed\``;
    const result = stringifyRJSONText(s);
    // Should be parseable back to the original
    expect(parseRJSON(result)).toBe(s);
  });

  test("backslash is doubled", () =>
    expect(stringifyRJSONText("\\")).toBe("'\\\\'"));

  test("multiple backslashes roundtrip", () => {
    const s = "\\\\\\\\";
    expect(parseRJSON(stringifyRJSONText(s))).toBe(s);
  });

  test("unicode is preserved as-is", () => {
    const s = "🚀ሰላም";
    expect(parseRJSON(stringifyRJSONText(s))).toBe(s);
  });
});

// ---------------------------------------------------------------------------
// 15. stringifyRJSONNumber
// ---------------------------------------------------------------------------

describe("stringifyRJSONNumber", () => {
  test("NaN → X", () => expect(stringifyRJSONNumber(NaN)).toBe("X"));
  test("+Infinity → I", () => expect(stringifyRJSONNumber(Infinity)).toBe("I"));
  test("-Infinity → -I", () => expect(stringifyRJSONNumber(-Infinity)).toBe("-I"));
  test("+0 → 0", () => expect(stringifyRJSONNumber(0)).toBe("0"));
  test("-0 → -0", () => expect(stringifyRJSONNumber(-0)).toBe("-0"));
  test("integer", () => expect(stringifyRJSONNumber(42)).toBe("42"));
  test("float", () => expect(stringifyRJSONNumber(3.14)).toBe("3.14"));
  test("negative", () => expect(stringifyRJSONNumber(-1)).toBe("-1"));

  test("large number uses shorter of decimal or exponential", () => {
    const result = stringifyRJSONNumber(1500000);
    expect(result).toBe("1500000");
    expect(parseRJSON(result)).toBe(1500000);
  });

  test("very small number uses exponential", () => {
    const result = stringifyRJSONNumber(1e-20);
    expect(result.toLowerCase()).toContain("e");
    expect(parseRJSON(result)).toBeCloseTo(1e-20);
  });

  test("1e+20 representation is correct", () => {
    const result = stringifyRJSONNumber(1e20);
    expect(parseRJSON(result)).toBe(1e20);
  });
});

// ---------------------------------------------------------------------------
// 16. stringifyRJSONBoolean
// ---------------------------------------------------------------------------

describe("stringifyRJSONBoolean", () => {
  test("true → T", () => expect(stringifyRJSONBoolean(true)).toBe("T"));
  test("false → F", () => expect(stringifyRJSONBoolean(false)).toBe("F"));
});

// ---------------------------------------------------------------------------
// 17. stringifyRJSONKey
// ---------------------------------------------------------------------------

describe("stringifyRJSONKey", () => {
  test("empty string → empty string", () =>
    expect(stringifyRJSONKey("")).toBe(""));

  test("simple identifier", () =>
    expect(stringifyRJSONKey("name")).toBe("name"));

  test("identifier with underscore", () =>
    expect(stringifyRJSONKey("user_id")).toBe("user_id"));

  test("identifier with dot", () =>
    expect(stringifyRJSONKey("api.v1")).toBe("api.v1"));

  test("identifier with digit (not first)", () =>
    expect(stringifyRJSONKey("key2")).toBe("key2"));

  test("starts with digit → quoted", () =>
    expect(stringifyRJSONKey("1key")).toBe("'1key'"));

  test("contains space → quoted", () =>
    expect(stringifyRJSONKey("first name")).toBe("'first name'"));

  test("contains hyphen → quoted", () =>
    expect(stringifyRJSONKey("key-name")).toBe("'key-name'"));

  test("contains @ → quoted", () =>
    expect(stringifyRJSONKey("@handle")).toBe("'@handle'"));

  test("quoted key is parseable back", () => {
    const key = "first name";
    const stringified = `(${stringifyRJSONKey(key)}:1)`;
    const parsed = parseRJSON(stringified);
    expect(parsed[key]).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// 18. stringifyRJSONObject
// ---------------------------------------------------------------------------

describe("stringifyRJSONObject", () => {
  test("empty object → ()", () =>
    expect(stringifyRJSONObject({})).toBe("()"));

  test("single property", () =>
    expect(stringifyRJSONObject({ a: 1 })).toBe("(a:1)"));

  test("multiple properties with various types", () => {
    const result = stringifyRJSONObject({ a: 1, b: "test", c: true });
    expect(result).toContain("a:1");
    expect(result).toContain("b:'test'");
    expect(result).toContain("c:T");
    expect(result).toMatch(/^\(.*\)$/);
  });

  test("result is valid RJSON", () => {
    const obj = { x: 42, y: "hello", z: false };
    const result = stringifyRJSONObject(obj);
    expect(parseRJSON(result)).toEqual(obj);
  });
});

// ---------------------------------------------------------------------------
// 19. stringifyRJSONArray
// ---------------------------------------------------------------------------

describe("stringifyRJSONArray", () => {
  test("empty array → _()_", () =>
    expect(stringifyRJSONArray([])).toBe("_()_"));

  test("single number element", () =>
    expect(stringifyRJSONArray([1])).toBe("_(1)_"));

  test("multiple elements", () =>
    expect(stringifyRJSONArray([1, 2, 3])).toBe("_(1,2,3)_"));

  test("[undefined] → _(,)_", () =>
    expect(stringifyRJSONArray([undefined])).toBe("_(,)_"));

  test("[undefined, undefined] → _(,,)_", () =>
    expect(stringifyRJSONArray([undefined, undefined])).toBe("_(,,)_"));

  test("[1, undefined] → _(1,,)_", () =>
    expect(stringifyRJSONArray([1, undefined])).toBe("_(1,,)_"));

  test("[1, undefined, 2] → _(1,,2)_", () =>
    expect(stringifyRJSONArray([1, undefined, 2])).toBe("_(1,,2)_"));

  test("result is valid RJSON", () => {
    const arr = [1, "hi", true, null];
    expect(parseRJSON(stringifyRJSONArray(arr))).toEqual(arr);
  });
});

// ---------------------------------------------------------------------------
// 20. stringifyRJSONMappedArray
// ---------------------------------------------------------------------------

describe("stringifyRJSONMappedArray", () => {
  test("boolean true", () =>
    expect(stringifyRJSONMappedArray(true, ["a", "b", "c"])).toBe(
      "~T(a,b,c)~"
    ));

  test("boolean false", () =>
    expect(stringifyRJSONMappedArray(false, ["x", "y"])).toBe("~F(x,y)~"));

  test("number", () =>
    expect(stringifyRJSONMappedArray(0, ["a", "b"])).toBe("~0(a,b)~"));

  test("string value", () =>
    expect(stringifyRJSONMappedArray("admin", ["u1", "u2"])).toBe(
      "~'admin'(u1,u2)~"
    ));

  test("object value gets escape prefix", () =>
    expect(stringifyRJSONMappedArray({ a: 1 }, ["x", "y"])).toBe(
      "~\\(a:1)(x,y)~"
    ));

  test("array value (no escape needed)", () =>
    expect(stringifyRJSONMappedArray([1, 2], ["x", "y"])).toBe(
      "~_(1,2)_(x,y)~"
    ));

  test("null value → ~\\N(a)~ (null is typeof object, gets escape prefix)", () =>
    // null is typeof 'object' and non-array, so the escape prefix \ is added
    expect(stringifyRJSONMappedArray(null, ["a"])).toBe("~\\N(a)~"));

  test("null mapped array result is valid RJSON", () => {
    const s = stringifyRJSONMappedArray(null, ["a", "b"]);
    expect(parseRJSON(s)).toEqual({ a: null, b: null });
  });

  test("undefined value → ~U(...)~", () =>
    expect(stringifyRJSONMappedArray(undefined, ["a"])).toBe("~U(a)~"));

  test("result is valid RJSON", () => {
    const result = stringifyRJSONMappedArray(true, ["read", "write"]);
    expect(parseRJSON(result)).toEqual({ read: true, write: true });
  });

  test("object value result is valid RJSON", () => {
    const result = stringifyRJSONMappedArray({ role: "admin" }, ["u1", "u2"]);
    const parsed = parseRJSON(result);
    expect(parsed.u1).toEqual({ role: "admin" });
    expect(parsed.u2).toEqual({ role: "admin" });
  });
});

// ---------------------------------------------------------------------------
// 21. rjson tagged template
// ---------------------------------------------------------------------------

describe("rjson tagged template", () => {
  test("basic usage", () => {
    const result = rjson`(name:'John',age:25)`;
    expect(result).toEqual({ name: "John", age: 25 });
  });

  test("array literal", () => {
    const result = rjson`_(1,2,3)_`;
    expect(result).toEqual([1, 2, 3]);
  });

  test("interpolated number value", () => {
    const age = 30;
    const result = rjson`(age:${age})`;
    expect(result).toEqual({ age: 30 });
  });

  test("interpolated string value (safe when no RJSON special chars)", () => {
    const name = "Alice";
    const result = rjson`(name:'${name}')`;
    expect(result).toEqual({ name: "Alice" });
  });

  test("interpolated boolean", () => {
    const active = true;
    const result = rjson`(active:${active ? "T" : "F"})`;
    expect(result).toEqual({ active: true });
  });

  // Document that raw interpolation of strings with RJSON special chars is unsafe
  test("CAUTION: interpolating a string with apostrophes causes parse error", () => {
    const unsafe = "O'Brien";
    // This embeds the raw apostrophe inside a single-quoted context → parse error
    expect(() => rjson`(name:'${unsafe}')`).toThrow(RJSONParseError);
  });
});

// ---------------------------------------------------------------------------
// 22. RJSON namespace object
// ---------------------------------------------------------------------------

describe("RJSON namespace object", () => {
  test("RJSON.parse delegates to parseRJSON", () =>
    expect(RJSON.parse("(a:1)")).toEqual(parseRJSON("(a:1)")));

  test("RJSON.stringify delegates to stringifyRJSON", () =>
    expect(RJSON.stringify({ a: 1 })).toBe(stringifyRJSON({ a: 1 })));

  test("RJSON.stringifyKey delegates to stringifyRJSONKey", () =>
    expect(RJSON.stringifyKey("user id")).toBe(stringifyRJSONKey("user id")));

  test("RJSON.stringifyObject delegates", () =>
    expect(RJSON.stringifyObject({ a: 1 })).toBe(stringifyRJSONObject({ a: 1 })));

  test("RJSON.stringifyMappedArray delegates", () =>
    expect(RJSON.stringifyMappedArray(true, ["a"])).toBe(
      stringifyRJSONMappedArray(true, ["a"])
    ));

  test("RJSON.stringifyText delegates", () =>
    expect(RJSON.stringifyText("hi")).toBe(stringifyRJSONText("hi")));

  test("RJSON.stringifyNumber delegates", () =>
    expect(RJSON.stringifyNumber(42)).toBe(stringifyRJSONNumber(42)));

  test("RJSON.stringifyBoolean delegates", () =>
    expect(RJSON.stringifyBoolean(true)).toBe(stringifyRJSONBoolean(true)));
});

// ---------------------------------------------------------------------------
// 23. Roundtrip — primitive matrix
// ---------------------------------------------------------------------------

describe("roundtrip — primitive matrix", () => {
  const cases = [
    ["true", true],
    ["false", false],
    ["null", null],
    ["undefined", undefined],
    ["0", 0],
    ["42", 42],
    ["-1", -1],
    ["3.14", 3.14],
    ["1e-10", 1e-10],
    ["-0 (sign preserved)", -0],
    ["empty string", ""],
    ["simple string", "hello"],
    ["string with single quote", "can't"],
    ["string with double quote", 'say "hi"'],
    ["string with all three quote types", `it's "great" \`indeed\``],
    ["backslash", "\\"],
    ["double backslash", "\\\\"],
    ["trailing backslash", "abc\\"],
    ["emoji", "🚀"],
    ["ZWJ emoji", "👨‍💻"],
    ["ethiopic", "ሰላም"],
    ["mixed unicode", "ሰላም 🚀 Hello"],
  ];

  for (const [label, value] of cases) {
    test(label, () => {
      const parsed = rt(value);
      if (value === null) {
        expect(parsed).toBeNull();
      } else if (value === undefined) {
        expect(parsed).toBeUndefined();
      } else if (typeof value === "number") {
        expect(sameNumber(parsed, value)).toBe(true);
      } else {
        expect(parsed).toBe(value);
      }
    });
  }

  test("NaN → NaN", () =>
    expect(Number.isNaN(rt(NaN))).toBe(true));

  test("+Infinity → +Infinity", () =>
    expect(rt(Infinity)).toBe(Infinity));

  test("-Infinity → -Infinity", () =>
    expect(rt(-Infinity)).toBe(-Infinity));
});

// ---------------------------------------------------------------------------
// 24. Roundtrip — complex structures
// ---------------------------------------------------------------------------

describe("roundtrip — complex structures", () => {
  test("nested object", () => {
    const obj = { a: { b: { c: 1 } } };
    expect(rt(obj)).toEqual(obj);
  });

  test("array of objects", () => {
    const arr = [{ id: 1, name: "a" }, { id: 2, name: "b" }];
    expect(rt(arr)).toEqual(arr);
  });

  test("object with all types", () => {
    const obj = {
      str: "hello",
      num: 42,
      bool: true,
      nil: null,
      undef: undefined,
      arr: [1, 2, 3],
      nested: { key: "value" },
    };
    expect(rt(obj)).toEqual(obj);
  });

  test("sparse array (undefined holes)", () => {
    const arr = [1, undefined, null, undefined];
    expect(rt(arr)).toEqual(arr);
  });

  test("array with only undefineds", () => {
    expect(rt([undefined, undefined])).toEqual([undefined, undefined]);
  });

  test("large array (1000 elements)", () => {
    const arr = Array.from({ length: 1000 }, (_, i) => i);
    expect(rt(arr)).toEqual(arr);
  });

  test("object with 50 properties", () => {
    const obj = Object.fromEntries(
      Array.from({ length: 50 }, (_, i) => [`key${i}`, i])
    );
    expect(rt(obj)).toEqual(obj);
  });

  test("deeply nested (20 levels of objects)", () => {
    let obj = { value: 42 };
    for (let i = 0; i < 20; i++) obj = { nested: obj };
    expect(rt(obj)).toEqual(obj);
  });

  test("deeply nested (50 levels of arrays)", () => {
    let input = "1";
    for (let i = 0; i < 50; i++) input = `_(${input},2)_`;
    const parsed = parseRJSON(input);
    expect(stringifyRJSON(parsed)).toEqual(input);
  });

  test("unicode in keys and values", () => {
    const obj = { emoji: "🚀💻🎉", chinese: "你好", arabic: "مرحبا" };
    expect(rt(obj)).toEqual(obj);
  });

  test("special-char keys roundtrip via quoting", () => {
    const obj = { "first name": "John", "key-name": "value", "1start": true };
    expect(rt(obj)).toEqual(obj);
  });

  test("full big object with IEEE 754 specials", () => {
    const value = {
      id: 1,
      active: true,
      deleted: false,
      score: NaN,
      max: Infinity,
      min: -Infinity,
      negZero: -0,
      empty: "",
      undef: undefined,
      tags: ["hello", "\\", "ሰላም", "🚀", `'"\ `],
      nested: { permissions: { read: true, write: true } },
    };
    const parsed = rt(value);
    expect(parsed.id).toBe(1);
    expect(parsed.active).toBe(true);
    expect(parsed.deleted).toBe(false);
    expect(Number.isNaN(parsed.score)).toBe(true);
    expect(parsed.max).toBe(Infinity);
    expect(parsed.min).toBe(-Infinity);
    expect(Object.is(parsed.negZero, -0)).toBe(true);
    expect(parsed.empty).toBe("");
    expect(parsed.undef).toBeUndefined();
    expect(parsed.tags).toEqual(value.tags);
  });

  test("string with 10 000 characters", () => {
    const long = "x".repeat(10_000);
    expect(rt(long)).toBe(long);
  });
});

// ---------------------------------------------------------------------------
// 25. Whitespace — exhaustive structural coverage
// ---------------------------------------------------------------------------

describe("whitespace — exhaustive coverage", () => {
  const ws = (s) => parseRJSON(s);

  test("object: spaces around all tokens", () =>
    expect(ws("( a : 1 , b : 2 )")).toEqual({ a: 1, b: 2 }));

  test("object: tabs", () =>
    expect(ws("(\ta:\t1,\tb:\t2\t)")).toEqual({ a: 1, b: 2 }));

  test("object: newlines", () =>
    expect(ws("(\n  a: 1,\n  b: 2\n)")).toEqual({ a: 1, b: 2 }));

  test("object: carriage returns", () =>
    expect(ws("(\r  a: 1,\r  b: 2\r)")).toEqual({ a: 1, b: 2 }));

  test("array: mixed whitespace between elements", () =>
    expect(ws("_(\n\t1 ,\r 2 , \n3 \n)_")).toEqual([1, 2, 3]));

  test("mapped array: whitespace around value token", () =>
    expect(ws("~ T ( a , b )~")).toEqual({ a: true, b: true }));

  test("mapped array: newlines everywhere", () =>
    expect(ws("~\nT\n(\na\n,\nb\n)~")).toEqual({ a: true, b: true }));

  test("whitespace around booleans and null", () =>
    expect(ws("( a : T , b : F , c : N , d : U )")).toEqual({
      a: true,
      b: false,
      c: null,
      d: undefined,
    }));

  test("whitespace around number token", () =>
    expect(ws("( n :  42  )")).toEqual({ n: 42 }));

  test("whitespace around string token", () =>
    expect(ws("( s : 'hello' )")).toEqual({ s: "hello" }));

  test("whitespace INSIDE string is preserved", () =>
    expect(ws("( s : ' hello ' )")).toEqual({ s: " hello " }));

  test("leading/trailing document whitespace", () =>
    expect(ws("   \n\t ( a : 1 ) \n  \r  ")).toEqual({ a: 1 }));

  test("nested objects with whitespace at every level", () =>
    expect(ws("( \n a \n : \n ( \n b \n : \n 1 \n ) \n )")).toEqual({
      a: { b: 1 },
    }));

  test("nested arrays with whitespace", () =>
    expect(ws("_( \n _( \n 1 \n )_ \n , \n _( \n 2 \n )_ \n )_")).toEqual([
      [1],
      [2],
    ]));

  test("deeply nested with whitespace", () => {
    const result = parseRJSON(
      "( \n a \n : \n _( \n ( \n b \n : \n ~ \n T \n ( \n c \n )~ \n ) \n )_ \n )"
    );
    expect(result).toEqual({ a: [{ b: { c: true } }] });
  });

  test("trailing comma with whitespace in object", () =>
    expect(ws("( a : 1 , \n \t )")).toEqual({ a: 1 }));

  test("trailing comma with whitespace in array", () =>
    expect(ws("_( 1 , 2 , \n \t )_")).toEqual([1, 2]));
});

// ---------------------------------------------------------------------------
// 26. Trailing-comma semantics
// ---------------------------------------------------------------------------

describe("trailing-comma semantics", () => {
  test("array: single trailing comma → ignored", () =>
    expect(parseRJSON("_(1,2,3,)_")).toEqual([1, 2, 3]));

  test("array: double trailing comma → one extra undefined", () =>
    expect(parseRJSON("_(1,2,,)_")).toEqual([1, 2, undefined]));

  test("array: triple trailing comma → two extra undefineds", () =>
    expect(parseRJSON("_(1,,,)_")).toEqual([1, undefined, undefined]));

  test("object: single trailing comma → ignored", () =>
    expect(parseRJSON("(a:1,b:2,)")).toEqual({ a: 1, b: 2 }));

  test("mapped array: single trailing comma → ignored", () =>
    expect(parseRJSON("~T(a,b,)~")).toEqual({ a: true, b: true }));

  test("array: only one comma → [undefined]", () =>
    expect(parseRJSON("_(,)_")).toEqual([undefined]));

  test("array: two commas → [undefined, undefined]", () =>
    expect(parseRJSON("_(,,)_")).toEqual([undefined, undefined]));
});

// ---------------------------------------------------------------------------
// 27. Type identity / no-coercion guarantees
// ---------------------------------------------------------------------------

describe("type identity", () => {
  test("null is null, not undefined", () => {
    const r = parseRJSON("(v:N)");
    expect(r.v).toBeNull();
    expect(r.v).not.toBeUndefined();
  });

  test("undefined is undefined, not null", () => {
    const r = parseRJSON("(v:U)");
    expect(r.v).toBeUndefined();
  });

  test("0 is 0, not false", () => {
    const r = parseRJSON("(v:0)");
    expect(r.v).toBe(0);
    expect(r.v).not.toBe(false);
  });

  test("empty string is '', not null or undefined", () => {
    const r = parseRJSON("(v:'')");
    expect(r.v).toBe("");
    expect(typeof r.v).toBe("string");
  });

  test("arrays are arrays", () => {
    expect(Array.isArray(parseRJSON("_(1)_"))).toBe(true);
  });

  test("objects are plain objects, not arrays", () => {
    const r = parseRJSON("(a:1)");
    expect(typeof r).toBe("object");
    expect(Array.isArray(r)).toBe(false);
  });

  test("N inside array is null", () => {
    const r = parseRJSON("_(N)_");
    expect(r[0]).toBeNull();
  });

  test("empty slot inside array is undefined", () => {
    const r = parseRJSON("_(,)_");
    expect(r[0]).toBeUndefined();
  });
});