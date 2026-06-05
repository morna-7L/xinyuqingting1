const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, 'xinyu.db');

// 创建数据库连接
let db;

function initDatabase() {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(DB_PATH, (err) => {
      if (err) {
        console.error('数据库打开失败:', err);
        reject(err);
        return;
      }
      console.log('✅ 数据库连接成功');
      
      // 初始化表
      initTables().then(resolve).catch(reject);
    });
  });
}

// 初始化所有表
function initTables() {
  return new Promise((resolve, reject) => {
    const schema = `
      -- 用户表
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        phone TEXT UNIQUE,
        password TEXT NOT NULL,
        school TEXT,
        role TEXT DEFAULT 'user',
        points INTEGER DEFAULT 0,
        total_listen_time INTEGER DEFAULT 0,
        today_listen_time INTEGER DEFAULT 0,
        served_count INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      -- 帖子表
      CREATE TABLE IF NOT EXISTS posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        category TEXT NOT NULL,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        is_anonymous INTEGER DEFAULT 0,
        likes INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      );

      -- 评论表
      CREATE TABLE IF NOT EXISTS comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        post_id INTEGER NOT NULL,
        user_id INTEGER,
        content TEXT NOT NULL,
        is_anonymous INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (post_id) REFERENCES posts(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
      );

      -- 积分记录表
      CREATE TABLE IF NOT EXISTS points_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        type TEXT NOT NULL,
        amount INTEGER NOT NULL,
        reason TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      );

      -- 投诉表
      CREATE TABLE IF NOT EXISTS complaints (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        type TEXT NOT NULL,
        target_name TEXT,
        content TEXT,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      );

      -- 反馈表
      CREATE TABLE IF NOT EXISTS feedback (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        type TEXT NOT NULL,
        content TEXT,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      );

      -- 倾听记录表
      CREATE TABLE IF NOT EXISTS listen_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        category TEXT,
        duration INTEGER NOT NULL,
        content TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      );
    `;

    db.exec(schema, (err) => {
      if (err) {
        console.error('表创建失败:', err);
        reject(err);
        return;
      }
      console.log('✅ 数据库表初始化完成');
      
      // 插入默认管理员账户
      initDefaultAdmin().then(resolve).catch(reject);
    });
  });
}

// 初始化默认管理员
function initDefaultAdmin() {
  return new Promise((resolve, reject) => {
    const ADMIN_USERNAME = 'admin';
    const ADMIN_PASSWORD = 'admin123';
    
    db.get('SELECT id FROM users WHERE username = ?', [ADMIN_USERNAME], (err, row) => {
      if (err) {
        reject(err);
        return;
      }
      
      if (row) {
        console.log('ℹ️  管理员账户已存在');
        resolve();
        return;
      }
      
      const hashedPassword = bcrypt.hashSync(ADMIN_PASSWORD, 10);
      db.run(
        'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
        [ADMIN_USERNAME, hashedPassword, 'admin'],
        (err) => {
          if (err) {
            console.error('管理员创建失败:', err);
            reject(err);
            return;
          }
          console.log('✅ 默认管理员账户创建成功');
          console.log('   用户名: admin');
          console.log('   密码: admin123');
          resolve();
        }
      );
    });
  });
}

// ========== 数据库操作函数 ==========

// 用户操作
function createUser(username, password, phone = null, school = null) {
  return new Promise((resolve, reject) => {
    const hashedPassword = bcrypt.hashSync(password, 10);
    db.run(
      'INSERT INTO users (username, password, phone, school) VALUES (?, ?, ?, ?)',
      [username, hashedPassword, phone, school],
      function(err) {
        if (err) {
          if (err.message.includes('UNIQUE constraint failed')) {
            if (err.message.includes('username')) {
              reject(new Error('用户名已存在'));
            } else if (err.message.includes('phone')) {
              reject(new Error('手机号已存在'));
            } else {
              reject(new Error('注册失败'));
            }
            return;
          }
          reject(err);
          return;
        }
        resolve(this.lastID);
      }
    );
  });
}

function findUserByUsernameOrPhone(loginField) {
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT * FROM users WHERE username = ? OR phone = ?',
      [loginField, loginField],
      (err, row) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(row);
      }
    );
  });
}

function findUserById(userId) {
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT id, username, phone, school, role, points, total_listen_time, today_listen_time, served_count, created_at FROM users WHERE id = ?',
      [userId],
      (err, row) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(row);
      }
    );
  });
}

function getAllUsers() {
  return new Promise((resolve, reject) => {
    db.all(
      'SELECT id, username, phone, school, role, points, created_at FROM users',
      (err, rows) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(rows);
      }
    );
  });
}

function updateUserRole(userId, role) {
  return new Promise((resolve, reject) => {
    db.run(
      'UPDATE users SET role = ? WHERE id = ?',
      [role, userId],
      function(err) {
        if (err) {
          reject(err);
          return;
        }
        resolve(this.changes > 0);
      }
    );
  });
}

// 获取在线倾听者（role为listener的用户）
function getOnlineListeners() {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT id, username, flower_name, school, points, served_count, rating 
       FROM users 
       WHERE role = 'listener' 
       ORDER BY served_count ASC`,
      (err, rows) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(rows);
      }
    );
  });
}

// 帖子操作
function createPost(userId, category, title, content, isAnonymous = false) {
  return new Promise((resolve, reject) => {
    db.run(
      'INSERT INTO posts (user_id, category, title, content, is_anonymous) VALUES (?, ?, ?, ?, ?)',
      [userId, category, title, content, isAnonymous ? 1 : 0],
      function(err) {
        if (err) {
          reject(err);
          return;
        }
        resolve(this.lastID);
      }
    );
  });
}

function getAllPosts(category = null) {
  return new Promise((resolve, reject) => {
    let sql = `
      SELECT 
        p.*,
        u.username as author_name,
        u.role as author_role,
        (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count
      FROM posts p
      LEFT JOIN users u ON p.user_id = u.id
    `;
    const params = [];
    
    if (category) {
      sql += ' WHERE p.category = ?';
      params.push(category);
    }
    
    sql += ' ORDER BY p.created_at DESC';
    
    db.all(sql, params, (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      
      // 处理匿名显示
      const posts = rows.map(row => ({
        ...row,
        author: row.is_anonymous ? '匿名' : row.author_name
      }));
      
      resolve(posts);
    });
  });
}

function getPostById(postId) {
  return new Promise((resolve, reject) => {
    db.get(
      `SELECT 
        p.*,
        u.username as author_name,
        u.role as author_role
      FROM posts p
      LEFT JOIN users u ON p.user_id = u.id
      WHERE p.id = ?`,
      [postId],
      (err, row) => {
        if (err) {
          reject(err);
          return;
        }
        if (row) {
          row.author = row.is_anonymous ? '匿名' : row.author_name;
        }
        resolve(row);
      }
    );
  });
}

// 评论操作
function createComment(postId, userId, content, isAnonymous = false) {
  return new Promise((resolve, reject) => {
    db.run(
      'INSERT INTO comments (post_id, user_id, content, is_anonymous) VALUES (?, ?, ?, ?)',
      [postId, userId, content, isAnonymous ? 1 : 0],
      function(err) {
        if (err) {
          reject(err);
          return;
        }
        resolve(this.lastID);
      }
    );
  });
}

function getCommentsByPostId(postId) {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT 
        c.*,
        u.username as author_name
      FROM comments c
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.post_id = ?
      ORDER BY c.created_at ASC`,
      [postId],
      (err, rows) => {
        if (err) {
          reject(err);
          return;
        }
        
        const comments = rows.map(row => ({
          ...row,
          author: row.is_anonymous ? '匿名' : row.author_name
        }));
        
        resolve(comments);
      }
    );
  });
}

// 积分操作
function addPoints(userId, amount, reason = null) {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run('BEGIN TRANSACTION');
      
      db.run(
        'UPDATE users SET points = points + ? WHERE id = ?',
        [amount, userId],
        (err) => {
          if (err) {
            db.run('ROLLBACK');
            reject(err);
            return;
          }
        }
      );
      
      db.run(
        'INSERT INTO points_history (user_id, type, amount, reason) VALUES (?, ?, ?, ?)',
        [userId, amount > 0 ? 'earn' : 'spend', amount, reason],
        function(err) {
          if (err) {
            db.run('ROLLBACK');
            reject(err);
            return;
          }
          db.run('COMMIT');
          resolve(this.lastID);
        }
      );
    });
  });
}

function getUserPointsHistory(userId) {
  return new Promise((resolve, reject) => {
    db.all(
      'SELECT * FROM points_history WHERE user_id = ? ORDER BY created_at DESC',
      [userId],
      (err, rows) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(rows);
      }
    );
  });
}

// 投诉反馈操作
function createComplaint(userId, type, targetName, content) {
  return new Promise((resolve, reject) => {
    db.run(
      'INSERT INTO complaints (user_id, type, target_name, content) VALUES (?, ?, ?, ?)',
      [userId, type, targetName, content],
      function(err) {
        if (err) {
          reject(err);
          return;
        }
        resolve(this.lastID);
      }
    );
  });
}

function createFeedback(userId, type, content) {
  return new Promise((resolve, reject) => {
    db.run(
      'INSERT INTO feedback (user_id, type, content) VALUES (?, ?, ?)',
      [userId, type, content],
      function(err) {
        if (err) {
          reject(err);
          return;
        }
        resolve(this.lastID);
      }
    );
  });
}

function getAllComplaints() {
  return new Promise((resolve, reject) => {
    db.all('SELECT * FROM complaints ORDER BY created_at DESC', (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(rows);
    });
  });
}

function getAllFeedback() {
  return new Promise((resolve, reject) => {
    db.all('SELECT * FROM feedback ORDER BY created_at DESC', (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(rows);
    });
  });
}

function updateComplaintStatus(id, status) {
  return new Promise((resolve, reject) => {
    db.run(
      'UPDATE complaints SET status = ? WHERE id = ?',
      [status, id],
      function(err) {
        if (err) {
          reject(err);
          return;
        }
        resolve(this.changes > 0);
      }
    );
  });
}

function updateFeedbackStatus(id, status) {
  return new Promise((resolve, reject) => {
    db.run(
      'UPDATE feedback SET status = ? WHERE id = ?',
      [status, id],
      function(err) {
        if (err) {
          reject(err);
          return;
        }
        resolve(this.changes > 0);
      }
    );
  });
}

// 倾听记录操作
function addListenRecord(userId, category, duration, content = null) {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run('BEGIN TRANSACTION');
      
      db.run(
        'INSERT INTO listen_records (user_id, category, duration, content) VALUES (?, ?, ?, ?)',
        [userId, category, duration, content],
        function(err) {
          if (err) {
            db.run('ROLLBACK');
            reject(err);
            return;
          }
        }
      );
      
      db.run(
        'UPDATE users SET total_listen_time = total_listen_time + ?, today_listen_time = today_listen_time + ?, served_count = served_count + 1 WHERE id = ?',
        [duration, duration, userId],
        function(err) {
          if (err) {
            db.run('ROLLBACK');
            reject(err);
            return;
          }
          db.run('COMMIT');
          resolve(true);
        }
      );
    });
  });
}

function getUserListenRecords(userId) {
  return new Promise((resolve, reject) => {
    db.all(
      'SELECT * FROM listen_records WHERE user_id = ? ORDER BY created_at DESC',
      [userId],
      (err, rows) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(rows);
      }
    );
  });
}

module.exports = {
  initDatabase,
  db,
  // 用户
  createUser,
  findUserByUsernameOrPhone,
  findUserById,
  getAllUsers,
  updateUserRole,
  getOnlineListeners,
  // 帖子
  createPost,
  getAllPosts,
  getPostById,
  // 评论
  createComment,
  getCommentsByPostId,
  // 积分
  addPoints,
  getUserPointsHistory,
  // 投诉反馈
  createComplaint,
  createFeedback,
  getAllComplaints,
  getAllFeedback,
  updateComplaintStatus,
  updateFeedbackStatus,
  // 倾听记录
  addListenRecord,
  getUserListenRecords
};
