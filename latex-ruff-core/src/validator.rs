//! 引用验证器模块
//! 
//! 💡 检测未定义标签、未使用标签、未使用参考文献

use std::collections::{HashMap, HashSet};
use crate::parser::{ParsedDocument, ReferenceType};
use crate::linter::DiagnosticInfo;

/// 引用验证器
pub struct ReferenceValidator;

impl ReferenceValidator {
    pub fn new() -> Self {
        Self
    }

    /// 验证文档中的引用
    pub fn validate(&self, doc: &ParsedDocument) -> Vec<DiagnosticInfo> {
        let mut diagnostics = Vec::new();

        // 💡 收集所有定义的标签
        let defined_labels: HashSet<&str> = doc.labels
            .iter()
            .map(|l| l.name.as_str())
            .collect();

        // 💡 收集所有使用的标签
        let mut used_labels: HashSet<&str> = HashSet::new();
        
        // 💡 记录标签位置（用于诊断未使用标签）
        let _label_positions: HashMap<&str, (u32, u32)> = doc.labels
            .iter()
            .map(|l| (l.name.as_str(), (l.line, l.column)))
            .collect();

        // 💡 检查未定义的引用
        for reference in &doc.references {
            match reference.ref_type {
                ReferenceType::Ref | ReferenceType::Eqref | ReferenceType::Pageref => {
                    used_labels.insert(&reference.name);
                    
                    if !defined_labels.contains(reference.name.as_str()) {
                        diagnostics.push(DiagnosticInfo {
                            line: reference.line,
                            column: reference.column,
                            end_line: reference.line,
                            end_column: reference.column + reference.name.len() as u32 + 6,
                            severity: 0, // Error
                            message: format!("Undefined label: '{}'", reference.name),
                            code: "R001".to_string(),
                            suggestion: None,
                        });
                    }
                }
                ReferenceType::Cite => {
                    // 💡 \cite 引用需要 .bib 文件支持，暂时跳过
                    // 未来可以扩展支持解析 \bibliography{} 指定的文件
                }
            }
        }

        // 💡 检查未使用的标签
        for label in &doc.labels {
            if !used_labels.contains(label.name.as_str()) {
                diagnostics.push(DiagnosticInfo {
                    line: label.line,
                    column: label.column,
                    end_line: label.line,
                    end_column: label.column + label.name.len() as u32 + 8,
                    severity: 2, // Info
                    message: format!("Unused label: '{}' is defined but never referenced", label.name),
                    code: "R002".to_string(),
                    suggestion: Some("Consider removing this label if not needed".to_string()),
                });
            }
        }

        // 💡 检查重复定义的标签
        let mut seen_labels: HashMap<&str, (u32, u32)> = HashMap::new();
        
        for label in &doc.labels {
            if let Some(&(first_line, _first_col)) = seen_labels.get(label.name.as_str()) {
                diagnostics.push(DiagnosticInfo {
                    line: label.line,
                    column: label.column,
                    end_line: label.line,
                    end_column: label.column + label.name.len() as u32 + 8,
                    severity: 0, // Error
                    message: format!(
                        "Duplicate label: '{}' is already defined at line {}",
                        label.name,
                        first_line + 1 // 💡 显示 1-indexed 行号
                    ),
                    code: "R003".to_string(),
                    suggestion: Some("Use a unique label name".to_string()),
                });
            } else {
                seen_labels.insert(&label.name, (label.line, label.column));
            }
        }

        diagnostics
    }
}

impl Default for ReferenceValidator {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::parser::LatexParser;

    #[test]
    fn test_undefined_reference() {
        let parser = LatexParser::new();
        let doc = parser.parse(r"See Equation~\ref{eq:undefined}.");
        
        let validator = ReferenceValidator::new();
        let diagnostics = validator.validate(&doc);
        
        assert_eq!(diagnostics.len(), 1);
        assert_eq!(diagnostics[0].code, "R001");
        assert!(diagnostics[0].message.contains("eq:undefined"));
    }

    #[test]
    fn test_defined_reference() {
        let parser = LatexParser::new();
        let doc = parser.parse(r"\begin{equation}
\label{eq:main}
x = y
\end{equation}
See Equation~\ref{eq:main}.");
        
        let validator = ReferenceValidator::new();
        let diagnostics = validator.validate(&doc);
        
        // 💡 应该没有未定义引用错误
        assert!(!diagnostics.iter().any(|d| d.code == "R001"));
    }

    #[test]
    fn test_unused_label() {
        let parser = LatexParser::new();
        let doc = parser.parse(r"\begin{equation}
\label{eq:never_used}
x = y
\end{equation}");
        
        let validator = ReferenceValidator::new();
        let diagnostics = validator.validate(&doc);
        
        assert!(diagnostics.iter().any(|d| d.code == "R002"));
    }

    #[test]
    fn test_duplicate_label() {
        let parser = LatexParser::new();
        let doc = parser.parse(r"\label{eq:dup}
\label{eq:dup}");
        
        let validator = ReferenceValidator::new();
        let diagnostics = validator.validate(&doc);
        
        assert!(diagnostics.iter().any(|d| d.code == "R003"));
    }
}
