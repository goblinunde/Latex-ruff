# latex-ruff TODO

> Rust-TypeScript 混合架构 LaTeX 工具 - 开发路线图

---

## 🎯 核心目标

**打造高性能 LaTeX Linter + Formatter，同时提供：**

1. **CLI 工具** - 终端/CI 使用
2. **VS Code 扩展** - 编辑器集成
3. **LSP 服务器** - 多编辑器支持

---

## 📦 架构设计

```
┌─────────────────────────────────────────────────────────────┐
│                      用户界面层                              │
├──────────────────┬──────────────────┬───────────────────────┤
│  CLI (Rust)      │  VS Code (TS)    │  LSP Server (Rust)    │
│  latex-ruff      │  extension.ts    │  latex-ruff-lsp       │
├──────────────────┴──────────────────┴───────────────────────┤
│                      核心引擎层                              │
│                   latex-ruff-core (Rust)                    │
│  ┌─────────┐  ┌─────────┐  ┌───────────┐  ┌──────────────┐  │
│  │ Parser  │  │ Linter  │  │ Validator │  │  Formatter   │  │
│  └─────────┘  └─────────┘  └───────────┘  └──────────────┘  │
├─────────────────────────────────────────────────────────────┤
│                      输出层                                  │
│  WASM (浏览器/VS Code)  │  Native Binary (CLI/LSP)          │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔧 阶段一：Rust-TypeScript 集成 [优先级: ⭐⭐⭐]

### 1.1 WASM 绑定完善

- [x] 基础 WASM 构建 (`wasm-pack build`)
- [ ] TypeScript 类型定义优化 (`*.d.ts` 完善)
- [ ] 错误边界处理 (WASM panic → JS Error 优雅降级)
- [ ] 异步加载优化 (Web Worker 隔离)
- [ ] 内存管理 (避免内存泄漏)

### 1.2 兼容性与稳定性

- [ ] **版本协议**

  ```typescript
  interface WasmBridge {
    version: string;           // WASM 模块版本
    apiVersion: number;        // API 版本号
    isCompatible(): boolean;   // 版本兼容性检查
  }
  ```

- [ ] **降级策略** - WASM 加载失败时回退到纯 TS
- [ ] **健康检查** - 定期验证 WASM 模块状态
- [ ] **超时控制** - 长时间运行的 lint 任务超时处理
- [ ] **资源隔离** - 防止单个文件 lint 影响整体性能

### 1.3 数据交换层

```typescript
// shared-types.ts - TS 和 Rust 共享的类型定义
interface DiagnosticDTO {
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
  severity: 'error' | 'warning' | 'info' | 'hint';
  code: string;
  message: string;
  suggestion?: string;
}

interface LintRequest {
  source: string;
  config: LintConfig;
  uri?: string;
}

interface LintResponse {
  diagnostics: DiagnosticDTO[];
  parseTime: number;
  lintTime: number;
}
```

- [ ] 定义 JSON Schema 规范
- [ ] TypeScript 接口与 Rust 结构体代码生成
- [ ] Serde 序列化性能优化
- [ ] 压缩传输 (大文件场景)

### 1.4 调试与监控

- [ ] WASM 性能 Profiling
- [ ] TS ↔ WASM 调用追踪
- [ ] 错误上报机制

---

## 📝 阶段二：TypeScript 功能强化 [优先级: ⭐⭐⭐]

### 2.1 代码重构

当前 `extension.ts` 约 1800 行，需要模块化拆分：

```
src/
├── extension.ts           # 入口 (~100 行)
├── formatting/
│   ├── index.ts           # 格式化统一入口
│   ├── alignment.ts       # alignTabular, getDisplayWidth
│   ├── indentation.ts     # 缩进处理
│   ├── braces.ts          # formatBraces, findBracePairs
│   ├── environments.ts    # 环境处理
│   └── whitespace.ts      # 空白处理
├── diagnostics/
│   ├── provider.ts        # DiagnosticProvider
│   ├── mismatch.ts        # 环境不匹配检测
│   └── rust-bridge.ts     # 调用 WASM linter
├── config/
│   ├── settings.ts        # VS Code 设置读取
│   └── toml-parser.ts     # latex-ruff.toml 解析
├── commands/
│   ├── format.ts          # 格式化命令
│   └── lint.ts            # Lint 命令
└── utils/
    ├── logger.ts          # 日志工具
    └── debounce.ts        # 防抖工具
```

- [ ] 拆分 `extension.ts` 为多个模块
- [ ] 统一导出入口
- [ ] 移除重复代码

### 2.2 格式化引擎增强

| 功能 | 描述 | 优先级 |
|:-----|:-----|:------:|
| **环境嵌套优化** | 正确处理嵌套 `align` 内 `cases` | ⭐⭐⭐ |
| **注释保留** | 格式化时保留行尾注释位置 | ⭐⭐ |
| **多列对齐** | 支持多 `&` 分隔符复杂表格 | ⭐⭐ |
| **条件对齐** | `\if...\else...\fi` 块对齐 | ⭐ |
| **自定义环境** | 用户定义的对齐环境 | ⭐⭐ |

### 2.3 性能优化

- [ ] **虚拟文档** - 大文件分块处理
- [ ] **防抖优化** - 合并快速连续触发的格式化
- [ ] **缓存机制** - 缓存 `findEnvironments` 结果
- [ ] **惰性计算** - 只计算可视区域的格式化
- [ ] **Web Worker** - 后台线程格式化

### 2.4 错误处理增强

- [ ] 更友好的错误消息
- [ ] 格式化回滚机制 (出错时恢复原状)
- [ ] 部分格式化 (只格式化正确解析的部分)

### 2.5 新功能

- [ ] **范围格式化** - 只格式化选中区域
- [ ] **格式化预览** - 显示修改前后对比
- [ ] **格式化历史** - 撤销最近的格式化
- [ ] **导入排序** - `\usepackage` 自动排序分组
- [ ] **章节折叠** - 基于 `\section` 的代码折叠

---

## 💻 阶段三：CLI 工具 [优先级: ⭐⭐⭐]

### 3.1 项目结构

```
latex-ruff-cli/
├── Cargo.toml
├── src/
│   ├── main.rs           # 入口
│   ├── commands/         # 子命令
│   │   ├── lint.rs
│   │   ├── check.rs
│   │   ├── format.rs
│   │   └── init.rs
│   ├── output/           # 输出格式
│   │   ├── text.rs
│   │   ├── json.rs
│   │   └── sarif.rs
│   └── config.rs         # 配置解析
└── tests/
```

### 3.2 命令设计

```bash
# Linting
latex-ruff lint thesis.tex              # 单文件
latex-ruff lint src/                    # 整个目录
latex-ruff lint --select D,R,E          # 选择规则
latex-ruff lint --ignore D008           # 忽略规则

# 检查并修复
latex-ruff check *.tex                  # 检查
latex-ruff check --fix *.tex            # 自动修复
latex-ruff check --fix --unsafe *.tex   # 包括不安全修复

# 格式化
latex-ruff format document.tex          # 格式化
latex-ruff format --check *.tex         # 只检查不修改
latex-ruff format --diff *.tex          # 显示差异

# 项目初始化
latex-ruff init                         # 创建 latex-ruff.toml

# 其他
latex-ruff --version
latex-ruff --help
latex-ruff explain D001                 # 解释规则
```

### 3.3 输出格式

- [ ] **Text** - 人类可读 (默认)
- [ ] **JSON** - 程序化处理
- [ ] **SARIF** - GitHub/GitLab CI 集成
- [ ] **GitHub Actions** - 注解格式

### 3.4 配置文件

```toml
# latex-ruff.toml
[project]
name = "my-thesis"
latex-dialect = "xelatex"

[lint]
select = ["D", "R", "E", "M"]
ignore = ["D008"]

[format]
line-length = 100
indent = 2
align-environments = true

[files]
include = ["src/**/*.tex"]
exclude = ["**/generated/**"]
```

### 3.5 CI/CD 集成

- [ ] GitHub Actions 模板
- [ ] GitLab CI 模板
- [ ] Pre-commit hook
- [ ] Exit code 标准化

---

## 🧩 阶段四：VS Code 扩展增强 [优先级: ⭐⭐⭐]

### 4.1 Linting 集成

- [ ] 实时诊断 (onChange + debounce)
- [ ] 保存时诊断 (onSave)
- [ ] 问题面板显示
- [ ] 诊断严重程度映射 (Rust severity → VS Code severity)

### 4.2 Quick Fix

- [ ] D001-D008: 一键替换废弃命令
- [ ] M001: `$$ $$` → `\[ \]` 转换
- [ ] R003: 重命名重复标签
- [ ] 批量修复 (Fix All)

### 4.3 Code Actions

- [ ] 添加缺失的 `\usepackage`
- [ ] 移除未使用的标签
- [ ] 转换数学环境
- [ ] 提取为命令/环境

### 4.4 编辑器增强

- [ ] **状态栏** - 显示诊断数量、Linter 状态
- [ ] **CodeLens** - 标签引用计数
- [ ] **Hover 信息** - 标签定义预览
- [ ] **Breadcrumb** - 章节导航
- [ ] **Outline** - 文档结构树

### 4.5 命令面板

- [ ] `latex-ruff: Lint Document`
- [ ] `latex-ruff: Fix All Issues`
- [ ] `latex-ruff: Restart Linter`
- [ ] `latex-ruff: Show Rule Documentation`
- [ ] `latex-ruff: Open Output Channel`

---

## 🌐 阶段五：LSP 服务器 [优先级: ⭐⭐]

### 5.1 基础实现

- [ ] 使用 `tower-lsp` crate
- [ ] `textDocument/publishDiagnostics`
- [ ] `textDocument/didOpen/didChange/didSave`

### 5.2 高级功能

- [ ] `textDocument/codeAction` - Quick Fix
- [ ] `textDocument/formatting` - 格式化
- [ ] `textDocument/definition` - 跳转到标签定义
- [ ] `textDocument/references` - 查找引用
- [ ] `textDocument/rename` - 重命名标签
- [ ] `textDocument/completion` - 标签/命令补全

### 5.3 编辑器支持

- [ ] Neovim (nvim-lspconfig)
- [ ] Emacs (lsp-mode / eglot)
- [ ] Sublime Text (LSP package)

---

## 🚀 阶段六：性能优化 [优先级: ⭐⭐]

### Rust 端

- [ ] **并行 Linting** - Rayon 多文件并行
- [ ] **增量解析** - 只重解析变更
- [ ] **缓存层** - LRU 缓存已解析文档
- [ ] **SIMD** - memchr 加速搜索

### TypeScript 端

- [ ] **惰性加载** - 按需加载 WASM
- [ ] **分块处理** - 大文件分块格式化
- [ ] **Worker 线程** - 后台格式化/lint

---

## 📋 规则扩展

### 已实现

- [x] D001-D008: 废弃命令
- [x] E001: eqnarray → align
- [x] M001: $$ → \[ \]
- [x] R001-R003: 引用验证

### 计划中

| 代码 | 描述 | 优先级 |
|:-----|:-----|:------:|
| R004 | 未定义 citation | ⭐⭐⭐ |
| R005 | 未使用 bib 条目 | ⭐⭐ |
| P001 | 缺失包 | ⭐⭐⭐ |
| P002 | 包冲突 | ⭐ |
| W001-003 | 空白规则 | ⭐ |
| F001 | 格式化一致性 | ⭐⭐ |

---

## 📅 里程碑

| 版本 | 目标 | 状态 |
|:-----|:-----|:----:|
| v0.2.0 | Rust 核心引擎 | ✅ |
| v0.3.0 | WASM-TS 集成 + 兼容性 | 🔄 |
| v0.4.0 | TS 模块化重构 | 📋 |
| v0.5.0 | CLI Alpha | 📋 |
| v0.6.0 | VS Code 增强 | 📋 |
| v0.7.0 | LSP 服务器 | 📋 |
| v1.0.0 | 稳定发布 | 📋 |
