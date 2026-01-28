# 开发指南 / Development Guide

本文档介绍如何克隆、编译和开发 latex-ruff 项目。

---

## 系统要求

| 工具 | 最低版本 | 安装命令 (Fedora) |
|:-----|:---------|:------------------|
| Node.js | 18.x | `sudo dnf install nodejs` |
| npm | 9.x | 随 Node.js 安装 |
| Rust | 1.70+ | `curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \| sh` |
| wasm-pack | 0.12+ | `cargo install wasm-pack` |
| VS Code | 1.105+ | [下载页面](https://code.visualstudio.com/) |

---

## 快速开始

### 1. 克隆仓库

```bash
git clone https://github.com/YOUR_USERNAME/Latex-ruff.git
cd Latex-ruff
```

### 2. 安装依赖

```bash
# Node.js 依赖
npm install

# Rust 工具链 (如未安装)
rustup target add wasm32-unknown-unknown
cargo install wasm-pack
```

### 3. 编译项目

```bash
# TypeScript 扩展
npm run compile

# Rust WASM 模块
cd latex-ruff-core
cargo build
wasm-pack build --target web
cd ..
```

### 4. 运行测试

```bash
# TypeScript 测试
npm test

# Rust 测试
cd latex-ruff-core
cargo test
```

### 5. 启动开发模式

在 VS Code 中按 `F5` 启动扩展开发宿主。

---

## 项目结构

```
Latex-ruff/
├── src/                      # TypeScript 源码
│   └── extension.ts          # 扩展入口 (~1800 行)
├── latex-ruff-core/          # Rust 核心引擎
│   ├── Cargo.toml            # Rust 项目配置
│   ├── src/
│   │   ├── lib.rs            # WASM 导出
│   │   ├── parser.rs         # LaTeX 解析器
│   │   ├── linter.rs         # Linter 引擎
│   │   ├── validator.rs      # 引用验证
│   │   └── rules/            # 规则定义
│   └── pkg/                  # WASM 构建输出
├── test/                     # 测试文件
├── docs/                     # 文档
├── package.json              # npm 配置
├── tsconfig.json             # TypeScript 配置
└── TODO.md                   # 开发路线图
```

---

## 开发工作流

### TypeScript 开发

```bash
# 监听模式编译
npm run watch

# 单次编译
npm run compile

# 代码检查
npm run lint
```

在 VS Code 中：

1. 按 `F5` 启动扩展开发宿主
2. 在新窗口中打开 `.tex` 文件测试
3. 修改代码后，按 `Ctrl+Shift+F5` 重新加载

### Rust 开发

```bash
cd latex-ruff-core

# 检查编译
cargo check

# 运行测试
cargo test

# 运行单个测试
cargo test test_deprecated_bf

# 查看测试输出
cargo test -- --nocapture

# 构建 WASM
wasm-pack build --target web

# 构建优化版本
wasm-pack build --target web --release
```

### 调试 Rust

在 `Cargo.toml` 中添加：

```toml
[profile.dev]
debug = true
```

使用 `println!` 或 `dbg!` 宏调试：

```rust
dbg!(&parsed_document);
```

---

## WASM 集成

### 构建 WASM

```bash
cd latex-ruff-core
wasm-pack build --target web
```

生成文件：

- `pkg/latex_ruff_core.js` - JavaScript 绑定
- `pkg/latex_ruff_core_bg.wasm` - WASM 二进制
- `pkg/latex_ruff_core.d.ts` - TypeScript 类型

### 在 TypeScript 中使用

```typescript
// 导入 WASM 模块
import init, { lint, validate_references } from './latex-ruff-core/pkg';

// 初始化
await init();

// 调用 Rust 函数
const diagnostics = lint(source, '{}');
const refs = validate_references(source);
```

---

## 打包发布

### 本地打包

```bash
# 安装 vsce
npm install -g @vscode/vsce

# 打包 .vsix
vsce package
```

生成 `latex-align-indent-x.x.x.vsix`。

### 本地安装测试

```bash
code --install-extension latex-align-indent-*.vsix
```

---

## 常见问题

### Q: `wasm-pack` 命令找不到？

```bash
# 添加 cargo bin 到 PATH
export PATH="$HOME/.cargo/bin:$PATH"

# 或者永久添加
echo 'export PATH="$HOME/.cargo/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

### Q: Rust 编译报错 `wasm32-unknown-unknown` target not found？

```bash
rustup target add wasm32-unknown-unknown
```

### Q: npm install 失败？

```bash
# 清理缓存
rm -rf node_modules package-lock.json
npm cache clean --force
npm install
```

### Q: VS Code 调试无反应？

检查 `.vscode/launch.json` 配置：

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Extension",
      "type": "extensionHost",
      "request": "launch",
      "args": ["--extensionDevelopmentPath=${workspaceFolder}"],
      "outFiles": ["${workspaceFolder}/out/**/*.js"]
    }
  ]
}
```

---

## 代码规范

### TypeScript

- 使用 4 空格缩进
- 使用 `async/await` 而非回调
- 类型注解必须明确

### Rust

- 遵循 `cargo fmt` 格式化
- 使用 `cargo clippy` 检查
- 注释使用 `// 💡` 解释设计决策
- 错误处理使用 `Result<T, E>` + `?`

---

## 贡献流程

1. Fork 仓库
2. 创建功能分支: `git checkout -b feature/my-feature`
3. 提交更改: `git commit -m "feat: add new feature"`
4. 推送: `git push origin feature/my-feature`
5. 创建 Pull Request

### Commit 规范

```
feat: 新功能
fix: 修复 bug
docs: 文档更新
style: 代码格式
refactor: 重构
test: 测试
chore: 构建/工具
```

---

## 有用的命令

```bash
# 查看 Rust 文档
cd latex-ruff-core && cargo doc --open

# 性能分析
cargo build --release
perf record ./target/release/...
perf report

# WASM 大小分析
wasm-opt -Os pkg/latex_ruff_core_bg.wasm -o optimized.wasm
ls -lh pkg/*.wasm optimized.wasm
```
