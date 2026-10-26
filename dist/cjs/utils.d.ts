export declare const enumKeys: <E extends Record<string, any>, K extends E extends Record<infer Key, infer V> ? Key : string>(e: E) => K[];
export declare const enumValues: <E extends Record<string, any>, V extends E extends Record<infer Key, infer Value> ? Value : number>(e: E) => V[];
export declare const enumEntries: <E extends Record<string, any>, KV extends E extends Record<infer Key, infer Value> ? [Key, Value] : [number]>(e: E) => KV[];
//# sourceMappingURL=utils.d.ts.map