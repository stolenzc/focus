const { ipcRenderer, dialog } = require('electron');

class MarkdownEditor {
    constructor() {
        this.currentFile = null;
        this.isModified = false;
        this.config = {};
        this.isEditing = false; // 编辑状态
        this.defaultContent = '# 欢迎使用 Focus Markdown Editor\n\n点击编辑按钮开始编辑...\n\n## 功能特性\n- 实时 Markdown 渲染\n- 按钮切换编辑模式\n- 全局置顶显示\n- 自适应窗口大小';
        
        this.initElements();
        this.bindEvents();
        this.loadConfig();
        this.setupMarkdownRenderer();
        this.setupEditingMode();
    }

    initElements() {
        // 工具栏按钮
        this.editBtn = document.getElementById('edit-btn');
        this.toggleTopBtn = document.getElementById('toggle-top-btn');
        this.settingsBtn = document.getElementById('settings-btn');

        // 编辑器和预览
        this.editor = document.getElementById('editor');
        this.preview = document.getElementById('preview');
        this.editorContainer = document.getElementById('editor-container');
        this.previewContainer = document.getElementById('preview-container');
        this.mainContainer = document.getElementById('main-container');

        // 设置面板
        this.settingsModal = document.getElementById('settings-modal');
        this.closeSettingsBtn = document.getElementById('close-settings');
        this.bgColorInput = document.getElementById('bg-color');
        this.bgColorTextInput = document.getElementById('bg-color-text');
        this.opacityInput = document.getElementById('opacity');
        this.opacityValue = document.getElementById('opacity-value');
        this.fontSizeInput = document.getElementById('font-size');
        this.fontSizeValue = document.getElementById('font-size-value');
        this.alwaysOnTopInput = document.getElementById('always-on-top');
        this.resetSettingsBtn = document.getElementById('reset-settings');
        this.applySettingsBtn = document.getElementById('apply-settings');
    }

    bindEvents() {
        // 工具栏事件
        this.editBtn.addEventListener('click', () => {
            if (this.isEditing) {
                this.exitEditingMode();
            } else {
                this.enterEditingMode();
            }
        });
        this.toggleTopBtn.addEventListener('click', () => this.toggleAlwaysOnTop());
        this.settingsBtn.addEventListener('click', () => this.showSettings());

        // 编辑器事件
        this.editor.addEventListener('input', () => {
            this.isModified = true;
            this.updatePreview();
            this.updateTitle();
        });

        // 点击编辑器外部退出编辑模式
        document.addEventListener('click', (e) => {
            if (this.isEditing && 
                !this.editor.contains(e.target) && 
                !this.settingsModal.contains(e.target) &&
                !e.target.closest('#toolbar')) {
                this.exitEditingMode();
            }
        });

        // ESC 键退出编辑模式
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isEditing) {
                this.exitEditingMode();
            }
        });

        // 设置面板事件
        this.closeSettingsBtn.addEventListener('click', () => this.hideSettings());
        this.settingsModal.addEventListener('click', (e) => {
            if (e.target === this.settingsModal) {
                this.hideSettings();
            }
        });

        this.bgColorInput.addEventListener('change', () => {
            this.bgColorTextInput.value = this.bgColorInput.value;
        });

        this.bgColorTextInput.addEventListener('input', () => {
            if (/^#[0-9A-Fa-f]{6}$/.test(this.bgColorTextInput.value)) {
                this.bgColorInput.value = this.bgColorTextInput.value;
            }
        });

        this.opacityInput.addEventListener('input', () => {
            this.opacityValue.textContent = Math.round(this.opacityInput.value * 100) + '%';
        });

        this.fontSizeInput.addEventListener('input', () => {
            this.fontSizeValue.textContent = this.fontSizeInput.value + 'px';
        });

        this.resetSettingsBtn.addEventListener('click', () => this.resetSettings());
        this.applySettingsBtn.addEventListener('click', () => this.applySettings());

        // IPC 事件
        ipcRenderer.on('show-preferences', () => this.showSettings());
        ipcRenderer.on('config-updated', (event, config) => {
            this.config = config;
            this.updateUI();
        });

        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            if (e.metaKey || e.ctrlKey) {
                switch (e.key) {
                    case 't':
                        e.preventDefault();
                        this.toggleAlwaysOnTop();
                        break;
                    case ',':
                        e.preventDefault();
                        this.showSettings();
                        break;
                }
            }
        });
    }

    async loadConfig() {
        try {
            this.config = await ipcRenderer.invoke('get-config');
            this.updateUI();
            this.updateSettingsUI();
        } catch (error) {
            console.error('Error loading config:', error);
        }
    }

    updateUI() {
        // 更新CSS变量
        document.documentElement.style.setProperty('--bg-color', this.config.backgroundColor || '#ffffff');
        document.documentElement.style.setProperty('--font-size', (this.config.fontSize || 14) + 'px');
        
        // 更新置顶按钮状态
        if (this.config.alwaysOnTop) {
            this.toggleTopBtn.classList.add('active');
        } else {
            this.toggleTopBtn.classList.remove('active');
        }
        
        // 字体大小变化时，重新调整窗口大小
        if (!this.isEditing) {
            setTimeout(() => {
                this.adjustWindowSize(false);
            }, 100);
        }
    }

    updateSettingsUI() {
        this.bgColorInput.value = this.config.backgroundColor || '#ffffff';
        this.bgColorTextInput.value = this.config.backgroundColor || '#ffffff';
        this.opacityInput.value = this.config.opacity || 0.95;
        this.opacityValue.textContent = Math.round((this.config.opacity || 0.95) * 100) + '%';
        this.fontSizeInput.value = this.config.fontSize || 14;
        this.fontSizeValue.textContent = (this.config.fontSize || 14) + 'px';
        this.alwaysOnTopInput.checked = this.config.alwaysOnTop || false;
    }

    setupMarkdownRenderer() {
        // 配置 marked
        marked.setOptions({
            breaks: true,
            gfm: true,
            headerIds: false,
            mangle: false
        });
    }

    setupEditingMode() {
        // 初始化默认内容
        this.editor.value = this.defaultContent;
        this.updatePreview();
        this.updateTitle();
        
        // 初始状态为非编辑模式，只显示预览
        this.exitEditingMode();
    }

    enterEditingMode() {
        this.isEditing = true;
        this.editor.classList.add('editing');
        
        // 更新编辑按钮状态
        this.editBtn.classList.add('active');
        this.editBtn.title = '退出编辑模式';
        
        // 编辑模式下显示分栏视图，始终显示预览
        this.editorContainer.style.display = 'flex';
        this.previewContainer.style.display = 'flex';
        this.mainContainer.style.flexDirection = 'row';
        
        this.editor.focus();
        
        // 显示提示信息
        this.showEditingHint();
        
        // 调整窗口大小以适应分栏视图
        this.adjustWindowSize(true);
    }

    exitEditingMode() {
        this.isEditing = false;
        this.editor.classList.remove('editing');
        this.editor.blur();
        
        // 更新编辑按钮状态
        this.editBtn.classList.remove('active');
        this.editBtn.title = '编辑模式';
        
        // 非编辑模式下只显示预览
        this.editorContainer.style.display = 'none';
        this.previewContainer.style.display = 'flex';
        this.mainContainer.style.flexDirection = 'column';
        
        // 隐藏提示信息
        this.hideEditingHint();
        
        // 调整窗口大小以适应内容
        this.adjustWindowSize(false);
    }

    showEditingHint() {
        // 如果已经有提示，先移除
        this.hideEditingHint();
        
        const hint = document.createElement('div');
        hint.id = 'editing-hint';
        hint.innerHTML = '编辑模式 - 按 ESC 或点击编辑按钮退出';
        hint.style.cssText = `
            position: fixed;
            top: 50px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 8px 16px;
            border-radius: 4px;
            font-size: 12px;
            z-index: 1000;
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.3s ease;
        `;
        
        document.body.appendChild(hint);
        
        // 动画显示
        setTimeout(() => {
            hint.style.opacity = '1';
        }, 100);
        
        // 3秒后自动隐藏
        setTimeout(() => {
            this.hideEditingHint();
        }, 3000);
    }

    hideEditingHint() {
        const hint = document.getElementById('editing-hint');
        if (hint) {
            hint.style.opacity = '0';
            setTimeout(() => {
                hint.remove();
            }, 300);
        }
    }

    adjustWindowSize(isEditing) {
        if (isEditing) {
            // 编辑模式：更宽的窗口以容纳分栏视图
            ipcRenderer.send('resize-window', { width: 1200, height: 700 });
        } else {
            // 预览模式：根据内容实际尺寸调整窗口
            setTimeout(() => {
                // 获取工具栏高度
                const toolbar = document.getElementById('toolbar');
                const toolbarHeight = toolbar ? toolbar.offsetHeight : 32;
                
                // 创建一个测量容器来精确计算文本尺寸
                const measureContainer = document.createElement('div');
                measureContainer.style.cssText = `
                    position: absolute;
                    visibility: hidden;
                    left: -9999px;
                    top: -9999px;
                    width: auto;
                    height: auto;
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                    font-size: ${this.config.fontSize || 14}px;
                    line-height: 1.6;
                    color: #000000;
                    word-wrap: break-word;
                    overflow-wrap: break-word;
                    white-space: pre-wrap;
                    max-width: 600px;
                    padding: 20px;
                    box-sizing: border-box;
                `;
                
                // 将当前预览内容放入测量容器
                measureContainer.innerHTML = this.preview.innerHTML;
                document.body.appendChild(measureContainer);
                
                // 测量实际内容尺寸
                const actualWidth = measureContainer.scrollWidth;
                const actualHeight = measureContainer.scrollHeight;
                
                // 清理测量容器
                document.body.removeChild(measureContainer);
                
                // 计算窗口尺寸
                const minWidth = 300;
                const maxWidth = 800;
                const minHeight = 200;
                const maxHeight = window.screen.height * 0.9;
                
                // 窗口宽度 = 内容宽度，限制在合理范围内
                let windowWidth = Math.max(actualWidth, minWidth);
                windowWidth = Math.min(windowWidth, maxWidth);
                
                // 窗口高度 = 工具栏 + 内容高度
                let windowHeight = toolbarHeight + actualHeight;
                windowHeight = Math.max(windowHeight, minHeight);
                windowHeight = Math.min(windowHeight, maxHeight);
                
                // 发送调整窗口大小的请求
                ipcRenderer.send('resize-window', { 
                    width: Math.round(windowWidth), 
                    height: Math.round(windowHeight) 
                });
            }, 50);
        }
    }

    updatePreview() {
        const markdownText = this.editor.value;
        const htmlContent = marked.parse(markdownText);
        this.preview.innerHTML = htmlContent;
        
        // 如果不在编辑模式，调整窗口大小
        if (!this.isEditing) {
            setTimeout(() => {
                this.adjustWindowSize(false);
            }, 100);
        }
    }

    updateTitle() {
        document.title = 'Focus Markdown Editor';
    }

    toggleAlwaysOnTop() {
        // 切换置顶状态
        const newAlwaysOnTop = !this.config.alwaysOnTop;
        
        // 更新配置
        this.updateConfig({
            alwaysOnTop: newAlwaysOnTop
        });
    }
    
    async updateConfig(newConfig) {
        try {
            this.config = await ipcRenderer.invoke('update-config', newConfig);
            this.updateUI();
        } catch (error) {
            console.error('Error updating config:', error);
        }
    }

    showSettings() {
        this.updateSettingsUI();
        this.settingsModal.classList.remove('hidden');
    }

    hideSettings() {
        this.settingsModal.classList.add('hidden');
    }

    resetSettings() {
        this.bgColorInput.value = '#ffffff';
        this.bgColorTextInput.value = '#ffffff';
        this.opacityInput.value = 0.95;
        this.opacityValue.textContent = '95%';
        this.fontSizeInput.value = 14;
        this.fontSizeValue.textContent = '14px';
        this.alwaysOnTopInput.checked = true;
    }

    async applySettings() {
        const newConfig = {
            backgroundColor: this.bgColorInput.value,
            opacity: parseFloat(this.opacityInput.value),
            fontSize: parseInt(this.fontSizeInput.value),
            alwaysOnTop: this.alwaysOnTopInput.checked
        };

        await this.updateConfig(newConfig);
        this.hideSettings();
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new MarkdownEditor();
});
