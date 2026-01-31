
# VSCode Organizer

VSCode Organizer is a developer-centric productivity extension that provides a unified dashboard inside Visual Studio Code. It helps you manage your time, tasks, and system stats directly from the editor, boosting your workflow without leaving VS Code.

## Features

- **Unified Dashboard**: Access a customizable dashboard with time, system stats, and productivity tools.
- **Status Bar Widgets**: See clock, CPU, memory, timer, session, and task status at a glance.
- **Pomodoro & Custom Timers**: Start Pomodoro sessions or custom timers to stay focused.
- **Session Tracking**: Track your coding sessions and total time spent.
- **Task Management**: Create, update, and track tasks with priorities and due dates.
- **System Stats**: Monitor CPU and memory usage in real time.
- **Highly Configurable**: Adjust time format, date display, and more via settings.

## Getting Started

1. **Install**: Search for "VSCode Organizer" in the Extensions Marketplace and install it.
2. **Activate**: The extension activates automatically. You’ll see new widgets in the status bar.
3. **Open Dashboard**: Use the command palette (`Ctrl+Shift+P`), search for `VSCode Organizer: Open Dashboard`, and launch the dashboard.

## Extension Settings

This extension contributes the following settings:

- `vscodeOrganizer.showSeconds`: Show seconds in the clock (default: true)
- `vscodeOrganizer.use24HourFormat`: Use 24-hour time format (default: false)
- `vscodeOrganizer.showDate`: Show date in the status bar (default: true)
- `vscodeOrganizer.dateFormat`: Date format (`short`, `numeric`, `long`, `iso`)
- `vscodeOrganizer.separator`: Separator between widgets (default: `|`)
- `vscodeOrganizer.showCpuUsage`: Show CPU usage in the status bar (default: true)
- `vscodeOrganizer.showMemoryUsage`: Show memory usage in the status bar (default: true)
- `vscodeOrganizer.autoStartSession`: Automatically start session tracking (default: true)
- `vscodeOrganizer.useWorkspaceTaskStorage`: Store tasks in workspace instead of globally (default: false)

## Requirements

No additional requirements. Works on all platforms supported by VS Code.

## Known Issues

- No major issues reported. Please open an issue if you encounter any bugs.

## Release Notes

See [CHANGELOG.md](CHANGELOG.md) for details.

---

## Publishing to the VS Code Marketplace

1. Install [vsce](https://code.visualstudio.com/api/working-with-extensions/publishing-extension) globally:
	```sh
	npm install -g vsce
	```
2. Package your extension:
	```sh
	vsce package
	```
3. Publish (requires a publisher account):
	```sh
	vsce publish
	```

## Uploading to GitHub

1. **Initialize a Git repository** (if not already):
	```sh
	git init
	git add .
	git commit -m "Initial commit"
	```
2. **Create a new repository** on [GitHub](https://github.com/new).
3. **Add the remote and push**:
	```sh
	git remote add origin https://github.com/YOUR_USERNAME/vscode-organizer.git
	git branch -M main
	git push -u origin main
	```

---

**Enjoy using VSCode Organizer!**

### 1.0.1

Fixed issue #.

### 1.1.0

Added features X, Y, and Z.

---

## Following extension guidelines

Ensure that you've read through the extensions guidelines and follow the best practices for creating your extension.

* [Extension Guidelines](https://code.visualstudio.com/api/references/extension-guidelines)

## Working with Markdown

You can author your README using Visual Studio Code. Here are some useful editor keyboard shortcuts:

* Split the editor (`Cmd+\` on macOS or `Ctrl+\` on Windows and Linux).
* Toggle preview (`Shift+Cmd+V` on macOS or `Shift+Ctrl+V` on Windows and Linux).
* Press `Ctrl+Space` (Windows, Linux, macOS) to see a list of Markdown snippets.

## For more information

* [Visual Studio Code's Markdown Support](http://code.visualstudio.com/docs/languages/markdown)
* [Markdown Syntax Reference](https://help.github.com/articles/markdown-basics/)

**Enjoy!**
