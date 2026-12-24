import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { WIDERRUFSFORMULAR, widerrufsbelehrung } from './widerruf-de.ts';

test('fortrydelsesvejledningen er den samme som i bestillingsbekræftelsen (samme sha i ni-apps test/designer-ordre-de.test.mjs)', () => {
  assert.equal(createHash('sha256').update(JSON.stringify([widerrufsbelehrung(null), WIDERRUFSFORMULAR])).digest('hex').slice(0, 16), '10e188e2dd71e591');
});
