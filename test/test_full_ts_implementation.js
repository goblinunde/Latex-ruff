// Test the complete TypeScript implementation
const fs = require('fs');

// Copy ALL functions from extension.ts exactly as they are

/**
 * Calculate display width (supports full-width characters)
 */
function getDisplayWidth(str) {
    let width = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charAt(i);
        if (char.match(/[^\x00-\x7F]/)) {
            width += 2;
        } else {
            width += 1;
        }
    }
    return width;
}

/**
 * Generate indentation string
 */
function createIndent(level, config) {
    if (config.useSpaces) {
        return ' '.repeat(level * config.tabSize);
    } else {
        return '\t'.repeat(level);
    }
}

/**
 * Remove trailing whitespace
 */
function trimTrailingWhitespace(lines) {
    return lines.map(line => line.replace(/\s+$/, ''));
}

/**
 * Limit consecutive blank lines
 */
function limitConsecutiveBlankLines(lines, maxBlankLines) {
    const result = [];
    let consecutiveBlankLines = 0;

    for (const line of lines) {
        if (line.trim() === '') {
            consecutiveBlankLines++;
            if (consecutiveBlankLines <= maxBlankLines) {
                result.push('');
            }
        } else {
            consecutiveBlankLines = 0;
            result.push(line);
        }
    }

    return result;
}

/**
 * Detect brace pairs
 */
function findBracePairs(lines) {
    const braceInfos = [];
    const braceStack = [];

    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
        const line = lines[lineIndex];

        // Skip comment lines
        if (line.trim().startsWith('%')) {
            continue;
        }

        for (let pos = 0; pos < line.length; pos++) {
            const char = line[pos];

            if (char === '{') {
                // Ignore escaped braces
                if (pos > 0 && line[pos - 1] === '\\') {
                    // However, process braces for specific commands
                    const beforeBrace = line.substring(0, pos);
                    if (!beforeBrace.match(/\\(foreach|pgffor|for)\s*$/)) {
                        continue;
                    }
                }

                // Push open brace to stack
                const indent = line.match(/^(\s*)/)?.[1] || '';
                braceStack.push({ line: lineIndex, pos, indent });

            } else if (char === '}') {
                // Ignore escaped braces
                if (pos > 0 && line[pos - 1] === '\\') {
                    continue;
                }

                // Find corresponding open brace
                if (braceStack.length > 0) {
                    const openBrace = braceStack.pop();

                    // Process only multi-line braces
                    if (openBrace.line !== lineIndex) {
                        braceInfos.push({
                            openLine: openBrace.line,
                            closeLine: lineIndex,
                            openPos: openBrace.pos,
                            closePos: pos,
                            baseIndent: openBrace.indent
                        });
                    }
                }
            }
        }
    }

    return braceInfos;
}

/**
 * Format braces
 */
function formatBraces(lines, config) {
    const result = [...lines];

    // Basic spacing adjustment around braces
    for (let i = 0; i < result.length; i++) {
        let line = result[i];

        // Keep comment lines as is
        if (line.trim().startsWith('%')) {
            continue;
        }

        // Adjust spacing around braces
        line = line.replace(/\\([a-zA-Z]+)\s*\{/g, '\\$1{');
        line = line.replace(/\s+\}/g, '}');
        line = line.replace(/\{\s+([^\s])/g, '{$1');

        result[i] = line;
    }

    // Indentation processing for multi-line braces
    const braceInfos = findBracePairs(result);

    // Sort brace pairs by start line to calculate nest levels
    braceInfos.sort((a, b) => a.openLine - b.openLine);

    // Unified nest level calculation (braces + begin/end environments)
    const lineNestLevels = new Array(result.length).fill(0);

    for (const braceInfo of braceInfos) {
        const { openLine, closeLine, openPos, closePos } = braceInfo;

        // Check open brace line - ends with brace (considering backslash)
        const openLineText = result[openLine];
        const afterBrace = openLineText.substring(openPos + 1).trim();
        const isOpenLineEndsWithBrace = afterBrace === '' || afterBrace === '\\';

        // Check close brace line - starts with brace
        const closeLineText = result[closeLine];
        const beforeBrace = closeLineText.substring(0, closePos).trim();
        const isCloseLineStartsWithBrace = beforeBrace === '';

        // Only increase nest level if both conditions are met
        if (isOpenLineEndsWithBrace && isCloseLineStartsWithBrace) {
            for (let i = openLine + 1; i < closeLine; i++) {
                lineNestLevels[i]++;
            }
        }
    }

    // Apply indentation based on nest levels
    for (const braceInfo of braceInfos.reverse()) {
        const { openLine, closeLine, openPos, closePos, baseIndent } = braceInfo;

        // Check open brace line - ends with brace (considering backslash)
        const openLineText = result[openLine];
        const afterBrace = openLineText.substring(openPos + 1).trim();
        const isOpenLineEndsWithBrace = afterBrace === '' || afterBrace === '\\';

        // Check close brace line - starts with brace
        const closeLineText = result[closeLine];
        const beforeBrace = closeLineText.substring(0, closePos).trim();
        const isCloseLineStartsWithBrace = beforeBrace === '';

        // Execute indentation only if both conditions are met
        if (isOpenLineEndsWithBrace && isCloseLineStartsWithBrace) {
            console.log(`formatBraces: Processing pair ${openLine + 1}-${closeLine + 1}`);

            // Indent lines inside braces
            for (let i = openLine + 1; i < closeLine; i++) {
                const line = result[i];
                const trimmed = line.trim();

                if (trimmed !== '') {
                    const nestLevel = lineNestLevels[i];
                    const innerIndent = createIndent(nestLevel, config);
                    result[i] = innerIndent + trimmed;
                    console.log(`  formatBraces: Line ${i + 1} (nest ${nestLevel}) -> "${result[i]}"`);
                } else {
                    result[i] = '';
                }
            }

            // Place close brace at appropriate position
            const closeBraceAfter = closeLineText.substring(closePos + 1);
            result[closeLine] = '}' + closeBraceAfter;
        }
    }

    return result;
}

/**
 * Align lines in tabular environments
 */
function alignTabular(lines, config) {
    // Simplified version - just apply indentation if needed
    const result = [];
    for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed !== '' && config.indentInsideEnvironments) {
            result.push(createIndent(1, config) + trimmed);
        } else {
            result.push(line);
        }
    }
    return result;
}

/**
 * Detect LaTeX environments
 */
function findEnvironments(document) {
    const text = document.getText();
    const lines = text.split('\n');
    const environments = [];
    const mismatches = [];

    const generalEnvPattern = /^(\s*)\\begin\{([^}]+)\}/;
    const endPattern = /^(\s*)\\end\{([^}]+)\}/;

    const envStack = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        // Skip comment lines
        if (line.trim().startsWith('%')) {
            continue;
        }

        // Detect \begin{environment}
        let match = line.match(generalEnvPattern);
        if (match) {
            const indent = match[1];
            const envType = match[2];
            envStack.push({ type: envType, start: i, indent, beginLine: i });
            continue;
        }

        // Detect \end{environment}
        match = line.match(endPattern);
        if (match) {
            const endEnvType = match[2];

            if (envStack.length > 0) {
                const lastEnv = envStack[envStack.length - 1];

                if (lastEnv.type === endEnvType) {
                    // Correctly matched environment
                    const env = envStack.pop();
                    const content = [];

                    for (let j = env.start + 1; j < i; j++) {
                        content.push(lines[j]);
                    }

                    environments.push({
                        start: env.start + 1,
                        end: i - 1,
                        content,
                        type: env.type,
                        indent: env.indent,
                        beginLine: env.beginLine,
                        endLine: i
                    });
                }
            }
        }
    }

    return { environments, mismatches };
}

/**
 * Automatic line break before \begin{} and \end{}
 */
function breakBeforeEnvironments(lines, config) {
    if (!config.breakBeforeEnvironments) {
        return lines;
    }

    // Simplified implementation - just return as is for testing
    return lines;
}

/**
 * Indentation processing for \begin{}\end{} environments
 */
function formatEnvironmentIndentation(lines, config) {
    const result = [...lines];

    const tempDocument = {
        getText: () => result.join('\n')
    };

    const { environments } = findEnvironments(tempDocument);

    // Process from the end to avoid line number shifts
    for (const env of environments.reverse()) {
        if (env.beginLine === undefined || env.endLine === undefined) continue;

        const beginLine = result[env.beginLine];
        const endLine = result[env.endLine];

        // Check if line ends with \begin{} and starts with \end{}
        const beginMatch = beginLine.match(/^(\s*)\\begin\{[^}]+\}(.*)$/);
        const endMatch = endLine.match(/^(\s*)\\end\{[^}]+\}(.*)$/);

        if (!beginMatch || !endMatch) continue;

        const afterBegin = beginMatch[2].trim();
        const beforeEnd = endMatch[1];

        // Process only if \begin{} ends the line and \end{} is on its own line
        if (afterBegin === '' && beforeEnd.trim() === '') {
            const baseIndent = beginMatch[1];

            console.log(`formatEnvironmentIndentation: Processing env ${env.beginLine + 1}-${env.endLine + 1}`);

            // Indent lines inside environment
            for (let i = env.beginLine + 1; i < env.endLine; i++) {
                const line = result[i];
                const trimmed = line.trim();

                if (trimmed !== '' && !trimmed.startsWith('%')) {
                    const innerIndent = createIndent(1, config);
                    result[i] = baseIndent + innerIndent + trimmed;
                    console.log(`  formatEnvironmentIndentation: Line ${i + 1} -> "${result[i]}"`);
                } else if (trimmed === '') {
                    result[i] = '';
                } else {
                    // Adjust indentation only for comment lines
                    result[i] = baseIndent + createIndent(1, config) + trimmed;
                }
            }

            // Place \end{} at appropriate position
            result[env.endLine] = baseIndent + endLine.trim();
        }
    }

    return result;
}

/**
 * Basic LaTeX indentation
 */
function applyBasicIndentation(lines, config) {
    const result = [];
    let indentLevel = 0;

    const beginPattern = /^(\s*)\\begin\{([^}]+)\}/;
    const endPattern = /^(\s*)\\end\{([^}]+)\}/;

    console.log('applyBasicIndentation: Starting...');

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        // Process blank lines
        if (!trimmed) {
            if (config.preserveBlankLines) {
                result.push('');
            }
            continue;
        }

        // Apply indentation only to comment lines
        if (trimmed.startsWith('%')) {
            if (indentLevel > 0) {
                const newLine = createIndent(indentLevel, config) + trimmed;
                console.log(`  applyBasicIndentation: Comment line ${i + 1} -> "${newLine}"`);
                result.push(newLine);
            } else {
                result.push(line);
            }
            continue;
        }

        let currentIndent = indentLevel;

        // If \end{}, decrease indent
        if (endPattern.test(trimmed)) {
            currentIndent = Math.max(0, indentLevel - 1);
            indentLevel = currentIndent;
        }

        // Apply indentation
        const indentedLine = createIndent(currentIndent, config) + trimmed;
        console.log(`  applyBasicIndentation: Line ${i + 1} -> "${indentedLine}"`);
        result.push(indentedLine);

        // If \begin{}, increase indent for next line
        if (beginPattern.test(trimmed)) {
            indentLevel = currentIndent + 1;
        }
    }

    return result;
}

/**
 * Line wrapping for long lines
 */
function wrapLongLines(lines, maxLength) {
    if (maxLength <= 0) return lines;
    // Simplified - just return as is
    return lines;
}

/**
 * Synchronous formatting (Complete version)
 */
async function formatLaTeXDocumentSync(document) {
    const config = {
        useSpaces: true,
        tabSize: 4,
        alignEnvironments: true,
        indentEnvironments: true,
        indentInsideEnvironments: true,
        maxLineLength: 0,
        preserveBlankLines: true,
        maxConsecutiveBlankLines: 1,
        trimTrailingWhitespace: true,
        formatBraces: true,
        breakBeforeEnvironments: false
    };

    try {
        const text = document.getText();
        let lines = text.split('\n');

        console.log('=== FULL TYPESCRIPT IMPLEMENTATION TEST ===');
        console.log('Original lines:');
        lines.forEach((line, i) => console.log(`  ${i + 1}: "${line}"`));

        // 1. Remove trailing whitespace
        console.log('\n=== STEP 1: trimTrailingWhitespace ===');
        if (config.trimTrailingWhitespace) {
            lines = trimTrailingWhitespace(lines);
        }

        // 2. Limit consecutive blank lines
        console.log('\n=== STEP 2: limitConsecutiveBlankLines ===');
        if (config.maxConsecutiveBlankLines >= 0) {
            lines = limitConsecutiveBlankLines(lines, config.maxConsecutiveBlankLines);
        }

        // 3. Automatic line break for environments
        console.log('\n=== STEP 3: breakBeforeEnvironments ===');
        if (config.breakBeforeEnvironments) {
            lines = breakBeforeEnvironments(lines, config);
        }

        // 4. Format braces
        console.log('\n=== STEP 4: formatBraces ===');
        if (config.formatBraces) {
            lines = formatBraces(lines, config);
        }

        console.log('After formatBraces:');
        lines.forEach((line, i) => console.log(`  ${i + 1}: "${line}"`));

        // 5. Align tabular environments
        console.log('\n=== STEP 5: alignEnvironments ===');
        if (config.alignEnvironments) {
            const tempDocument = {
                getText: () => lines.join('\n')
            };

            const { environments } = findEnvironments(tempDocument);
            const tableEnvTypes = ['align', 'align*', 'tabular', 'tabular*', 'array', 'array*',
                'alignat', 'alignat*', 'gather', 'gather*', 'multline', 'multline*',
                'nodisplayskipflalign', 'nodisplayskipflalign*', 'eqnarray', 'eqnarray*'];

            for (const env of environments.reverse()) {
                if (tableEnvTypes.includes(env.type)) {
                    const alignedContent = alignTabular(env.content, config);
                    lines.splice(env.start, env.end - env.start + 1, ...alignedContent);
                }
            }
        }

        // 6. Indent environments
        console.log('\n=== STEP 6: formatEnvironmentIndentation ===');
        if (config.indentEnvironments) {
            lines = formatEnvironmentIndentation(lines, config);
        }

        console.log('After formatEnvironmentIndentation:');
        lines.forEach((line, i) => console.log(`  ${i + 1}: "${line}"`));

        // 7. Basic indentation (skipped if formatBraces is enabled)
        console.log('\n=== STEP 7: applyBasicIndentation ===');
        console.log('config.indentEnvironments:', config.indentEnvironments);
        console.log('config.formatBraces:', config.formatBraces);
        console.log('Should run applyBasicIndentation:', config.indentEnvironments && !config.formatBraces);

        if (config.indentEnvironments && !config.formatBraces) {
            lines = applyBasicIndentation(lines, config);
        } else {
            console.log('Skipping applyBasicIndentation');
        }

        // 8. Wrap long lines
        console.log('\n=== STEP 8: wrapLongLines ===');
        if (config.maxLineLength > 0) {
            lines = wrapLongLines(lines, config.maxLineLength);
        }

        const newContent = lines.join('\n');

        console.log('\n=== FINAL RESULT ===');
        lines.forEach((line, i) => console.log(`${i + 1}: "${line}"`));

        return [{
            range: { start: 0, end: text.length },
            newText: newContent
        }];

    } catch (error) {
        console.error('LaTeX format error:', error);
        return [];
    }
}

// Test with actual problem case
const testContent = `\\documentclass{article}
\\usepackage{tikz}

\\begin{document}

\\foreach \\x in {-15,-14,...,15} {
\\draw[dash pattern=on 0 off .25mm, line cap=round] (\\x,-15.25) -- (\\x,15.25);
}\\

\\newcommand{\\drawInCoordinatePlane}[7]{
% #1: fx (Function expression, e.g. \\x+2)
% #2: x_min
% #3: x_max
content here
more content
}\\

\\end{document}`;

const mockDocument = {
    getText: () => testContent
};

formatLaTeXDocumentSync(mockDocument);