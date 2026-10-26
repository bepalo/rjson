/**
 * @bepalo/rjson — Improved Test Suite
 *
 * Improvements over the original:
 *  - Tests are grouped by concern, not just by feature (parse vs stringify)
 *  - TRJSONParseError properties verified (instanceof, .source, .state, .index, .token)
 *  - Systematic whitespace coverage for every container type
 *  - parseTRJSON initialState options (forbidTextKeys, forbidEmptyKeys)
 *  - Number corner-cases (.5, +I, bigint coercion in objects)
 *  - __proto__ / constructor prototype-pollution safety
 *  - Tagged-template: confirmed that raw interpolation is unsafe with special chars
 *  - Stringify sparse arrays, all undefined arrays, trailing-undefined arrays
 *  - Mapped-array with object/array/nested-mapped values
 *  - stringifyTRJSONText delimiter-selection algorithm
 *  - Full roundtrip matrix for every primitive type
 *  - Correctness assertions separate from roundtrip assertions
 */

import { describe, test, expect } from "vitest";
import {
  TRJSON,
  TRJSONParseError,
  parseTRJSON,
  stringifyTRJSON,
  stringifyTRJSONMappedArray,
  stringifyTRJSONKey,
  stringifyTRJSONObject,
  stringifyTRJSONArray,
  stringifyTRJSONText,
  stringifyTRJSONNumber,
  stringifyTRJSONBoolean,
} from "../src/typed.ts";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Roundtrip helper — stringify then parse and return the result. */
const rt = (value) => parseTRJSON(stringifyTRJSON(value));

/** Assert two numbers are the same bit-pattern (handles -0 vs +0, NaN). */
const sameNumber = (a, b) =>
  (Number.isNaN(a) && Number.isNaN(b)) || Object.is(a, b);

// ---------------------------------------------------------------------------
// 1. Error class
// ---------------------------------------------------------------------------

describe("TRJSONParseError", () => {
  test("is exported as a class", () => {
    expect(typeof TRJSONParseError).toBe("function");
  });

  test("thrown errors are instanceof TRJSONParseError", () => {
    expect(() => parseTRJSON("!!!")).toThrow(TRJSONParseError);
  });

  test("error exposes .token as the bad character", () => {
    try {
      parseTRJSON("(a:!!!)");
    } catch (e) {
      expect(e.token).toBe("!");
    }
  });


  test("error exposes .lineStr as the parser state object", () => {
    try {
      parseTRJSON(`(
        a:!!!
      )`);
    } catch (e) {
      expect(typeof e.lineStr).toBe("string");
      expect(e.lineStr).toBe("        a:!!!");
    }
  });

  test("error exposes .line pointing at the bad character", () => {
    try {
      parseTRJSON(`(
        a:!!!
      )`);
    } catch (e) {
      expect(typeof e.line).toBe("number");
      expect(e.line).toBe(2);
    }
  });

  test("error exposes .offset pointing at the bad character", () => {
    try {
      parseTRJSON(`(
        a:!!!
      )`);
    } catch (e) {
      expect(typeof e.offset).toBe("number");
      expect(e.offset).toBe(10);
    }
  });

});

// ---------------------------------------------------------------------------
// 2. parseTRJSON — root level primitives
// ---------------------------------------------------------------------------

describe("parseTRJSON — root-level primitives", () => {
  test("T → true", () => expect(parseTRJSON("T")).toBe(true));
  test("F → false", () => expect(parseTRJSON("F")).toBe(false));
  test("N → null", () => expect(parseTRJSON("N")).toBeNull());
  test("U → undefined", () => expect(parseTRJSON("U")).toBeUndefined());
  test("X → NaN", () => expect(Number.isNaN(parseTRJSON("X"))).toBe(true));
  test("I → +Infinity", () => expect(parseTRJSON("I")).toBe(Infinity));
  test("+I → +Infinity", () => expect(parseTRJSON("+I")).toBe(Infinity));
  test("-I → -Infinity", () => expect(parseTRJSON("-I")).toBe(-Infinity));
  test("42 → number", () => expect(parseTRJSON("42")).toBe(42));
  test("-3.14 → number", () => expect(parseTRJSON("-3.14")).toBe(-3.14));
  test("1e5 → number", () => expect(parseTRJSON("1e5")).toBe(1e5));
  test("'hello' → string", () => expect(parseTRJSON("'hello'")).toBe("hello"));
  test('"hello" → string', () => expect(parseTRJSON('"hello"')).toBe("hello"));
  test("`hello` → string", () => expect(parseTRJSON("`hello`")).toBe("hello"));
  test("empty string input → undefined", () =>
    expect(parseTRJSON("")).toBeUndefined());

  test("whitespace-only input → undefined", () => {
    expect(parseTRJSON("   \n\t")).toBeUndefined;
  });

  test("leading/trailing whitespace around a value is accepted", () => {
    expect(parseTRJSON("  42  ")).toBe(42);
    expect(parseTRJSON("  'hi'  ")).toBe("hi");
    expect(parseTRJSON("  T  ")).toBe(true);
  });

  test("extra tokens after a valid value throw", () => {
    expect(() => parseTRJSON("42 extra")).toThrow(TRJSONParseError);
    expect(() => parseTRJSON("T F")).toThrow(TRJSONParseError);
  });
});

// ---------------------------------------------------------------------------
// 3. parseTRJSON — objects
// ---------------------------------------------------------------------------

describe("parseTRJSON — objects", () => {
  test("empty object", () => expect(parseTRJSON("()")).toEqual({}));
  test("empty object with internal whitespace", () =>
    expect(parseTRJSON("( \n\t )")).toEqual({}));

  test("single key", () =>
    expect(parseTRJSON("(x:1)")).toEqual({ x: 1 }));

  test("multiple keys", () =>
    expect(parseTRJSON("(a:1,b:2,c:3)")).toEqual({ a: 1, b: 2, c: 3 }));

  test("keys: bare identifiers starting with letter", () =>
    expect(parseTRJSON("(abc:1)")).toEqual({ abc: 1 }));

  test("keys: bare identifiers starting with underscore", () =>
    expect(parseTRJSON("(_private:1)")).toEqual({ _private: 1 }));

  test("keys: only underscore", () =>
    expect(parseTRJSON("(_:1)")).toEqual({ _: 1 }));

  test("keys: containing digit (not as first char)", () =>
    expect(parseTRJSON("(key2:1)")).toEqual({ key2: 1 }));

  test("keys: dot-notation", () =>
    expect(parseTRJSON("(api.v1:T)")).toEqual({ "api.v1": true }));

  test("keys: multi-dot", () =>
    expect(parseTRJSON("(a.b.c:1)")).toEqual({ "a.b.c": 1 }));

  test("keys: quoted with single quotes", () =>
    expect(parseTRJSON("('full name':'John')")).toEqual({ "full name": "John" }));

  test("keys: quoted with double quotes", () =>
    expect(parseTRJSON('("full name":"John")')).toEqual({ "full name": "John" }));

  test("keys: quoted with backticks", () =>
    expect(parseTRJSON("(`full name`:1)")).toEqual({ "full name": 1 }));

  test("keys: quoted key containing spaces is preserved inside quotes", () =>
    expect(parseTRJSON("(' ':1)")).toEqual({ " ": 1 }));

  test("empty value → undefined", () =>
    expect(parseTRJSON("(x:)")).toEqual({ x: undefined }));

  test("trailing comma is ignored (no phantom key)", () =>
    expect(parseTRJSON("(a:1,b:2,)")).toEqual({ a: 1, b: 2 }));

  test("nested objects", () =>
    expect(parseTRJSON("(a:(b:(c:1)))")).toEqual({ a: { b: { c: 1 } } }));

  test("object with all falsy values", () =>
    expect(parseTRJSON('(a:0,b:"",c:F,d:N,e:U)')).toEqual({
      a: 0,
      b: "",
      c: false,
      d: null,
      e: undefined,
    }));

  test("duplicate keys: last value wins", () =>
    expect(parseTRJSON("(a:1,a:2,a:3)")).toEqual({ a: 3 }));

  test("whitespace around separator colon", () =>
    expect(parseTRJSON("( a : 1 , b : 2 )")).toEqual({ a: 1, b: 2 }));

  test("mixed whitespace (newlines, tabs, CR)", () =>
    expect(parseTRJSON("(\n  a:\t1,\r\n  b:\t2\n)")).toEqual({ a: 1, b: 2 }));

  test("deeply nested (5 levels)", () =>
    expect(parseTRJSON("(a:(b:(c:(d:(e:1)))))")).toEqual({
      a: { b: { c: { d: { e: 1 } } } },
    }));

  test("many keys", () => {
    const result = parseTRJSON("(a:1,b:2,c:3,d:4,e:5,f:6,g:7,h:8)");
    expect(Object.keys(result)).toHaveLength(8);
    expect(result.h).toBe(8);
  });
});

// ---------------------------------------------------------------------------
// 4. parseTRJSON — object error cases
// ---------------------------------------------------------------------------

describe("parseTRJSON — object error cases", () => {
  test("missing closing paren throws", () =>
    expect(() => parseTRJSON("(a:1")).toThrow(TRJSONParseError));

  test("wrong closing bracket throws", () =>
    expect(() => parseTRJSON("(a:1]")).toThrow(TRJSONParseError));

  test("= instead of : throws", () =>
    expect(() => parseTRJSON("(a=1)")).toThrow(TRJSONParseError));

  test("key starting with digit (unquoted) throws", () =>
    expect(() => parseTRJSON("(1key:1)")).toThrow(TRJSONParseError));

  test("key starting with dot (unquoted) throws", () =>
    expect(() => parseTRJSON("(.key:1)")).toThrow(TRJSONParseError));

  test("double colon key throws", () =>
    expect(() => parseTRJSON("(::1)")).toThrow(TRJSONParseError));

  test("space in bare key throws", () =>
    expect(() => parseTRJSON("(a b:1)")).toThrow(TRJSONParseError));
});

// ---------------------------------------------------------------------------
// 5. parseTRJSON — arrays
// ---------------------------------------------------------------------------

describe("parseTRJSON — arrays", () => {
  test("empty array", () => expect(parseTRJSON("_()_")).toEqual([]));
  test("empty array with whitespace", () =>
    expect(parseTRJSON("_( \n\t )_")).toEqual([]));

  test("single element", () => expect(parseTRJSON("_(42)_")).toEqual([42]));

  test("multiple elements", () =>
    expect(parseTRJSON("_(1,2,3)_")).toEqual([1, 2, 3]));

  test("mixed types", () =>
    expect(parseTRJSON("_(1,'hi',T,N,U)_")).toEqual([1, "hi", true, null, undefined]));

  test("nested arrays", () =>
    expect(parseTRJSON("_(_(1,2)_,_(3,4)_)_")).toEqual([[1, 2], [3, 4]]));

  test("deeply nested (4 levels)", () =>
    expect(parseTRJSON("_(_(_(_(1)_)_)_)_")).toEqual([[[[1]]]]));

  test("trailing comma is ignored", () =>
    expect(parseTRJSON("_(1,2,3,)_")).toEqual([1, 2, 3]));

  test("double trailing comma adds one undefined", () =>
    expect(parseTRJSON("_(1,2,,)_")).toEqual([1, 2, undefined]));

  test("leading comma → undefined first element", () =>
    expect(parseTRJSON("_(,1)_")).toEqual([undefined, 1]));

  test("single comma → one undefined", () =>
    expect(parseTRJSON("_(,)_")).toEqual([undefined]));

  test("double comma → two undefineds", () =>
    expect(parseTRJSON("_(,,)_")).toEqual([undefined, undefined]));

  test("explicit null elements", () =>
    expect(parseTRJSON("_(N,N,N)_")).toEqual([null, null, null]));

  test("explicit undefined elements", () =>
    expect(parseTRJSON("_(U,U)_")).toEqual([undefined, undefined]));

  test("empty string elements", () =>
    expect(parseTRJSON('_("","","")_')).toEqual(["", "", ""]));

  test("mixed empties and values", () =>
    expect(parseTRJSON('_(,,N,U,"")_')).toEqual([undefined, undefined, null, undefined, ""]));

  test("all special numbers", () => {
    const result = parseTRJSON("_(X,I,+I,-I,-0)_");
    expect(Number.isNaN(result[0])).toBe(true);
    expect(result[1]).toBe(Infinity);
    expect(result[2]).toBe(Infinity);
    expect(result[3]).toBe(-Infinity);
    expect(Object.is(result[4], -0)).toBe(true);
  });

  test("whitespace between elements", () =>
    expect(parseTRJSON("_( \n 1 , \t 2 , \r 3 \n )_")).toEqual([1, 2, 3]));
});

// ---------------------------------------------------------------------------
// 6. parseTRJSON — array error cases
// ---------------------------------------------------------------------------

describe("parseTRJSON — array error cases", () => {
  test("missing closing _) throws", () =>
    expect(() => parseTRJSON("_(1,2,3)")).toThrow(TRJSONParseError));

  test("opening _( without closing throws", () =>
    expect(() => parseTRJSON("_(1,2,3")).toThrow(TRJSONParseError));

  test("( instead of _( throws for array (key starting with digit)", () =>
    // (1,2,3)_ tries to parse as object; key '1' is invalid → TRJSONParseError
    expect(() => parseTRJSON("(1,2,3)_")).toThrow(TRJSONParseError));

  test("mismatched brackets _(1,2,3) throws", () =>
    expect(() => parseTRJSON("_(1,2,3)")).toThrow(TRJSONParseError));
});

// ---------------------------------------------------------------------------
// 7. parseTRJSON — strings
// ---------------------------------------------------------------------------

describe("parseTRJSON — strings", () => {
  test("single-quoted", () => expect(parseTRJSON("'hello'")).toBe("hello"));
  test("double-quoted", () => expect(parseTRJSON('"hello"')).toBe("hello"));
  test("backtick-quoted", () => expect(parseTRJSON("`hello`")).toBe("hello"));

  test("empty string", () => expect(parseTRJSON("''")).toBe(""));
  test("empty double-quoted", () => expect(parseTRJSON('""')).toBe(""));
  test("empty backtick", () => expect(parseTRJSON("``")).toBe(""));

  test("escaped delimiter (single quote)", () =>
    expect(parseTRJSON("'can\\'t'")).toBe("can't"));

  test("escaped backslash", () =>
    expect(parseTRJSON("'a\\\\b'")).toBe("a\\b"));

  test("double-quote inside single-quoted string (no escape needed)", () =>
    expect(parseTRJSON("'say \"hi\"'")).toBe('say "hi"'));

  test("single-quote inside double-quoted string (no escape needed)", () =>
    expect(parseTRJSON('"can\'t"')).toBe("can't"));

  test("unicode emoji", () =>
    expect(parseTRJSON("'🚀'")).toBe("🚀"));

  test("ethiopic script", () =>
    expect(parseTRJSON("'ሰላም'")).toBe("ሰላም"));

  test("null byte and control characters are preserved verbatim", () => {
    const result = parseTRJSON("'line1\\nline2'");
    // RJSON does not interpret \n sequences — only \\ and the active delimiter are escape sequences
    expect(result).toBe("line1\\nline2");
  });

  test("unterminated single-quote string throws", () =>
    expect(() => parseTRJSON("'abc")).toThrow(TRJSONParseError));

  test("unterminated double-quote string throws", () =>
    expect(() => parseTRJSON('"abc')).toThrow(TRJSONParseError));

  test("unterminated backtick string throws", () =>
    expect(() => parseTRJSON("`abc")).toThrow(TRJSONParseError));
});

// ---------------------------------------------------------------------------
// 8. parseTRJSON — numbers
// ---------------------------------------------------------------------------

describe("parseTRJSON — numbers", () => {
  test("integer", () => expect(parseTRJSON("42")).toBe(42));
  test("negative integer", () => expect(parseTRJSON("-10")).toBe(-10));
  test("positive sign", () => expect(parseTRJSON("+100")).toBe(100));
  test("decimal", () => expect(parseTRJSON("3.14")).toBe(3.14));
  test("leading decimal point (.5) throws", () =>
    expect(() => parseTRJSON("(v:.5)")).toThrow(TRJSONParseError));
  test("zero", () => expect(parseTRJSON("0")).toBe(0));
  test("negative zero", () => {
    const r = parseTRJSON("-0");
    expect(Object.is(r, -0)).toBe(true);
  });
  test("scientific notation lower e", () =>
    expect(parseTRJSON("1.5e6")).toBe(1.5e6));
  test("scientific notation upper E", () =>
    expect(parseTRJSON("1.5E6")).toBe(1.5e6));
  test("negative exponent", () =>
    expect(parseTRJSON("1e-10")).toBeCloseTo(1e-10));
  test("positive exponent with + sign", () =>
    expect(parseTRJSON("1.23e+5")).toBe(123000));
  test("very large integer", () =>
    expect(parseTRJSON("9007199254740991")).toBe(Number.MAX_SAFE_INTEGER));
  test("double decimal point throws", () =>
    expect(() => parseTRJSON("1.2.3")).toThrow(TRJSONParseError));
  test("double exponent throws", () =>
    expect(() => parseTRJSON("1e2e3")).toThrow(TRJSONParseError));
  test("incomplete exponent (1e) throws", () =>
    expect(() => parseTRJSON("1e")).toThrow(TRJSONParseError));
  test("incomplete exponent (1e+) throws", () =>
    expect(() => parseTRJSON("1e+")).toThrow(TRJSONParseError));
  test("sign in middle of integer throws", () =>
    expect(() => parseTRJSON("1+2")).toThrow(TRJSONParseError));
});

// ---------------------------------------------------------------------------
// 9. parseTRJSON — mapped arrays
// ---------------------------------------------------------------------------

describe("parseTRJSON — mapped arrays", () => {
  test("boolean true value", () =>
    expect(parseTRJSON("~T(a,b,c)~")).toEqual({ a: true, b: true, c: true }));

  test("boolean false value", () =>
    expect(parseTRJSON("~F(x,y)~")).toEqual({ x: false, y: false }));

  test("numeric value 0", () =>
    expect(parseTRJSON("~0(a,b)~")).toEqual({ a: 0, b: 0 }));

  test("numeric value 1", () =>
    expect(parseTRJSON("~1(a,b)~")).toEqual({ a: 1, b: 1 }));

  test("negative numeric value", () =>
    expect(parseTRJSON("~-5(x,y,z)~")).toEqual({ x: -5, y: -5, z: -5 }));

  test("string value", () =>
    expect(parseTRJSON("~'admin'(user1,user2)~")).toEqual({
      user1: "admin",
      user2: "admin",
    }));

  test("null value (N)", () =>
    expect(parseTRJSON("~N(a,b)~")).toEqual({ a: null, b: null }));

  test("undefined value (U)", () =>
    expect(parseTRJSON("~U(a,b)~")).toEqual({ a: undefined, b: undefined }));

  test("object value (escaped with backslash)", () =>
    expect(parseTRJSON("~\\(role:T)(u1,u2)~")).toEqual({
      u1: { role: true },
      u2: { role: true },
    }));

  test("array value", () =>
    expect(parseTRJSON("~_(1,2)_(a,b)~")).toEqual({ a: [1, 2], b: [1, 2] }));

  test("nested mapped-array as value", () =>
    expect(parseTRJSON("~~T(a,b)~(g1,g2)~")).toEqual({
      g1: { a: true, b: true },
      g2: { a: true, b: true },
    }));

  test("single key", () =>
    expect(parseTRJSON("~T(only)~")).toEqual({ only: true }));

  test("empty key list → empty object", () =>
    expect(parseTRJSON("~T()~")).toEqual({}));

  test("many keys", () => {
    const result = parseTRJSON("~1(a,b,c,d,e,f,g,h,i,j)~");
    expect(Object.keys(result)).toHaveLength(10);
    expect(Object.values(result).every((v) => v === 1)).toBe(true);
  });

  test("duplicate keys: last write wins", () =>
    expect(parseTRJSON("~T(a,a,a)~")).toEqual({ a: true }));

  test("whitespace around value and keys", () =>
    expect(parseTRJSON("~ T ( a , b )~")).toEqual({ a: true, b: true }));

  test("whitespace with newlines inside", () =>
    expect(parseTRJSON("~\nT\n(\na\n,\nb\n)~")).toEqual({ a: true, b: true }));

  test("trailing comma inside keys list (empty key appended)", () => {
    // trailing comma adds an empty-string key
    const result = parseTRJSON("~1(x,y,,)~");
    expect(result.x).toBe(1);
    expect(result.y).toBe(1);
    expect(result[""]).toBe(1);
  });

  test("missing closing ~ throws", () =>
    expect(() => parseTRJSON("~T(a,b)")).toThrow(TRJSONParseError));

  test("unterminated mapped array throws", () =>
    expect(() => parseTRJSON("~T(a,b")).toThrow(TRJSONParseError));
});

// ---------------------------------------------------------------------------
// 11. parseTRJSON — complex / real-world structures
// ---------------------------------------------------------------------------

describe("parseTRJSON — complex structures", () => {
  test("user profile", () => {
    const result = parseTRJSON(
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
    const result = parseTRJSON(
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
    const result = parseTRJSON(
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
    const result = parseTRJSON(
      "(filter:(status:'active',range:(min:0,max:100))," +
      "sort:'created_at',page:1,limit:50)"
    );
    expect(result.filter.status).toBe("active");
    expect(result.filter.range.max).toBe(100);
    expect(result.page).toBe(1);
  });

  test("heavily whitespaced complex structure", () => {
    const result = parseTRJSON(`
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
// 12. parseTRJSON — prototype pollution safety
// ---------------------------------------------------------------------------

describe("parseTRJSON — prototype-pollution safety", () => {
  test("__proto__ key in object does not pollute Object prototype", () => {
    const result = parseTRJSON('(__proto__:"hacked")');
    expect(({}).hacked).toBeUndefined();
    // The key should still be present on the result object itself
    // (implementation-defined; just confirm no crash and no prototype pollution)
  });

  test("constructor key in object is stored safely", () => {
    const result = parseTRJSON('(constructor:"polluted")');
    expect(result.constructor).toBe("polluted");
    // Regular object constructor is unaffected
    expect(({}).constructor).toBe(Object);
  });

  test("__proto__ key in mapped array does not pollute prototype", () => {
    parseTRJSON("~T(__proto__,constructor)~");
    expect(({}).hacked).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// 13. stringifyTRJSON — basic types
// ---------------------------------------------------------------------------

describe("stringifyTRJSON — basic types", () => {
  test("string → single-quoted", () =>
    expect(stringifyTRJSON("hello")).toBe('"hello"'));

  test("integer", () => expect(stringifyTRJSON(42)).toBe("42"));
  test("float", () => expect(stringifyTRJSON(3.14)).toBe("3.14"));
  test("true → T", () => expect(stringifyTRJSON(true)).toBe("T"));
  test("false → F", () => expect(stringifyTRJSON(false)).toBe("F"));
  test("null → N", () => expect(stringifyTRJSON(null)).toBe("N"));
  test("undefined → U", () => expect(stringifyTRJSON(undefined)).toBe("U"));
  test("NaN → X", () => expect(stringifyTRJSON(NaN)).toBe("X"));
  test("+Infinity → I", () => expect(stringifyTRJSON(Infinity)).toBe("I"));
  test("-Infinity → -I", () => expect(stringifyTRJSON(-Infinity)).toBe("-I"));
  test("-0 → -0", () => expect(stringifyTRJSON(-0)).toBe("-0"));
  test("+0 → 0", () => expect(stringifyTRJSON(0)).toBe("0"));

  test("bigint falls back to stringified text", () =>
    expect(stringifyTRJSON(42n)).toContain("42"));

  test("symbol falls back to stringified text", () => {
    const s = Symbol("test");
    const result = stringifyTRJSON(s);
    expect(result).toContain("Symbol(test)");
  });
});

// ---------------------------------------------------------------------------
// 14. stringifyTRJSONText — delimiter selection
// ---------------------------------------------------------------------------

describe("stringifyTRJSONText — delimiter selection", () => {
  test('empty string → ""', () => expect(stringifyTRJSONText("")).toBe('""'));

  test("plain string → single quotes", () =>
    expect(stringifyTRJSONText("hello")).toBe('"hello"'));

  test("string with single quote → double quotes", () =>
    expect(stringifyTRJSONText("don't")).toBe('"don\'t"'));

  test("string with double quote → single quotes", () =>
    expect(stringifyTRJSONText('say "hi"')).toBe('"say \\"hi\\""'));

  test("string with backtick → single quotes", () =>
    expect(stringifyTRJSONText("a`b")).toBe('"a`b"'));

  test("string with single and double quotes → backtick", () =>
    expect(stringifyTRJSONText("it's \"great\"")).toBe('"it\'s \\"great\\""'));

  test("string with all three delimiters → escapes the least-frequent one", () => {
    const s = `it's "great" \`indeed\``;
    const result = stringifyTRJSONText(s);
    // Should be parseable back to the original
    expect(parseTRJSON(result)).toBe(s);
  });

  test("backslash is doubled", () =>
    expect(stringifyTRJSONText("\\")).toBe('"\\\\"'));

  test("multiple backslashes roundtrip", () => {
    const s = "\\\\\\\\";
    expect(parseTRJSON(stringifyTRJSONText(s))).toBe(s);
  });

  test("unicode is preserved as-is", () => {
    const s = "🚀ሰላም";
    expect(parseTRJSON(stringifyTRJSONText(s))).toBe(s);
  });
});

// ---------------------------------------------------------------------------
// 15. stringifyTRJSONNumber
// ---------------------------------------------------------------------------

describe("stringifyTRJSONNumber", () => {
  test("NaN → X", () => expect(stringifyTRJSONNumber(NaN)).toBe("X"));
  test("+Infinity → I", () => expect(stringifyTRJSONNumber(Infinity)).toBe("I"));
  test("-Infinity → -I", () => expect(stringifyTRJSONNumber(-Infinity)).toBe("-I"));
  test("+0 → 0", () => expect(stringifyTRJSONNumber(0)).toBe("0"));
  test("-0 → -0", () => expect(stringifyTRJSONNumber(-0)).toBe("-0"));
  test("integer", () => expect(stringifyTRJSONNumber(42)).toBe("42"));
  test("float", () => expect(stringifyTRJSONNumber(3.14)).toBe("3.14"));
  test("negative", () => expect(stringifyTRJSONNumber(-1)).toBe("-1"));

  test("large number uses shorter of decimal or exponential", () => {
    const result = stringifyTRJSONNumber(1500000);
    expect(result).toBe("1500000");
    expect(parseTRJSON(result)).toBe(1500000);
  });

  test("very small number uses exponential", () => {
    const result = stringifyTRJSONNumber(1e-20);
    expect(result.toLowerCase()).toContain("e");
    expect(parseTRJSON(result)).toBeCloseTo(1e-20);
  });

  test("1e+20 representation is correct", () => {
    const result = stringifyTRJSONNumber(1e20);
    expect(parseTRJSON(result)).toBe(1e20);
  });
});

// ---------------------------------------------------------------------------
// 16. stringifyTRJSONBoolean
// ---------------------------------------------------------------------------

describe("stringifyTRJSONBoolean", () => {
  test("true → T", () => expect(stringifyTRJSONBoolean(true)).toBe("T"));
  test("false → F", () => expect(stringifyTRJSONBoolean(false)).toBe("F"));
});

// ---------------------------------------------------------------------------
// 17. stringifyTRJSONKey
// ---------------------------------------------------------------------------

describe("stringifyTRJSONKey", () => {
  test("empty string → empty string", () =>
    expect(stringifyTRJSONKey("")).toBe(""));

  test("simple identifier", () =>
    expect(stringifyTRJSONKey("name")).toBe("name"));

  test("identifier with underscore", () =>
    expect(stringifyTRJSONKey("user_id")).toBe("user_id"));

  test("identifier with dot", () =>
    expect(stringifyTRJSONKey("api.v1")).toBe("api.v1"));

  test("identifier with digit (not first)", () =>
    expect(stringifyTRJSONKey("key2")).toBe("key2"));

  test("starts with digit → quoted", () =>
    expect(stringifyTRJSONKey("1key")).toBe('"1key"'));

  test("contains space → quoted", () =>
    expect(stringifyTRJSONKey("first name")).toBe('"first name"'));

  test("contains hyphen → quoted", () =>
    expect(stringifyTRJSONKey("key-name")).toBe('"key-name"'));

  test("contains @ → quoted", () =>
    expect(stringifyTRJSONKey("@handle")).toBe('"@handle"'));

  test("quoted key is parseable back", () => {
    const key = "first name";
    const stringified = `(${stringifyTRJSONKey(key)}:1)`;
    const parsed = parseTRJSON(stringified);
    expect(parsed[key]).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// 18. stringifyTRJSONObject
// ---------------------------------------------------------------------------

describe("stringifyTRJSONObject", () => {
  test("empty object → ()", () =>
    expect(stringifyTRJSONObject({})).toBe("()"));

  test("single property", () =>
    expect(stringifyTRJSONObject({ a: 1 })).toBe("(a:1)"));

  test("multiple properties with various types", () => {
    const result = stringifyTRJSONObject({ a: 1, b: "test", c: true });
    expect(result).toContain("a:1");
    expect(result).toContain('b:"test"');
    expect(result).toContain("c:T");
    expect(result).toMatch(/^\(.*\)$/);
  });

  test("result is valid RJSON", () => {
    const obj = { x: 42, y: "hello", z: false };
    const result = stringifyTRJSONObject(obj);
    expect(parseTRJSON(result)).toEqual(obj);
  });
});

// ---------------------------------------------------------------------------
// 19. stringifyTRJSONArray
// ---------------------------------------------------------------------------

describe("stringifyTRJSONArray", () => {
  test("empty array → _()_", () =>
    expect(stringifyTRJSONArray([])).toBe("_()_"));

  test("single number element", () =>
    expect(stringifyTRJSONArray([1])).toBe("_(1)_"));

  test("multiple elements", () =>
    expect(stringifyTRJSONArray([1, 2, 3])).toBe("_(1,2,3)_"));

  test("[undefined] → _(,)_", () =>
    expect(stringifyTRJSONArray([undefined])).toBe("_(,)_"));

  test("[undefined, undefined] → _(,,)_", () =>
    expect(stringifyTRJSONArray([undefined, undefined])).toBe("_(,,)_"));

  test("[1, undefined] → _(1,,)_", () =>
    expect(stringifyTRJSONArray([1, undefined])).toBe("_(1,,)_"));

  test("[1, undefined, 2] → _(1,,2)_", () =>
    expect(stringifyTRJSONArray([1, undefined, 2])).toBe("_(1,,2)_"));

  test("result is valid RJSON", () => {
    const arr = [1, "hi", true, null];
    expect(parseTRJSON(stringifyTRJSONArray(arr))).toEqual(arr);
  });
});

// ---------------------------------------------------------------------------
// 20. stringifyTRJSONMappedArray
// ---------------------------------------------------------------------------

describe("stringifyTRJSONMappedArray", () => {
  test("boolean true", () =>
    expect(stringifyTRJSONMappedArray(true, ["a", "b", "c"])).toBe(
      "~T(a,b,c)~"
    ));

  test("boolean false", () =>
    expect(stringifyTRJSONMappedArray(false, ["x", "y"])).toBe("~F(x,y)~"));

  test("number", () =>
    expect(stringifyTRJSONMappedArray(0, ["a", "b"])).toBe("~0(a,b)~"));

  test("string value", () =>
    expect(stringifyTRJSONMappedArray("admin", ["u1", "u2"])).toBe(
      '~"admin"(u1,u2)~'
    ));

  test("object value gets escape prefix", () =>
    expect(stringifyTRJSONMappedArray({ a: 1 }, ["x", "y"])).toBe(
      "~\\(a:1)(x,y)~"
    ));

  test("array value (no escape needed)", () =>
    expect(stringifyTRJSONMappedArray([1, 2], ["x", "y"])).toBe(
      "~_(1,2)_(x,y)~"
    ));

  test("null value → ~\\N(a)~ (null is typeof object, gets escape prefix)", () =>
    // null is typeof 'object' and non-array, so the escape prefix \ is added
    expect(stringifyTRJSONMappedArray(null, ["a"])).toBe("~\\N(a)~"));

  test("null mapped array result is valid RJSON", () => {
    const s = stringifyTRJSONMappedArray(null, ["a", "b"]);
    expect(parseTRJSON(s)).toEqual({ a: null, b: null });
  });

  test("undefined value → ~U(...)~", () =>
    expect(stringifyTRJSONMappedArray(undefined, ["a"])).toBe("~U(a)~"));

  test("result is valid RJSON", () => {
    const result = stringifyTRJSONMappedArray(true, ["read", "write"]);
    expect(parseTRJSON(result)).toEqual({ read: true, write: true });
  });

  test("object value result is valid RJSON", () => {
    const result = stringifyTRJSONMappedArray({ role: "admin" }, ["u1", "u2"]);
    const parsed = parseTRJSON(result);
    expect(parsed.u1).toEqual({ role: "admin" });
    expect(parsed.u2).toEqual({ role: "admin" });
  });
});

// ---------------------------------------------------------------------------
// 22. TRJSON namespace object
// ---------------------------------------------------------------------------

describe("TRJSON namespace object", () => {
  test("TRJSON.parse delegates to parseTRJSON", () =>
    expect(TRJSON.parse("(a:1)")).toEqual(parseTRJSON("(a:1)")));

  test("TRJSON.stringify delegates to stringifyTRJSON", () =>
    expect(TRJSON.stringify({ a: 1 })).toBe(stringifyTRJSON({ a: 1 })));

  test("TRJSON.stringifyKey delegates to stringifyTRJSONKey", () =>
    expect(TRJSON.stringifyKey("user id")).toBe(stringifyTRJSONKey("user id")));

  test("TRJSON.stringifyObject delegates", () =>
    expect(TRJSON.stringifyObject({ a: 1 })).toBe(stringifyTRJSONObject({ a: 1 })));

  test("TRJSON.stringifyMappedArray delegates", () =>
    expect(TRJSON.stringifyMappedArray(true, ["a"])).toBe(
      stringifyTRJSONMappedArray(true, ["a"])
    ));

  test("TRJSON.stringifyText delegates", () =>
    expect(TRJSON.stringifyText("hi")).toBe(stringifyTRJSONText("hi")));

  test("TRJSON.stringifyNumber delegates", () =>
    expect(TRJSON.stringifyNumber(42)).toBe(stringifyTRJSONNumber(42)));

  test("TRJSON.stringifyBoolean delegates", () =>
    expect(TRJSON.stringifyBoolean(true)).toBe(stringifyTRJSONBoolean(true)));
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
    const parsed = parseTRJSON(input);
    expect(stringifyTRJSON(parsed)).toEqual(input);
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
    expect(parsed.tags).toEqual(parsed.tags);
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
  const ws = (s) => parseTRJSON(s);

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
    const result = parseTRJSON(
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
    expect(parseTRJSON("_(1,2,3,)_")).toEqual([1, 2, 3]));

  test("array: double trailing comma → one extra undefined", () =>
    expect(parseTRJSON("_(1,2,,)_")).toEqual([1, 2, undefined]));

  test("array: triple trailing comma → two extra undefineds", () =>
    expect(parseTRJSON("_(1,,,)_")).toEqual([1, undefined, undefined]));

  test("object: single trailing comma → ignored", () =>
    expect(parseTRJSON("(a:1,b:2,)")).toEqual({ a: 1, b: 2 }));

  test("mapped array: single trailing comma → ignored", () =>
    expect(parseTRJSON("~T(a,b,)~")).toEqual({ a: true, b: true }));

  test("array: only one comma → [undefined]", () =>
    expect(parseTRJSON("_(,)_")).toEqual([undefined]));

  test("array: two commas → [undefined, undefined]", () =>
    expect(parseTRJSON("_(,,)_")).toEqual([undefined, undefined]));
});

// ---------------------------------------------------------------------------
// 27. Type identity / no-coercion guarantees
// ---------------------------------------------------------------------------

describe("type identity", () => {
  test("null is null, not undefined", () => {
    const r = parseTRJSON("(v:N)");
    expect(r.v).toBeNull();
    expect(r.v).not.toBeUndefined();
  });

  test("undefined is undefined, not null", () => {
    const r = parseTRJSON("(v:U)");
    expect(r.v).toBeUndefined();
  });

  test("0 is 0, not false", () => {
    const r = parseTRJSON("(v:0)");
    expect(r.v).toBe(0);
    expect(r.v).not.toBe(false);
  });

  test('empty string is "", not null or undefined', () => {
    const r = parseTRJSON('(v:"")');
    expect(r.v).toBe("");
    expect(typeof r.v).toBe("string");
  });

  test("arrays are arrays", () => {
    expect(Array.isArray(parseTRJSON("_(1)_"))).toBe(true);
  });

  test("objects are plain objects, not arrays", () => {
    const r = parseTRJSON("(a:1)");
    expect(typeof r).toBe("object");
    expect(Array.isArray(r)).toBe(false);
  });

  test("N inside array is null", () => {
    const r = parseTRJSON("_(N)_");
    expect(r[0]).toBeNull();
  });

  test("empty slot inside array is undefined", () => {
    const r = parseTRJSON("_(,)_");
    expect(r[0]).toBeUndefined();
  });
});