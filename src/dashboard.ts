import * as vscode from 'vscode';
import { updateClock } from './clock';
import { updateSystemStats, getDetailedSystemStats } from './systemStats';
import { startPomodoro, startCustomTimer, stopTimer, startSession, stopSession, resetSession, getTimerState, getSessionState } from './timer';
import { createTask, updateTask, deleteTask, getAllTasks, clearCompletedTasks, getTaskStats } from './tasks';

let dashboardPanel: vscode.WebviewPanel | undefined;

export function openDashboard(context: vscode.ExtensionContext) {
	// If panel already exists, reveal it
	if (dashboardPanel) {
		dashboardPanel.reveal(vscode.ViewColumn.One);
		return;
	}

	// Create new webview panel
	dashboardPanel = vscode.window.createWebviewPanel(
		'vscodeOrganizerDashboard',
		'VSCode Organizer',
		vscode.ViewColumn.One,
		{
			enableScripts: true,
			retainContextWhenHidden: true
		}
	);

	// Set initial HTML
	dashboardPanel.webview.html = getDashboardHtml();

	// Handle messages from webview
	dashboardPanel.webview.onDidReceiveMessage(
		async (message) => {
			const config = vscode.workspace.getConfiguration('vscodeOrganizer');
			
			switch (message.command) {
				case 'updateSetting':
					await config.update(message.key, message.value, vscode.ConfigurationTarget.Global);
					updateClock();
					updateSystemStats();
					dashboardPanel?.webview.postMessage({ 
						command: 'configUpdated', 
						config: getAllConfig() 
					});
					break;
				case 'getConfig':
					dashboardPanel?.webview.postMessage({ 
						command: 'configUpdated', 
						config: getAllConfig() 
					});
					break;
				case 'getSystemStats':
					const stats = getDetailedSystemStats();
					dashboardPanel?.webview.postMessage({ 
						command: 'statsUpdated', 
						stats 
					});
					break;
				case 'startPomodoro':
					startPomodoro(context);
					break;
				case 'startCustomTimer':
					startCustomTimer(context);
					break;
				case 'stopTimer':
					stopTimer();
					break;
				case 'startSession':
					startSession(context);
					break;
				case 'stopSession':
					stopSession(context);
					break;
				case 'resetSession':
					resetSession(context);
					break;
				case 'getTimerState':
					dashboardPanel?.webview.postMessage({ 
						command: 'timerStateUpdated', 
						state: getTimerState() 
					});
					break;
				case 'getSessionState':
					dashboardPanel?.webview.postMessage({ 
						command: 'sessionStateUpdated', 
						state: getSessionState() 
					});
					break;
				case 'getTasks':
					dashboardPanel?.webview.postMessage({ 
						command: 'tasksUpdated', 
						tasks: getAllTasks(),
						stats: getTaskStats()
					});
					break;
				case 'createTask':
					await createTask(context, message.task);
					dashboardPanel?.webview.postMessage({ 
						command: 'tasksUpdated', 
						tasks: getAllTasks(),
						stats: getTaskStats()
					});
					break;
				case 'updateTask':
					await updateTask(context, message.id, message.updates);
					dashboardPanel?.webview.postMessage({ 
						command: 'tasksUpdated', 
						tasks: getAllTasks(),
						stats: getTaskStats()
					});
					break;
				case 'deleteTask':
					await deleteTask(context, message.id);
					dashboardPanel?.webview.postMessage({ 
						command: 'tasksUpdated', 
						tasks: getAllTasks(),
						stats: getTaskStats()
					});
					break;
				case 'clearCompletedTasks':
					await clearCompletedTasks(context);
					dashboardPanel?.webview.postMessage({ 
						command: 'tasksUpdated', 
						tasks: getAllTasks(),
						stats: getTaskStats()
					});
					break;
			}
		},
		undefined,
		context.subscriptions
	);

	// Clean up when panel is closed
	dashboardPanel.onDidDispose(
		() => {
			dashboardPanel = undefined;
		},
		undefined,
		context.subscriptions
	);

	// Start sending updates every second
	const updateInterval = setInterval(() => {
		if (dashboardPanel) {
			const stats = getDetailedSystemStats();
			dashboardPanel.webview.postMessage({ 
				command: 'statsUpdated', 
				stats 
			});
			dashboardPanel.webview.postMessage({ 
				command: 'timerStateUpdated', 
				state: getTimerState() 
			});
			dashboardPanel.webview.postMessage({ 
				command: 'sessionStateUpdated', 
				state: getSessionState() 
			});
		} else {
			clearInterval(updateInterval);
		}
	}, 1000);
}

function getAllConfig() {
	const config = vscode.workspace.getConfiguration('vscodeOrganizer');
	return {
		showSeconds: config.get<boolean>('showSeconds', true),
		use24HourFormat: config.get<boolean>('use24HourFormat', false),
		dateFormat: config.get<string>('dateFormat', 'short'),
		showDate: config.get<boolean>('showDate', true),
		separator: config.get<string>('separator', '|'),
		showCpuUsage: config.get<boolean>('showCpuUsage', true),
		showMemoryUsage: config.get<boolean>('showMemoryUsage', true)
	};
}

function getDashboardHtml(): string {
	return `<!DOCTYPE html>
<html lang="en">
<head>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<title>VSCode Organizer</title>
	<style>
		* {
			margin: 0;
			padding: 0;
			box-sizing: border-box;
		}
		
		body {
			font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
			background: var(--vscode-editor-background);
			color: var(--vscode-editor-foreground);
			padding: 0;
			font-size: 13px;
			line-height: 1.5;
		}

		.container {
			max-width: 100%;
			margin: 0;
		}

		.section {
			border-bottom: 1px solid var(--vscode-panel-border);
			padding: 16px 20px;
		}

		.section:last-child {
			border-bottom: none;
		}

		.section-title {
			font-size: 11px;
			font-weight: 600;
			text-transform: uppercase;
			color: var(--vscode-descriptionForeground);
			margin-bottom: 12px;
			letter-spacing: 0.5px;
		}

		.setting-row {
			display: flex;
			justify-content: space-between;
			align-items: center;
			padding: 8px 0;
			border-bottom: 1px solid var(--vscode-widget-border);
		}

		.setting-row:last-child {
			border-bottom: none;
		}

		.setting-label {
			font-size: 13px;
			color: var(--vscode-foreground);
		}

		.setting-value {
			color: var(--vscode-descriptionForeground);
			font-size: 12px;
		}

		.toggle-switch {
			position: relative;
			display: inline-block;
			width: 40px;
			height: 20px;
		}

		.toggle-switch input {
			opacity: 0;
			width: 0;
			height: 0;
		}

		.slider {
			position: absolute;
			cursor: pointer;
			top: 0;
			left: 0;
			right: 0;
			bottom: 0;
			background-color: var(--vscode-input-background);
			border: 1px solid var(--vscode-input-border);
			transition: .2s;
			border-radius: 20px;
		}

		.slider:before {
			position: absolute;
			content: "";
			height: 14px;
			width: 14px;
			left: 2px;
			bottom: 2px;
			background-color: var(--vscode-input-foreground);
			transition: .2s;
			border-radius: 50%;
		}

		input:checked + .slider {
			background-color: var(--vscode-button-background);
			border-color: var(--vscode-button-background);
		}

		input:checked + .slider:before {
			transform: translateX(20px);
			background-color: var(--vscode-button-foreground);
		}

		.dropdown {
			background: var(--vscode-input-background);
			color: var(--vscode-input-foreground);
			border: 1px solid var(--vscode-input-border);
			padding: 4px 8px;
			border-radius: 2px;
			font-size: 12px;
			cursor: pointer;
			outline: none;
		}

		.dropdown:hover {
			background: var(--vscode-dropdown-background);
		}

		.stats-grid {
			display: grid;
			gap: 12px;
		}

		.stat-item {
			display: flex;
			justify-content: space-between;
			align-items: center;
			padding: 8px 0;
		}

		.stat-label {
			font-size: 13px;
			color: var(--vscode-foreground);
		}

		.stat-value {
			font-size: 12px;
			color: var(--vscode-descriptionForeground);
			font-family: 'Consolas', 'Courier New', monospace;
		}

		.stat-detail {
			font-size: 11px;
			color: var(--vscode-descriptionForeground);
			margin-top: 2px;
		}

		.info-text {
			font-size: 11px;
			color: var(--vscode-descriptionForeground);
			margin-top: 8px;
			font-style: italic;
		}

		.btn {
			background: var(--vscode-button-background);
			color: var(--vscode-button-foreground);
			border: none;
			padding: 6px 12px;
			border-radius: 2px;
			font-size: 12px;
			cursor: pointer;
			outline: none;
		}

		.btn:hover {
			background: var(--vscode-button-hoverBackground);
		}

		.btn-secondary {
			background: var(--vscode-button-secondaryBackground);
			color: var(--vscode-button-secondaryForeground);
		}

		.btn-secondary:hover {
			background: var(--vscode-button-secondaryHoverBackground);
		}

		.task-item {
			padding: 12px;
			margin-bottom: 8px;
			background: var(--vscode-input-background);
			border: 1px solid var(--vscode-input-border);
			border-radius: 4px;
		}

		.task-item.done {
			opacity: 0.6;
		}

		.task-header {
			display: flex;
			justify-content: space-between;
			align-items: flex-start;
			margin-bottom: 6px;
		}

		.task-title {
			font-size: 13px;
			font-weight: 500;
			flex: 1;
			cursor: pointer;
		}

		.task-title.done {
			text-decoration: line-through;
		}

		.task-actions {
			display: flex;
			gap: 6px;
		}

		.task-btn {
			background: transparent;
			border: none;
			color: var(--vscode-foreground);
			cursor: pointer;
			padding: 2px 6px;
			font-size: 11px;
			border-radius: 2px;
		}

		.task-btn:hover {
			background: var(--vscode-list-hoverBackground);
		}

		.task-meta {
			display: flex;
			gap: 12px;
			font-size: 11px;
			color: var(--vscode-descriptionForeground);
		}

		.task-badge {
			padding: 2px 6px;
			border-radius: 2px;
			font-size: 10px;
			font-weight: 600;
		}

		.priority-high {
			background: rgba(255, 0, 0, 0.2);
			color: #ff6b6b;
		}

		.priority-medium {
			background: rgba(255, 165, 0, 0.2);
			color: #ffa500;
		}

		.priority-low {
			background: rgba(0, 128, 0, 0.2);
			color: #90ee90;
		}

		.status-badge {
			background: var(--vscode-badge-background);
			color: var(--vscode-badge-foreground);
		}

		.empty-state {
			text-align: center;
			padding: 32px 16px;
			color: var(--vscode-descriptionForeground);
			font-size: 12px;
		}
	</style>
</head>
<body>
	<div class="container">
		<!-- Clock Settings -->
		<div class="section">
			<div class="section-title">Clock Settings</div>
			
			<div class="setting-row">
				<span class="setting-label">Show Seconds</span>
				<label class="toggle-switch">
					<input type="checkbox" id="showSeconds">
					<span class="slider"></span>
				</label>
			</div>

			<div class="setting-row">
				<span class="setting-label">24-Hour Format</span>
				<label class="toggle-switch">
					<input type="checkbox" id="use24HourFormat">
					<span class="slider"></span>
				</label>
			</div>

			<div class="setting-row">
				<span class="setting-label">Show Date</span>
				<label class="toggle-switch">
					<input type="checkbox" id="showDate">
					<span class="slider"></span>
				</label>
			</div>

			<div class="setting-row">
				<span class="setting-label">Date Format</span>
				<select class="dropdown" id="dateFormat">
					<option value="short">Short (10 Jan 2026)</option>
					<option value="numeric">Numeric (01/10/2026)</option>
					<option value="long">Long (Fri, 10 January 2026)</option>
					<option value="iso">ISO (2026-01-10)</option>
				</select>
			</div>

			<div class="setting-row">
				<span class="setting-label">Separator</span>
				<select class="dropdown" id="separator">
					<option value="|">| (Vertical bar)</option>
					<option value="-">- (Dash)</option>
					<option value="•">• (Bullet)</option>
					<option value="/">/  (Slash)</option>
					<option value="">None</option>
				</select>
			</div>
		</div>

		<!-- System Stats Settings -->
		<div class="section">
			<div class="section-title">System Monitoring</div>
			
			<div class="setting-row">
				<span class="setting-label">Show CPU Usage</span>
				<label class="toggle-switch">
					<input type="checkbox" id="showCpuUsage">
					<span class="slider"></span>
				</label>
			</div>

			<div class="setting-row">
				<span class="setting-label">Show Memory Usage</span>
				<label class="toggle-switch">
					<input type="checkbox" id="showMemoryUsage">
					<span class="slider"></span>
				</label>
			</div>
		</div>

		<!-- Timer & Productivity -->
		<div class="section">
			<div class="section-title">Timer & Productivity</div>
			
			<div class="setting-row">
				<span class="setting-label">Pomodoro Timer</span>
				<div>
					<button class="btn" id="startPomodoro">Start</button>
					<button class="btn btn-secondary" id="stopTimer" style="display:none;">Stop</button>
				</div>
			</div>

			<div class="setting-row">
				<span class="setting-label">Custom Timer</span>
				<button class="btn" id="startCustomTimer">Set Timer</button>
			</div>

			<div id="timerDisplay" class="stat-item" style="display:none; margin-top: 12px; padding: 12px; background: var(--vscode-editor-inactiveSelectionBackground); border-radius: 4px;">
				<span class="stat-label" id="timerMode">Timer</span>
				<div class="stat-value" id="timerRemaining">--:--</div>
			</div>

			<div style="margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--vscode-widget-border);">
				<div class="setting-row">
					<span class="setting-label">Session Tracking</span>
					<label class="toggle-switch">
						<input type="checkbox" id="sessionToggle">
						<span class="slider"></span>
					</label>
				</div>

				<div class="stat-item" style="margin-top: 8px;">
					<span class="stat-label">Current Session</span>
					<div class="stat-value" id="currentSession">0h 0m</div>
				</div>

				<div class="stat-item">
					<span class="stat-label">Total Today</span>
					<div class="stat-value" id="totalSession">0h 0m</div>
				</div>

				<button class="btn btn-secondary" id="resetSession" style="margin-top: 8px; width: 100%;">Reset Session</button>
			</div>
		</div>

		<!-- System Information -->
		<div class="section">
			<div class="section-title">System Information</div>
			<div class="stats-grid">
				<div class="stat-item">
					<span class="stat-label">CPU</span>
					<div style="text-align: right;">
						<div class="stat-value" id="cpuModel">Loading...</div>
						<div class="stat-detail" id="cpuCores"></div>
					</div>
				</div>

				<div class="stat-item">
					<span class="stat-label">Memory</span>
					<div style="text-align: right;">
						<div class="stat-value" id="memoryUsage">Loading...</div>
						<div class="stat-detail" id="memoryDetail"></div>
					</div>
				</div>

				<div class="stat-item">
					<span class="stat-label">Platform</span>
					<div class="stat-value" id="platform">Loading...</div>
				</div>

				<div class="stat-item">
					<span class="stat-label">Uptime</span>
					<div class="stat-value" id="uptime">Loading...</div>
				</div>
			</div>
			<div class="info-text">Stats update every 2 seconds</div>
		</div>

		<!-- Task Management -->
		<div class="section">
			<div class="section-title">
				Task Management
				<span id="taskStats" class="info-text" style="float: right; font-style: normal;"></span>
			</div>

			<div style="margin-bottom: 12px;">
				<button class="btn" id="addTask" style="width: 100%;">+ Add New Task</button>
			</div>

			<div id="taskList" style="max-height: 400px; overflow-y: auto;">
				<!-- Tasks will be rendered here -->
			</div>

			<div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--vscode-widget-border);">
				<button class="btn btn-secondary" id="clearCompleted" style="width: 100%;">Clear Completed Tasks</button>
			</div>
		</div>
	</div>

	<script>
		const vscode = acquireVsCodeApi();

		// Initialize everything when DOM is ready
		function initializeDashboard() {
			// Request initial config
			vscode.postMessage({ command: 'getConfig' });
			vscode.postMessage({ command: 'getSystemStats' });
			
			// Attach all event listeners
			attachEventListeners();
			
			// Request initial timer and session state
			vscode.postMessage({ command: 'getTimerState' });
			vscode.postMessage({ command: 'getSessionState' });
			vscode.postMessage({ command: 'getTasks' });
		}

		// Handle messages from extension
		window.addEventListener('message', event => {
			const message = event.data;
			
			if (message.command === 'configUpdated') {
				updateUI(message.config);
			} else if (message.command === 'statsUpdated') {
				updateStats(message.stats);
			} else if (message.command === 'timerStateUpdated') {
				updateTimerState(message.state);
			} else if (message.command === 'sessionStateUpdated') {
				updateSessionState(message.state);
			} else if (message.command === 'tasksUpdated') {
				updateTasks(message.tasks, message.stats);
			}
		});

		function updateUI(config) {
			document.getElementById('showSeconds').checked = config.showSeconds;
			document.getElementById('use24HourFormat').checked = config.use24HourFormat;
			document.getElementById('showDate').checked = config.showDate;
			document.getElementById('dateFormat').value = config.dateFormat;
			document.getElementById('separator').value = config.separator;
			document.getElementById('showCpuUsage').checked = config.showCpuUsage;
			document.getElementById('showMemoryUsage').checked = config.showMemoryUsage;
		}

		function updateStats(stats) {
			document.getElementById('cpuModel').textContent = stats.cpu.model;
			document.getElementById('cpuCores').textContent = stats.cpu.cores + ' cores @ ' + stats.cpu.speed + ' MHz';
			
			document.getElementById('memoryUsage').textContent = stats.memory.usagePercent + '% used';
			const usedGB = (stats.memory.used / (1024 ** 3)).toFixed(2);
			const totalGB = (stats.memory.total / (1024 ** 3)).toFixed(2);
			document.getElementById('memoryDetail').textContent = usedGB + ' GB / ' + totalGB + ' GB';
			
			document.getElementById('platform').textContent = stats.platform + ' ' + stats.arch;
			
			const days = Math.floor(stats.uptime / 86400);
			const hours = Math.floor((stats.uptime % 86400) / 3600);
			const minutes = Math.floor((stats.uptime % 3600) / 60);
			document.getElementById('uptime').textContent = days + 'd ' + hours + 'h ' + minutes + 'm';
		}

		function updateTimerState(state) {
			const timerDisplay = document.getElementById('timerDisplay');
			const startBtn = document.getElementById('startPomodoro');
			const stopBtn = document.getElementById('stopTimer');
			
			if (state.isActive) {
				timerDisplay.style.display = 'flex';
				startBtn.style.display = 'none';
				stopBtn.style.display = 'inline-block';
				
				const minutes = Math.floor(state.remaining / 60);
				const seconds = state.remaining % 60;
				document.getElementById('timerRemaining').textContent = minutes + ':' + seconds.toString().padStart(2, '0');
				
				let modeText = 'Timer';
				if (state.mode === 'pomodoro-work') {
					modeText = 'Focus #' + state.pomodoroCount;
				} else if (state.mode === 'pomodoro-break') {
					modeText = 'Break';
				}
				document.getElementById('timerMode').textContent = modeText;
			} else {
				timerDisplay.style.display = 'none';
				startBtn.style.display = 'inline-block';
				stopBtn.style.display = 'none';
			}
		}

		function updateSessionState(state) {
			document.getElementById('sessionToggle').checked = state.isActive;
			
			const currentHours = Math.floor(state.currentSession / 3600);
			const currentMinutes = Math.floor((state.currentSession % 3600) / 60);
			document.getElementById('currentSession').textContent = currentHours + 'h ' + currentMinutes + 'm';
			
			const totalHours = Math.floor(state.totalTime / 3600);
			const totalMinutes = Math.floor((state.totalTime % 3600) / 60);
			document.getElementById('totalSession').textContent = totalHours + 'h ' + totalMinutes + 'm';
		});

		// Attach all event listeners
		function attachEventListeners() {
			// Clock settings
			document.getElementById('showSeconds').addEventListener('change', (e) => {
				vscode.postMessage({ command: 'updateSetting', key: 'showSeconds', value: e.target.checked });
			});

			document.getElementById('use24HourFormat').addEventListener('change', (e) => {
				vscode.postMessage({ command: 'updateSetting', key: 'use24HourFormat', value: e.target.checked });
			});

			document.getElementById('showDate').addEventListener('change', (e) => {
				vscode.postMessage({ command: 'updateSetting', key: 'showDate', value: e.target.checked });
			});

			document.getElementById('dateFormat').addEventListener('change', (e) => {
				vscode.postMessage({ command: 'updateSetting', key: 'dateFormat', value: e.target.value });
			});

			document.getElementById('separator').addEventListener('change', (e) => {
				vscode.postMessage({ command: 'updateSetting', key: 'separator', value: e.target.value });
			});

			document.getElementById('showCpuUsage').addEventListener('change', (e) => {
				vscode.postMessage({ command: 'updateSetting', key: 'showCpuUsage', value: e.target.checked });
			});

			document.getElementById('showMemoryUsage').addEventListener('change', (e) => {
				vscode.postMessage({ command: 'updateSetting', key: 'showMemoryUsage', value: e.target.checked });
			});

			// Timer controls
			document.getElementById('startPomodoro').addEventListener('click', () => {
				vscode.postMessage({ command: 'startPomodoro' });
			});

			document.getElementById('startCustomTimer').addEventListener('click', () => {
				vscode.postMessage({ command: 'startCustomTimer' });
			});

			document.getElementById('stopTimer').addEventListener('click', () => {
				vscode.postMessage({ command: 'stopTimer' });
			});

			// Session controls
			document.getElementById('sessionToggle').addEventListener('change', (e) => {
				if (e.target.checked) {
					vscode.postMessage({ command: 'startSession' });
				} else {
					vscode.postMessage({ command: 'stopSession' });
				}
			});

			document.getElementById('resetSession').addEventListener('click', () => {
				vscode.postMessage({ command: 'resetSession' });
			});

			// Task event handlers
			document.getElementById('addTask').addEventListener('click', async () => {
				// Show a simple modal-like input
				const title = prompt('Enter task title:');
				if (title && title.trim()) {
					const priority = prompt('Priority (low/medium/high):', 'medium');
					vscode.postMessage({ 
						command: 'createTask', 
						task: { 
							title: title.trim(),
							priority: ['low', 'medium', 'high'].includes(priority) ? priority : 'medium'
						} 
					});
				}
			});

			document.getElementById('clearCompleted').addEventListener('click', () => {
				vscode.postMessage({ command: 'clearCompletedTasks' });
			});
		}

		function updateTasks(tasks, stats) {
			// Update stats
			const statsText = tasks.length > 0 
				? stats.todo + ' todo · ' + stats.inProgress + ' in progress · ' + stats.done + ' done'
				: '';
			document.getElementById('taskStats').textContent = statsText;

			// Render task list
			const taskList = document.getElementById('taskList');
			
			if (tasks.length === 0) {
				taskList.innerHTML = '<div class="empty-state">No tasks yet. Click "+ Add New Task" to get started.</div>';
				return;
			}

			// Sort: in-progress first, then todo, then done
			const sortedTasks = [...tasks].sort((a, b) => {
				const statusOrder = { 'in-progress': 0, 'todo': 1, 'done': 2 };
				if (statusOrder[a.status] !== statusOrder[b.status]) {
					return statusOrder[a.status] - statusOrder[b.status];
				}
				// Within same status, sort by priority
				const priorityOrder = { 'high': 0, 'medium': 1, 'low': 2 };
				return priorityOrder[a.priority] - priorityOrder[b.priority];
			});

			taskList.innerHTML = sortedTasks.map(task => {
				const statusIcon = task.status === 'done' ? '✓' : task.status === 'in-progress' ? '▶' : '○';
				const statusText = task.status === 'done' ? 'Done' : task.status === 'in-progress' ? 'In Progress' : 'To Do';
				
				return '<div class="task-item ' + task.status + '">' +
					'<div class="task-header">' +
					'<div class="task-title ' + task.status + '" data-task-id="' + task.id + '" data-task-status="' + task.status + '">' +
						statusIcon + ' ' + escapeHtml(task.title) +
					'</div>' +
					'<div class="task-actions">' +
						'<button class="task-btn" data-delete-task="' + task.id + '">✕</button>' +
					'</div>' +
				'</div>' +
				'<div class="task-meta">' +
					'<span class="task-badge priority-' + task.priority + '">' + task.priority.toUpperCase() + '</span>' +
					'<span class="task-badge status-badge">' + statusText + '</span>' +
				'</div>' +
			'</div>';
		}).join('');
		
		// Add event listeners
		document.querySelectorAll('.task-title').forEach(el => {
			el.addEventListener('click', function() {
				const id = this.getAttribute('data-task-id');
				const currentStatus = this.getAttribute('data-task-status');
				let newStatus = 'todo';
				if (currentStatus === 'todo') {
					newStatus = 'in-progress';
				} else if (currentStatus === 'in-progress') {
					newStatus = 'done';
				}
				vscode.postMessage({ command: 'updateTask', id: id, updates: { status: newStatus } });
			});
		});
		
		document.querySelectorAll('[data-delete-task]').forEach(el => {
			el.addEventListener('click', function() {
				const id = this.getAttribute('data-delete-task');
				vscode.postMessage({ command: 'deleteTask', id: id });
			});
		});
		}

		function escapeHtml(text) {
			const div = document.createElement('div');
			div.textContent = text;
			return div.innerHTML;
		}

		// Initialize dashboard when script loads
		initializeDashboard();
	</script>
</body>
</html>`;
}
