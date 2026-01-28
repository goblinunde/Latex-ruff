// Debug the actual execution flow
const fs = require('fs');

// Reproduce the EXACT execution from extension.ts
function createIndent(level, config) {
    console.log(`createIndent called with level=${level}, tabSize=${config.tabSize}`);
    if (config.useSpaces) {
        const result = ' '.repeat(level * config.tabSize);
        console.log(`  returning "${result}" (length: ${result.length})`);
        return result;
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
    console.log('=== formatBraces: START ===');
    const result = [...lines];

    console.log('Input lines:');
    result.forEach((line, i) => console.log(`  ${i + 1}: "${line}"`));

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
    console.log(`Found ${braceInfos.length} brace pairs`);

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

        console.log(`Brace pair ${openLine + 1}-${closeLine + 1}: isOpenLineEndsWithBrace=${isOpenLineEndsWithBrace}, isCloseLineStartsWithBrace=${isCloseLineStartsWithBrace}`);

        // Increase nest level only if both conditions are met
        if (isOpenLineEndsWithBrace && isCloseLineStartsWithBrace) {
            for (let i = openLine + 1; i < closeLine; i++) {
                lineNestLevels[i]++;
            }
        }
    }

    console.log('Line nest levels:', lineNestLevels);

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
                    const oldLine = result[i];
                    result[i] = innerIndent + trimmed;
                    console.log(`  Line ${i + 1} (nest ${nestLevel}): "${oldLine}" -> "${result[i]}"`);
                } else {
                    result[i] = '';
                }
            }

            // Place close brace at appropriate position
            const closeBraceAfter = closeLineText.substring(closePos + 1);
            result[closeLine] = '}' + closeBraceAfter;
        }
    }

    console.log('=== formatBraces: RESULT ===');
    result.forEach((line, i) => console.log(`  ${i + 1}: "${line}"`));

    return result;
}

// Test with the exact problematic content
const testContent = `\\documentclass{article}
\\usepackage{tikz}
\\usepackage{pgf}

\\begin{document}

  % Problem case 1: foreach loop
  \\foreach \\x in {-15,-14,...,15} {
  \\draw[dash pattern=on 0 off .25mm, line cap=round] (\\x,-15.25) -- (\\x,15.25);
  }\\

  % Problem case 2: Complex newcommand
  \\newcommand{\\drawInCoordinatePlane}[7]{
  % #1: fx (Function expression, e.g. \\x+2)
  % #2: x_min
  content here
  more content
  }\\

\\end{document}`;

const lines = testContent.split('\n');
const config = { useSpaces: true, tabSize: 2 };

console.log('=== TESTING ACTUAL EXECUTION ===');
const result = formatBraces(lines, config);

console.log('\n=== WRITING TO FILE ===');
fs.writeFileSync('/Users/keppy/dev/latex-align-indent/test/debug_result.tex', result.join('\n'));
console.log('Result written to debug_result.tex');