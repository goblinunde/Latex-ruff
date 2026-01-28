//! LaTeX 解析器模块
//! 
//! 💡 高性能零拷贝解析器，提取 LaTeX 文档结构

use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// 解析后的文档结构
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct ParsedDocument {
    /// 所有命令
    pub commands: Vec<Command>,
    /// 所有环境
    pub environments: Vec<Environment>,
    /// 所有标签 (\label{...})
    pub labels: Vec<Label>,
    /// 所有引用 (\ref{...}, \cite{...})
    pub references: Vec<Reference>,
    /// 导入的包 (\usepackage{...})
    pub packages: Vec<Package>,
    /// 源代码行（用于定位）
    pub lines: Vec<String>,
}

/// LaTeX 命令
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Command {
    pub name: String,
    pub line: u32,
    pub column: u32,
    pub arguments: Vec<String>,
}

/// LaTeX 环境
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Environment {
    pub name: String,
    pub begin_line: u32,
    pub end_line: u32,
    pub content_start: u32,
    pub content_end: u32,
}

/// 标签定义
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Label {
    pub name: String,
    pub line: u32,
    pub column: u32,
}

/// 引用
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Reference {
    pub name: String,
    pub ref_type: ReferenceType,
    pub line: u32,
    pub column: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ReferenceType {
    Ref,    // \ref{}
    Eqref,  // \eqref{}
    Cite,   // \cite{}
    Pageref, // \pageref{}
}

/// 导入的包
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Package {
    pub name: String,
    pub options: Vec<String>,
    pub line: u32,
}

/// LaTeX 解析器
pub struct LatexParser {
    /// 💡 预编译常用命令模式以提高性能
    deprecated_commands: HashMap<&'static str, &'static str>,
}

impl LatexParser {
    pub fn new() -> Self {
        let mut deprecated = HashMap::new();
        // 💡 废弃命令映射表
        deprecated.insert("bf", "\\textbf{}");
        deprecated.insert("it", "\\textit{}");
        deprecated.insert("tt", "\\texttt{}");
        deprecated.insert("rm", "\\textrm{}");
        deprecated.insert("sc", "\\textsc{}");
        deprecated.insert("sl", "\\textsl{}");
        deprecated.insert("sf", "\\textsf{}");
        deprecated.insert("em", "\\emph{}");
        
        Self {
            deprecated_commands: deprecated,
        }
    }

    /// 解析 LaTeX 源代码
    /// 
    /// # Arguments
    /// * `source` - LaTeX 源代码字符串
    /// 
    /// # Returns
    /// 解析后的文档结构
    pub fn parse(&self, source: &str) -> ParsedDocument {
        let lines: Vec<String> = source.lines().map(String::from).collect();
        let mut doc = ParsedDocument {
            lines: lines.clone(),
            ..Default::default()
        };

        for (line_num, line) in lines.iter().enumerate() {
            let line_num = line_num as u32;
            
            // 💡 跳过注释行
            let trimmed = line.trim();
            if trimmed.starts_with('%') {
                continue;
            }

            // 解析命令
            self.parse_commands(line, line_num, &mut doc);
            
            // 解析环境
            self.parse_environments(line, line_num, &mut doc);
            
            // 解析标签
            self.parse_labels(line, line_num, &mut doc);
            
            // 解析引用
            self.parse_references(line, line_num, &mut doc);
            
            // 解析包导入
            self.parse_packages(line, line_num, &mut doc);
        }

        doc
    }

    fn parse_commands(&self, line: &str, line_num: u32, doc: &mut ParsedDocument) {
        let mut chars = line.char_indices().peekable();
        
        while let Some((i, c)) = chars.next() {
            if c == '\\' {
                // 💡 检测命令名
                let cmd_start = i;
                let mut cmd_name = String::new();
                
                while let Some(&(_, nc)) = chars.peek() {
                    if nc.is_alphanumeric() || nc == '*' {
                        cmd_name.push(nc);
                        chars.next();
                    } else {
                        break;
                    }
                }
                
                if !cmd_name.is_empty() {
                    // 💡 收集参数（简化版本）
                    let mut args = Vec::new();
                    self.collect_arguments(&line[cmd_start + cmd_name.len() + 1..], &mut args);
                    
                    doc.commands.push(Command {
                        name: cmd_name,
                        line: line_num,
                        column: cmd_start as u32,
                        arguments: args,
                    });
                }
            }
        }
    }

    fn collect_arguments(&self, rest: &str, args: &mut Vec<String>) {
        let trimmed = rest.trim_start();
        let mut chars = trimmed.chars().peekable();
        
        while let Some(&c) = chars.peek() {
            if c == '{' {
                // 💡 提取 {...} 参数
                let mut depth = 0;
                let mut arg = String::new();
                
                for c in chars.by_ref() {
                    match c {
                        '{' => depth += 1,
                        '}' => {
                            depth -= 1;
                            if depth == 0 {
                                args.push(arg);
                                break;
                            }
                        }
                        _ => {}
                    }
                    if depth > 0 && c != '{' {
                        arg.push(c);
                    }
                }
            } else if c == '[' {
                // 💡 提取 [...] 可选参数
                let mut depth = 0;
                let mut arg = String::new();
                
                for c in chars.by_ref() {
                    match c {
                        '[' => depth += 1,
                        ']' => {
                            depth -= 1;
                            if depth == 0 {
                                args.push(arg);
                                break;
                            }
                        }
                        _ => {}
                    }
                    if depth > 0 && c != '[' {
                        arg.push(c);
                    }
                }
            } else {
                break;
            }
        }
    }

    fn parse_environments(&self, line: &str, line_num: u32, doc: &mut ParsedDocument) {
        // 💡 检测 \begin{env}
        if let Some(begin_pos) = line.find("\\begin{") {
            let rest = &line[begin_pos + 7..];
            if let Some(end_brace) = rest.find('}') {
                let env_name = &rest[..end_brace];
                doc.environments.push(Environment {
                    name: env_name.to_string(),
                    begin_line: line_num,
                    end_line: 0, // 💡 需要后续处理匹配 \end
                    content_start: line_num + 1,
                    content_end: 0,
                });
            }
        }
        
        // 💡 检测 \end{env} 并匹配
        if let Some(end_pos) = line.find("\\end{") {
            let rest = &line[end_pos + 5..];
            if let Some(end_brace) = rest.find('}') {
                let env_name = &rest[..end_brace];
                
                // 💡 从后向前查找匹配的 \begin
                for env in doc.environments.iter_mut().rev() {
                    if env.name == env_name && env.end_line == 0 {
                        env.end_line = line_num;
                        env.content_end = line_num.saturating_sub(1);
                        break;
                    }
                }
            }
        }
    }

    fn parse_labels(&self, line: &str, line_num: u32, doc: &mut ParsedDocument) {
        let mut search_start = 0;
        
        while let Some(pos) = line[search_start..].find("\\label{") {
            let abs_pos = search_start + pos;
            let rest = &line[abs_pos + 7..];
            
            if let Some(end_brace) = rest.find('}') {
                let label_name = &rest[..end_brace];
                doc.labels.push(Label {
                    name: label_name.to_string(),
                    line: line_num,
                    column: abs_pos as u32,
                });
            }
            
            search_start = abs_pos + 7;
        }
    }

    fn parse_references(&self, line: &str, line_num: u32, doc: &mut ParsedDocument) {
        // 💡 解析各类引用命令
        let ref_patterns = [
            ("\\ref{", ReferenceType::Ref),
            ("\\eqref{", ReferenceType::Eqref),
            ("\\cite{", ReferenceType::Cite),
            ("\\pageref{", ReferenceType::Pageref),
        ];
        
        for (pattern, ref_type) in ref_patterns {
            let mut search_start = 0;
            
            while let Some(pos) = line[search_start..].find(pattern) {
                let abs_pos = search_start + pos;
                let rest = &line[abs_pos + pattern.len()..];
                
                if let Some(end_brace) = rest.find('}') {
                    let ref_name = &rest[..end_brace];
                    
                    // 💡 支持多个引用：\cite{ref1, ref2, ref3}
                    for name in ref_name.split(',') {
                        let name = name.trim();
                        if !name.is_empty() {
                            doc.references.push(Reference {
                                name: name.to_string(),
                                ref_type: ref_type.clone(),
                                line: line_num,
                                column: abs_pos as u32,
                            });
                        }
                    }
                }
                
                search_start = abs_pos + pattern.len();
            }
        }
    }

    fn parse_packages(&self, line: &str, line_num: u32, doc: &mut ParsedDocument) {
        if let Some(pos) = line.find("\\usepackage") {
            let rest = &line[pos + 11..];
            let mut options = Vec::new();
            let mut package_name = String::new();
            
            let trimmed = rest.trim_start();
            
            // 💡 解析可选参数 [...]
            if trimmed.starts_with('[') {
                if let Some(end_bracket) = trimmed.find(']') {
                    let opts = &trimmed[1..end_bracket];
                    options = opts.split(',').map(|s| s.trim().to_string()).collect();
                    
                    let after_opts = &trimmed[end_bracket + 1..].trim_start();
                    if after_opts.starts_with('{') {
                        if let Some(end_brace) = after_opts.find('}') {
                            package_name = after_opts[1..end_brace].to_string();
                        }
                    }
                }
            } else if trimmed.starts_with('{') {
                if let Some(end_brace) = trimmed.find('}') {
                    package_name = trimmed[1..end_brace].to_string();
                }
            }
            
            if !package_name.is_empty() {
                // 💡 支持多个包：\usepackage{pkg1, pkg2}
                for pkg in package_name.split(',') {
                    let pkg = pkg.trim();
                    if !pkg.is_empty() {
                        doc.packages.push(Package {
                            name: pkg.to_string(),
                            options: options.clone(),
                            line: line_num,
                        });
                    }
                }
            }
        }
    }

    /// 检查命令是否废弃
    pub fn is_deprecated(&self, cmd: &str) -> Option<&'static str> {
        self.deprecated_commands.get(cmd).copied()
    }
}

impl Default for LatexParser {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_parse_labels() {
        let parser = LatexParser::new();
        let doc = parser.parse(r"\label{eq:main}");
        
        assert_eq!(doc.labels.len(), 1);
        assert_eq!(doc.labels[0].name, "eq:main");
    }

    #[test]
    fn test_parse_references() {
        let parser = LatexParser::new();
        let doc = parser.parse(r"See Equation~\ref{eq:main} and \cite{smith2020, jones2021}.");
        
        assert_eq!(doc.references.len(), 3);
    }

    #[test]
    fn test_parse_packages() {
        let parser = LatexParser::new();
        let doc = parser.parse(r"\usepackage[utf8]{inputenc}");
        
        assert_eq!(doc.packages.len(), 1);
        assert_eq!(doc.packages[0].name, "inputenc");
        assert_eq!(doc.packages[0].options, vec!["utf8"]);
    }

    #[test]
    fn test_parse_environment() {
        let parser = LatexParser::new();
        let source = r"\begin{equation}
x = y
\end{equation}";
        let doc = parser.parse(source);
        
        assert_eq!(doc.environments.len(), 1);
        assert_eq!(doc.environments[0].name, "equation");
        assert_eq!(doc.environments[0].begin_line, 0);
        assert_eq!(doc.environments[0].end_line, 2);
    }
}
