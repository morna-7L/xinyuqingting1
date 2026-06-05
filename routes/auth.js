const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../database');
const { generateToken, authMiddleware } = require('../middleware/auth');

const router = express.Router();

// 格式化用户对象
function formatUser(user) {
    return {
        id: user.id,
        username: user.username,
        phone: user.phone,
        school: user.school,
        major: user.major || '',
        flowerName: user.flower_name || '🌺 ' + user.username,
        role: user.role,
        points: user.points || 0,
        rank: 0,
        servedCount: user.served_count || 0,
        rating: 5.0,
        bio: user.bio || '',
        totalListenTime: user.total_listen_time || 0,
        todayListenTime: user.today_listen_time || 0
    };
}

// 用户注册
router.post('/register', async (req, res) => {
    try {
        const { username, phone, password, school } = req.body;
        
        if (!username || !phone || !password) {
            return res.status(400).json({ error: '请填写完整信息' });
        }
        
        if (username.length < 2 || username.length > 20) {
            return res.status(400).json({ error: '用户名长度应为2-20个字符' });
        }
        
        if (!/^1[3-9]\d{9}$/.test(phone)) {
            return res.status(400).json({ error: '请输入正确的手机号' });
        }
        
        if (password.length < 6) {
            return res.status(400).json({ error: '密码至少6位' });
        }
        
        const existingUser = await db.findUserByUsernameOrPhone(username);
        if (existingUser) {
            return res.status(400).json({ error: '用户名已存在' });
        }
        
        const userId = await db.createUser(username, password, phone, school || '');
        const user = await db.findUserById(userId);
        const token = generateToken(user);
        
        res.json({
            message: '注册成功',
            token,
            user: formatUser(user)
        });
    } catch (error) {
        console.error('注册错误:', error);
        res.status(500).json({ error: '服务器错误，请稍后重试' });
    }
});

// 用户登录
router.post('/login', async (req, res) => {
    try {
        const { loginField, password } = req.body;
        
        if (!loginField || !password) {
            return res.status(400).json({ error: '请输入用户名/手机号和密码' });
        }
        
        let user = await db.findUserByUsernameOrPhone(loginField);
        
        if (!user) {
            return res.status(401).json({ error: '用户不存在' });
        }
        
        const passwordValid = bcrypt.compareSync(password, user.password);
        if (!passwordValid) {
            return res.status(401).json({ error: '密码错误' });
        }
        
        const token = generateToken(user);
        
        res.json({
            message: '登录成功',
            token,
            user: formatUser(user)
        });
    } catch (error) {
        console.error('登录错误:', error);
        res.status(500).json({ error: '服务器错误，请稍后重试' });
    }
});

// 获取当前用户信息
router.get('/me', authMiddleware, async (req, res) => {
    try {
        const user = await db.findUserById(req.user.id);
        
        if (!user) {
            return res.status(404).json({ error: '用户不存在' });
        }
        
        res.json({ user: formatUser(user) });
    } catch (error) {
        console.error('获取用户信息错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

// 更新个人资料
router.put('/profile', authMiddleware, async (req, res) => {
    try {
        const user = await db.findUserById(req.user.id);
        
        res.json({
            message: '资料更新成功',
            user: formatUser(user)
        });
    } catch (error) {
        console.error('更新资料错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

// 退出登录
router.post('/logout', authMiddleware, (req, res) => {
    res.json({ message: '已退出登录' });
});

module.exports = router;
