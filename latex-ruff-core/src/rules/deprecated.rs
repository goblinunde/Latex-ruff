//! 废弃命令规则模块

use super::{Rule, RuleCategory};

/// D001: 废弃的 \bf 命令
pub struct DeprecatedBf;

impl Rule for DeprecatedBf {
    fn code(&self) -> &'static str {
        "D001"
    }

    fn name(&self) -> &'static str {
        "deprecated-bf"
    }

    fn description(&self) -> &'static str {
        "Use \\textbf{} instead of {\\bf }"
    }

    fn category(&self) -> RuleCategory {
        RuleCategory::Deprecated
    }
}

/// D002: 废弃的 \it 命令
pub struct DeprecatedIt;

impl Rule for DeprecatedIt {
    fn code(&self) -> &'static str {
        "D002"
    }

    fn name(&self) -> &'static str {
        "deprecated-it"
    }

    fn description(&self) -> &'static str {
        "Use \\textit{} instead of {\\it }"
    }

    fn category(&self) -> RuleCategory {
        RuleCategory::Deprecated
    }
}

/// D003: 废弃的 \tt 命令
pub struct DeprecatedTt;

impl Rule for DeprecatedTt {
    fn code(&self) -> &'static str {
        "D003"
    }

    fn name(&self) -> &'static str {
        "deprecated-tt"
    }

    fn description(&self) -> &'static str {
        "Use \\texttt{} instead of {\\tt }"
    }

    fn category(&self) -> RuleCategory {
        RuleCategory::Deprecated
    }
}
