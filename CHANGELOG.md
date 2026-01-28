# Change Log

All notable changes to the "latex-align-indent" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## [Unreleased]

- Determine indentation using VS Code's `tabSize` / `insertSpaces` settings
- Allow skipping formatting for `tikzpicture` / `pgfplots` environments via `latex-align-indent.skipTikz`
- Preserve arguments of `\\begin{...}[...]` and `\\begin{...}{...}` without line breaking
- Corrected brace block indentation to follow standard block style
- Use VS Code's standard `WorkspaceEdit` for format on save to reduce side effects
