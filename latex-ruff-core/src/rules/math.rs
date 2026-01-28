//! 数学模式规则模块

use super::{Rule, RuleCategory};

/// M001: 使用 \[ \] 替代 $$ $$
pub struct MathDisplayStyle;

impl Rule for MathDisplayStyle {
    fn code(&self) -> &'static str {
        "M001"
    }

    fn name(&self) -> &'static str {
        "math-display-style"
    }

    fn description(&self) -> &'static str {
        "Use \\[ ... \\] instead of $$ ... $$ for display math"
    }

    fn category(&self) -> RuleCategory {
        RuleCategory::Math
    }
}
