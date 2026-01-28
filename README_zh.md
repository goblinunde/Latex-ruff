# LaTeX Align Indent (latex-ruff)

<div align="center">

[![VS Code](https://img.shields.io/badge/VS%20Code-1.105.0+-blue?logo=visualstudiocode)](https://code.visualstudio.com/)
[![Rust](https://img.shields.io/badge/Rust-核心引擎-orange?logo=rust)](https://www.rust-lang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**高性能 LaTeX 格式化器和 Linter，灵感来自 [Ruff](https://github.com/astral-sh/ruff)。**

[English](README.md) | [详细文档](docs/)

</div>

---

## ✨ 特性亮点

- 🚀 **混合架构**：TypeScript 格式化 + Rust 高速 Linting
- 📐 **智能对齐**：自动对齐表格环境，支持全角字符
- 🔍 **Linter 规则**：检测废弃命令、未定义引用、代码风格问题
- ⚡ **快速解析**：Rust 驱动的 LaTeX 解析器，适用于大型多文件项目

## 系统要求

- VS Code 1.105.0 或更高版本
- （可选）Rust 工具链用于构建核心引擎

## 安装

1. 打开 **Visual Studio Code**
2. 进入 **扩展** 视图 (`Ctrl+Shift+X`)
3. 搜索 `latex-align-indent`
4. 点击 **安装**

## 项目架构

```
latex-ruff/
├── src/extension.ts      # VS Code 扩展 (TypeScript)
├── latex-ruff-core/      # 高性能 Rust 核心
│   ├── src/lib.rs        # WASM 入口点
│   ├── src/parser.rs     # LaTeX 解析器
│   ├── src/linter.rs     # Linting 规则引擎
│   └── src/validator.rs  # 引用验证器
└── docs/                 # 详细文档
```

详细架构请参阅 [docs/architecture.md](docs/architecture.md)。

## 工作原理

### 格式化（TypeScript）

扩展通过多步骤流程格式化 LaTeX 文档：

1. **预处理**：移除行尾空白，限制连续空行数量
2. **环境处理**：检测 `\begin{...}` / `\end{...}` 标签并处理换行
3. **括号格式化**：为多行括号应用缩进，包括嵌套括号
4. **对齐**：根据 `&` 分隔符对齐表格环境中的列
5. **缩进**：根据环境嵌套重新计算缩进

### Linting（Rust 核心）

Rust 引擎提供高性能 Linting：

| 规则 | 代码 | 描述 |
|:-----|:-----|:-----|
| 废弃的 `\bf` | D001 | 应使用 `\textbf{}` |
| 废弃的 `\it` | D002 | 应使用 `\textit{}` |
| 使用 align 替代 eqnarray | E001 | `align` 环境间距更好 |
| 显示数学模式风格 | M001 | 使用 `\[ \]` 替代 `$$ $$` |
| 未定义的引用 | R001 | `\ref{}` 引用了未定义的标签 |
| 未使用的标签 | R002 | 定义了但从未被引用 |
| 重复的标签 | R003 | 同一标签被定义多次 |

## 核心功能

### 表格环境自动对齐

- 对齐 `align`、`tabular`、`array`、`alignat`、`gather`、`multline` 等环境
- 准确计算全角（双字节）字符宽度
- 支持基于 `&` 分隔符的列对齐

### 缩进处理

- LaTeX 环境内自动缩进
- 尊重 VS Code 的 `tabSize` / `insertSpaces` 设置
- 支持嵌套 `\begin{}`/`\end{}` 块的缩进
- **支持 `\foreach` 循环括号内的缩进**

### 括号格式化

- **多行括号自动缩进**
- 支持 `\foreach` 和 `\pgffor` 等循环命令
- 调整括号周围的空格

### 环境换行处理

- **在 `\begin{}`/`\end{}` 前自动插入换行**
- 可配置是否在 `\begin{}` 或 `\end{}` 后换行

## 使用方法

### 基本使用

1. 打开一个 LaTeX 文件
2. 按 `Ctrl+Shift+I` (Windows/Linux) 或 `Cmd+Shift+I` (Mac)
3. 或右键点击选择 "格式化文档"
4. 或在命令面板中搜索 "Format Document" (`Ctrl+Shift+P`)

### 保存时自动格式化

在设置中将 `latex-align-indent.formatOnSave` 设为 `true`：

```json
{
  "latex-align-indent.formatOnSave": true
}
```

## 配置选项

### 基本设置

| 设置 | 默认值 | 描述 |
|:-----|:-------|:-----|
| `formatOnSave` | `false` | 保存时自动格式化 |
| `alignEnvironments` | `true` | 对齐表格环境 |
| `indentEnvironments` | `true` | 缩进环境 |
| `indentInsideEnvironments` | `true` | 缩进环境内容 |

### 括号和缩进

| 设置 | 默认值 | 描述 |
|:-----|:-------|:-----|
| `formatBraces` | `true` | 格式化括号 |
| `breakBeforeEnvironments` | `false` | 在 `\begin{}`/`\end{}` 前插入换行 |

### 空白和行处理

| 设置 | 默认值 | 描述 |
|:-----|:-------|:-----|
| `trimTrailingWhitespace` | `true` | 移除行尾空白 |
| `maxConsecutiveBlankLines` | `1` | 最大连续空行数 |
| `preserveBlankLines` | `true` | 保留空行 |
| `maxLineLength` | `0` | 最大行长度（0 禁用） |

### TikZ / PGFPlots

| 设置 | 默认值 | 描述 |
|:-----|:-------|:-----|
| `skipTikz` | `false` | 跳过 `tikzpicture` / `pgfplots` 环境的格式化 |

## 支持的环境

### 表格环境（对齐目标）

- `align` / `align*`
- `tabular` / `tabular*`
- `array` / `array*`
- `alignat` / `alignat*`
- `gather` / `gather*`
- `multline` / `multline*`
- `eqnarray` / `eqnarray*`

### 缩进目标

- 所有 LaTeX 环境 (`\begin{}`/`\end{}`)
- `\foreach` 循环中的括号
- 通用多行括号

## 从源码构建

### TypeScript 扩展

```bash
npm install
npm run compile
```

### Rust 核心（WASM）

```bash
cd latex-ruff-core
cargo test                    # 运行测试
wasm-pack build --target web  # 构建 WASM
```

## 贡献

欢迎贡献！请参阅 [CONTRIBUTING.md](CONTRIBUTING.md) 了解详情。

## 路线图

查看 [功能路线图](docs/roadmap.md) 了解计划中的功能：

- ✅ 废弃命令检查 (D001-D008)
- ✅ 引用验证 (R001-R003)
- 🔄 包一致性检查
- 🔄 导入排序
- 🔄 配置文件支持 (`latex-ruff.toml`)

## 许可证

MIT 许可证 - 详见 [LICENSE](LICENSE)。
