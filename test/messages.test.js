'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Ajv = require('ajv/dist/2020');

const { describeError } = require('../lib/messages');

function errorsOf(schema, data) {
    const ajv = new Ajv({ allErrors: true, strict: false, verbose: true });
    const validateFn = ajv.compile(schema);
    validateFn(data);
    return validateFn.errors || [];
}

const SCHEMA = {
    type: 'object',
    properties: {
        USER_DATA: {
            type: 'object',
            properties: {
                jenkins: {
                    type: 'object',
                    properties: {
                        platforms: { type: 'array', items: { enum: ['Debian', 'Windows'] } },
                    },
                },
            },
            additionalProperties: false,
        },
    },
};

test('names the unknown property and lists the allowed ones', () => {
    const [error] = errorsOf(SCHEMA, { USER_DATA: { jenkins: {}, database: ['SQLite'] } });
    assert.equal(
        describeError(error),
        '/USER_DATA has the unknown property "database"; allowed properties: jenkins',
    );
});

test('names the rejected enum value and lists the allowed values', () => {
    const [error] = errorsOf(SCHEMA, { USER_DATA: { jenkins: { platforms: ['Debian', 'RHEL'] } } });
    assert.equal(
        describeError(error),
        '/USER_DATA/jenkins/platforms/1 has the value "RHEL" that is not allowed; allowed values: Debian, Windows',
    );
});

test('shortens long lists of allowed values', () => {
    const values = Array.from({ length: 15 }, (_, i) => `v${i}`);
    const [error] = errorsOf({ enum: values }, 'x');
    assert.match(describeError(error), /allowed values: v0, .*, v11, \.\.\. \(3 more\)$/);
});

test('works without verbose ajv fields', () => {
    const ajv = new Ajv({ allErrors: true, strict: false });
    const validateFn = ajv.compile(SCHEMA);
    validateFn({ USER_DATA: { database: [] } });
    assert.equal(
        describeError(validateFn.errors[0]),
        '/USER_DATA has the unknown property "database"',
    );
});

test('keeps the ajv message for other keywords', () => {
    const [error] = errorsOf({ type: 'object', required: ['NAME'] }, {});
    assert.equal(describeError(error), "/ must have required property 'NAME'");
});
