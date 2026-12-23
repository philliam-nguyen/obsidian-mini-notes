import { Plugin, addIcon, Notice, normalizePath } from 'obsidian';
import { DashboardData, DEFAULT_DATA, VIEW_TYPE_VISUAL_DASHBOARD, DASHBOARD_ICON } from './utils/types';
import { VisualDashboardView } from './cards-view';
import { MiniNotesSettingTab } from './settings';

export default class VisualDashboardPlugin extends Plugin {
	data: DashboardData = DEFAULT_DATA;

	async onload() {
		try {
			await this.loadPluginData();

			// Register the custom icon
			addIcon('dashboard-grid', DASHBOARD_ICON);

		// Register the custom view
		this.registerView(
			VIEW_TYPE_VISUAL_DASHBOARD,
			(leaf) => new VisualDashboardView(leaf, this)
		);

		// Add ribbon icon to activate the view
		this.addRibbonIcon('dashboard-grid', 'Open mini notes', async () => {
			await this.activateView();
		});

		// Add command to open the dashboard
		this.addCommand({
			id: 'open-visual-dashboard',
			name: 'Open view',
			// A built-in icon: shown where commands are pinned, e.g. the mobile navigation bar.
			icon: 'scroll-text',
			callback: async () => {
				await this.activateView();
			}
		});

		// Add command to create a new mini note
		this.addCommand({
			id: 'create-mini-note',
			name: 'Create new mini note',
			icon: 'square-pen',
			callback: async () => {
				await this.createMiniNote();
			}
		});

		// Add settings tab
		this.addSettingTab(new MiniNotesSettingTab(this.app, this));

		// Listen for file renames to update paths in data
		this.registerEvent(
			this.app.vault.on('rename', (file, oldPath) => {
				void this.handleFileRename(file.path, oldPath);
			})
		);
		} catch (error) {
			console.error('Error loading Mini Notes plugin:', error);
		}
	}

	async loadPluginData() {
		try {
			const loadedData = await this.loadData() as DashboardData | null;
			const isFirstInstall = loadedData === null;
			this.data = Object.assign({}, DEFAULT_DATA, loadedData ?? {});
			
			if (isFirstInstall) {
				const folderPath = 'Mini Notes';
				if (!this.app.vault.getAbstractFileByPath(folderPath)) {
					try {
						await this.app.vault.createFolder(folderPath);
					} catch (e) {
						console.error('Failed to create default Mini Notes folder:', e);
					}
				}
			}

			// Migration: if sourceFolder is empty string, use the new default
			if (this.data.sourceFolder === '') {
				this.data.sourceFolder = DEFAULT_DATA.sourceFolder;
				await this.savePluginData();
			}
		} catch (error) {
			console.error('Error loading plugin data, using defaults:', error);
			this.data = DEFAULT_DATA;
		}
	}

	async savePluginData() {
		try {
			await this.saveData(this.data);
		} catch (error) {
			console.error('Error saving plugin data:', error);
		}
	}

	isPinned(filePath: string): boolean {
		return this.data.pinnedNotes.includes(filePath);
	}

	async togglePin(filePath: string): Promise<boolean> {
		try {
			const index = this.data.pinnedNotes.indexOf(filePath);
			if (index > -1) {
				this.data.pinnedNotes.splice(index, 1);
				await this.savePluginData();
				return false;
			} else {
				this.data.pinnedNotes.push(filePath);
				await this.savePluginData();
				return true;
			}
		} catch (error) {
			console.error('Error toggling pin:', error);
			return this.isPinned(filePath);
		}
	}

	getOrderIndex(filePath: string): number {
		return this.data.noteOrder.indexOf(filePath);
	}

	async updateOrder(newOrder: string[]) {
		try {
			this.data.noteOrder = newOrder;
			await this.savePluginData();
		} catch (error) {
			console.error('Error updating note order:', error);
		}
	}

	async handleFileRename(newPath: string, oldPath: string) {
		try {
			let dataChanged = false;

			// Update pinned notes
			const pinnedIndex = this.data.pinnedNotes.indexOf(oldPath);
			if (pinnedIndex > -1) {
				this.data.pinnedNotes[pinnedIndex] = newPath;
				dataChanged = true;
			}

			// Update note order
			const orderIndex = this.data.noteOrder.indexOf(oldPath);
			if (orderIndex > -1) {
				this.data.noteOrder[orderIndex] = newPath;
				dataChanged = true;
			}

			// Update note colors
			if (this.data.noteColors[oldPath]) {
				this.data.noteColors[newPath] = this.data.noteColors[oldPath];
				delete this.data.noteColors[oldPath];
				dataChanged = true;
			}

			if (dataChanged) {
				await this.savePluginData();
			}
		} catch (error) {
			console.error('Error handling file rename:', error);
		}
	}

	async createMiniNote() {
		try {
			// Create notes in configured folder
			const folderPath = normalizePath(this.data.createFolder);
			
			// Ensure folder exists (skip if root folder)
			if (folderPath !== '/' && !this.app.vault.getAbstractFileByPath(folderPath)) {
				try {
					await this.app.vault.createFolder(folderPath);
				} catch (createError) {
					// Ignore if folder already exists (race condition)
					const errorMessage = createError instanceof Error ? createError.message : String(createError);
					if (!errorMessage.includes('already exists')) {
						throw createError;
					}
				}
			}
			
			// Name it the way Obsidian names a new note: Untitled, Untitled 1, ...
			const baseName = 'Untitled';
			
			// Find available filename
			let fileName = `${baseName}.md`;
			let filePath = folderPath === '/' 
				? normalizePath(fileName)
				: normalizePath(`${folderPath}/${fileName}`);
			let counter = 1;
			
			while (this.app.vault.getAbstractFileByPath(filePath)) {
				fileName = `${baseName} ${counter}.md`;
				filePath = folderPath === '/' 
					? normalizePath(fileName)
					: normalizePath(`${folderPath}/${fileName}`);
				counter++;
			}
			
			// Create empty file
			const content = '';
			const file = await this.app.vault.create(filePath, content);
			
			// Open the file in the current tab, so back returns to where you were
			const leaf = this.app.workspace.getLeaf(false);
			// rename: 'all' selects the title for renaming, as Obsidian's own
			// new-note command does.
			await leaf.openFile(file, { active: true, eState: { rename: 'all' } });
		} catch (error) {
			console.error('Error creating mini note:', error);
			new Notice('Failed to create mini note');
		}
	}

	async activateView() {
		try {
			const { workspace } = this.app;

			// Open in the current tab rather than a separate one, so the tab's
			// back/forward history leads to and from the view.
			const leaf = workspace.getLeaf(false);
			if (leaf.view.getViewType() !== VIEW_TYPE_VISUAL_DASHBOARD) {
				await leaf.setViewState({
					type: VIEW_TYPE_VISUAL_DASHBOARD,
					active: true,
				});
			}
			await workspace.revealLeaf(leaf);
		} catch (error) {
			console.error('Error activating view:', error);
		}
	}

	onunload() {
		// Don't detach leaves - let user's layout persist
	}
}
