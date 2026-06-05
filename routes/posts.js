const express = require('express');
const db = require('../database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// 倾听者上线
router.post('/listener/online', authMiddleware, async (req, res) => {
    try {
        await db.updateUserRole(req.user.id, 'listener');
        res.json({ message: '上线成功' });
    } catch (error) {
        console.error('上线错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

// 倾听者下线
router.post('/listener/offline', authMiddleware, async (req, res) => {
    try {
        await db.updateUserRole(req.user.id, 'user');
        res.json({ message: '下线成功' });
    } catch (error) {
        console.error('下线错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

// 获取在线倾听者列表
router.get('/listeners/online', async (req, res) => {
    try {
        const listeners = await db.getOnlineListeners();
        res.json({ listeners, count: listeners.length });
    } catch (error) {
        console.error('获取在线倾听者错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

// 匹配倾诉者与倾听者（优先真人）
router.post('/match', authMiddleware, async (req, res) => {
    try {
        const { category } = req.body;
        const listeners = await db.getOnlineListeners();
        
        if (listeners.length === 0) {
            return res.json({ 
                success: false, 
                message: '当前没有在线的倾听者，请稍后再试',
                waiting: true
            });
        }
        
        // 随机选择一个在线的真人倾听者
        const matchedListener = listeners[Math.floor(Math.random() * listeners.length)];
        
        res.json({ 
            success: true, 
            listener: {
                id: matchedListener.id,
                username: matchedListener.username,
                flowerName: matchedListener.flower_name || '🌺 倾听者',
                school: matchedListener.school
            },
            message: '已为您匹配到一位真人倾听者'
        });
    } catch (error) {
        console.error('匹配错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

// 获取帖子列表
router.get('/posts', async (req, res) => {
    try {
        const { category } = req.query;
        const posts = await db.getAllPosts(category);
        res.json({ posts });
    } catch (error) {
        console.error('获取帖子错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

// 创建帖子 (需要登录)
router.post('/posts', authMiddleware, async (req, res) => {
    try {
        const { title, content, category, isAnonymous } = req.body;
        
        if (!title || !content) {
            return res.status(400).json({ error: '请填写标题和内容' });
        }
        
        const postId = await db.createPost(
            req.user.id,
            category || 'discussion',
            title,
            content,
            isAnonymous || false
        );
        
        // 增加积分
        await db.addPoints(req.user.id, 20, '发布社区话题');
        
        res.json({ message: '发布成功', postId });
    } catch (error) {
        console.error('创建帖子错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

// 提交投诉
router.post('/complaints', authMiddleware, async (req, res) => {
    try {
        const { complaintType, targetName, content } = req.body;
        
        await db.createComplaint(req.user.id, complaintType, targetName, content);
        
        res.json({ message: '投诉提交成功' });
    } catch (error) {
        console.error('提交投诉错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

// 提交反馈
router.post('/feedback', authMiddleware, async (req, res) => {
    try {
        const { feedbackType, content } = req.body;
        
        await db.createFeedback(req.user.id, feedbackType, content);
        
        res.json({ message: '反馈提交成功' });
    } catch (error) {
        console.error('提交反馈错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

// 获取用户列表 (管理员)
router.get('/admin/users', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: '无权访问' });
        }
        
        const users = await db.getAllUsers();
        res.json({ users });
    } catch (error) {
        console.error('获取用户列表错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

// 更新用户角色 (管理员)
router.put('/admin/users/:id/role', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: '无权访问' });
        }
        
        const { role } = req.body;
        await db.updateUserRole(req.params.id, role);
        
        res.json({ message: '角色更新成功' });
    } catch (error) {
        console.error('更新角色错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

// 获取投诉列表 (管理员)
router.get('/admin/complaints', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: '无权访问' });
        }
        
        const complaints = await db.getAllComplaints();
        res.json({ complaints });
    } catch (error) {
        console.error('获取投诉错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

// 获取反馈列表 (管理员)
router.get('/admin/feedback', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: '无权访问' });
        }
        
        const feedback = await db.getAllFeedback();
        res.json({ feedback });
    } catch (error) {
        console.error('获取反馈错误:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

module.exports = router;
