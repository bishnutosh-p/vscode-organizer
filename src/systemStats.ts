import * as vscode from 'vscode';
import * as os from 'os';

let cpuStatusBar: vscode.StatusBarItem;
let memoryStatusBar: vscode.StatusBarItem;
let statsInterval: NodeJS.Timeout | undefined;
let previousCpuInfo: { idle: number; total: number } | undefined;

export function initializeSystemStats(context: vscode.ExtensionContext) {
	const config = vscode.workspace.getConfiguration('vscodeOrganizer');
	
	// CPU Status Bar
	cpuStatusBar = vscode.window.createStatusBarItem(
		vscode.StatusBarAlignment.Left,
		99
	);
	cpuStatusBar.command = 'vscodeOrganizer.openDashboard';
	if (config.get<boolean>('showCpuUsage', true)) {
		cpuStatusBar.show();
	}
	context.subscriptions.push(cpuStatusBar);

	// Memory Status Bar
	memoryStatusBar = vscode.window.createStatusBarItem(
		vscode.StatusBarAlignment.Left,
		98
	);
	memoryStatusBar.command = 'vscodeOrganizer.openDashboard';
	if (config.get<boolean>('showMemoryUsage', true)) {
		memoryStatusBar.show();
	}
	context.subscriptions.push(memoryStatusBar);

	// Initial update
	updateSystemStats();
	
	// Update every 2 seconds
	statsInterval = setInterval(updateSystemStats, 2000);
}

export function updateSystemStats() {
	const config = vscode.workspace.getConfiguration('vscodeOrganizer');
	
	// Update CPU
	if (config.get<boolean>('showCpuUsage', true)) {
		updateCpuUsage();
	} else {
		cpuStatusBar.hide();
	}

	// Update Memory
	if (config.get<boolean>('showMemoryUsage', true)) {
		updateMemoryUsage();
	} else {
		memoryStatusBar.hide();
	}
}

function updateCpuUsage() {
	const cpus = os.cpus();
	
	let idle = 0;
	let total = 0;

	cpus.forEach(cpu => {
		for (const type in cpu.times) {
			total += cpu.times[type as keyof typeof cpu.times];
		}
		idle += cpu.times.idle;
	});

	if (previousCpuInfo) {
		const idleDiff = idle - previousCpuInfo.idle;
		const totalDiff = total - previousCpuInfo.total;
		const usage = 100 - (100 * idleDiff / totalDiff);
		
		const usagePercent = Math.round(usage);
		cpuStatusBar.text = `CPU ${usagePercent}%`;
		cpuStatusBar.tooltip = `CPU Usage: ${usagePercent}%`;
		
		// Color coding based on usage
		if (usagePercent > 80) {
			cpuStatusBar.backgroundColor = new vscode.ThemeColor('statusBarItem.errorBackground');
		} else if (usagePercent > 60) {
			cpuStatusBar.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
		} else {
			cpuStatusBar.backgroundColor = undefined;
		}
	}

	previousCpuInfo = { idle, total };
}

function updateMemoryUsage() {
	const totalMem = os.totalmem();
	const freeMem = os.freemem();
	const usedMem = totalMem - freeMem;
	const usagePercent = Math.round((usedMem / totalMem) * 100);
	
	const usedGB = (usedMem / (1024 ** 3)).toFixed(1);
	const totalGB = (totalMem / (1024 ** 3)).toFixed(1);
	
	memoryStatusBar.text = `RAM ${usagePercent}%`;
	memoryStatusBar.tooltip = `Memory Usage: ${usedGB}GB / ${totalGB}GB`;
	
	// Color coding based on usage
	if (usagePercent > 85) {
		memoryStatusBar.backgroundColor = new vscode.ThemeColor('statusBarItem.errorBackground');
	} else if (usagePercent > 70) {
		memoryStatusBar.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
	} else {
		memoryStatusBar.backgroundColor = undefined;
	}
}

export function getDetailedSystemStats() {
	const cpus = os.cpus();
	const totalMem = os.totalmem();
	const freeMem = os.freemem();
	const usedMem = totalMem - freeMem;
	
	return {
		cpu: {
			model: cpus[0]?.model || 'Unknown',
			cores: cpus.length,
			speed: cpus[0]?.speed || 0
		},
		memory: {
			total: totalMem,
			used: usedMem,
			free: freeMem,
			usagePercent: Math.round((usedMem / totalMem) * 100)
		},
		platform: os.platform(),
		arch: os.arch(),
		uptime: os.uptime()
	};
}

export function disposeSystemStats() {
	if (statsInterval) {
		clearInterval(statsInterval);
	}
}
