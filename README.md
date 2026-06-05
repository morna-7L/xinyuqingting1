# 心语倾听 - 高校同辈倾诉平台

一款聚焦高校学生群体的同辈关怀型线上倾诉平台，提供24小时即时倾诉匹配、同辈共情互助、积分激励体系、社区话题讨论等功能。

## 功能特性

- ✅ 用户注册/登录（手机号/用户名 + 密码）
- ✅ JWT Token 身份认证
- ✅ 密码 bcrypt 加密存储
- ✅ 匿名发帖/评论（不泄露用户名）
- ✅ 普通用户 / 倾听者 / 管理员 角色区分
- ✅ 管理后台（用户管理、投诉管理、反馈管理）
- ✅ 积分系统

## 技术栈

- **前端**: HTML5 + CSS3 + JavaScript (原生)
- **后端**: Node.js + Express
- **数据库**: SQLite (better-sqlite3)
- **认证**: JWT (jsonwebtoken)
- **密码加密**: bcryptjs

## 项目结构

```
d:\tree hole\
├── index.html          # 主页面
├── styles.css          # 样式文件
├── app.js              # 前端JavaScript
├── server.js           # Express服务器入口
├── database.js         # 数据库操作模块
├── package.json        # 项目依赖
├── middleware/
│   └── auth.js         # JWT认证中间件
├── routes/
│   ├── auth.js         # 认证路由
│   └── posts.js        # 帖子/社区路由
└── README.md           # 项目说明
```

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 启动服务器

```bash
npm start
```

或开发模式（支持热重载）：

```bash
npm run dev
```

### 3. 访问应用

服务器启动后，在浏览器中访问：

```
http://localhost:3000
```

## 默认账户

### 管理员账户
- 用户名: `admin`
- 密码: `admin123`

### 普通用户
请通过注册页面自行注册

## API 接口

### 认证接口

| 方法 | 路径 | 说明 | 需认证 |
|------|------|------|--------|
| POST | `/api/auth/register` | 用户注册 | 否 |
| POST | `/api/auth/login` | 用户登录 | 否 |
| GET | `/api/auth/me` | 获取当前用户 | 是 |
| PUT | `/api/auth/profile` | 更新个人资料 | 是 |
| POST | `/api/auth/logout` | 退出登录 | 是 |

### 社区接口

| 方法 | 路径 | 说明 | 需认证 |
|------|------|------|--------|
| GET | `/api/posts` | 获取帖子列表 | 否 |
| GET | `/api/posts/:id` | 获取帖子详情 | 否 |
| POST | `/api/posts` | 发布帖子 | 是 |
| DELETE | `/api/posts/:id` | 删除帖子 | 是 |
| POST | `/api/posts/:id/like` | 点赞 | 是 |
| POST | `/api/posts/:id/comments` | 评论 | 是 |

### 管理接口

| 方法 | 路径 | 说明 | 需认证 |
|------|------|------|--------|
| GET | `/api/admin/users` | 用户列表 | 管理员 |
| PUT | `/api/admin/users/:id/role` | 更新用户角色 | 管理员 |
| GET | `/api/admin/complaints` | 投诉列表 | 管理员 |
| PUT | `/api/admin/complaints/:id` | 更新投诉状态 | 管理员 |
| GET | `/api/admin/feedback` | 反馈列表 | 管理员 |
| PUT | `/api/admin/feedback/:id` | 更新反馈状态 | 管理员 |

## 数据库

SQLite数据库文件位于 `xinyu.db`，首次运行时会自动创建并初始化表结构。

### 数据表

- `users` - 用户表
- `posts` - 帖子表
- `comments` - 评论表
- `points_history` - 积分记录表
- `complaints` - 投诉表
- `feedback` - 反馈表
- `listen_records` - 倾听记录表

## 安全说明

1. 密码使用 bcryptjs 加密存储
2. 使用 JWT Token 进行身份认证
3. 敏感操作需要携带有效 Token
4. 管理功能需要管理员权限
5. 匿名发布不泄露用户真实身份

## 开发说明

如需修改端口，修改 `server.js` 中的 `PORT` 常量或设置环境变量。

```javascript
const PORT = process.env.PORT || 3000;
```

## 许可

MIT License
