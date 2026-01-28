//! 规则模块
//!
//! 💡 可扩展的规则系统

#![allow(dead_code)]

pub mod deprecated;
pub mod math;
pub mod packages;

/// 规则特征
pub trait Rule {
    /// 规则代码 (e.g., "D001")
    fn code(&self) -> &'static str;

    /// 规则名称
    fn name(&self) -> &'static str;

    /// 规则描述
    fn description(&self) -> &'static str;

    /// 规则分类
    fn category(&self) -> RuleCategory;
}

/// 规则分类
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum RuleCategory {
    /// D: 废弃命令
    Deprecated,
    /// E: 环境相关
    Environment,
    /// M: 数学模式
    Math,
    /// P: 包相关
    Package,
    /// R: 引用相关
    Reference,
    /// W: 空白/格式
    Whitespace,
}

impl RuleCategory {
    pub fn prefix(&self) -> char {
        match self {
            RuleCategory::Deprecated => 'D',
            RuleCategory::Environment => 'E',
            RuleCategory::Math => 'M',
            RuleCategory::Package => 'P',
            RuleCategory::Reference => 'R',
            RuleCategory::Whitespace => 'W',
        }
    }
}
