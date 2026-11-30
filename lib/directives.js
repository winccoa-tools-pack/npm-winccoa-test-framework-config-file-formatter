'use strict';

const DIRECTIVE = /^\s*#\s*@ignoreCtrlTfLinter(?!\w)(.*)$/;

/**
 * Finds `# @ignoreCtrlTfLinter <reason>` comments and the code line each one applies to:
 * the next line that is neither empty nor a comment.
 *
 * @param {string} text raw config text including comments
 * @returns {{line: number, reason: string, target: number|null}[]}
 */
function parseDirectives(text) {
    const lines = text.split(/\r\n|\n|\r/);
    const directives = [];

    for (let i = 0; i < lines.length; i++) {
        const match = DIRECTIVE.exec(lines[i]);
        if (!match) continue;

        let target = null;
        for (let j = i + 1; j < lines.length; j++) {
            const trimmed = lines[j].trim();
            if (trimmed === '' || trimmed.startsWith('#')) continue;
            target = j + 1;
            break;
        }
        directives.push({ line: i + 1, reason: match[1].trim(), target });
    }
    return directives;
}

/**
 * Drops the findings on a line that is covered by a directive with a reason.
 * Directives without reason or target and directives that suppress nothing are reported
 * as problems, so an exception can neither be written carelessly nor stay behind unused.
 *
 * @param {{line: number}[]} findings
 * @param {{line: number, reason: string, target: number|null}[]} directives
 * @returns {{kept: object[], problems: {line: number, message: string, signature: string}[]}}
 */
function applyDirectives(findings, directives) {
    const problems = [];
    const active = [];

    for (const directive of directives) {
        if (!directive.reason) {
            problems.push({
                line: directive.line,
                message:
                    '@ignoreCtrlTfLinter needs a reason, for example: # @ignoreCtrlTfLinter <why the exception is needed>',
                signature: 'missing-reason',
            });
        } else if (directive.target === null) {
            problems.push({
                line: directive.line,
                message: '@ignoreCtrlTfLinter is not followed by a line to apply to',
                signature: `no-target|${directive.reason}`,
            });
        } else {
            active.push(directive);
        }
    }

    const targets = new Set(active.map((directive) => directive.target));
    const kept = findings.filter((finding) => !targets.has(finding.line));
    const suppressed = new Set(
        findings.filter((finding) => targets.has(finding.line)).map((finding) => finding.line),
    );

    for (const directive of active) {
        if (!suppressed.has(directive.target)) {
            problems.push({
                line: directive.line,
                message:
                    '@ignoreCtrlTfLinter does not suppress a finding in the next line; remove it',
                signature: `unused|${directive.reason}`,
            });
        }
    }
    return { kept, problems };
}

module.exports = { parseDirectives, applyDirectives };
