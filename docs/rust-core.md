# Rust 核心模块详解

本文档详细分析 `latex-ruff-core` 中各个 Rust 模块的实现。

---

## lib.rs - WASM 入口点

**路径**: `latex-ruff-core/src/lib.rs`

### 功能概述

这是 Rust 核心库的入口文件，定义了暴露给 JavaScript 的 WASM 接口。

### 关键代码

```rust
use wasm_bindgen::prelude::*;

/// WASM 入口点：执行 Linting
#[wasm_bindgen]
pub fn lint(source: &str, config_json: &str) -> String {
    let config: LintConfig = serde_json::from_str(config_json)
        .unwrap_or_default();
    
    let parser = LatexParser::new();
    let doc = parser.parse(source);
    
    let lint_instance = Linter::new(config);
    let result = lint_instance.lint(&doc);
    
    serde_json::to_string(&result.diagnostics)
        .unwrap_or_else(|_| "[]".to_string())
}
```

### 导出函数

| 函数 | 参数 | 返回值 | 描述 |
|:-----|:-----|:-------|:-----|
| `lint()` | source, config_json | JSON 诊断数组 | 执行 Linting |
| `validate_references()` | source | JSON 诊断数组 | 验证引用 |
| `parse_document()` | source | JSON 文档结构 | 解析文档 |

---

## parser.rs - LaTeX 解析器

**路径**: `latex-ruff-core/src/parser.rs`

### 功能概述

高性能 LaTeX 解析器，提取文档结构信息。

### 数据结构

```rust
/// 解析后的文档结构
pub struct ParsedDocument {
    pub commands: Vec<Command>,      // 所有命令
    pub environments: Vec<Environment>, // 所有环境
    pub labels: Vec<Label>,          // 所有标签
    pub references: Vec<Reference>,  // 所有引用
    pub packages: Vec<Package>,      // 导入的包
    pub lines: Vec<String>,          // 源代码行
}

/// LaTeX 命令
pub struct Command {
    pub name: String,       // 命令名（不含反斜杠）
    pub line: u32,          // 行号（0-indexed）
    pub column: u32,        // 列号
    pub arguments: Vec<String>, // 参数列表
}
```

### 关键方法

```rust
impl LatexParser {
    /// 解析 LaTeX 源代码
    pub fn parse(&self, source: &str) -> ParsedDocument {
        let lines: Vec<String> = source.lines().map(String::from).collect();
        let mut doc = ParsedDocument::default();

        for (line_num, line) in lines.iter().enumerate() {
            self.parse_commands(line, line_num as u32, &mut doc);
            self.parse_environments(line, line_num as u32, &mut doc);
            self.parse_labels(line, line_num as u32, &mut doc);
            self.parse_references(line, line_num as u32, &mut doc);
            self.parse_packages(line, line_num as u32, &mut doc);
        }

        doc
    }
}
```

### 废弃命令映射表

```rust
let mut deprecated = HashMap::new();
deprecated.insert("bf", "\\textbf{}");
deprecated.insert("it", "\\textit{}");
deprecated.insert("tt", "\\texttt{}");
deprecated.insert("rm", "\\textrm{}");
deprecated.insert("sc", "\\textsc{}");
deprecated.insert("sl", "\\textsl{}");
deprecated.insert("sf", "\\textsf{}");
deprecated.insert("em", "\\emph{}");
```

---

## linter.rs - 规则引擎

**路径**: `latex-ruff-core/src/linter.rs`

### 功能概述

实现可配置的 Linting 规则引擎。

### 配置结构

```rust
/// Linter 配置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LintConfig {
    pub check_deprecated: bool,    // 检查废弃命令
    pub check_math_style: bool,    // 检查数学环境风格
    pub check_eqnarray: bool,      // 检查 eqnarray
    pub select: Vec<String>,       // 启用的规则
    pub ignore: Vec<String>,       // 忽略的规则
}
```

### 诊断信息

```rust
/// 诊断信息
pub struct DiagnosticInfo {
    pub line: u32,          // 行号
    pub column: u32,        // 列号
    pub end_line: u32,      // 结束行号
    pub end_column: u32,    // 结束列号
    pub severity: u8,       // 0=Error, 1=Warning, 2=Info
    pub message: String,    // 诊断消息
    pub code: String,       // 规则代码
    pub suggestion: Option<String>, // 修复建议
}
```

### 规则实现示例

```rust
/// D001-D008: 检查废弃命令
fn check_deprecated_commands(&self, doc: &ParsedDocument, diagnostics: &mut Vec<DiagnosticInfo>) {
    let deprecated_map = [
        ("bf", "D001", "\\textbf{}", "Use \\textbf{} instead of {\\bf }"),
        ("it", "D002", "\\textit{}", "Use \\textit{} instead of {\\it }"),
        // ... 更多规则
    ];

    for cmd in &doc.commands {
        for (deprecated, code, suggestion, message) in &deprecated_map {
            if cmd.name == *deprecated {
                diagnostics.push(DiagnosticInfo {
                    line: cmd.line,
                    column: cmd.column,
                    severity: 1, // Warning
                    message: message.to_string(),
                    code: code.to_string(),
                    suggestion: Some(suggestion.to_string()),
                    // ...
                });
            }
        }
    }
}
```

### 规则代码表

| 代码 | 类别 | 描述 |
|:-----|:-----|:-----|
| D001 | 废弃 | `\bf` → `\textbf{}` |
| D002 | 废弃 | `\it` → `\textit{}` |
| D003 | 废弃 | `\tt` → `\texttt{}` |
| D004 | 废弃 | `\rm` → `\textrm{}` |
| D005 | 废弃 | `\sc` → `\textsc{}` |
| D006 | 废弃 | `\sl` → `\textsl{}` |
| D007 | 废弃 | `\sf` → `\textsf{}` |
| D008 | 废弃 | `\em` → `\emph{}` |
| E001 | 环境 | `eqnarray` → `align` |
| M001 | 数学 | `$$ $$` → `\[ \]` |

---

## validator.rs - 引用验证器

**路径**: `latex-ruff-core/src/validator.rs`

### 功能概述

检测未定义/未使用的标签和重复定义。

### 验证规则

| 代码 | 严重程度 | 描述 |
|:-----|:---------|:-----|
| R001 | Error | 未定义的标签引用 |
| R002 | Info | 定义但未使用的标签 |
| R003 | Error | 重复定义的标签 |

### 关键实现

```rust
pub fn validate(&self, doc: &ParsedDocument) -> Vec<DiagnosticInfo> {
    let mut diagnostics = Vec::new();

    // 收集所有定义的标签
    let defined_labels: HashSet<&str> = doc.labels
        .iter()
        .map(|l| l.name.as_str())
        .collect();

    // 检查未定义的引用
    for reference in &doc.references {
        if !defined_labels.contains(reference.name.as_str()) {
            diagnostics.push(DiagnosticInfo {
                severity: 0, // Error
                message: format!("Undefined label: '{}'", reference.name),
                code: "R001".to_string(),
                // ...
            });
        }
    }

    // 检查重复定义
    let mut seen_labels: HashMap<&str, (u32, u32)> = HashMap::new();
    for label in &doc.labels {
        if let Some(&(first_line, _)) = seen_labels.get(label.name.as_str()) {
            diagnostics.push(DiagnosticInfo {
                severity: 0, // Error
                message: format!("Duplicate label at line {}", first_line + 1),
                code: "R003".to_string(),
                // ...
            });
        }
    }

    diagnostics
}
```

---

## rules/ - 规则模块

**路径**: `latex-ruff-core/src/rules/`

### 模块结构

```
rules/
├── mod.rs        # 规则 trait 和分类枚举
├── deprecated.rs # D001-D008 废弃命令规则
├── math.rs       # M001 数学模式规则
└── packages.rs   # P001-P002 包依赖规则
```

### Rule Trait

```rust
/// 规则特征
pub trait Rule {
    fn code(&self) -> &'static str;        // 规则代码
    fn name(&self) -> &'static str;        // 规则名称
    fn description(&self) -> &'static str; // 规则描述
    fn category(&self) -> RuleCategory;    // 规则分类
}

/// 规则分类
pub enum RuleCategory {
    Deprecated,   // D: 废弃命令
    Environment,  // E: 环境相关
    Math,         // M: 数学模式
    Package,      // P: 包相关
    Reference,    // R: 引用相关
    Whitespace,   // W: 空白/格式
}
```

---

## 单元测试

运行所有测试：

```bash
cd latex-ruff-core
cargo test
```

### 测试覆盖

| 模块 | 测试数 | 覆盖内容 |
|:-----|:-------|:---------|
| parser | 4 | 标签/引用/包/环境解析 |
| linter | 3 | 废弃命令/eqnarray/规则忽略 |
| validator | 4 | 未定义/已定义/未使用/重复标签 |
| lib | 2 | 空文档/废弃命令 Linting |

**总计: 13 个测试，全部通过 ✅**
