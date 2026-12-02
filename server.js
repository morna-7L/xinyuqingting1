const express = require('express');
const cors = require('cors');
const path = require('path');
const os = require('os');
const { initDatabase } = require('./database');
const authRoutes = require('./routes/auth');
const postsRoutes = require('./routes/posts');
const matchRoutes = require('./routes/match');

const app = express();
const PORT = process.env.PORT || 3000;

// 获取本机IP地址
function getLocalIP() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return 'localhost';
}

// 中间件
app.use((req, res, next) => {
  console.log('[' + new Date().toLocaleTimeString() + '] ' + req.method + ' ' + req.path);
  next();
});
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件服务
app.use(express.static(path.join(__dirname)));

// 游戏页面（显式路由，确保能访问）
app.get('/quiz_game.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'quiz_game.html'));
});

// API路由
app.use('/api/auth', authRoutes);
app.use('/api', postsRoutes);
app.use('/api', matchRoutes);

// 健康检查
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: '心语倾听服务器运行中' });
});

// 处理SPA路由 - 所有未匹配的请求返回index.html
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// 错误处理中间件
app.use((err, req, res, next) => {
    console.error('服务器错误:', err);
    res.status(500).json({ error: '服务器内部错误' });
});

// 启动服务器（先初始化数据库）
async function startServer() {
    try {
        await initDatabase();
        
        const localIP = getLocalIP();
        
        app.listen(PORT, '0.0.0.0', () => {
            console.log(`
╔═══════════════════════════════════════════════════════╗
║              心语倾听 服务器已启动                 ║
╠═══════════════════════════════════════════════════════╣
║  本机访问: http://localhost:${PORT}                      ║
║  局域网访问: http://${localIP}:${PORT}              ║
║                                                       ║
║  其他设备访问请使用局域网址！                       ║
║  管理账户: admin / admin123                          ║
╚═══════════════════════════════════════════════════════╝
            `);
        });
    } catch (error) {
        console.error('服务器启动失败:', error);
        process.exit(1);
    }
}

startServer();

module.exports = app;
