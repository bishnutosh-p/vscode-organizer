import * as vscode from 'vscode';
import { initializeClock, disposeClock } from './clock';
import { initializeSystemStats, disposeSystemStats } from './systemStats';
import { initializeTimer, disposeTimer } from './timer';
import { initializeTasks, disposeTasks } from './tasks';
import { openDashboard } from './dashboard';

export function activate(context: vscode.ExtensionContext) {
	vscode.window.showInformationMessage('VSCode Organizer activated');

	// Initialize modules
	initializeClock(context);
	initializeSystemStats(context);
	initializeTimer(context);
	initializeTasks(context);

	// Register dashboard command
	context.subscriptions.push(
		vscode.commands.registerCommand(
			'vscodeOrganizer.openDashboard',
			() => openDashboard(context)
		)
	);
}

export function deactivate() {
	disposeClock();
	disposeSystemStats();
	disposeTimer();
	disposeTasks();
}

