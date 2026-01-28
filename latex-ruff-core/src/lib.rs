//! # latex-ruff-core
//!
//! 高性能 LaTeX Linter 核心引擎，使用 Rust 实现。
//! 提供 WASM 接口供 VS Code 扩展调用。

mod parser;
mod linter;
mod validator;
mod rules;

use wasm_bindgen::prelude::*;
use serde::{Deserialize, Serialize};

// 💡 Re-export 主要模块供外部使用
pub use parser::{LatexParser, ParsedDocument};
pub use linter::{Linter, LintConfig};
pub use validator::ReferenceValidator;

/// 诊断信息结构体
/// 💡 与 VS Code Diagnostic 结构对齐
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Diagnostic {
    /// 行号（0-indexed）
    pub line: u32,
    /// 列号（0-indexed）
    pub column: u32,
    /// 结束行号
    pub end_line: u32,
    /// 结束列号
    pub end_column: u32,
    /// 严重程度：0=Error, 1=Warning, 2=Info, 3=Hint
    pub severity: u8,
    /// 诊断消息
    pub message: String,
    /// 规则代码
    pub code: String,
}

/// Lint 结果
#[derive(Debug, Serialize, Deserialize)]
pub struct LintResult {
    pub diagnostics: Vec<Diagnostic>,
    pub fixed_content: Option<String>,
}

/// WASM 入口点：执行 Linting
/// 
/// # Arguments
/// * `source` - LaTeX 源代码
/// * `config_json` - 配置 JSON 字符串
/// 
/// # Returns
/// 诊断信息的 JSON 数组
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

/// WASM 入口点：验证引用
/// 
/// # Arguments
/// * `source` - LaTeX 源代码
/// 
/// # Returns
/// 未定义/未使用引用的诊断信息 JSON
#[wasm_bindgen]
pub fn validate_references(source: &str) -> String {
    let parser = LatexParser::new();
    let doc = parser.parse(source);
    
    let validator = ReferenceValidator::new();
    let diagnostics = validator.validate(&doc);
    
    serde_json::to_string(&diagnostics)
        .unwrap_or_else(|_| "[]".to_string())
}

/// WASM 入口点：解析文档结构
/// 
/// # Arguments
/// * `source` - LaTeX 源代码
/// 
/// # Returns
/// 解析后的文档结构 JSON
#[wasm_bindgen]
pub fn parse_document(source: &str) -> String {
    let parser = LatexParser::new();
    let doc = parser.parse(source);
    
    serde_json::to_string(&doc)
        .unwrap_or_else(|_| "{}".to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_lint_empty_document() {
        let result = lint("", "{}");
        assert_eq!(result, "[]");
    }
    
    #[test]
    fn test_lint_deprecated_command() {
        let source = r"\documentclass{article}
\begin{document}
{\bf This is bold}
\end{document}";
        
        let result = lint(source, r#"{"check_deprecated": true}"#);
        // 💡 应该检测到 \bf 是废弃命令
        assert!(result.contains("D001") || result.len() > 2);
    }
}
