//! 包相关规则模块

use super::{Rule, RuleCategory};

/// P001: 检测缺失的包依赖
pub struct MissingPackage;

impl Rule for MissingPackage {
    fn code(&self) -> &'static str {
        "P001"
    }

    fn name(&self) -> &'static str {
        "missing-package"
    }

    fn description(&self) -> &'static str {
        "Command requires a package that is not imported"
    }

    fn category(&self) -> RuleCategory {
        RuleCategory::Package
    }
}

/// P002: 检测冲突的包
pub struct ConflictingPackages;

impl Rule for ConflictingPackages {
    fn code(&self) -> &'static str {
        "P002"
    }

    fn name(&self) -> &'static str {
        "conflicting-packages"
    }

    fn description(&self) -> &'static str {
        "These packages may conflict with each other"
    }

    fn category(&self) -> RuleCategory {
        RuleCategory::Package
    }
}
