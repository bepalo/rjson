"use strict";
// src/utils.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.enumEntries = exports.enumValues = exports.enumKeys = void 0;
const enumKeys = (e) => {
    const numKeys = [];
    const entries = Object.entries(e);
    // check if values contain numbers
    for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        if (typeof entry[1] === "number") {
            numKeys.push(entry[0]);
        }
    }
    if (numKeys.length > 0) {
        return numKeys;
    }
    return Object.keys(e);
};
exports.enumKeys = enumKeys;
const enumValues = (e) => {
    const numValues = [];
    const entries = Object.entries(e);
    // check if values contain numbers
    for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        if (typeof entry[1] === "number") {
            numValues.push(entry[1]);
        }
    }
    if (numValues.length > 0) {
        return numValues;
    }
    return Object.values(e);
};
exports.enumValues = enumValues;
const enumEntries = (e) => {
    const numEntries = [];
    const entries = Object.entries(e);
    // check if values contain numbers
    for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        if (typeof entry[1] === "number") {
            numEntries.push(entry);
        }
    }
    if (numEntries.length > 0) {
        return numEntries;
    }
    return entries;
};
exports.enumEntries = enumEntries;
//# sourceMappingURL=utils.js.map