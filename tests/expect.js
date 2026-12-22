import assert from 'node:assert/strict';
export { describe, it } from 'node:test';
export const expect = (got) => ({ toBe: (w) => assert.equal(got, w), toEqual: (w) => assert.deepEqual(got, w), not: { toBe: (w) => assert.notEqual(got, w) } });
