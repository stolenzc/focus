const { app, BrowserWindow, Menu, ipcMain, screen, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let config = {
  backgroundColor: '#ffffff',
  opacity: 0.95,
  fontSize: 14,
  alwaysOnTop: true,
  width: 800,
  height: 600
};

const configPath = path.join(app.getPath('userData'), 'config.json');

// 加载配置文件
function loadConfig() {
  try {
    if (fs.existsSync(configPath)) {
      const data = fs.readFileSync(configPath, 'utf8');
      if (data.trim()) {
        config = { ...config, ...JSON.parse(data) };
      }
    }
  } catch (error) {
    console.error('Error loading config:', error);
    // 如果配置文件损坏，删除它并使用默认配置
    try {
      fs.unlinkSync(configPath);
    } catch (unlinkError) {
      console.error('Error removing corrupted config:', unlinkError);
    }
  }
}

// 保存配置文件
function saveConfig() {
  try {
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
  } catch (error) {
    console.error('Error saving config:', error);
  }
}

function createWindow() {
  // 获取主显示器信息
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.workAreaSize;

  mainWindow = new BrowserWindow({
    width: 400, // 初始更小的宽度
    height: 300, // 初始更小的高度
    minWidth: 200, // 减少最小宽度
    minHeight: 150, // 减少最小高度
    resizable: true, // 允许手动调整窗口大小
    backgroundColor: config.backgroundColor,
    opacity: config.opacity,
    alwaysOnTop: config.alwaysOnTop,
    titleBarStyle: 'hiddenInset', // 更紧凑的标题栏样式
    vibrancy: 'under-window', // macOS 毛玻璃效果
    frame: false, // 移除窗口边框，获得更紧凑的外观
    hasShadow: true, // 保持阴影效果
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true
    },
    show: false
  });

  // 居中显示窗口
  mainWindow.center();

  // 加载主页面
  mainWindow.loadFile('src/index.html');

  // 窗口准备好后显示
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    
    // 确保窗口在所有桌面空间中都保持置顶
    if (config.alwaysOnTop) {
      mainWindow.setAlwaysOnTop(true, 'screen-saver');
      mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    }
  });

  // 创建菜单
  createMenu();
}

function createMenu() {
  const template = [
    {
      label: 'Focus',
      submenu: [
        {
          label: '偏好设置',
          accelerator: 'Cmd+,',
          click: () => {
            mainWindow.webContents.send('show-preferences');
          }
        },
        { type: 'separator' },
        {
          label: '置顶切换',
          accelerator: 'Cmd+T',
          click: () => {
            config.alwaysOnTop = !config.alwaysOnTop;
            mainWindow.setAlwaysOnTop(config.alwaysOnTop, 'screen-saver');
            mainWindow.setVisibleOnAllWorkspaces(config.alwaysOnTop, { visibleOnFullScreen: true });
            saveConfig();
            mainWindow.webContents.send('config-updated', config);
          }
        },
        { type: 'separator' },
        { role: 'quit', label: '退出' }
      ]
    },
    {
      label: '编辑',
      submenu: [
        { role: 'undo', label: '撤销' },
        { role: 'redo', label: '重做' },
        { type: 'separator' },
        { role: 'cut', label: '剪切' },
        { role: 'copy', label: '复制' },
        { role: 'paste', label: '粘贴' },
        { role: 'selectall', label: '全选' }
      ]
    },
    {
      label: '视图',
      submenu: [
        { role: 'reload', label: '重新加载' },
        { role: 'toggledevtools', label: '开发者工具' }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// IPC 事件处理
ipcMain.handle('get-config', () => {
  return config;
});

ipcMain.handle('update-config', (event, newConfig) => {
  config = { ...config, ...newConfig };
  
  // 应用新配置
  if (newConfig.backgroundColor) {
    mainWindow.setBackgroundColor(newConfig.backgroundColor);
  }
  
  if (newConfig.opacity !== undefined) {
    mainWindow.setOpacity(newConfig.opacity);
  }
  
  if (newConfig.alwaysOnTop !== undefined) {
    mainWindow.setAlwaysOnTop(newConfig.alwaysOnTop, 'screen-saver');
    mainWindow.setVisibleOnAllWorkspaces(newConfig.alwaysOnTop, { visibleOnFullScreen: true });
  }
  
  saveConfig();
  return config;
});

// 处理窗口大小调整
ipcMain.on('resize-window', (event, { width, height }) => {
  if (mainWindow) {
    // 获取当前屏幕工作区域
    const primaryDisplay = screen.getPrimaryDisplay();
    const { width: screenWidth, height: screenHeight } = primaryDisplay.workAreaSize;
    
    // 确保窗口大小不超过屏幕尺寸
    const finalWidth = Math.min(width, screenWidth - 100);
    const finalHeight = Math.min(height, screenHeight - 100);
    
    // 设置窗口大小
    mainWindow.setSize(finalWidth, finalHeight);
    
    // 重新居中
    mainWindow.center();
    
    // 保持窗口可以手动调整大小
    // mainWindow.setResizable(false); // 移除这行，保持可调整
  }
});

app.whenReady().then(() => {
  loadConfig();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  saveConfig();
});
