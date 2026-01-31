import * as vscode from 'vscode';

let clockInterval: NodeJS.Timeout | undefined;
let clockStatusBar: vscode.StatusBarItem;

export function initializeClock(context: vscode.ExtensionContext) {
	clockStatusBar = vscode.window.createStatusBarItem(
		vscode.StatusBarAlignment.Left,
		100
	);
	clockStatusBar.command = 'vscodeOrganizer.openDashboard';
	clockStatusBar.show();
	context.subscriptions.push(clockStatusBar);

	updateClock();
	clockInterval = setInterval(updateClock, 1000);
}

export function updateClock() {
	const config = vscode.workspace.getConfiguration('vscodeOrganizer');

	const showSeconds = config.get<boolean>('showSeconds', true);
	const use24Hour = config.get<boolean>('use24HourFormat', false);
	const dateFormat = config.get<string>('dateFormat', 'short');
	const showDate = config.get<boolean>('showDate', true);
	const separator = config.get<string>('separator', '|');

	const now = new Date();

	let dateStr = '';
	if (showDate) {
		switch (dateFormat) {
			case 'short':
				dateStr = now.toLocaleDateString(undefined, {
					day: '2-digit',
					month: 'short',
					year: 'numeric'
				});
				break;
			case 'numeric':
				dateStr = now.toLocaleDateString(undefined, {
					day: '2-digit',
					month: '2-digit',
					year: 'numeric'
				});
				break;
			case 'long':
				dateStr = now.toLocaleDateString(undefined, {
					weekday: 'short',
					day: '2-digit',
					month: 'long',
					year: 'numeric'
				});
				break;
			case 'iso':
				dateStr = now.toISOString().split('T')[0];
				break;
		}
	}

	const timeOptions: Intl.DateTimeFormatOptions = {
		hour: '2-digit',
		minute: '2-digit',
		second: showSeconds ? '2-digit' : undefined,
		hour12: !use24Hour
	};

	const time = now.toLocaleTimeString(undefined, timeOptions);

	if (showDate && dateStr) {
		clockStatusBar.text = `${dateStr}   ${separator}   ${time}`;
	} else {
		clockStatusBar.text = time;
	}
}

export function disposeClock() {
	if (clockInterval) {
		clearInterval(clockInterval);
	}
}
