# Atom-
用于面试Atoms提交笔试作品

# CodeForge AI - 智能代码生成平台

## 项目简介

CodeForge AI 是一个基于人工智能的 Web 应用开发平台，通过对话式界面帮助用户快速生成完整的 Web 应用程序。用户只需描述想要的功能，AI 助手就会实时生成对应的 HTML、CSS 和 JavaScript 代码，并在预览面板中即时展示。

该平台旨在简化 Web 开发流程，让不具备编程知识的用户也能轻松创建专业的 Web 应用。

## 核心功能

- 🤖 **AI 代码生成**: 基于通义千问大模型，根据自然语言描述生成完整代码
- 💬 **对话式交互**: 通过聊天界面与 AI 助手交流，迭代优化代码
- 👁️ **实时预览**: 代码生成后立即在浏览器中预览效果
- 📝 **版本管理**: 自动保存每次代码生成的历史版本
- 💾 **代码导出**: 支持将生成的代码导出为 HTML 文件
- 🔐 **匿名访问**: 无需登录即可使用所有功能（开发模式）

## 技术架构

### 后端技术栈

- **框架**: FastAPI (Python 异步 Web 框架)
- **数据库**: SQLite + SQLAlchemy (异步 ORM)
- **AI 服务**: 通义千问 (Qwen) API
- **认证**: OIDC (可选，当前已禁用)
- **部署**: Uvicorn ASGI 服务器

### 前端技术栈

- **框架**: React 18 + TypeScript
- **构建工具**: Vite 5
- **UI 组件**: Radix UI + shadcn/ui
- **样式**: Tailwind CSS 3
- **状态管理**: TanStack Query
- **HTTP 客户端**: Axios

### AI 模型配置

- **服务商**: 阿里云通义千问 (DashScope)
- **API 地址**: `https://dashscope.aliyuncs.com/compatible-mode/v1`
- **默认模型**: `qwen-plus` (性能均衡)
- **可选模型**: 
  - `qwen-turbo` - 速度最快，成本低
  - `qwen-max` - 质量最高
  - `qwen-long` - 长上下文支持

## 项目结构

```
app/
├── backend/                    # 后端服务
│   ├── core/                   # 核心模块
│   │   ├── config.py          # 配置管理
│   │   ├── database.py        # 数据库连接
│   │   └── auth.py            # 认证模块
│   ├── routers/               # API 路由
│   │   ├── aihub.py          # AI 服务接口
│   │   ├── messages.py       # 消息管理
│   │   ├── projects.py       # 项目管理
│   │   └── code_versions.py  # 代码版本
│   ├── services/              # 业务逻辑
│   │   ├── aihub.py          # AI 服务实现
│   │   ├── messages.py       # 消息服务
│   │   └── projects.py       # 项目服务
│   ├── models/                # 数据模型
│   ├── schemas/               # 数据验证
│   ├── main.py                # 应用入口
│   └── requirements.txt       # Python 依赖
│
├── frontend/                   # 前端应用
│   ├── src/
│   │   ├── pages/             # 页面组件
│   │   │   ├── Index.tsx     # 首页
│   │   │   └── Workspace.tsx # 工作区（主要功能）
│   │   ├── components/        # UI 组件
│   │   ├── lib/               # 工具函数
│   │   └── api/               # API 调用
│   ├── package.json           # Node.js 依赖
│   └── vite.config.ts         # Vite 配置
│
└── .env                        # 环境变量配置
```

## 快速开始

### 环境要求

- Python 3.10+
- Node.js 18+
- pnpm 8+

### 安装步骤

#### 1. 克隆项目

```bash
git clone <repository-url>
cd Atom应用搭建方案
```

#### 2. 配置环境变量

编辑 `app/.env` 文件，配置通义千问 API Key：

```env
# AI 服务配置
APP_AI_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
APP_AI_KEY=sk-your-api-key-here  # 替换为你的真实 API Key
```

获取 API Key:

1. 访问 https://dashscope.aliyun.com/
2. 注册/登录阿里云账号
3. 开通通义千问服务
4. 创建 API Key

#### 3. 安装后端依赖

```bash
cd app/backend
pip install -r requirements.txt
```

#### 4. 安装前端依赖

```bash
cd app/frontend
pnpm install
```

### 运行应用

#### 启动后端服务

```bash
cd app/backend
python main.py
```

后端将运行在: http://localhost:8000

#### 启动前端服务

```bash
cd app/frontend
pnpm run dev
```

前端将运行在: http://localhost:3000

### 使用应用

1. 打开浏览器访问 http://localhost:3000
2. 点击 "New Project" 创建新项目
3. 在聊天框输入你的需求，例如：
   - "创建一个计算器应用"
   - "帮我做一个待办事项列表"
   - "生成一个天气预报页面"
4. AI 会实时生成代码并显示预览
5. 可以通过对话继续优化代码
6. 点击 "Export" 按钮导出最终代码

## API 文档

后端提供 RESTful API，访问 http://localhost:8000/docs 查看完整的 API 文档。

### 主要接口

- `POST /api/v1/aihub/gentxt` - AI 文本生成（支持流式响应）
- `GET /api/v1/entities/projects` - 获取项目列表
- `POST /api/v1/entities/projects` - 创建新项目
- `GET /api/v1/entities/messages` - 获取消息历史
- `POST /api/v1/entities/messages` - 发送新消息
- `GET /api/v1/entities/code_versions` - 获取代码版本
- `POST /api/v1/entities/code_versions` - 保存代码版本

## 配置说明

### 环境变量 (.env)

| 变量名            | 说明             | 示例值                                              |
| ----------------- | ---------------- | --------------------------------------------------- |
| `APP_AI_BASE_URL` | AI 服务 API 地址 | `https://dashscope.aliyuncs.com/compatible-mode/v1` |
| `APP_AI_KEY`      | 通义千问 API Key | `sk-xxxxx`                                          |
| `DATABASE_URL`    | 数据库连接字符串 | `sqlite+aiosqlite:///./app.db`                      |
| `HOST`            | 服务器监听地址   | `0.0.0.0`                                           |
| `PORT`            | 服务器端口       | `8000`                                              |
| `DEBUG`           | 调试模式         | `true`                                              |

### 切换 AI 模型

编辑 `app/frontend/src/pages/Workspace.tsx` 第 206 行：

```typescript
// 当前使用 qwen-plus
model: 'qwen-plus',

// 可切换为其他模型
// model: 'qwen-turbo',  // 更快更便宜
// model: 'qwen-max',    // 质量最高
// model: 'qwen-long',   // 长上下文
```

## 常见问题

### Q: 如何查看 API 使用量？

A: 访问 https://dashscope.aliyun.com/ 登录后进入"费用中心" -> "用量查询"

### Q: 遇到超时错误怎么办？

A: 检查网络连接，确保可以访问 `dashscope.aliyuncs.com`

### Q: 想切换回模拟模式？

A: 在 `.env` 文件中注释掉 AI 配置：

```env
# APP_AI_BASE_URL=...
# APP_AI_KEY=...
```

### Q: 如何修改鉴权设置？

A: 当前已禁用鉴权，如需启用，修改 `app/backend/dependencies/auth.py`

## 开发说明

### 后端开发

- 使用 FastAPI 的依赖注入系统
- 数据库操作使用 SQLAlchemy 异步 ORM
- API 路由按功能模块组织在 `routers/` 目录
- 业务逻辑封装在 `services/` 目录

### 前端开发

- 组件化开发，UI 组件位于 `src/components/ui/`
- 使用 TypeScript 进行类型检查
- Tailwind CSS 用于样式设计
- TanStack Query 管理服务端状态

## 许可证

本项目仅供学习和研究使用。

## 更新日志

### 2026-05-24

- ✅ 集成通义千问 API
- ✅ 移除鉴权要求，支持匿名访问
- ✅ 添加 AI 服务容错机制（模拟模式）
- ✅ 优化前端交互体验
- ✅ 完善项目文档
