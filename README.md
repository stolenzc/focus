# Focus Markdown Editor

一个基于 Electron 的简洁 macOS Markdown 编辑器，专为专注写作而设计。

## 功能特性

- 🖥️ **自适应窗口大小** - 根据内容自动调整窗口大小
- 📌 **全局置顶** - 跨桌面空间保持显示和置顶
- ⚙️ **可配置界面** - 支持自定义背景颜色、透明度、字体大小
- 📝 **Markdown 支持** - 实时预览和渲染
- ⌨️ **快捷键支持** - 完整的键盘快捷键
- 🖱️ **拖拽窗口** - 单击窗口任意位置可拖动窗口
- ✏️ **双击编辑** - 双击预览区域进入编辑模式
- 📄 **纯内存编辑** - 内容仅在内存中编辑，关闭后不保存

## 安装和运行

### 开发环境

1. 配置镜像源（可选，国内用户建议配置）：
```bash
yarn config set registry https://registry.npmmirror.com
yarn config set electron_mirror https://cdn.npmmirror.com/binaries/electron/
```

2. 安装依赖：
```bash
yarn install
```

3. 启动开发模式：
```bash
yarn start
```

### 构建应用

构建 macOS 应用：
```bash
yarn build-mac
```

## 快捷键

- `Cmd+P` - 切换预览（仅编辑模式）
- `Cmd+T` - 切换置顶
- `Cmd+,` - 偏好设置
- `双击` - 进入编辑模式
- `ESC` - 退出编辑模式

## 项目结构

```
focus/
├── src/
│   ├── main.js         # 主进程
│   ├── index.html      # 主页面
│   ├── styles.css      # 样式文件
│   └── renderer.js     # 渲染进程
├── package.json        # 项目配置
└── README.md          # 说明文档
```

## 配置文件

应用配置会自动保存到用户数据目录中的 `config.json` 文件：

```json
{
  "backgroundColor": "#ffffff",
  "opacity": 0.95,
  "fontSize": 14,
  "alwaysOnTop": true,
  "width": 800,
  "height": 600
}
```

## 技术栈

- **Electron** - 跨平台桌面应用框架
- **Marked** - Markdown 解析和渲染
- **原生 JavaScript** - 无额外前端框架依赖
- **Yarn** - 包管理器，配置了国内镜像源

## 开发说明

项目使用 Yarn 作为包管理器，并配置了国内镜像源以提高下载速度。`.yarnrc` 文件包含了镜像配置，确保依赖下载的稳定性。

## 许可证

MIT License
