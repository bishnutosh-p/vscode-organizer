import * as vscode from 'vscode';

export interface Task {
	id: string;
	title: string;
	description?: string;
	status: 'todo' | 'in-progress' | 'done';
	priority: 'low' | 'medium' | 'high';
	dueDate?: string;
	createdAt: string;
	completedAt?: string;
}

let taskStatusBar: vscode.StatusBarItem;
let tasks: Task[] = [];

export function initializeTasks(context: vscode.ExtensionContext) {
	// Load tasks from storage
	const config = vscode.workspace.getConfiguration('vscodeOrganizer');
	const useWorkspaceStorage = config.get<boolean>('useWorkspaceTaskStorage', false);
	
	if (useWorkspaceStorage) {
		tasks = context.workspaceState.get<Task[]>('tasks', []);
	} else {
		tasks = context.globalState.get<Task[]>('tasks', []);
	}

	// Task status bar
	taskStatusBar = vscode.window.createStatusBarItem(
		vscode.StatusBarAlignment.Left,
		95
	);
	taskStatusBar.command = 'vscodeOrganizer.openDashboard';
	taskStatusBar.show();
	context.subscriptions.push(taskStatusBar);

	updateTaskStatusBar();
}

// ===== TASK CRUD OPERATIONS =====

export async function createTask(context: vscode.ExtensionContext, taskData?: Partial<Task>): Promise<Task | undefined> {
	if (!taskData?.title) {
		const title = await vscode.window.showInputBox({
			prompt: 'Enter task title',
			placeHolder: 'e.g., Fix login bug',
			validateInput: (value) => {
				if (!value || value.trim().length === 0) {
					return 'Task title cannot be empty';
				}
				return null;
			}
		});

		if (!title) {
			return undefined;
		}

		taskData = { ...taskData, title };
	}

	const task: Task = {
		id: generateId(),
		title: taskData.title!,
		description: taskData.description || '',
		status: taskData.status || 'todo',
		priority: taskData.priority || 'medium',
		dueDate: taskData.dueDate,
		createdAt: new Date().toISOString()
	};

	tasks.push(task);
	await saveTasks(context);
	updateTaskStatusBar();
	
	vscode.window.showInformationMessage(`Task created: ${task.title}`);
	return task;
}

export async function updateTask(context: vscode.ExtensionContext, id: string, updates: Partial<Task>): Promise<boolean> {
	const index = tasks.findIndex(t => t.id === id);
	if (index === -1) {
		return false;
	}

	tasks[index] = { ...tasks[index], ...updates };
	
	// If marked as done, set completion time
	if (updates.status === 'done' && !tasks[index].completedAt) {
		tasks[index].completedAt = new Date().toISOString();
	}

	await saveTasks(context);
	updateTaskStatusBar();
	return true;
}

export async function deleteTask(context: vscode.ExtensionContext, id: string): Promise<boolean> {
	const index = tasks.findIndex(t => t.id === id);
	if (index === -1) {
		return false;
	}

	const task = tasks[index];
	const confirm = await vscode.window.showWarningMessage(
		`Delete task: "${task.title}"?`,
		'Delete',
		'Cancel'
	);

	if (confirm === 'Delete') {
		tasks.splice(index, 1);
		await saveTasks(context);
		updateTaskStatusBar();
		vscode.window.showInformationMessage('Task deleted');
		return true;
	}

	return false;
}

export function getTask(id: string): Task | undefined {
	return tasks.find(t => t.id === id);
}

export function getAllTasks(): Task[] {
	return [...tasks];
}

export function getTasksByStatus(status: Task['status']): Task[] {
	return tasks.filter(t => t.status === status);
}

export function getTasksByPriority(priority: Task['priority']): Task[] {
	return tasks.filter(t => t.priority === priority);
}

export async function clearCompletedTasks(context: vscode.ExtensionContext): Promise<number> {
	const completedCount = tasks.filter(t => t.status === 'done').length;
	
	if (completedCount === 0) {
		vscode.window.showInformationMessage('No completed tasks to clear');
		return 0;
	}

	const confirm = await vscode.window.showWarningMessage(
		`Clear ${completedCount} completed task(s)?`,
		'Clear',
		'Cancel'
	);

	if (confirm === 'Clear') {
		tasks = tasks.filter(t => t.status !== 'done');
		await saveTasks(context);
		updateTaskStatusBar();
		vscode.window.showInformationMessage(`Cleared ${completedCount} completed tasks`);
		return completedCount;
	}

	return 0;
}

// ===== STORAGE =====

async function saveTasks(context: vscode.ExtensionContext): Promise<void> {
	const config = vscode.workspace.getConfiguration('vscodeOrganizer');
	const useWorkspaceStorage = config.get<boolean>('useWorkspaceTaskStorage', false);
	
	if (useWorkspaceStorage) {
		await context.workspaceState.update('tasks', tasks);
	} else {
		await context.globalState.update('tasks', tasks);
	}
}

// ===== UI UPDATES =====

function updateTaskStatusBar() {
	const todoCount = tasks.filter(t => t.status === 'todo').length;
	const inProgressCount = tasks.filter(t => t.status === 'in-progress').length;
	const totalActive = todoCount + inProgressCount;

	if (totalActive === 0) {
		taskStatusBar.text = 'Tasks: 0';
		taskStatusBar.tooltip = 'No active tasks';
	} else {
		taskStatusBar.text = `Tasks: ${totalActive}`;
		taskStatusBar.tooltip = `${todoCount} todo, ${inProgressCount} in progress`;
	}
}

// ===== UTILITIES =====

function generateId(): string {
	return `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export function getTaskStats() {
	const todoCount = tasks.filter(t => t.status === 'todo').length;
	const inProgressCount = tasks.filter(t => t.status === 'in-progress').length;
	const doneCount = tasks.filter(t => t.status === 'done').length;
	const highPriorityCount = tasks.filter(t => t.priority === 'high' && t.status !== 'done').length;

	return {
		total: tasks.length,
		todo: todoCount,
		inProgress: inProgressCount,
		done: doneCount,
		highPriority: highPriorityCount
	};
}

export function disposeTasks() {
	// No intervals to clear for tasks
}
