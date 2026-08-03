# Test Report

| 🕙 Start time | ⌛ Duration |
| --- | ---: |
| 8/4/2026, 2:00:40 AM | 0.941 s |

| | ✅ Passed | ❌ Failed | ⏩ Skipped | 🚧 Todo | ⚪ Total |
| --- | ---: | ---: | ---: | ---: | ---: |
|Test Suites|28|0|0|0|28|
|Tests|297|0|0|0|297|

## ✅ <a id="file0" href="#file0">tests/rjson.test.js</a>

297 passed, 0 failed, 0 skipped, 0 todo, done in 82.03941899999995 s

```
✅ RJSONParseError
   ✅ is exported as a class
   ✅ thrown errors are instanceof RJSONParseError
   ✅ error exposes .source as the original input string
   ✅ error exposes .index pointing at the bad character
   ✅ error exposes .token as the bad character
   ✅ error exposes .state as the parser state object
   ✅ error message includes the input context
✅ parseRJSON — root-level primitives
   ✅ T → true
   ✅ F → false
   ✅ N → null
   ✅ U → undefined
   ✅ X → NaN
   ✅ I → +Infinity
   ✅ +I → +Infinity
   ✅ -I → -Infinity
   ✅ 42 → number
   ✅ -3.14 → number
   ✅ 1e5 → number
   ✅ 'hello' → string
   ✅ "hello" → string
   ✅ `hello` → string
   ✅ empty string input → undefined
   ✅ whitespace-only input throws
   ✅ leading/trailing whitespace around a value is accepted
   ✅ extra tokens after a valid value throw
✅ parseRJSON — objects
   ✅ empty object
   ✅ empty object with internal whitespace
   ✅ single key
   ✅ multiple keys
   ✅ keys: bare identifiers starting with letter
   ✅ keys: bare identifiers starting with underscore
   ✅ keys: only underscore
   ✅ keys: containing digit (not as first char)
   ✅ keys: dot-notation
   ✅ keys: multi-dot
   ✅ keys: quoted with single quotes
   ✅ keys: quoted with double quotes
   ✅ keys: quoted with backticks
   ✅ keys: quoted key containing spaces is preserved inside quotes
   ✅ empty value → undefined
   ✅ trailing comma is ignored (no phantom key)
   ✅ nested objects
   ✅ object with all falsy values
   ✅ duplicate keys: last value wins
   ✅ whitespace around separator colon
   ✅ mixed whitespace (newlines, tabs, CR)
   ✅ deeply nested (5 levels)
   ✅ many keys
✅ parseRJSON — object error cases
   ✅ missing closing paren throws
   ✅ wrong closing bracket throws
   ✅ = instead of : throws
   ✅ key starting with digit (unquoted) throws
   ✅ key starting with dot (unquoted) throws
   ✅ double colon key throws
   ✅ space in bare key throws
✅ parseRJSON — arrays
   ✅ empty array
   ✅ empty array with whitespace
   ✅ single element
   ✅ multiple elements
   ✅ mixed types
   ✅ nested arrays
   ✅ deeply nested (4 levels)
   ✅ trailing comma is ignored
   ✅ double trailing comma adds one undefined
   ✅ leading comma → undefined first element
   ✅ single comma → one undefined
   ✅ double comma → two undefineds
   ✅ explicit null elements
   ✅ explicit undefined elements
   ✅ empty string elements
   ✅ mixed empties and values
   ✅ all special numbers
   ✅ whitespace between elements
✅ parseRJSON — array error cases
   ✅ missing closing _) throws
   ✅ opening _( without closing throws
   ✅ ( instead of _( throws for array (key starting with digit)
   ✅ mismatched brackets _(1,2,3) throws
✅ parseRJSON — strings
   ✅ single-quoted
   ✅ double-quoted
   ✅ backtick-quoted
   ✅ empty string
   ✅ empty double-quoted
   ✅ empty backtick
   ✅ escaped delimiter (single quote)
   ✅ escaped backslash
   ✅ double-quote inside single-quoted string (no escape needed)
   ✅ single-quote inside double-quoted string (no escape needed)
   ✅ unicode emoji
   ✅ ethiopic script
   ✅ null byte and control characters are preserved verbatim
   ✅ unterminated single-quote string throws
   ✅ unterminated double-quote string throws
   ✅ unterminated backtick string throws
✅ parseRJSON — numbers
   ✅ integer
   ✅ negative integer
   ✅ positive sign
   ✅ decimal
   ✅ leading decimal point (.5)
   ✅ zero
   ✅ negative zero
   ✅ scientific notation lower e
   ✅ scientific notation upper E
   ✅ negative exponent
   ✅ positive exponent with + sign
   ✅ very large integer
   ✅ double decimal point throws
   ✅ double exponent throws
   ✅ incomplete exponent (1e) throws
   ✅ incomplete exponent (1e+) throws
   ✅ sign in middle of integer throws
✅ parseRJSON — mapped arrays
   ✅ boolean true value
   ✅ boolean false value
   ✅ numeric value 0
   ✅ numeric value 1
   ✅ negative numeric value
   ✅ string value
   ✅ null value (N)
   ✅ undefined value (U)
   ✅ object value (escaped with backslash)
   ✅ array value
   ✅ nested mapped-array as value
   ✅ single key
   ✅ empty key list → empty object
   ✅ many keys
   ✅ duplicate keys: last write wins
   ✅ whitespace around value and keys
   ✅ whitespace with newlines inside
   ✅ trailing comma inside keys list (empty key appended)
   ✅ missing closing ~ throws
   ✅ unterminated mapped array throws
✅ parseRJSON — initialState options
   ✅ forbidTextKeys: quoted key throws
   ✅ forbidTextKeys: bare key still works
   ✅ forbidEmptyKeys: empty key throws
   ✅ forbidEmptyKeys: non-empty key still works
   ✅ start/end options restrict parsing to a substring
✅ parseRJSON — complex structures
   ✅ user profile
   ✅ permission matrix
   ✅ API response with nested arrays and objects
   ✅ filter query with nested ranges
   ✅ heavily whitespaced complex structure
✅ parseRJSON — prototype-pollution safety
   ✅ __proto__ key in object does not pollute Object prototype
   ✅ constructor key in object is stored safely
   ✅ __proto__ key in mapped array does not pollute prototype
✅ stringifyRJSON — basic types
   ✅ string → single-quoted
   ✅ integer
   ✅ float
   ✅ true → T
   ✅ false → F
   ✅ null → N
   ✅ undefined → U
   ✅ NaN → X
   ✅ +Infinity → I
   ✅ -Infinity → -I
   ✅ -0 → -0
   ✅ +0 → 0
   ✅ bigint falls back to stringified text
   ✅ symbol falls back to stringified text
✅ stringifyRJSONText — delimiter selection
   ✅ empty string → ''
   ✅ plain string → single quotes
   ✅ string with single quote → double quotes
   ✅ string with double quote → single quotes
   ✅ string with backtick → single quotes
   ✅ string with single and double quotes → backtick
   ✅ string with all three delimiters → escapes the least-frequent one
   ✅ backslash is doubled
   ✅ multiple backslashes roundtrip
   ✅ unicode is preserved as-is
✅ stringifyRJSONNumber
   ✅ NaN → X
   ✅ +Infinity → I
   ✅ -Infinity → -I
   ✅ +0 → 0
   ✅ -0 → -0
   ✅ integer
   ✅ float
   ✅ negative
   ✅ large number uses shorter of decimal or exponential
   ✅ very small number uses exponential
   ✅ 1e+20 representation is correct
✅ stringifyRJSONBoolean
   ✅ true → T
   ✅ false → F
✅ stringifyRJSONKey
   ✅ empty string → empty string
   ✅ simple identifier
   ✅ identifier with underscore
   ✅ identifier with dot
   ✅ identifier with digit (not first)
   ✅ starts with digit → quoted
   ✅ contains space → quoted
   ✅ contains hyphen → quoted
   ✅ contains @ → quoted
   ✅ quoted key is parseable back
✅ stringifyRJSONObject
   ✅ empty object → ()
   ✅ single property
   ✅ multiple properties with various types
   ✅ result is valid RJSON
✅ stringifyRJSONArray
   ✅ empty array → _()_
   ✅ single number element
   ✅ multiple elements
   ✅ [undefined] → _(,)_
   ✅ [undefined, undefined] → _(,,)_
   ✅ [1, undefined] → _(1,,)_
   ✅ [1, undefined, 2] → _(1,,2)_
   ✅ result is valid RJSON
✅ stringifyRJSONMappedArray
   ✅ boolean true
   ✅ boolean false
   ✅ number
   ✅ string value
   ✅ object value gets escape prefix
   ✅ array value (no escape needed)
   ✅ null value → ~\N(a)~ (null is typeof object, gets escape prefix)
   ✅ null mapped array result is valid RJSON
   ✅ undefined value → ~U(...)~
   ✅ result is valid RJSON
   ✅ object value result is valid RJSON
✅ rjson tagged template
   ✅ basic usage
   ✅ array literal
   ✅ interpolated number value
   ✅ interpolated string value (safe when no RJSON special chars)
   ✅ interpolated boolean
   ✅ CAUTION: interpolating a string with apostrophes causes parse error
✅ RJSON namespace object
   ✅ RJSON.parse delegates to parseRJSON
   ✅ RJSON.stringify delegates to stringifyRJSON
   ✅ RJSON.stringifyKey delegates to stringifyRJSONKey
   ✅ RJSON.stringifyObject delegates
   ✅ RJSON.stringifyMappedArray delegates
   ✅ RJSON.stringifyText delegates
   ✅ RJSON.stringifyNumber delegates
   ✅ RJSON.stringifyBoolean delegates
✅ roundtrip — primitive matrix
   ✅ true
   ✅ false
   ✅ null
   ✅ undefined
   ✅ 0
   ✅ 42
   ✅ -1
   ✅ 3.14
   ✅ 1e-10
   ✅ -0 (sign preserved)
   ✅ empty string
   ✅ simple string
   ✅ string with single quote
   ✅ string with double quote
   ✅ string with all three quote types
   ✅ backslash
   ✅ double backslash
   ✅ trailing backslash
   ✅ emoji
   ✅ ZWJ emoji
   ✅ ethiopic
   ✅ mixed unicode
   ✅ NaN → NaN
   ✅ +Infinity → +Infinity
   ✅ -Infinity → -Infinity
✅ roundtrip — complex structures
   ✅ nested object
   ✅ array of objects
   ✅ object with all types
   ✅ sparse array (undefined holes)
   ✅ array with only undefineds
   ✅ large array (1000 elements)
   ✅ object with 50 properties
   ✅ deeply nested (20 levels of objects)
   ✅ deeply nested (50 levels of arrays)
   ✅ unicode in keys and values
   ✅ special-char keys roundtrip via quoting
   ✅ full big object with IEEE 754 specials
   ✅ string with 10 000 characters
✅ whitespace — exhaustive coverage
   ✅ object: spaces around all tokens
   ✅ object: tabs
   ✅ object: newlines
   ✅ object: carriage returns
   ✅ array: mixed whitespace between elements
   ✅ mapped array: whitespace around value token
   ✅ mapped array: newlines everywhere
   ✅ whitespace around booleans and null
   ✅ whitespace around number token
   ✅ whitespace around string token
   ✅ whitespace INSIDE string is preserved
   ✅ leading/trailing document whitespace
   ✅ nested objects with whitespace at every level
   ✅ nested arrays with whitespace
   ✅ deeply nested with whitespace
   ✅ trailing comma with whitespace in object
   ✅ trailing comma with whitespace in array
✅ trailing-comma semantics
   ✅ array: single trailing comma → ignored
   ✅ array: double trailing comma → one extra undefined
   ✅ array: triple trailing comma → two extra undefineds
   ✅ object: single trailing comma → ignored
   ✅ mapped array: single trailing comma → ignored
   ✅ array: only one comma → [undefined]
   ✅ array: two commas → [undefined, undefined]
✅ type identity
   ✅ null is null, not undefined
   ✅ undefined is undefined, not null
   ✅ 0 is 0, not false
   ✅ empty string is '', not null or undefined
   ✅ arrays are arrays
   ✅ objects are plain objects, not arrays
   ✅ N inside array is null
   ✅ empty slot inside array is undefined
```
