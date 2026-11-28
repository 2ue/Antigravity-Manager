import { parseAccountImport } from '../accountImport.ts';

function assert(condition: boolean, message: string): void {
    if (!condition) throw new Error(message);
}

const rt = '1//' + 'a'.repeat(30);
const rt2 = '1//' + 'b'.repeat(30);
const tokens = parseAccountImport(rt + '\r\n# comment\nrefresh_token=' + rt2);
assert(tokens.join(',') === `${rt},${rt2}`, 'RT text must preserve distinct tokens');
const imported = parseAccountImport(JSON.stringify({ accounts: [{ token: { refresh_token: rt } }, { refreshToken: rt2 }, { refresh_token: rt }] }));
assert(imported.join(',') === `${rt},${rt2}`, 'JSON import must traverse and deduplicate');
for (const bad of ['', '{"refresh_token":"' + rt, '{}', 'ya29.access', '1//short', JSON.stringify({ refresh_token: 1 }), rt + '\ngarbage']) {
    let rejected = false;
    try { parseAccountImport(bad); } catch { rejected = true; }
    assert(rejected, `Malformed value was accepted: ${bad.slice(0, 24)}`);
}
let oversized = false;
try { parseAccountImport('x'.repeat(2 * 1024 * 1024 + 1)); } catch { oversized = true; }
assert(oversized, 'Oversized input must be rejected');
let tooMany = false;
try { parseAccountImport(Array.from({ length: 101 }, (_, n) => '1//' + String(n).padStart(30, 'a')).join('\n')); } catch { tooMany = true; }
assert(tooMany, 'More than 100 accounts must be rejected');
console.log('Account import format, deduplication, malformed JSON and bounds tests passed');
