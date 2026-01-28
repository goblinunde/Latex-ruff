# TypeScript 扩展详解

本文档详细分析 `src/extension.ts` 中的 TypeScript 格式化引擎。

---

## 文件概览

**路径**: `src/extension.ts`  
**代码量**: ~1800 行  
**功能**: VS Code LaTeX 格式化扩展

---

## 主要组件

### 1. 配置系统

```typescript
interface FormatConfig {
    useSpaces: boolean;              // 使用空格而非制表符
    tabSize: number;                 // 缩进大小
    alignEnvironments: boolean;      // 对齐表格环境
    indentEnvironments: boolean;     // 缩进环境
    indentInsideEnvironments: boolean; // 环境内部缩进
    maxLineLength: number;           // 最大行长度
    preserveBlankLines: boolean;     // 保留空行
    maxConsecutiveBlankLines: number; // 最大连续空行
    trimTrailingWhitespace: boolean; // 移除行尾空白
    formatBraces: boolean;           // 格式化括号
    breakBeforeEnvironments: boolean; // 环境前换行
    skipTikz: boolean;               // 跳过 TikZ 环境
}
```

### 2. 环境信息

```typescript
interface EnvironmentInfo {
    start: number;      // 起始行
    end: number;        // 结束行
    content: string[];  // 内容行
    type: string;       // 环境类型
    indent: string;     // 基础缩进
    beginLine?: number; // \begin 行号
    endLine?: number;   // \end 行号
}
```

---

## 核心函数

### getDisplayWidth - 显示宽度计算

```typescript
/**
 * 计算显示宽度（支持全角字符）
 * 💡 全角字符占 2 个单位宽度
 */
function getDisplayWidth(str: string): number {
    let width = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charAt(i);
        if (char.match(/[^\x00-\x7F]/)) {
            width += 2;  // 非 ASCII 字符
        } else {
            width += 1;  // ASCII 字符
        }
    }
    return width;
}
```

### trimTrailingWhitespace - 移除行尾空白

```typescript
function trimTrailingWhitespace(lines: string[], skipLines?: Set<number>): string[] {
    return lines.map((line, index) => {
        if (skipLines?.has(index)) {
            return line;  // 跳过指定行
        }
        return line.replace(/\s+$/, '');
    });
}
```

### findBracePairs - 检测括号对

```typescript
/**
 * 检测多行括号对
 * 💡 用于处理 \foreach 等循环命令
 */
function findBracePairs(lines: string[], skipLines?: Set<number>): BraceInfo[] {
    const braceInfos: BraceInfo[] = [];
    const braceStack: Array<{ line: number, pos: number, indent: string }> = [];

    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
        // ... 扫描每一行的 { 和 }
        // 只记录跨行的括号对
        if (openBrace.line !== lineIndex) {
            braceInfos.push({
                openLine: openBrace.line,
                closeLine: lineIndex,
                // ...
            });
        }
    }

    return braceInfos;
}
```

### alignTabular - 表格对齐

```typescript
/**
 * 对齐表格环境中的列
 * 💡 根据 & 分隔符对齐
 */
function alignTabular(lines: string[], config: FormatConfig, baseIndent = ''): string[] {
    const maxLengths: number[] = [];
    const rows: string[][] = [];

    // 1. 分析每行，计算各列最大宽度
    for (const line of lines) {
        const cells = trimmedLine.split('&').map(cell => cell.trim());
        const lengths = cells.map(cell => getDisplayWidth(cell));
        
        for (let i = 0; i < lengths.length; i++) {
            maxLengths[i] = Math.max(maxLengths[i], lengths[i]);
        }
    }

    // 2. 生成对齐后的行
    const alignedCells = cells.map((cell, j) => {
        const padding = maxLengths[j] - getDisplayWidth(cell);
        return cell + ' '.repeat(padding);
    });
    
    return innerIndent + alignedCells.join(' & ');
}
```

### findEnvironments - 环境检测

```typescript
/**
 * 检测 LaTeX 环境并检查匹配
 * 返回环境列表和不匹配错误
 */
function findEnvironments(document): { 
    environments: EnvironmentInfo[], 
    mismatches: EnvironmentMismatch[] 
} {
    const envStack: Array<{ type: string, start: number }> = [];
    
    for (let i = 0; i < lines.length; i++) {
        // 检测 \begin{environment}
        const beginMatch = line.match(/\\begin\{([^}]+)\}/);
        if (beginMatch) {
            envStack.push({ type: beginMatch[1], start: i });
        }
        
        // 检测 \end{environment}
        const endMatch = line.match(/\\end\{([^}]+)\}/);
        if (endMatch) {
            const expected = envStack.pop();
            if (expected?.type !== endMatch[1]) {
                mismatches.push({
                    message: `Expected \\end{${expected?.type}} but found \\end{${endMatch[1]}}`
                });
            }
        }
    }
    
    return { environments, mismatches };
}
```

---

## 格式化流程

### formatLaTeXDocumentSync

```typescript
async function formatLaTeXDocumentSync(
    document: vscode.TextDocument, 
    options?: Partial<vscode.FormattingOptions>
): Promise<vscode.TextEdit[]> {
    const config = getFormatConfig(options);
    let lines = document.getText().split('\n');

    // 1. 移除行尾空白
    if (config.trimTrailingWhitespace) {
        lines = trimTrailingWhitespace(lines, skipLines);
    }

    // 2. 限制连续空行
    if (config.maxConsecutiveBlankLines >= 0) {
        lines = limitConsecutiveBlankLines(lines, config.maxConsecutiveBlankLines);
    }

    // 3. 环境前自动换行
    if (config.breakBeforeEnvironments) {
        lines = breakBeforeEnvironments(lines, config);
    }

    // 4. 格式化括号
    if (config.formatBraces) {
        lines = formatBraces(lines, config);
        lines = fixOrphanClosingBraces(lines);
        lines = indentDelimiterBlocks(lines, config);
    }

    // 5. 对齐表格环境
    if (config.alignEnvironments) {
        const { environments } = findEnvironments(tempDocument);
        for (const env of environments) {
            if (tableEnvTypes.includes(env.type)) {
                const aligned = alignTabular(env.content, config, env.indent);
                lines.splice(env.start, env.end - env.start + 1, ...aligned);
            }
        }
    }

    // 6. 统一结构缩进
    lines = applyUnifiedStructureIndentation(lines, config);

    return [vscode.TextEdit.replace(fullRange, lines.join('\n'))];
}
```

---

## VS Code 集成

### FormattingProvider

```typescript
class LaTeXFormattingProvider implements 
    vscode.DocumentFormattingEditProvider, 
    vscode.DocumentRangeFormattingEditProvider 
{
    async provideDocumentFormattingEdits(
        document: vscode.TextDocument,
        options: vscode.FormattingOptions,
        token: vscode.CancellationToken
    ): Promise<vscode.TextEdit[]> {
        const edits = await formatLaTeXDocumentSync(document, options);
        return edits;
    }
}
```

### DiagnosticProvider

```typescript
class LaTeXDiagnosticProvider {
    private diagnostics: vscode.DiagnosticCollection;

    public updateDiagnostics(document: vscode.TextDocument): void {
        const { mismatches } = findEnvironments(document);
        
        for (const mismatch of mismatches) {
            diagnostics.push(new vscode.Diagnostic(
                range,
                mismatch.message,
                vscode.DiagnosticSeverity.Warning
            ));
        }
        
        this.diagnostics.set(document.uri, diagnostics);
    }
}
```

### 扩展激活

```typescript
export function activate(context: vscode.ExtensionContext): void {
    // 创建诊断提供者
    const diagnosticProvider = new LaTeXDiagnosticProvider();

    // 注册格式化命令
    const formatCommand = vscode.commands.registerCommand(
        'latex-align-indent.formatDocument',
        formatLaTeXDocument
    );

    // 注册格式化提供者
    for (const selector of latexSelectors) {
        const provider = vscode.languages.registerDocumentFormattingEditProvider(
            selector,
            new LaTeXFormattingProvider()
        );
        context.subscriptions.push(provider);
    }

    // 设置保存时自动格式化
    setupAutoFormat(context);
}
```

---

## 支持的环境类型

### 表格环境（对齐目标）

```typescript
const tableEnvTypes = [
    'align', 'align*',
    'tabular', 'tabular*',
    'array', 'array*',
    'alignat', 'alignat*',
    'gather', 'gather*',
    'multline', 'multline*',
    'eqnarray', 'eqnarray*',
    'nodisplayskipflalign', 'nodisplayskipflalign*'
];
```

### 非缩进环境

```typescript
const nonIndentEnvironments = new Set([
    'document', 
    'abstract', 
    'article', 
    'book', 
    'report'
]);
```

---

## 调试

### 输出日志

```typescript
let outputChannel: vscode.OutputChannel;

function log(message: string): void {
    if (outputChannel) {
        outputChannel.appendLine(message);
    }
}

// 激活时创建
outputChannel = vscode.window.createOutputChannel('LaTeX Align Indent');
```

查看日志：VS Code → 输出面板 → 选择 "LaTeX Align Indent"
