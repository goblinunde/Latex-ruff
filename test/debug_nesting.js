// Debug nesting level calculation
const fs = require('fs');

// Reproduce the exact nesting logic from extension.ts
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

function debugNestingLevels() {
    const testLines = [
        '\\documentclass{article}',
        '\\begin{document}',
        '',
        '\\foreach \\x in {-15,-14,...,15} {',
        '\\draw[dash pattern=on 0 off .25mm, line cap=round] (\\x,-15.25) -- (\\x,15.25);',
        '}\\',
        '',
        '\\newcommand{\\drawInCoordinatePlane}[7]{',
        '% Comment line',
        '\\begin{scope}',
        '\\clip (#2,#4) rectangle (#3,#5);',
        '\\end{scope}',
        '}\\',
        '',
        '\\end{document}'
    ];

    console.log('=== DEBUG NESTING LEVELS ===');
    console.log('Input lines:');
    testLines.forEach((line, i) => console.log(`  ${i + 1}: "${line}"`));

    const braceInfos = findBracePairs(testLines);
    console.log('\\nFound brace pairs:');
    braceInfos.forEach((info, i) => {
        console.log(`  ${i + 1}: lines ${info.openLine + 1}-${info.closeLine + 1} (pos ${info.openPos}-${info.closePos})`);
    });

    // Sort brace pairs by start line to calculate nest levels
    braceInfos.sort((a, b) => a.openLine - b.openLine);

    // Calculate nest level for each line
    const lineNestLevels = new Array(testLines.length).fill(0);

    console.log('\\nCalculating nest levels...');
    for (const braceInfo of braceInfos) {
        const { openLine, closeLine, openPos, closePos } = braceInfo;

        // Check open brace line - ends with brace (considering backslash)
        const openLineText = testLines[openLine];
        const afterBrace = openLineText.substring(openPos + 1).trim();
        const isOpenLineEndsWithBrace = afterBrace === '' || afterBrace === '\\';

        // Check close brace line - starts with brace
        const closeLineText = testLines[closeLine];
        const beforeBrace = closeLineText.substring(0, closePos).trim();
        const isCloseLineStartsWithBrace = beforeBrace === '';

        console.log(`  Brace pair ${openLine + 1}-${closeLine + 1}:`);
        console.log(`    openLineText: "${openLineText}"`);
        console.log(`    afterBrace: "${afterBrace}"`);
        console.log(`    isOpenLineEndsWithBrace: ${isOpenLineEndsWithBrace}`);
        console.log(`    closeLineText: "${closeLineText}"`);
        console.log(`    beforeBrace: "${beforeBrace}"`);
        console.log(`    isCloseLineStartsWithBrace: ${isCloseLineStartsWithBrace}`);

        // Increase nest level only if both conditions are met
        if (isOpenLineEndsWithBrace && isCloseLineStartsWithBrace) {
            console.log(`    ✓ Adding nesting for lines ${openLine + 2}-${closeLine}`);
            for (let i = openLine + 1; i < closeLine; i++) {
                lineNestLevels[i]++;
                console.log(`      Line ${i + 1}: nest level ${lineNestLevels[i]}`);
            }
        } else {
            console.log(`    ✗ Skipping nesting (conditions not met)`);
        }
    }

    console.log('\\nFinal nest levels:');
    lineNestLevels.forEach((level, i) => {
        console.log(`  Line ${i + 1}: nest level ${level}`);
    });

    // Apply indentation with nest levels
    const config = { useSpaces: true, tabSize: 4 };
    console.log('\\nApplying indentation:');

    for (const braceInfo of braceInfos.reverse()) {
        const { openLine, closeLine, openPos, closePos } = braceInfo;

        // Check open brace line - ends with brace (considering backslash)
        const openLineText = testLines[openLine];
        const afterBrace = openLineText.substring(openPos + 1).trim();
        const isOpenLineEndsWithBrace = afterBrace === '' || afterBrace === '\\';

        // Check close brace line - starts with brace
        const closeLineText = testLines[closeLine];
        const beforeBrace = closeLineText.substring(0, closePos).trim();
        const isCloseLineStartsWithBrace = beforeBrace === '';

        // Execute indentation only if both conditions are met
        if (isOpenLineEndsWithBrace && isCloseLineStartsWithBrace) {
            console.log(`\\nProcessing brace pair ${openLine + 1}-${closeLine + 1}:`);

            // Indent lines inside braces
            for (let i = openLine + 1; i < closeLine; i++) {
                const line = testLines[i];
                const trimmed = line.trim();

                if (trimmed !== '') {
                    const nestLevel = lineNestLevels[i];
                    const innerIndent = createIndent(nestLevel, config);
                    const newLine = innerIndent + trimmed;
                    console.log(`  Line ${i + 1} (nest ${nestLevel}): "${line}" -> "${newLine}"`);
                    testLines[i] = newLine;
                }
            }

            // Place close brace at appropriate position
            const closeBraceAfter = closeLineText.substring(closePos + 1);
            testLines[closeLine] = '}' + closeBraceAfter;
        }
    }

    console.log('\\n=== FINAL RESULT ===');
    testLines.forEach((line, i) => console.log(`  ${i + 1}: "${line}"`));
}

debugNestingLevels();