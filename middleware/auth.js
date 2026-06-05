const jwt = require('jsonwebtoken');

const JWT_SECRET = 'xinyuqingting_secret_key_2024';
const JWT_EXPIRES_IN = '7d';

// 生成JWT token
function generateToken(user) {
    return jwt.sign(
        {
            id: user.id,
            username: user.username,
            role: user.role
        },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
    );
}

// 验证JWT token
function verifyToken(token) {
    try {
        return jwt.verify(token, JWT_SECRET);
    } catch (error) {
        return null;
    }
}

// 认证中间件
function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
        return res.status(401).json({ error: '未提供认证令牌' });
    }
    
    const token = authHeader.startsWith('Bearer ') 
        ? authHeader.slice(7) 
        : authHeader;
    
    const decoded = verifyToken(token);
    
    if (!decoded) {
        return res.status(401).json({ error: '无效或过期的令牌' });
    }
    
    req.user = decoded;
    next();
}

// 可选认证中间件 (不强制登录)
function optionalAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
        req.user = null;
        return next();
    }
    
    const token = authHeader.startsWith('Bearer ') 
        ? authHeader.slice(7) 
        : authHeader;
    
    const decoded = verifyToken(token);
    req.user = decoded || null;
    next();
}

// 管理员权限中间件
function adminMiddleware(req, res, next) {
    if (!req.user) {
        return res.status(401).json({ error: '请先登录' });
    }
    
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: '需要管理员权限' });
    }
    
    next();
}

module.exports = {
    generateToken,
    verifyToken,
    authMiddleware,
    optionalAuth,
    adminMiddleware,
    JWT_SECRET
};
