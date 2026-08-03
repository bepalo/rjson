import { RJSON } from "@bepalo/rjson";
// ────────────────────────────────────────────────────────────────────────
// Bench harness
// ────────────────────────────────────────────────────────────────────────

const DEFAULTS = {
  opsPerBatch: 2000,
  batches: 7,
  warmupIters: 1000,
  cooldownMs: 5,
};

const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

const stddev = (xs, avg = mean(xs)) =>
  Math.sqrt(xs.reduce((a, b) => a + (b - avg) ** 2, 0) / xs.length);

// Try to force a GC pass between batches if the runtime exposes one
// (node --expose-gc, bun --expose-gc / Bun.gc, deno --v8-flags=--expose-gc).
function tryGC() {
  const g =
    globalThis.gc ??
    globalThis.Bun?.gc ??
    globalThis.Deno?.core?.gc;
  try {
    if (typeof g === "function") g.length > 0 ? g(true) : g();
  } catch {
    /* not exposed, ignore */
  }
}

// Sink prevents the JIT from proving the result is unused and eliding the call.
let __sink = 0;
function consume(v) {
  if (typeof v === "string") __sink = (__sink + v.length) | 0;
  else if (typeof v === "number") __sink = (__sink + (v | 0)) | 0;
  else if (Array.isArray(v)) __sink = (__sink + v.length) | 0;
  else if (v && typeof v === "object")
    __sink = (__sink + Object.keys(v).length) | 0;
  else __sink = (__sink + 1) | 0;
}

/**
 * Runs `fn` repeatedly and returns timing statistics.
 * Uses several independent batches rather than one long loop so a single
 * GC pause or scheduler hiccup can't dominate the result; report the median.
 */
async function benchmark(name, fn, opts = {}) {
  const { opsPerBatch, batches, warmupIters, cooldownMs } = {
    ...DEFAULTS,
    ...opts,
  };

  for (let i = 0; i < warmupIters; i++) consume(fn());

  tryGC();
  await sleep(cooldownMs);

  const batchMs = [];
  for (let b = 0; b < batches; b++) {
    const start = performance.now();
    for (let i = 0; i < opsPerBatch; i++) consume(fn());
    batchMs.push(performance.now() - start);
    tryGC();
    await sleep(cooldownMs);
  }

  const avg = mean(batchMs);
  const totalOps = opsPerBatch * batches;
  const totalMs = batchMs.reduce((a, b) => a + b, 0);

  return {
    name,
    opsPerBatch,
    batchMs,
    meanMs: avg,
    medianMs: median(batchMs),
    minMs: Math.min(...batchMs),
    maxMs: Math.max(...batchMs),
    stddevMs: stddev(batchMs, avg),
    opsPerSec: totalOps / (totalMs / 1000),
  };
}

function printTable(stats) {
  console.table(
    stats.map((s) => ({
      name: s.name,
      "median (ms)": s.medianMs.toFixed(3),
      "mean (ms)": s.meanMs.toFixed(3),
      "min (ms)": s.minMs.toFixed(3),
      "max (ms)": s.maxMs.toFixed(3),
      "stddev (ms)": s.stddevMs.toFixed(3),
      "±%": ((s.stddevMs / s.meanMs) * 100).toFixed(1) + "%",
      "ops/sec": Math.round(s.opsPerSec).toLocaleString(),
    })),
  );
}

/** Prints an N-times-faster/slower summary for every pair of stats, first vs rest. */
function printComparison(baseline, others) {
  for (const o of others) {
    const ratio = o.medianMs / baseline.medianMs;
    if (ratio >= 1) {
      console.log(
        `  ${baseline.name} is ${ratio.toFixed(2)}x faster than ${o.name} (median)`,
      );
    } else {
      console.log(
        `  ${o.name} is ${(1 / ratio).toFixed(2)}x faster than ${baseline.name} (median)`,
      );
    }
  }
}

// ────────────────────────────────────────────────────────────────────────
// Correctness checks — never trust a benchmark you haven't verified.
// A faster function that silently returns the wrong thing is worthless,
// and roundtrip bugs are easy to introduce while optimizing a parser.
// ────────────────────────────────────────────────────────────────────────

function deepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (typeof a !== "object") return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ao = a;
  const bo = b;
  const ak = Object.keys(ao);
  const bk = Object.keys(bo);
  if (ak.length !== bk.length) return false;
  for (const k of ak) {
    if (!deepEqual(ao[k], bo[k])) return false;
  }
  return true;
}

function assertRoundtrip(label, data) {
  const rjsonStr = RJSON.stringify(data);
  const rjsonBack = RJSON.parse(rjsonStr);
  if (!deepEqual(data, rjsonBack)) {
    console.error(`✗ [${label}] RJSON roundtrip mismatch`);
    console.error("  original:", JSON.stringify(data));
    console.error("  rjson:   ", rjsonStr);
    console.error("  parsed:  ", JSON.stringify(rjsonBack));
    throw new Error(`RJSON roundtrip failed for "${label}"`);
  }

  // JSON comparison only makes sense for JSON-representable data
  // (RJSON also supports NaN/Infinity/undefined, which JSON can't roundtrip).
  try {
    const jsonBack = JSON.parse(JSON.stringify(data));
    if (!deepEqual(jsonBack, rjsonBack)) {
      console.warn(
        `⚠ [${label}] RJSON and JSON parse results differ structurally (may be expected for non-JSON-safe values)`,
      );
    }
  } catch {
    /* data isn't JSON-safe (e.g. contains NaN/undefined) — skip cross-check */
  }
}

// ────────────────────────────────────────────────────────────────────────
// Datasets — stress different aspects of the codec, not just one shape.
// ────────────────────────────────────────────────────────────────────────

function makeMixedRecord(i) {
  return {
    id: i,
    random: Math.random() * 1e3,
    name: `User ${i}`,
    weight: Math.random() * Math.pow(i || 1, Math.random() * 15),
    active: i % 2 === 0,
  };
}

function makeNumberHeavy(i) {
  // exercises the number parser specifically: ints, floats, exponents, signs
  return [
    i,
    -i,
    i * 0.5,
    Math.random() * 1e10,
    Math.random() * 1e-10,
    i % 7 === 0 ? -0 : 0,
    Number((Math.random() * 1e6).toFixed(4)),
  ];
}

function makeStringHeavy(i) {
  return {
    id: i,
    title: `Article title number ${i} — with some "quotes" and 'apostrophes'`,
    body: `Lorem ipsum dolor sit amet ${i}, consectetur adipiscing elit. Line\nbreak and a tab\there.`,
    tags: [`tag${i}`, `category-${i % 10}`, "featured"],
  };
}

function makeNested(depth, breadth, i) {
  if (depth === 0) return { leaf: i, value: Math.random() * 100 };
  const node = { level: depth, id: i };
  for (let b = 0; b < breadth; b++) {
    node[`child${b}`] = makeNested(depth - 1, breadth, i * breadth + b);
  }
  return node;
}

const datasets = {
  "mixed (100 records)": Array.from({ length: 100 }, (_, i) =>
    makeMixedRecord(i),
  ),
  "numbers (500 values)": Array.from({ length: 500 }, (_, i) =>
    makeNumberHeavy(i),
  ).flat(),
  "strings (100 records)": Array.from({ length: 100 }, (_, i) =>
    makeStringHeavy(i),
  ),
  "nested (depth 4, breadth 3)": makeNested(4, 3, 1),
  "large mixed (2000 records)": Array.from({ length: 2000 }, (_, i) =>
    makeMixedRecord(i),
  ),
};

// ────────────────────────────────────────────────────────────────────────
// Runner
// ────────────────────────────────────────────────────────────────────────

async function runSuite(label, data, opts = {}) {
  console.log(`\n=== ${label} ===`);

  assertRoundtrip(label, data);
  console.log("✓ roundtrip verified");

  const rjsonStr = RJSON.stringify(data);
  const jsonStr = JSON.stringify(data);
  const sizeDelta = (1 - rjsonStr.length / jsonStr.length) * 100;
  console.log(
    `size: RJSON ${rjsonStr.length}B vs JSON ${jsonStr.length}B ` +
    `(${sizeDelta >= 0 ? "-" : "+"}${Math.abs(sizeDelta).toFixed(1)}%)`,
  );

  console.log("-- stringify --");
  const stringifyRJSON = await benchmark(
    "RJSON.stringify",
    () => RJSON.stringify(data),
    opts,
  );
  const stringifyJSON = await benchmark(
    " JSON.stringify",
    () => JSON.stringify(data),
    opts,
  );
  printTable([stringifyRJSON, stringifyJSON]);
  printComparison(stringifyRJSON, [stringifyJSON]);

  console.log("-- parse --");
  const parseRJSON = await benchmark(
    "RJSON.parse",
    () => RJSON.parse(rjsonStr),
    opts,
  );
  const parseJSON = await benchmark(
    " JSON.parse",
    () => JSON.parse(jsonStr),
    opts,
  );
  printTable([parseRJSON, parseJSON]);
  printComparison(parseRJSON, [parseJSON]);
}

async function main() {
  console.log(`runtime: ${detectRuntime()}`);

  for (const [label, data] of Object.entries(datasets)) {
    // Fewer, larger batches for the big dataset so the whole suite stays fast.
    const opts = label.startsWith("large")
      ? { opsPerBatch: 200, batches: 7, warmupIters: 100 }
      : {};
    await runSuite(label, data, opts);
  }

  // keep the sink live so nothing above gets dead-code-eliminated
  if (__sink === Number.NaN) console.log(__sink);
}

function detectRuntime() {
  const g = globalThis;
  if (g.Bun) return `Bun ${g.Bun.version}`;
  if (g.Deno) return `Deno ${g.Deno.version.deno}`;
  if (g.process?.versions?.node) return `Node ${g.process.versions.node}`;
  return "unknown";
}

await main();