import * as vscode from 'vscode';

let timerStatusBar: vscode.StatusBarItem;
let sessionStatusBar: vscode.StatusBarItem;

// Timer state
let timerInterval: NodeJS.Timeout | undefined;
let timerEndTime: number | undefined;
let timerMode: 'pomodoro-work' | 'pomodoro-break' | 'custom' | 'stopped' = 'stopped';
let pomodoroCount = 0;

// Session tracking
let sessionInterval: NodeJS.Timeout | undefined;
let sessionStartTime: number | undefined;
let totalSessionTime = 0; // in seconds
let isSessionActive = false;

export function initializeTimer(context: vscode.ExtensionContext) {
	// Timer status bar
	timerStatusBar = vscode.window.createStatusBarItem(
		vscode.StatusBarAlignment.Left,
		97
	);
	timerStatusBar.command = 'vscodeOrganizer.openDashboard';
	context.subscriptions.push(timerStatusBar);

	// Session status bar
	sessionStatusBar = vscode.window.createStatusBarItem(
		vscode.StatusBarAlignment.Left,
		96
	);
	sessionStatusBar.command = 'vscodeOrganizer.openDashboard';
	context.subscriptions.push(sessionStatusBar);

	// Load saved session time
	totalSessionTime = context.globalState.get<number>('totalSessionTime', 0);

	// Auto-start session tracking if enabled
	const config = vscode.workspace.getConfiguration('vscodeOrganizer');
	if (config.get<boolean>('autoStartSession', true)) {
		startSession(context);
	}

	updateTimerDisplay();
	updateSessionDisplay();
}

// ===== POMODORO TIMER =====

export function startPomodoro(context: vscode.ExtensionContext) {
	const config = vscode.workspace.getConfiguration('vscodeOrganizer');
	const workDuration = config.get<number>('pomodoroWorkDuration', 25);
	
	timerMode = 'pomodoro-work';
	pomodoroCount++;
	startTimer(workDuration * 60, context);
	
	vscode.window.showInformationMessage(`Pomodoro #${pomodoroCount} started - Focus for ${workDuration} minutes!`);
}

function startPomodoroBreak(context: vscode.ExtensionContext) {
	const config = vscode.workspace.getConfiguration('vscodeOrganizer');
	const breakDuration = config.get<number>('pomodoroBreakDuration', 5);
	
	timerMode = 'pomodoro-break';
	startTimer(breakDuration * 60, context);
	
	vscode.window.showInformationMessage(`Break time! Relax for ${breakDuration} minutes.`);
}

// ===== CUSTOM TIMER =====

export async function startCustomTimer(context: vscode.ExtensionContext) {
	const input = await vscode.window.showInputBox({
		prompt: 'Enter duration in minutes',
		placeHolder: 'e.g., 15',
		validateInput: (value) => {
			const num = parseInt(value);
			if (isNaN(num) || num <= 0 || num > 1440) {
				return 'Please enter a valid number between 1 and 1440';
			}
			return null;
		}
	});

	if (input) {
		const minutes = parseInt(input);
		timerMode = 'custom';
		startTimer(minutes * 60, context);
		vscode.window.showInformationMessage(`Custom timer started - ${minutes} minutes`);
	}
}

// ===== CORE TIMER LOGIC =====

function startTimer(seconds: number, context: vscode.ExtensionContext) {
	stopTimer();
	
	timerEndTime = Date.now() + (seconds * 1000);
	timerStatusBar.show();
	
	timerInterval = setInterval(() => {
		const remaining = Math.floor((timerEndTime! - Date.now()) / 1000);
		
		if (remaining <= 0) {
			onTimerComplete(context);
		} else {
			updateTimerDisplay();
		}
	}, 1000);
	
	updateTimerDisplay();
}

export function stopTimer() {
	if (timerInterval) {
		clearInterval(timerInterval);
		timerInterval = undefined;
	}
	timerEndTime = undefined;
	timerMode = 'stopped';
	timerStatusBar.hide();
}

function onTimerComplete(context: vscode.ExtensionContext) {
	stopTimer();
	
	const config = vscode.workspace.getConfiguration('vscodeOrganizer');
	const showNotifications = config.get<boolean>('showTimerNotifications', true);
	
	if (timerMode === 'pomodoro-work') {
		if (showNotifications) {
			vscode.window.showInformationMessage(
				'Pomodoro complete! Time for a break.',
				'Start Break',
				'Skip'
			).then(choice => {
				if (choice === 'Start Break') {
					startPomodoroBreak(context);
				}
			});
		}
	} else if (timerMode === 'pomodoro-break') {
		if (showNotifications) {
			vscode.window.showInformationMessage(
				'Break over! Ready for another Pomodoro?',
				'Start Pomodoro',
				'Skip'
			).then(choice => {
				if (choice === 'Start Pomodoro') {
					startPomodoro(context);
				}
			});
		}
	} else if (timerMode === 'custom') {
		if (showNotifications) {
			vscode.window.showInformationMessage('Timer complete!');
		}
	}
	
	timerMode = 'stopped';
}

function updateTimerDisplay() {
	if (!timerEndTime || timerMode === 'stopped') {
		timerStatusBar.hide();
		return;
	}
	
	const remaining = Math.floor((timerEndTime - Date.now()) / 1000);
	const minutes = Math.floor(remaining / 60);
	const seconds = remaining % 60;
	
	let prefix = '';
	if (timerMode === 'pomodoro-work') {
		prefix = 'Focus';
	} else if (timerMode === 'pomodoro-break') {
		prefix = 'Break';
	} else {
		prefix = 'Timer';
	}
	
	timerStatusBar.text = `${prefix} ${minutes}:${seconds.toString().padStart(2, '0')}`;
	timerStatusBar.tooltip = `${prefix} - ${minutes}m ${seconds}s remaining`;
	timerStatusBar.show();
}

// ===== SESSION TRACKING =====

export function startSession(context: vscode.ExtensionContext) {
	if (isSessionActive) {
		return;
	}
	
	isSessionActive = true;
	sessionStartTime = Date.now();
	sessionStatusBar.show();
	
	sessionInterval = setInterval(() => {
		updateSessionDisplay();
		// Save session time every minute
		if (sessionStartTime) {
			const currentSession = Math.floor((Date.now() - sessionStartTime) / 1000);
			context.globalState.update('totalSessionTime', totalSessionTime + currentSession);
		}
	}, 1000);
	
	updateSessionDisplay();
}

export function stopSession(context: vscode.ExtensionContext) {
	if (!isSessionActive) {
		return;
	}
	
	if (sessionInterval) {
		clearInterval(sessionInterval);
		sessionInterval = undefined;
	}
	
	if (sessionStartTime) {
		const sessionDuration = Math.floor((Date.now() - sessionStartTime) / 1000);
		totalSessionTime += sessionDuration;
		context.globalState.update('totalSessionTime', totalSessionTime);
	}
	
	isSessionActive = false;
	sessionStartTime = undefined;
	sessionStatusBar.hide();
}

export function resetSession(context: vscode.ExtensionContext) {
	stopSession(context);
	totalSessionTime = 0;
	context.globalState.update('totalSessionTime', 0);
	vscode.window.showInformationMessage('Session time reset');
}

function updateSessionDisplay() {
	if (!isSessionActive || !sessionStartTime) {
		sessionStatusBar.hide();
		return;
	}
	
	const currentSession = Math.floor((Date.now() - sessionStartTime) / 1000);
	const total = totalSessionTime + currentSession;
	
	const hours = Math.floor(total / 3600);
	const minutes = Math.floor((total % 3600) / 60);
	
	sessionStatusBar.text = `Session ${hours}h ${minutes}m`;
	sessionStatusBar.tooltip = `Active session: ${Math.floor(currentSession / 60)}m | Total today: ${hours}h ${minutes}m`;
	sessionStatusBar.show();
}

// ===== GETTERS FOR DASHBOARD =====

export function getTimerState() {
	let remaining = 0;
	if (timerEndTime) {
		remaining = Math.floor((timerEndTime - Date.now()) / 1000);
		if (remaining < 0) {
			remaining = 0;
		}
	}
	
	return {
		isActive: timerMode !== 'stopped',
		mode: timerMode,
		remaining: remaining,
		pomodoroCount: pomodoroCount
	};
}

export function getSessionState() {
	let currentSession = 0;
	if (sessionStartTime && isSessionActive) {
		currentSession = Math.floor((Date.now() - sessionStartTime) / 1000);
	}
	
	return {
		isActive: isSessionActive,
		currentSession: currentSession,
		totalTime: totalSessionTime + currentSession
	};
}

export function disposeTimer() {
	if (timerInterval) {
		clearInterval(timerInterval);
	}
	if (sessionInterval) {
		clearInterval(sessionInterval);
	}
}
