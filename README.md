# LaTeX Align Indent (latex-ruff)

<div align="center">

[![VS Code](https://img.shields.io/badge/VS%20Code-1.105.0+-blue?logo=visualstudiocode)](https://code.visualstudio.com/)
[![Rust](https://img.shields.io/badge/Rust-Core%20Engine-orange?logo=rust)](https://www.rust-lang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**A high-performance LaTeX formatter and linter for VS Code, inspired by [Ruff](https://github.com/astral-sh/ruff).**

[中文文档](README_zh.md) | [Documentation](docs/)

</div>

---

## ✨ Highlights

- 🚀 **Hybrid Architecture**: TypeScript for formatting + Rust core for high-speed linting
- 📐 **Smart Alignment**: Auto-align tabular environments with full-width character support
- 🔍 **Linter Rules**: Detect deprecated commands, undefined references, and style issues
- ⚡ **Fast Parsing**: Rust-powered LaTeX parser for large multi-file projects

## Requirements

- VS Code 1.105.0 or newer
- (Optional) Rust toolchain for building the core engine

## Installation

1. Open **Visual Studio Code**.
2. Go to the **Extensions** view (`Ctrl+Shift+X`).
3. Search for `latex-align-indent`.
4. Click **Install**.

## Architecture

```
latex-ruff/
├── src/extension.ts      # VS Code extension (TypeScript)
├── latex-ruff-core/      # High-performance Rust core
│   ├── src/lib.rs        # WASM entry points
│   ├── src/parser.rs     # LaTeX parser
│   ├── src/linter.rs     # Linting rules engine
│   └── src/validator.rs  # Reference validator
└── docs/                 # Detailed documentation
```

See [docs/architecture.md](docs/architecture.md) for the full architecture diagram.

## How it Works

### Formatting (TypeScript)

The extension formats LaTeX documents in a multi-step process:

1. **Preprocessing**: Removes trailing whitespace and limits consecutive blank lines.
2. **Environment Handling**: Detects `\begin{...}` / `\end{...}` tags and handles line breaks.
3. **Brace Formatting**: Applies indentation to multi-line braces, including nested braces.
4. **Alignment**: Aligns columns in tabular environments based on `&` delimiters.
5. **Indentation**: Re-calculates indentation based on environment nesting.

### Linting (Rust Core)

The Rust engine provides high-performance linting:

| Rule | Code | Description |
|:-----|:-----|:------------|
| Deprecated `\bf` | D001 | Use `\textbf{}` instead |
| Deprecated `\it` | D002 | Use `\textit{}` instead |
| Use align over eqnarray | E001 | Better spacing with `align` |
| Display math style | M001 | Use `\[ \]` over `$$ $$` |
| Undefined reference | R001 | `\ref{}` to undefined label |
| Unused label | R002 | Defined but never referenced |
| Duplicate label | R003 | Same label defined twice |

## Key Features

### Automatic Alignment for Tabular Environments

- Aligns `align`, `tabular`, `array`, `alignat`, `gather`, `multline`, etc.
- Accurately calculates width for full-width (double-byte) characters.
- Supports column alignment based on `&` delimiters.

### Indentation Handling

- Automatic indentation within LaTeX environments.
- Respects VS Code's `tabSize` / `insertSpaces` settings.
- Supports indentation for nested `\begin{}`/`\end{}` blocks.
- **Supports indentation inside braces of `\foreach` loops.**

### Brace Formatting

- **Automatic indentation for multi-line braces.**
- Supports loop commands like `\foreach` and `\pgffor`.
- Adjusts spacing around braces.

### Environment Line Break Handling

- **Automatically inserts line breaks before `\begin{}`/`\end{}`.**
- Configurable to not break after `\begin{}` or `\end{}`.

## Usage

### Basic Usage

1. Open a LaTeX file.
2. Press `Ctrl+Shift+I` (Windows/Linux) or `Cmd+Shift+I` (Mac).
3. Or right-click and select "Format Document".
4. Or search for "Format Document" in the Command Palette (`Ctrl+Shift+P`).

### Format on Save

Set `latex-align-indent.formatOnSave` to `true` in your settings:

```json
{
  "latex-align-indent.formatOnSave": true
}
```

## Configuration Options

### Basic Settings

| Setting | Default | Description |
|:--------|:--------|:------------|
| `formatOnSave` | `false` | Format automatically on save |
| `alignEnvironments` | `true` | Align tabular environments |
| `indentEnvironments` | `true` | Indent environments |
| `indentInsideEnvironments` | `true` | Indent content inside environments |

### Braces and Indentation

| Setting | Default | Description |
|:--------|:--------|:------------|
| `formatBraces` | `true` | Format braces |
| `breakBeforeEnvironments` | `false` | Insert line break before `\begin{}`/`\end{}` |

### Whitespace and Line Handling

| Setting | Default | Description |
|:--------|:--------|:------------|
| `trimTrailingWhitespace` | `true` | Remove trailing whitespace |
| `maxConsecutiveBlankLines` | `1` | Maximum consecutive blank lines |
| `preserveBlankLines` | `true` | Preserve blank lines |
| `maxLineLength` | `0` | Maximum line length (0 to disable) |

### TikZ / PGFPlots

| Setting | Default | Description |
|:--------|:--------|:------------|
| `skipTikz` | `false` | Skip formatting for `tikzpicture` / `pgfplots` |

## Supported Environments

### Tabular Environments (Alignment Targets)

- `align` / `align*`
- `tabular` / `tabular*`
- `array` / `array*`
- `alignat` / `alignat*`
- `gather` / `gather*`
- `multline` / `multline*`
- `eqnarray` / `eqnarray*`

### Indentation Targets

- All LaTeX environments (`\begin{}`/`\end{}`)
- Braces in `\foreach` loops
- General multi-line braces

## Building from Source

### TypeScript Extension

```bash
npm install
npm run compile
```

### Rust Core (WASM)

```bash
cd latex-ruff-core
cargo test                    # Run tests
wasm-pack build --target web  # Build WASM
```

## Contributing

Contributions are welcome! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for details.

## Roadmap

See [Feature Roadmap](docs/roadmap.md) for planned features:

- ✅ Deprecated command checks (D001-D008)
- ✅ Reference validation (R001-R003)
- 🔄 Package consistency checks
- 🔄 Import sorting
- 🔄 Configuration file support (`latex-ruff.toml`)

## License

MIT License - see [LICENSE](LICENSE) for details.
