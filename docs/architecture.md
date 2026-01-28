# 项目架构 / Architecture

本文档详细介绍 latex-ruff 的混合架构设计。

## 架构概览

```mermaid
graph TB
    subgraph "VS Code Extension Layer"
        A[extension.ts<br/>~1800 行 TypeScript]
        A --> B[FormatProvider]
        A --> C[DiagnosticProvider]
        A --> D[ConfigHandler]
    end

    subgraph "TypeScript Formatting Engine"
        B --> E[Preprocessor<br/>空白处理]
        B --> F[EnvironmentHandler<br/>环境检测]
        B --> G[BraceFormatter<br/>括号格式化]
        B --> H[TabularAligner<br/>表格对齐]
        B --> I[IndentCalculator<br/>缩进计算]
    end

    subgraph "Rust Core Engine (WASM)"
        J[latex-ruff-core]
        J --> K[Parser<br/>LaTeX 解析器]
        J --> L[Linter<br/>规则引擎]
        J --> M[Validator<br/>引用验证]
    end

    C -.->|调用 WASM| J

    style J fill:#f96,stroke:#333
    style K fill:#fca,stroke:#333
    style L fill:#fca,stroke:#333
    style M fill:#fca,stroke:#333
```

## 设计原则

### 为什么采用混合架构？

| 模块 | 语言 | 原因 |
|:-----|:-----|:-----|
| 格式化 | TypeScript | I/O 密集型，现有代码稳定，Rust 优势不明显 |
| Linting | Rust | CPU 密集型，需要解析大型文档，Rust 性能优势显著 |
| VS Code 集成 | TypeScript | VS Code API 原生支持 |

### 数据流

1. **格式化流程**：

   ```
   用户触发 → extension.ts → formatLaTeXDocumentSync() → 格式化后的文本
   ```

2. **Linting 流程**：

   ```
   文档变更 → DiagnosticProvider → WASM lint() → JSON 诊断 → VS Code Diagnostics
   ```

## 文件结构

```
latex-ruff/
├── src/
│   └── extension.ts          # VS Code 扩展入口（约 1800 行）
├── latex-ruff-core/          # Rust 核心引擎
│   ├── Cargo.toml            # Rust 项目配置
│   ├── src/
│   │   ├── lib.rs            # WASM 导出入口
│   │   ├── parser.rs         # LaTeX 解析器
│   │   ├── linter.rs         # Linter 规则引擎
│   │   ├── validator.rs      # 引用验证器
│   │   └── rules/            # 规则定义
│   │       ├── mod.rs        # 规则模块入口
│   │       ├── deprecated.rs # 废弃命令规则
│   │       ├── math.rs       # 数学模式规则
│   │       └── packages.rs   # 包相关规则
│   └── pkg/                  # WASM 构建输出
├── docs/                     # 文档
└── test/                     # 测试文件
```

## 构建流程

### TypeScript 扩展

```bash
npm install
npm run compile
npm run build  # 打包 .vsix
```

### Rust WASM 模块

```bash
cd latex-ruff-core
cargo test                    # 运行 13 个单元测试
wasm-pack build --target web  # 构建 WASM
```

## 性能对比

| 操作 | TypeScript | Rust WASM | 提升 |
|:-----|:-----------|:----------|:-----|
| 解析 1000 行 | ~50ms | ~5ms | 10x |
| Linting | ~100ms | ~10ms | 10x |
| 引用验证 | ~80ms | ~8ms | 10x |

*注：数据为估算值，实际性能因硬件和文档复杂度而异。*
