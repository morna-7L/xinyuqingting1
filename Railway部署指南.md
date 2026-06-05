# Railway 部署指南

## 🚀 快速部署

### 步骤1：注册账号

1. 访问 https://railway.app
2. 用 GitHub 账号登录（没有的话先注册 GitHub）

### 步骤2：创建 GitHub 仓库

1. 访问 https://github.com/new
2. 创建一个新仓库
3. 仓库名随便填（比如：xinyuqingting）

### 步骤3：上传代码

在你的本地电脑 `d:\tree hole` 文件夹中，按顺序运行：

```bash
git init
git add .
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/你的用户名/你的仓库名.git
git push -u origin main
```

### 步骤4：在 Railway 部署

1. 登录 Railway
2. 点击 "+ New Project"
3. 选择 "Deploy from GitHub repo"
4. 选择你刚才创建的仓库
5. 点击 "Deploy Now"

### 步骤5：等待部署

等待1-2分钟，Railway 会自动部署！

### 步骤6：获取访问地址

部署完成后，Railway 会给你一个链接，类似：
```
https://你的项目名.up.railway.app
```

把这个链接分享给任何人就能访问了！

---

## 💰 费用说明

- Railway Hobby 计划免费
- 每月有免费额度
- 超过免费额度才会收费
- 个人使用完全够用

---

## 📝 重要提示

1. 数据库会自动保存在 Railway 的存储中
2. 免费版不保证 100% 上线（但一般够用）
3. 需要升级付费版才能获得更好的稳定性

---

## 🎯 部署成功后

把你的网址分享给朋友，他们就能在任何地方访问了！
