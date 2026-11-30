'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { applyDirectives, parseDirectives } = require('../lib/directives');

test('a directive applies to the next line that is neither empty nor a comment', () => {
    const text = [
        '{',
        '  # @ignoreCtrlTfLinter legacy suite, migration planned',
        '  # why: see the ticket',
        '',
        '  "TEST_PROJECTS": "p"',
        '}',
    ].join('\n');
    assert.deepEqual(parseDirectives(text), [
        { line: 2, reason: 'legacy suite, migration planned', target: 5 },
    ]);
});

test('handles CRLF and does not mistake longer names for the directive', () => {
    const text = '# @ignoreCtrlTfLinterX no\r\n  # @ignoreCtrlTfLinter ok\r\n"a": 1';
    assert.deepEqual(parseDirectives(text), [{ line: 2, reason: 'ok', target: 3 }]);
});

test('a directive without a following line has no target', () => {
    assert.deepEqual(parseDirectives('{\n}\n# @ignoreCtrlTfLinter reason'), [
        { line: 3, reason: 'reason', target: null },
    ]);
});

test('suppresses the findings of the target line only', () => {
    const findings = [{ line: 5 }, { line: 5 }, { line: 8 }];
    const { kept, problems } = applyDirectives(findings, [{ line: 4, reason: 'why', target: 5 }]);
    assert.deepEqual(kept, [{ line: 8 }]);
    assert.deepEqual(problems, []);
});

test('reports a directive without reason and keeps the finding', () => {
    const { kept, problems } = applyDirectives([{ line: 5 }], [{ line: 4, reason: '', target: 5 }]);
    assert.equal(kept.length, 1);
    assert.equal(problems.length, 1);
    assert.match(problems[0].message, /needs a reason/);
    assert.equal(problems[0].line, 4);
});

test('reports a directive without target and an unused directive', () => {
    const { problems } = applyDirectives(
        [],
        [
            { line: 1, reason: 'why', target: null },
            { line: 2, reason: 'why', target: 3 },
        ],
    );
    assert.deepEqual(
        problems.map((p) => [p.line, p.message]),
        [
            [1, '@ignoreCtrlTfLinter is not followed by a line to apply to'],
            [2, '@ignoreCtrlTfLinter does not suppress a finding in the next line; remove it'],
        ],
    );
});
