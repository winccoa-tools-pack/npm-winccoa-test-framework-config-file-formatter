'use strict';

const MAX_LISTED = 12;

function list(values) {
    const shown = values.slice(0, MAX_LISTED).join(', ');
    return values.length > MAX_LISTED
        ? `${shown}, ... (${values.length - MAX_LISTED} more)`
        : shown;
}

/**
 * Readable message for an ajv error. Names the offending property or value; the allowed
 * alternatives are listed when ajv ran in verbose mode (parentSchema, data).
 *
 * @param {{instancePath?: string, keyword?: string, message?: string, params?: any, data?: any, parentSchema?: any}} error
 * @returns {string}
 */
function describeError(error) {
    const where = error.instancePath || '/';

    if (
        error.keyword === 'additionalProperties' &&
        error.params?.additionalProperty !== undefined
    ) {
        const allowed = Object.keys(error.parentSchema?.properties ?? {});
        const suffix = allowed.length > 0 ? `; allowed properties: ${list(allowed)}` : '';
        return `${where} has the unknown property "${error.params.additionalProperty}"${suffix}`;
    }

    if (error.keyword === 'enum' && Array.isArray(error.params?.allowedValues)) {
        const value =
            error.data === undefined ? 'a value' : `the value ${JSON.stringify(error.data)}`;
        return `${where} has ${value} that is not allowed; allowed values: ${list(error.params.allowedValues.map(String))}`;
    }

    return `${where} ${error.message || 'invalid'}`;
}

module.exports = { describeError };
