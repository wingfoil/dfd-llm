import assert from 'node:assert/strict';
import test from 'node:test';

import { checkAnswer } from '../src/answer.js';

const call = { input: { state: true }, result: { schema: true }, error: { schema: true } };
const fence = '```';
const lineEndings = { LF: '\n', CRLF: '\r\n', CR: '\r' };

const answers = [
  ['tagged', `${fence}json`, { ok: true, result: 3, state: 3 }, { code: 'ok', result: 3, state: 3 }],
  ['untagged', fence, { ok: false, error: 'x' }, { code: 'call-error', error: 'x' }],
];

for (const [openName, open] of Object.entries(lineEndings)) {
  for (const [closeName, close] of Object.entries(lineEndings)) {
    for (const [tag, opening, value, expected] of answers) {
      test(`fence lines are removed (${tag}): opening ends in ${openName}, closing follows ${closeName}`, () => {
        const text = `${opening}${open}${JSON.stringify(value)}${close}${fence}`;
        assert.deepEqual(checkAnswer(text, call), expected);
      });
    }
  }
}

for (const [name, ending] of Object.entries(lineEndings)) {
  test(`JSON on several ${name} lines is parsed inside its fence`, () => {
    const text = [`${fence}json`, '{', '"ok": false,', '"error": "x"', '}', fence].join(ending);
    assert.deepEqual(checkAnswer(text, call), { code: 'call-error', error: 'x' });
  });

  test(`an opening fence alone is not removed with ${name} line endings`, () => {
    const answer = checkAnswer([`${fence}json`, '{"ok":false,"error":"x"}'].join(ending), call);
    assert.equal(answer.code, 'response-invalid');
    assert.deepEqual(answer.issues.map((issue) => issue.code), ['json-invalid']);
  });
}
