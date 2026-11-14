// src/utils.ts


export const enumKeys = <
  E extends Record<string, any>,
  K extends E extends Record<infer Key, infer V> ? Key : string,
>(
  e: E,
): K[] => {
  const numKeys: K[] = [];
  const entries = Object.entries(e);
  // check if values contain numbers
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (typeof entry[1] === "number") {
      numKeys.push(entry[0] as K);
    }
  }
  if (numKeys.length > 0) {
    return numKeys;
  }
  return Object.keys(e) as K[];
};

export const enumValues = <
  E extends Record<string, any>,
  V extends E extends Record<infer Key, infer Value> ? Value : number,
>(
  e: E,
): V[] => {
  const numValues: V[] = [];
  const entries = Object.entries(e);
  // check if values contain numbers
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (typeof entry[1] === "number") {
      numValues.push(entry[1] as V);
    }
  }
  if (numValues.length > 0) {
    return numValues;
  }
  return Object.values(e) as V[];
};

export const enumEntries = <
  E extends Record<string, any>,
  KV extends E extends Record<infer Key, infer Value> ? [Key, Value] : [number],
>(
  e: E,
): KV[] => {
  const numEntries: KV[] = [];
  const entries = Object.entries(e);
  // check if values contain numbers
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (typeof entry[1] === "number") {
      numEntries.push(entry as KV);
    }
  }
  if (numEntries.length > 0) {
    return numEntries;
  }
  return entries as KV[];
};
