// Debug the actual formatting process using TypeScript logic
const fs = require('fs');

// Copy exact TypeScript formatting logic
function createIndent(level, config) {
    if (config.useSpaces) {
        return ' '.repeat(level * config.tabSize);
    } else {
        return '\t'.repeat(level);
    }
}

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
                    // However, process braces for commands like \foreach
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

    console.log('Found brace pairs:', braceInfos.length);
    braceInfos.forEach((info, i) => {
        console.log(`  Pair ${i + 1}: lines ${info.openLine + 1}-${info.closeLine + 1}`);
    });

    // Sort brace pairs by start line to calculate nest levels
    braceInfos.sort((a, b) => a.openLine - b.openLine);

    // Calculate nest level for each line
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

        console.log(`Pair ${openLine + 1}-${closeLine + 1}:`);
        console.log(`  After open brace: "${afterBrace}"`);
        console.log(`  Before close brace: "${beforeBrace}"`);
        console.log(`  Should process: ${isOpenLineEndsWithBrace && isCloseLineStartsWithBrace}`);

        // Increase nest level only if both conditions are met
        if (isOpenLineEndsWithBrace && isCloseLineStartsWithBrace) {
            for (let i = openLine + 1; i < closeLine; i++) {
                lineNestLevels[i]++;
            }
        }
    }

    console.log('Line nest levels (first 20):', lineNestLevels.slice(0, 20));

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
            console.log(`Processing brace pair ${openLine + 1}-${closeLine + 1}`);

            // Indent lines inside braces
            for (let i = openLine + 1; i < closeLine; i++) {
                const line = result[i];
                const trimmed = line.trim();

                if (trimmed !== '') {
                    const nestLevel = lineNestLevels[i];
                    const innerIndent = createIndent(nestLevel, config);
                    const newLine = baseIndent + innerIndent + trimmed;
                    console.log(`  Line ${i + 1} (nest ${nestLevel}): "${line}" -> "${newLine}"`);
                    result[i] = newLine;
                } else {
                    result[i] = '';
                }
            }

            // Place close brace at appropriate position
            const closeBraceAfter = closeLineText.substring(closePos + 1);
            const newCloseLine = baseIndent + '}' + closeBraceAfter;
            console.log(`  Close line: "${closeLineText}" -> "${newCloseLine}"`);
            result[closeLine] = newCloseLine;
        }
    }

    return result;
}

// Test configuration matching VS Code defaults
const config = {
    useSpaces: true,
    tabSize: 4,
    formatBraces: true
};

console.log('=== TESTING TYPESCRIPT FORMATTING LOGIC ===');

// Test on the unindented file
const content = fs.readFileSync('/Users/keppy/dev/latex-align-indent/unindented_test.tex', 'utf8');
const lines = content.split('\n');

console.log('Original file has', lines.length, 'lines');
console.log('First 10 lines:');
lines.slice(0, 10).forEach((line, i) => {
    console.log(`  ${i + 1}: "${line}"`);
});

const formatted = formatBraces(lines, config);

console.log('\nFirst 15 lines after formatting:');
formatted.slice(0, 15).forEach((line, i) => {
    console.log(`  ${i + 1}: "${line}"`);
});

// Write result
fs.writeFileSync('/Users/keppy/dev/latex-align-indent/ts_logic_test_result.tex', formatted.join('\n'));
console.log('\nResult written to ts_logic_test_result.tex');