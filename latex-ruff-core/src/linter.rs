//! Linter 模块
//! 
//! 💡 规则引擎，检测 LaTeX 代码中的问题

use serde::{Deserialize, Serialize};
use crate::parser::ParsedDocument;

/// Linter 配置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LintConfig {
    /// 检查废弃命令
    #[serde(default = "default_true")]
    pub check_deprecated: bool,
    
    /// 检查数学环境风格
    #[serde(default = "default_true")]
    pub check_math_style: bool,
    
    /// 检查 eqnarray（应使用 align）
    #[serde(default = "default_true")]
    pub check_eqnarray: bool,
    
    /// 启用的规则列表（如 ["D001", "E001"]）
    #[serde(default)]
    pub select: Vec<String>,
    
    /// 忽略的规则列表
    #[serde(default)]
    pub ignore: Vec<String>,
}

fn default_true() -> bool {
    true
}

impl Default for LintConfig {
    fn default() -> Self {
        Self {
            check_deprecated: true,
            check_math_style: true,
            check_eqnarray: true,
            select: vec![],
            ignore: vec![],
        }
    }
}

/// Lint 结果
#[derive(Debug, Serialize, Deserialize)]
pub struct LintResult {
    pub diagnostics: Vec<DiagnosticInfo>,
    pub fixed_content: Option<String>,
}

/// 诊断信息（可序列化版本）
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiagnosticInfo {
    pub line: u32,
    pub column: u32,
    pub end_line: u32,
    pub end_column: u32,
    pub severity: u8,
    pub message: String,
    pub code: String,
    pub suggestion: Option<String>,
}

/// Linter 实例
pub struct Linter {
    config: LintConfig,
}

impl Linter {
    pub fn new(config: LintConfig) -> Self {
        Self { config }
    }

    /// 执行 Linting
    pub fn lint(&self, doc: &ParsedDocument) -> LintResult {
        let mut diagnostics = Vec::new();

        // 💡 规则 D001-D008: 废弃命令检查
        if self.is_rule_enabled("D") {
            self.check_deprecated_commands(doc, &mut diagnostics);
        }

        // 💡 规则 E001: eqnarray 检查
        if self.is_rule_enabled("E001") {
            self.check_eqnarray(doc, &mut diagnostics);
        }

        // 💡 规则 M001: 数学环境风格
        if self.is_rule_enabled("M001") {
            self.check_math_style(doc, &mut diagnostics);
        }

        LintResult {
            diagnostics,
            fixed_content: None,
        }
    }

    /// 检查规则是否启用
    fn is_rule_enabled(&self, code: &str) -> bool {
        // 💡 如果 ignore 包含该规则，禁用
        if self.config.ignore.iter().any(|r| code.starts_with(r)) {
            return false;
        }
        
        // 💡 如果 select 为空，默认全部启用
        if self.config.select.is_empty() {
            return true;
        }
        
        // 💡 检查规则是否在 select 中
        self.config.select.iter().any(|r| code.starts_with(r))
    }

    /// D001-D008: 检查废弃命令
    fn check_deprecated_commands(&self, doc: &ParsedDocument, diagnostics: &mut Vec<DiagnosticInfo>) {
        let deprecated_map = [
            ("bf", "D001", "\\textbf{}", "Use \\textbf{} instead of {\\bf }"),
            ("it", "D002", "\\textit{}", "Use \\textit{} instead of {\\it }"),
            ("tt", "D003", "\\texttt{}", "Use \\texttt{} instead of {\\tt }"),
            ("rm", "D004", "\\textrm{}", "Use \\textrm{} instead of {\\rm }"),
            ("sc", "D005", "\\textsc{}", "Use \\textsc{} instead of {\\sc }"),
            ("sl", "D006", "\\textsl{}", "Use \\textsl{} instead of {\\sl }"),
            ("sf", "D007", "\\textsf{}", "Use \\textsf{} instead of {\\sf }"),
            ("em", "D008", "\\emph{}", "Use \\emph{} instead of {\\em }"),
        ];

        for cmd in &doc.commands {
            for (deprecated, code, suggestion, message) in &deprecated_map {
                if cmd.name == *deprecated {
                    if !self.config.ignore.contains(&code.to_string()) {
                        diagnostics.push(DiagnosticInfo {
                            line: cmd.line,
                            column: cmd.column,
                            end_line: cmd.line,
                            end_column: cmd.column + cmd.name.len() as u32 + 1,
                            severity: 1, // Warning
                            message: message.to_string(),
                            code: code.to_string(),
                            suggestion: Some(suggestion.to_string()),
                        });
                    }
                }
            }
        }
    }

    /// E001: eqnarray 应使用 align
    fn check_eqnarray(&self, doc: &ParsedDocument, diagnostics: &mut Vec<DiagnosticInfo>) {
        for env in &doc.environments {
            if env.name == "eqnarray" || env.name == "eqnarray*" {
                diagnostics.push(DiagnosticInfo {
                    line: env.begin_line,
                    column: 0,
                    end_line: env.begin_line,
                    end_column: 20,
                    severity: 1, // Warning
                    message: "Use 'align' environment instead of 'eqnarray' for better spacing".to_string(),
                    code: "E001".to_string(),
                    suggestion: Some("align".to_string()),
                });
            }
        }
    }

    /// M001: 检查 $$ ... $$ 数学模式
    fn check_math_style(&self, doc: &ParsedDocument, diagnostics: &mut Vec<DiagnosticInfo>) {
        for (line_num, line) in doc.lines.iter().enumerate() {
            // 💡 检测 $$ 模式
            if line.contains("$$") {
                // 💡 跳过注释
                let trimmed = line.trim();
                if trimmed.starts_with('%') {
                    continue;
                }
                
                // 💡 检查是否在注释之前
                let before_comment = if let Some(pos) = line.find('%') {
                    &line[..pos]
                } else {
                    line
                };
                
                if before_comment.contains("$$") {
                    if let Some(col) = before_comment.find("$$") {
                        diagnostics.push(DiagnosticInfo {
                            line: line_num as u32,
                            column: col as u32,
                            end_line: line_num as u32,
                            end_column: col as u32 + 2,
                            severity: 2, // Info
                            message: "Use \\[ ... \\] instead of $$ ... $$ for display math".to_string(),
                            code: "M001".to_string(),
                            suggestion: Some("\\[ ... \\]".to_string()),
                        });
                    }
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::parser::LatexParser;

    #[test]
    fn test_deprecated_bf() {
        let parser = LatexParser::new();
        let doc = parser.parse(r"{\bf text}");
        
        let linter = Linter::new(LintConfig::default());
        let result = linter.lint(&doc);
        
        assert_eq!(result.diagnostics.len(), 1);
        assert_eq!(result.diagnostics[0].code, "D001");
    }

    #[test]
    fn test_eqnarray() {
        let parser = LatexParser::new();
        let doc = parser.parse(r"\begin{eqnarray}
x = y
\end{eqnarray}");
        
        let linter = Linter::new(LintConfig::default());
        let result = linter.lint(&doc);
        
        assert!(result.diagnostics.iter().any(|d| d.code == "E001"));
    }

    #[test]
    fn test_ignore_rule() {
        let parser = LatexParser::new();
        let doc = parser.parse(r"{\bf text}");
        
        let config = LintConfig {
            ignore: vec!["D001".to_string()],
            ..Default::default()
        };
        let linter = Linter::new(config);
        let result = linter.lint(&doc);
        
        assert!(result.diagnostics.is_empty());
    }
}
