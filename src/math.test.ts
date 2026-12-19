import test from 'node:test';import assert from 'node:assert/strict';import {quadratic,vertex} from './math.ts';
test('quadratic values and vertex',()=>{assert.equal(quadratic(2,-3,1,2),3);assert.deepEqual(vertex(1,2,3),[-1,2]);assert.equal(vertex(0,2,3),null)});
