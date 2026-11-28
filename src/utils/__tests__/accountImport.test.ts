import assert from 'node:assert/strict';
import { parseAccountImport } from '../accountImport.ts';

const rt = '1//' + 'a'.repeat(30);
const rt2 = '1//' + 'b'.repeat(30);
assert.deepEqual(parseAccountImport(rt + '\r\n# comment\nrefresh_token=' + rt2), [rt, rt2]);
assert.deepEqual(parseAccountImport(JSON.stringify({ accounts: [{ token: { refresh_token: rt } }, { refreshToken: rt2 }, { refresh_token: rt }] })), [rt, rt2]);
assert.deepEqual(parseAccountImport(JSON.stringify({ refresh_token: rt })), [rt]);
for (const bad of ['', '{"refresh_token":"' + rt, '{}', 'ya29.access', '1//short', JSON.stringify({ refresh_token: 1 }), rt + '\ngarbage']) {
    assert.throws(() => parseAccountImport(bad));
}
assert.throws(() => parseAccountImport('x'.repeat(2 * 1024 * 1024 + 1)));
assert.throws(() => parseAccountImport(Array.from({ length: 101 }, (_, n) => '1//' + String(n).padStart(30, 'a')).join('\n')));
console.log('Account import format, deduplication, malformed JSON and bounds tests passed');
