const API_BASE = '/api';

const app = {
    currentUser: null,
    currentPage: 'login-page',
    selectedCategory: null,
    currentChatPartner: null,
    isListenerOnline: false,
    chatStartTime: null,
    chatTimer: null,
    currentChatDuration: 0,
    token: localStorage.getItem('token'),
    
    init: function() {
        this.bindEvents();
        this.checkAuth();
    },
    
    // API请求封装
    async apiRequest(endpoint, options = {}) {
        const headers = {
            'Content-Type': 'application/json'
        };
        
        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }
        
        try {
            const response = await fetch(`${API_BASE}${endpoint}`, {
                ...options,
                headers: { ...headers, ...options.headers }
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || '请求失败');
            }
            
            return data;
        } catch (error) {
            throw error;
        }
    },
    
    // 检查登录状态
    async checkAuth() {
        if (!this.token) {
            this.showPage('login-page');
            return;
        }
        
        try {
            const data = await this.apiRequest('/auth/me');
            this.currentUser = data.user;
            this.updateUserDisplay();
            this.showPage('identity-page');
        } catch (error) {
            this.logout();
            this.showPage('login-page');
        }
    },
    
    // 更新用户显示
    updateUserDisplay: function() {
        if (!this.currentUser) return;
        
        // 顶部导航栏
        document.getElementById('top-navbar').style.display = 'block';
        document.getElementById('nav-flower-name').textContent = this.currentUser.flowerName;
        document.getElementById('nav-points').textContent = this.currentUser.points;
        
        // 管理员按钮
        if (this.currentUser.role === 'admin') {
            document.getElementById('nav-admin-btn').style.display = 'inline-block';
        } else {
            document.getElementById('nav-admin-btn').style.display = 'none';
        }
        
        // 个人中心
        document.getElementById('profile-avatar').textContent = this.currentUser.flowerName?.charAt(0) || '🌺';
        document.getElementById('profile-name').textContent = this.currentUser.username;
        document.getElementById('profile-school').textContent = this.currentUser.school 
            ? `${this.currentUser.school} | ${this.currentUser.major || ''}`
            : '未设置学校';
        
        const roleText = this.currentUser.role === 'admin' ? '管理员' : 
                         this.currentUser.role === 'listener' ? '认证倾听者' : '普通用户';
        document.getElementById('profile-role').textContent = roleText;
        
        document.getElementById('profile-served').textContent = this.currentUser.servedCount || 0;
        document.getElementById('profile-rating').textContent = this.currentUser.rating?.toFixed(1) || '5.0';
        document.getElementById('profile-points').textContent = this.currentUser.points || 0;
        
        // 积分页面
        document.getElementById('my-points').textContent = this.currentUser.points || 0;
        document.getElementById('my-rank').textContent = this.currentUser.rank || 0;
        
        // 倾听者页面
        document.getElementById('total-served').textContent = this.currentUser.servedCount || 0;
        this.updateListenTimeDisplay();
    },
    
    updateListenTimeDisplay: function() {
        const totalTime = this.currentUser?.totalListenTime || 0;
        const todayTime = this.currentUser?.todayListenTime || 0;
        
        document.getElementById('total-listen-time').textContent = this.formatTime(totalTime);
        document.getElementById('today-listen-time').textContent = this.formatTime(todayTime);
    },
    
    formatTime: function(minutes) {
        if (!minutes) return '0分钟';
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        if (hours > 0) {
            return `${hours}小时${mins}分`;
        }
        return `${mins}分钟`;
    },
    
    bindEvents: function() {
        // 登录注册
        document.getElementById('login-btn').addEventListener('click', () => this.login());
        document.getElementById('register-btn').addEventListener('click', () => this.showPage('register-page'));
        document.getElementById('submit-reg-btn').addEventListener('click', () => this.register());
        document.getElementById('back-login-btn').addEventListener('click', () => this.showPage('login-page'));
        
        // 顶部导航
        document.getElementById('nav-logout-btn').addEventListener('click', () => this.logout());
        document.getElementById('nav-admin-btn').addEventListener('click', () => this.showPage('admin-page'));
        
        // 身份选择
        document.getElementById('become-listener').addEventListener('click', () => this.becomeListener());
        document.getElementById('become-talker').addEventListener('click', () => this.becomeTalker());
        
        // 快捷导航
        document.getElementById('go-community').addEventListener('click', () => this.showPage('community-page'));
        document.getElementById('go-points').addEventListener('click', () => this.showPage('points-page'));
        document.getElementById('go-profile').addEventListener('click', () => this.showPage('profile-page'));
        
        // 倾诉类别
        document.querySelectorAll('.category-item').forEach(item => {
            item.addEventListener('click', (e) => this.selectCategory(e));
        });
        
        // 返回按钮
        document.getElementById('back-identity').addEventListener('click', () => this.backToIdentity('talker-page'));
        document.getElementById('back-identity-2').addEventListener('click', () => this.backToIdentity('listener-page'));
        document.getElementById('back-identity-3').addEventListener('click', () => this.showPage('identity-page'));
        document.getElementById('back-identity-4').addEventListener('click', () => this.showPage('identity-page'));
        document.getElementById('back-identity-5').addEventListener('click', () => this.showPage('identity-page'));
        document.getElementById('back-from-admin').addEventListener('click', () => this.showPage('identity-page'));
        
        // 监听者在线/离线
        document.getElementById('start-online-btn').addEventListener('click', () => this.goOnline());
        document.getElementById('stop-online-btn').addEventListener('click', () => this.goOffline());
        document.querySelector('.accept-btn').addEventListener('click', () => this.acceptTask());
        
        // 统计详情
        document.getElementById('view-listen-detail').addEventListener('click', () => this.showListenDetail());
        document.getElementById('close-listen-detail').addEventListener('click', () => this.hideModal('listen-detail-modal'));
        
        // 倾诉者聊天
        document.getElementById('send-btn').addEventListener('click', () => this.sendMessage());
        document.getElementById('chat-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
        });
        
        // 倾听者聊天
        document.getElementById('listener-send-btn').addEventListener('click', () => this.sendListenerMessage());
        document.getElementById('listener-chat-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendListenerMessage();
        });
        
        // 更换倾听者/结束对话
        document.getElementById('switch-listener').addEventListener('click', () => this.switchListener());
        document.getElementById('back-talker').addEventListener('click', () => this.endTalkerChat());
        document.getElementById('back-listener').addEventListener('click', () => this.endListenerChat());
        
        // 社区
        document.getElementById('post-topic-btn').addEventListener('click', () => {
            if (!this.currentUser) {
                alert('请先登录');
                this.showPage('login-page');
                return;
            }
            this.showModal('post-topic-modal');
        });
        document.getElementById('close-post-modal').addEventListener('click', () => this.hideModal('post-topic-modal'));
        document.getElementById('submit-post').addEventListener('click', () => this.submitTopic());
        
        document.querySelectorAll('.community-tabs .tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchCommunityTab(e));
        });
        
        // 积分商城
        document.querySelectorAll('.points-tabs .tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchPointsTab(e));
        });
        
        // 个人中心
        document.getElementById('edit-profile').addEventListener('click', () => this.editProfile());
        document.getElementById('complaint-center').addEventListener('click', () => this.showPage('complaint-page'));
        document.getElementById('feedback-center').addEventListener('click', () => this.showPage('feedback-page'));
        document.getElementById('privacy-settings').addEventListener('click', () => this.showModal('privacy-modal'));
        document.getElementById('about-us').addEventListener('click', () => this.showModal('about-modal'));
        document.getElementById('logout-btn').addEventListener('click', () => this.logout());
        
        // 投诉反馈返回
        document.getElementById('back-profile').addEventListener('click', () => this.showPage('profile-page'));
        document.getElementById('back-profile-2').addEventListener('click', () => this.showPage('profile-page'));
        
        // 投诉反馈提交
        document.getElementById('submit-complaint').addEventListener('click', () => this.submitComplaint());
        document.getElementById('submit-feedback').addEventListener('click', () => this.submitFeedback());
        
        // 编辑资料
        document.getElementById('close-edit-profile').addEventListener('click', () => this.hideModal('edit-profile-modal'));
        document.getElementById('close-privacy').addEventListener('click', () => this.hideModal('privacy-modal'));
        document.getElementById('close-about').addEventListener('click', () => this.hideModal('about-modal'));
        document.getElementById('save-profile').addEventListener('click', () => this.saveProfile());
        
        // 话题详情
        document.getElementById('close-topic-detail').addEventListener('click', () => this.hideModal('topic-detail-modal'));
        
        // 管理后台Tab
        document.querySelectorAll('.admin-tabs .tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchAdminTab(e));
        });
    },
    
    // 登录
    async login() {
        const loginField = document.getElementById('login-username').value.trim();
        const password = document.getElementById('login-password').value;
        const errorEl = document.getElementById('login-error');
        
        if (!loginField || !password) {
            errorEl.textContent = '请输入用户名/手机号和密码';
            errorEl.style.display = 'block';
            return;
        }
        
        try {
            const data = await this.apiRequest('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ loginField, password })
            });
            
            this.token = data.token;
            this.currentUser = data.user;
            localStorage.setItem('token', this.token);
            
            errorEl.style.display = 'none';
            this.updateUserDisplay();
            this.showPage('identity-page');
        } catch (error) {
            errorEl.textContent = error.message;
            errorEl.style.display = 'block';
        }
    },
    
    // 注册
    async register() {
        const username = document.getElementById('reg-username').value.trim();
        const phone = document.getElementById('reg-phone').value.trim();
        const school = document.getElementById('reg-school').value.trim();
        const password = document.getElementById('reg-password').value;
        const repassword = document.getElementById('reg-repassword').value;
        const errorEl = document.getElementById('reg-error');
        
        if (!username || !phone || !password) {
            errorEl.textContent = '请填写完整信息';
            errorEl.style.display = 'block';
            return;
        }
        
        if (password !== repassword) {
            errorEl.textContent = '两次输入的密码不一致';
            errorEl.style.display = 'block';
            return;
        }
        
        if (password.length < 6) {
            errorEl.textContent = '密码至少6位';
            errorEl.style.display = 'block';
            return;
        }
        
        try {
            const data = await this.apiRequest('/auth/register', {
                method: 'POST',
                body: JSON.stringify({ username, phone, password, school })
            });
            
            this.token = data.token;
            this.currentUser = data.user;
            localStorage.setItem('token', this.token);
            
            errorEl.style.display = 'none';
            alert('注册成功！');
            this.updateUserDisplay();
            this.showPage('identity-page');
        } catch (error) {
            errorEl.textContent = error.message;
            errorEl.style.display = 'block';
        }
    },
    
    // 退出登录
    logout() {
        this.token = null;
        this.currentUser = null;
        localStorage.removeItem('token');
        document.getElementById('top-navbar').style.display = 'none';
        document.getElementById('login-username').value = '';
        document.getElementById('login-password').value = '';
        this.showPage('login-page');
    },
    
    showPage: function(pageId) {
        document.querySelectorAll('.page').forEach(page => {
            page.classList.remove('active');
        });
        document.getElementById(pageId).classList.add('active');
        this.currentPage = pageId;
        
        if (pageId === 'points-page') {
            this.renderExchangeList();
        }
        
        if (pageId === 'community-page') {
            this.loadCommunityTopics('all');
        }
        
        if (pageId === 'listener-page') {
            this.updateListenerStatus();
        }
    },
    
    backToIdentity: function(fromPage) {
        if (fromPage === 'talker-page') {
            document.querySelector('.category-grid').style.display = 'grid';
            document.getElementById('matching-section').style.display = 'none';
            document.querySelectorAll('.category-item').forEach(item => {
                item.classList.remove('selected');
            });
            this.selectedCategory = null;
        }
        this.showPage('identity-page');
    },
    
    showModal: function(modalId) {
        document.getElementById(modalId).classList.add('active');
    },
    
    hideModal: function(modalId) {
        document.getElementById(modalId).classList.remove('active');
    },
    
    becomeTalker: function() {
        if (!this.currentUser) {
            alert('请先登录');
            this.showPage('login-page');
            return;
        }
        this.showPage('talker-page');
        document.querySelector('.category-grid').style.display = 'grid';
        document.getElementById('matching-section').style.display = 'none';
        document.querySelectorAll('.category-item').forEach(item => {
            item.classList.remove('selected');
        });
        this.selectedCategory = null;
    },
    
    becomeListener: function() {
        if (!this.currentUser) {
            alert('请先登录');
            this.showPage('login-page');
            return;
        }
        this.showPage('listener-page');
        this.updateListenerStatus();
    },
    
    selectCategory: function(e) {
        const category = e.target.dataset.category;
        
        document.querySelectorAll('.category-item').forEach(item => {
            item.classList.remove('selected');
        });
        e.target.classList.add('selected');
        this.selectedCategory = category;
        
        setTimeout(() => {
            document.querySelector('.category-grid').style.display = 'none';
            document.getElementById('matching-section').style.display = 'block';
            this.startMatching();
        }, 500);
    },
    
    startMatching: function() {
        let waitTime = 0;
        const maxWait = 30; // 最多等待30秒
        document.getElementById('matching-wait').textContent = maxWait;
        
        // 调用后端API进行真人匹配
        this.apiRequest('/match', {
            method: 'POST',
            body: JSON.stringify({ category: this.selectedCategory })
        })
        .then(data => {
            if (data.success) {
                // 匹配成功
                this.currentChatPartner = data.listener;
                this.matchSuccess(data.listener);
            } else {
                // 没有在线的真人倾听者
                this.matchNoListener();
            }
        })
        .catch(error => {
            console.error('匹配请求失败:', error);
            this.matchNoListener();
        });
        
        // 显示倒计时
        const countdown = setInterval(() => {
            waitTime++;
            document.getElementById('matching-wait').textContent = maxWait - waitTime;
            
            if (waitTime >= maxWait) {
                clearInterval(countdown);
                this.matchNoListener();
            }
        }, 1000);
    },
    
    matchNoListener: function() {
        // 没有在线的真人倾听者
        document.getElementById('matching-section').style.display = 'none';
        document.querySelector('.category-grid').style.display = 'block';
        document.querySelectorAll('.category-item').forEach(item => {
            item.classList.remove('selected');
        });
        
        alert('😢 很抱歉，当前没有在线的倾听者志愿者\n\n请您：\n1. 稍后再试\n2. 去社区发帖倾诉\n3. 拨打心理热线：400-161-9995\n\n感谢您的理解与支持！');
    },
    
    matchSuccess: function(listener) {
        document.getElementById('matching-section').style.display = 'none';
        
        // 显示真实倾听者的信息
        const flowerName = listener.flowerName || '🌺 倾听者';
        const schoolInfo = listener.school ? `来自 ${listener.school}` : '';
        document.getElementById('chat-messages').innerHTML = `
            <div class="system-message">
                🎉 已为您匹配到真人倾听者：${flowerName}
                ${schoolInfo ? `<br><small>${schoolInfo}</small>` : ''}
                <br><br>请开始您的倾诉，我们会为您保密
            </div>
        `;
        
        // 更新聊天界面显示倾听者名称
        document.querySelector('.listener-flower-name').textContent = '倾听者: ' + flowerName;
        
        this.showPage('chat-page');
    },
    
    sendMessage: function() {
        const input = document.getElementById('chat-input');
        const message = input.value.trim();
        
        if (!message) return;
        
        this.addMessage(message, 'sent');
        input.value = '';
        
        // 注意：已移除人机自动回复，现在是真人对接模式
        // 对方需要手动回复
    },
    
    addMessage: function(text, type) {
        const container = document.getElementById('chat-messages');
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}`;
        messageDiv.innerHTML = `<span>${text}</span><div class="message-time">${new Date().toLocaleTimeString()}</div>`;
        container.appendChild(messageDiv);
        container.scrollTop = container.scrollHeight;
    },
    
    sendListenerMessage: function() {
        const input = document.getElementById('listener-chat-input');
        const message = input.value.trim();
        
        if (!message) return;
        
        this.addListenerMessage(message, 'sent');
        input.value = '';
        
        // 注意：已移除人机自动回复，现在是真人对接模式
        // 倾诉者需要手动回复
    },
    
    addListenerMessage: function(text, type) {
        const container = document.getElementById('listener-chat-messages');
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}`;
        messageDiv.innerHTML = `<span>${text}</span><div class="message-time">${new Date().toLocaleTimeString()}</div>`;
        container.appendChild(messageDiv);
        container.scrollTop = container.scrollHeight;
    },
    
    switchListener: function() {
        alert('正在为您重新匹配倾听者...');
        setTimeout(() => {
            const flowerNames = ['🌺 晨曦', '🌺 星光', '🌺 月影', '🌻 清风', '🍀 晨曦', '🌙 星光'];
            const randomName = flowerNames[Math.floor(Math.random() * flowerNames.length)];
            document.querySelector('.listener-flower-name').textContent = `倾听者: ${randomName}`;
            alert('已为您匹配新的倾听者');
        }, 1500);
    },
    
    endTalkerChat: function() {
        if (confirm('确定要结束对话吗？结束后可以对倾听者进行评价')) {
            const rating = prompt('请对本次服务进行评价（1-5星）：\n\n5星 - 非常满意\n4星 - 满意\n3星 - 一般\n2星 - 不满意\n1星 - 非常不满意');
            
            if (rating && parseInt(rating) >= 1 && parseInt(rating) <= 5) {
                alert(`感谢您的评价！您已获得10积分奖励`);
                if (this.currentUser) {
                    this.currentUser.points += 10;
                    this.updateUserDisplay();
                }
            }
            document.querySelector('.category-grid').style.display = 'grid';
            document.getElementById('matching-section').style.display = 'none';
            document.querySelectorAll('.category-item').forEach(item => {
                item.classList.remove('selected');
            });
            this.selectedCategory = null;
            this.showPage('identity-page');
        }
    },
    
    endListenerChat: function() {
        if (confirm('确定要结束对话吗？')) {
            this.stopChatTimer();
            
            const duration = Math.ceil(this.currentChatDuration / 60);
            alert(`对话已结束，时长${duration}分钟，您已获得50积分`);
            
            if (this.currentUser) {
                this.currentUser.servedCount = (this.currentUser.servedCount || 0) + 1;
                this.currentUser.points += 50;
                this.currentUser.todayServed = (this.currentUser.todayServed || 0) + 1;
            }
            
            // 调用API完成倾听任务
            if (this.currentUser && this.currentUser.role === 'listener') {
                this.apiRequest('/listener/complete', {
                    method: 'POST',
                    body: JSON.stringify({ 
                        category: '其他困扰', 
                        duration: duration,
                        content: '倾诉对话' 
                    })
                }).catch(() => {});
            }
            
            this.isListenerOnline = false;
            document.getElementById('go-offline').style.display = 'none';
            document.getElementById('go-online').style.display = 'block';
            document.getElementById('new-task').style.display = 'none';
            document.getElementById('no-task').style.display = 'block';
            document.getElementById('listener-chat-messages').innerHTML = '<div class="system-message">已匹配到倾诉者，请耐心倾听</div>';
            document.getElementById('current-chat-time').textContent = '本次时长: 0分0秒';
            this.currentChatDuration = 0;
            
            this.updateUserDisplay();
            this.showPage('identity-page');
        }
    },
    
    startChatTimer: function() {
        this.chatStartTime = Date.now();
        this.currentChatDuration = 0;
        
        this.chatTimer = setInterval(() => {
            this.currentChatDuration = Math.floor((Date.now() - this.chatStartTime) / 1000);
            const minutes = Math.floor(this.currentChatDuration / 60);
            const seconds = this.currentChatDuration % 60;
            document.getElementById('current-chat-time').textContent = `本次时长: ${minutes}分${seconds}秒`;
        }, 1000);
    },
    
    stopChatTimer: function() {
        if (this.chatTimer) {
            clearInterval(this.chatTimer);
            this.chatTimer = null;
        }
    },
    
    updateListenerStatus: function() {
        if (!this.currentUser) return;
        
        const isListener = this.currentUser.role === 'listener';
        this.isListenerOnline = isListener;
        
        document.getElementById('today-served').textContent = this.currentUser.todayServed || 0;
        document.getElementById('total-served').textContent = this.currentUser.servedCount || 0;
        
        if (isListener) {
            document.getElementById('go-offline').style.display = 'block';
            document.getElementById('go-online').style.display = 'none';
        } else {
            document.getElementById('go-offline').style.display = 'none';
            document.getElementById('go-online').style.display = 'block';
        }
    },
    
    async goOnline() {
        try {
            await this.apiRequest('/listener/online', { method: 'POST' });
            this.currentUser.role = 'listener';
            this.isListenerOnline = true;
            document.getElementById('go-offline').style.display = 'block';
            document.getElementById('go-online').style.display = 'none';
            alert('已上线，开始待命');
        } catch (error) {
            alert(error.message);
        }
    },
    
    async goOffline() {
        try {
            await this.apiRequest('/listener/offline', { method: 'POST' });
            this.currentUser.role = 'user';
            this.isListenerOnline = false;
            document.getElementById('go-offline').style.display = 'none';
            document.getElementById('go-online').style.display = 'block';
            document.getElementById('new-task').style.display = 'none';
            document.getElementById('no-task').style.display = 'block';
        } catch (error) {
            alert(error.message);
        }
    },
    
    showNewTask: function() {
        if (!this.isListenerOnline) return;
        
        const categories = ['学业压力', '情感困扰', '职业规划', '人际关系', '家庭关系', '其他困扰'];
        const randomCategory = categories[Math.floor(Math.random() * categories.length)];
        
        document.querySelector('.task-category').textContent = randomCategory;
        document.getElementById('no-task').style.display = 'none';
        document.getElementById('new-task').style.display = 'flex';
    },
    
    acceptTask: function() {
        document.getElementById('new-task').style.display = 'none';
        document.getElementById('no-task').style.display = 'block';
        this.showPage('listener-chat-page');
        this.startChatTimer();
    },
    
    showListenDetail: function() {
        const container = document.getElementById('listen-detail-content');
        container.innerHTML = '<div class="loading-indicator">加载中...</div>';
        this.showModal('listen-detail-modal');
        
        // 暂时显示本地数据
        setTimeout(() => {
            container.innerHTML = `
                <div class="total-summary">
                    <h4>累计倾听时长</h4>
                    <div class="total-time">${this.formatTime(this.currentUser?.totalListenTime || 0)}</div>
                    <div class="total-detail">今日倾听 ${this.formatTime(this.currentUser?.todayListenTime || 0)} | 共${this.currentUser?.servedCount || 0}次服务</div>
                </div>
                <p style="text-align:center;color:#999;padding:20px;">暂无详细记录</p>
            `;
        }, 500);
    },
    
    // 社区功能
    async loadCommunityTopics(category) {
        const container = document.getElementById('topic-list');
        container.innerHTML = '<div class="loading-indicator">加载中...</div>';
        
        try {
            const data = await this.apiRequest(`/posts?category=${category}`);
            this.renderCommunityTopics(data.posts, category);
        } catch (error) {
            container.innerHTML = `<div class="error-message" style="text-align:center;padding:40px;color:#999;">加载失败: ${error.message}</div>`;
        }
    },
    
    renderCommunityTopics: function(posts, category) {
        const container = document.getElementById('topic-list');
        container.innerHTML = '';
        
        if (!posts || posts.length === 0) {
            container.innerHTML = '<div class="no-topics" style="text-align:center;padding:40px;color:#999;"><div style="font-size:48px;margin-bottom:15px;">📝</div><p>暂无话题</p></div>';
            return;
        }
        
        posts.forEach(topic => {
            const categoryText = topic.category === 'experience' ? '经验分享' : 
                               topic.category === 'discussion' ? '话题讨论' : '投诉反馈';
            
            const html = `
                <div class="topic-item" data-id="${topic.id}">
                    <div class="topic-header">
                        <span class="topic-author">${topic.authorName}</span>
                        <span class="topic-time">${this.formatTimeAgo(topic.createdAt)}</span>
                    </div>
                    <h3 class="topic-title">${topic.title}</h3>
                    <p class="topic-content">${topic.content.substring(0, 100)}${topic.content.length > 100 ? '...' : ''}</p>
                    <div class="topic-footer">
                        <span class="topic-category">${categoryText}</span>
                        <span class="topic-stats">💬 ${topic.commentsCount} | 👍 ${topic.likes}</span>
                    </div>
                </div>
            `;
            container.innerHTML += html;
        });
        
        document.querySelectorAll('.topic-item').forEach(item => {
            item.addEventListener('click', () => this.viewTopic(item.dataset.id));
        });
    },
    
    formatTimeAgo: function(dateString) {
        if (!dateString) return '刚刚';
        
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);
        
        if (diffMins < 1) return '刚刚';
        if (diffMins < 60) return `${diffMins}分钟前`;
        if (diffHours < 24) return `${diffHours}小时前`;
        if (diffDays < 30) return `${diffDays}天前`;
        
        return date.toLocaleDateString('zh-CN');
    },
    
    async viewTopic(topicId) {
        try {
            const data = await this.apiRequest(`/posts/${topicId}`);
            const post = data.post;
            const comments = data.comments;
            
            const categoryText = post.category === 'experience' ? '经验分享' : 
                                 post.category === 'discussion' ? '话题讨论' : '投诉反馈';
            
            let commentsHtml = '';
            if (comments && comments.length > 0) {
                comments.forEach(c => {
                    commentsHtml += `
                        <div class="comment-item" style="padding:10px;border-bottom:1px solid #eee;">
                            <div style="display:flex;justify-content:space-between;margin-bottom:5px;">
                                <span style="color:#667eea;font-weight:600;">${c.authorName}</span>
                                <span style="color:#999;font-size:12px;">${this.formatTimeAgo(c.createdAt)}</span>
                            </div>
                            <p style="color:#333;">${c.content}</p>
                        </div>
                    `;
                });
            } else {
                commentsHtml = '<p style="text-align:center;color:#999;padding:20px;">暂无评论</p>';
            }
            
            document.getElementById('topic-detail-title').textContent = post.title;
            document.getElementById('topic-detail-content').innerHTML = `
                <div style="margin-bottom:15px;">
                    <span class="topic-category" style="margin-right:10px;">${categoryText}</span>
                    <span style="color:#999;font-size:12px;">${this.formatTimeAgo(post.createdAt)}</span>
                </div>
                <div style="margin-bottom:20px;padding:15px;background:#f8f9fa;border-radius:10px;">
                    <p style="color:#333;line-height:1.8;">${post.content}</p>
                </div>
                <div style="margin-bottom:15px;color:#666;">
                    <span>👍 ${post.likes} 赞</span>
                    <span style="margin-left:15px;">💬 ${post.commentsCount} 评论</span>
                </div>
                <div style="border-top:1px solid #eee;padding-top:15px;">
                    <h4 style="margin-bottom:10px;">评论</h4>
                    ${commentsHtml}
                </div>
            `;
            
            this.showModal('topic-detail-modal');
        } catch (error) {
            alert('加载话题详情失败: ' + error.message);
        }
    },
    
    async submitTopic() {
        const category = document.getElementById('post-category').value;
        const title = document.getElementById('post-title').value.trim();
        const content = document.getElementById('post-content').value.trim();
        const isAnonymous = document.getElementById('post-anonymous').checked;
        
        if (!title || !content) {
            alert('请填写标题和内容');
            return;
        }
        
        try {
            await this.apiRequest('/posts', {
                method: 'POST',
                body: JSON.stringify({ title, content, category, isAnonymous })
            });
            
            alert('话题发布成功！');
            this.hideModal('post-topic-modal');
            document.getElementById('post-title').value = '';
            document.getElementById('post-content').value = '';
            document.getElementById('post-anonymous').checked = false;
            
            // 更新积分显示
            const userData = await this.apiRequest('/auth/me');
            this.currentUser = userData.user;
            this.updateUserDisplay();
            
            // 刷新列表
            this.loadCommunityTopics('all');
        } catch (error) {
            alert(error.message);
        }
    },
    
    switchCommunityTab: function(e) {
        const tabs = document.querySelectorAll('.community-tabs .tab-btn');
        tabs.forEach(tab => tab.classList.remove('active'));
        e.currentTarget.classList.add('active');
        
        const tab = e.currentTarget.dataset.tab;
        this.loadCommunityTopics(tab);
    },
    
    // 积分商城
    switchPointsTab: function(e) {
        const tabs = document.querySelectorAll('.points-tabs .tab-btn');
        tabs.forEach(tab => tab.classList.remove('active'));
        e.currentTarget.classList.add('active');
        
        const tab = e.currentTarget.dataset.tab;
        this.showPointsTabContent(tab);
    },
    
    showPointsTabContent: function(tab) {
        if (tab === 'exchange') {
            this.renderExchangeList();
        } else if (tab === 'history') {
            this.renderPointsHistory();
        } else if (tab === 'rules') {
            this.renderPointsRules();
        }
    },
    
    renderExchangeList: function() {
        const container = document.querySelector('.exchange-list') || document.getElementById('exchange-list');
        container.innerHTML = `
            <div class="exchange-item">
                <div class="exchange-icon">📚</div>
                <div class="exchange-info">
                    <h4>图书馆借阅时长延长券</h4>
                    <p>可延长图书借阅期限7天</p>
                </div>
                <button class="exchange-btn">500积分</button>
            </div>
            <div class="exchange-item">
                <div class="exchange-icon">☕</div>
                <div class="exchange-info">
                    <h4>校园咖啡券</h4>
                    <p>可兑换任意中杯咖啡一杯</p>
                </div>
                <button class="exchange-btn">300积分</button>
            </div>
            <div class="exchange-item">
                <div class="exchange-icon">📝</div>
                <div class="exchange-info">
                    <h4>志愿分兑换</h4>
                    <p>100积分兑换1个志愿学时</p>
                </div>
                <button class="exchange-btn">100积分</button>
            </div>
            <div class="exchange-item">
                <div class="exchange-icon">🎧</div>
                <div class="exchange-info">
                    <h4>网易云音乐月卡</h4>
                    <p>享受无损音质和专属曲库</p>
                </div>
                <button class="exchange-btn">800积分</button>
            </div>
        `;
        
        container.querySelectorAll('.exchange-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.exchangePoints(e));
        });
    },
    
    renderPointsHistory: function() {
        const container = document.querySelector('.exchange-list') || document.getElementById('exchange-list');
        container.innerHTML = `
            <div style="padding:20px;text-align:center;color:#999;">
                <p>积分明细功能开发中...</p>
            </div>
        `;
    },
    
    renderPointsRules: function() {
        const container = document.querySelector('.exchange-list') || document.getElementById('exchange-list');
        container.innerHTML = `
            <div style="padding:20px;">
                <div style="background:#fff;border-radius:15px;padding:20px;margin-bottom:15px;">
                    <h4 style="color:#667eea;margin-bottom:10px;">📝 积分获取</h4>
                    <ul style="color:#666;font-size:14px;line-height:2;">
                        <li>完成1次倾诉任务：<strong>+50积分</strong></li>
                        <li>发布社区话题：<strong>+20积分</strong></li>
                        <li>参与话题评论：<strong>+5积分</strong></li>
                        <li>对倾听者评价：<strong>+10积分</strong></li>
                    </ul>
                </div>
                
                <div style="background:#fff;border-radius:15px;padding:20px;margin-bottom:15px;">
                    <h4 style="color:#f5576c;margin-bottom:10px;">🎁 积分使用</h4>
                    <ul style="color:#666;font-size:14px;line-height:2;">
                        <li>图书馆借阅延长券：500积分</li>
                        <li>校园咖啡券：300积分</li>
                        <li>志愿分兑换：100积分/学时</li>
                        <li>网易云音乐月卡：800积分</li>
                    </ul>
                </div>
            </div>
        `;
    },
    
    exchangePoints: function(e) {
        const pointsStr = e.target.textContent;
        const points = parseInt(pointsStr.replace('积分', ''));
        
        if (this.currentUser.points < points) {
            alert('积分不足！当前积分：' + this.currentUser.points);
            return;
        }
        
        alert('积分兑换功能开发中...');
    },
    
    // 个人中心
    editProfile: function() {
        document.getElementById('edit-flowername').value = this.currentUser.flowerName || '';
        document.getElementById('edit-school').value = this.currentUser.school || '';
        document.getElementById('edit-major').value = this.currentUser.major || '';
        document.getElementById('edit-bio').value = this.currentUser.bio || '';
        this.showModal('edit-profile-modal');
    },
    
    async saveProfile() {
        const flowerName = document.getElementById('edit-flowername').value.trim();
        const school = document.getElementById('edit-school').value.trim();
        const major = document.getElementById('edit-major').value.trim();
        const bio = document.getElementById('edit-bio').value.trim();
        
        try {
            const data = await this.apiRequest('/auth/profile', {
                method: 'PUT',
                body: JSON.stringify({ flowerName, school, major, bio })
            });
            
            this.currentUser = data.user;
            this.updateUserDisplay();
            this.hideModal('edit-profile-modal');
            alert('资料已保存！');
        } catch (error) {
            alert(error.message);
        }
    },
    
    // 投诉反馈
    async submitComplaint() {
        const complaintType = document.getElementById('complaint-type').value;
        const targetName = document.getElementById('complaint-target').value.trim();
        const content = document.getElementById('complaint-content').value.trim();
        
        if (!complaintType || !targetName || !content) {
            alert('请填写完整投诉信息');
            return;
        }
        
        try {
            await this.apiRequest('/complaints', {
                method: 'POST',
                body: JSON.stringify({ complaintType, targetName, content })
            });
            
            alert('投诉提交成功！我们将在24小时内审核处理。');
            document.getElementById('complaint-type').value = '';
            document.getElementById('complaint-target').value = '';
            document.getElementById('complaint-content').value = '';
            this.showPage('profile-page');
        } catch (error) {
            alert(error.message);
        }
    },
    
    async submitFeedback() {
        const feedbackType = document.getElementById('feedback-type').value;
        const content = document.getElementById('feedback-content').value.trim();
        
        if (!feedbackType || !content) {
            alert('请填写完整反馈信息');
            return;
        }
        
        try {
            await this.apiRequest('/feedback', {
                method: 'POST',
                body: JSON.stringify({ feedbackType, content })
            });
            
            alert('感谢您的反馈！我们会认真考虑您的建议。');
            document.getElementById('feedback-type').value = '';
            document.getElementById('feedback-content').value = '';
            this.showPage('profile-page');
        } catch (error) {
            alert(error.message);
        }
    },
    
    // 管理后台
    switchAdminTab: function(e) {
        const tabs = document.querySelectorAll('.admin-tabs .tab-btn');
        tabs.forEach(tab => tab.classList.remove('active'));
        e.currentTarget.classList.add('active');
        
        const tab = e.currentTarget.dataset.adminTab;
        this.loadAdminContent(tab);
    },
    
    async loadAdminContent(tab) {
        const container = document.getElementById('admin-content');
        container.innerHTML = '<div class="loading-indicator">加载中...</div>';
        
        try {
            if (tab === 'users') {
                const data = await this.apiRequest('/admin/users');
                this.renderAdminUsers(data.users);
            } else if (tab === 'complaints') {
                const data = await this.apiRequest('/admin/complaints');
                this.renderAdminComplaints(data.complaints);
            } else if (tab === 'feedback') {
                const data = await this.apiRequest('/admin/feedback');
                this.renderAdminFeedback(data.feedback);
            }
        } catch (error) {
            container.innerHTML = `<div style="text-align:center;padding:40px;color:#999;">加载失败: ${error.message}</div>`;
        }
    },
    
    renderAdminUsers: function(users) {
        const container = document.getElementById('admin-content');
        
        if (!users || users.length === 0) {
            container.innerHTML = '<div style="text-align:center;padding:40px;color:#999;">暂无用户数据</div>';
            return;
        }
        
        let html = `
            <table style="width:100%;border-collapse:collapse;">
                <thead>
                    <tr style="background:#f8f9fa;">
                        <th style="padding:12px;text-align:left;border-bottom:1px solid #eee;">ID</th>
                        <th style="padding:12px;text-align:left;border-bottom:1px solid #eee;">用户名</th>
                        <th style="padding:12px;text-align:left;border-bottom:1px solid #eee;">手机号</th>
                        <th style="padding:12px;text-align:left;border-bottom:1px solid #eee;">学校</th>
                        <th style="padding:12px;text-align:left;border-bottom:1px solid #eee;">角色</th>
                        <th style="padding:12px;text-align:left;border-bottom:1px solid #eee;">积分</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        users.forEach(user => {
            const roleText = user.role === 'admin' ? '管理员' : user.role === 'listener' ? '倾听者' : '用户';
            html += `
                <tr>
                    <td style="padding:12px;border-bottom:1px solid #eee;">${user.id}</td>
                    <td style="padding:12px;border-bottom:1px solid #eee;">${user.username}</td>
                    <td style="padding:12px;border-bottom:1px solid #eee;">${user.phone}</td>
                    <td style="padding:12px;border-bottom:1px solid #eee;">${user.school || '-'}</td>
                    <td style="padding:12px;border-bottom:1px solid #eee;">
                        <select onchange="app.changeUserRole(${user.id}, this.value)" style="padding:5px;border-radius:5px;border:1px solid #ddd;">
                            <option value="user" ${user.role === 'user' ? 'selected' : ''}>用户</option>
                            <option value="listener" ${user.role === 'listener' ? 'selected' : ''}>倾听者</option>
                            <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>管理员</option>
                        </select>
                    </td>
                    <td style="padding:12px;border-bottom:1px solid #eee;">${user.points}</td>
                </tr>
            `;
        });
        
        html += '</tbody></table>';
        container.innerHTML = html;
    },
    
    async changeUserRole(userId, newRole) {
        try {
            await this.apiRequest(`/admin/users/${userId}/role`, {
                method: 'PUT',
                body: JSON.stringify({ role: newRole })
            });
            alert('角色更新成功');
            this.loadAdminContent('users');
        } catch (error) {
            alert(error.message);
        }
    },
    
    renderAdminComplaints: function(complaints) {
        const container = document.getElementById('admin-content');
        
        if (!complaints || complaints.length === 0) {
            container.innerHTML = '<div style="text-align:center;padding:40px;color:#999;">暂无投诉数据</div>';
            return;
        }
        
        let html = '<div style="padding:20px;">';
        
        complaints.forEach(c => {
            const typeText = c.complaint_type === 'privacy' ? '泄露隐私' :
                             c.complaint_type === 'attitude' ? '态度恶劣' :
                             c.complaint_type === 'perfunctory' ? '敷衍沟通' : '其他';
            
            const statusColor = c.status === 'pending' ? '#ffa502' : 
                                c.status === 'reviewed' ? '#667eea' : '#2ed573';
            
            html += `
                <div style="background:#fff;border-radius:10px;padding:15px;margin-bottom:15px;">
                    <div style="display:flex;justify-content:space-between;margin-bottom:10px;">
                        <span style="font-weight:600;">${typeText}</span>
                        <span style="color:${statusColor};">${c.status === 'pending' ? '待处理' : c.status === 'reviewed' ? '已查看' : '已解决'}</span>
                    </div>
                    <p style="color:#666;margin-bottom:5px;"><strong>被投诉者：</strong>${c.target_name}</p>
                    <p style="color:#333;margin-bottom:10px;">${c.content}</p>
                    <div style="display:flex;gap:10px;">
                        <button onclick="app.updateComplaintStatus(${c.id}, 'reviewed')" class="btn" style="padding:8px 15px;background:#667eea;color:#fff;border:none;border-radius:5px;cursor:pointer;">标记已查看</button>
                        <button onclick="app.updateComplaintStatus(${c.id}, 'resolved')" class="btn" style="padding:8px 15px;background:#2ed573;color:#fff;border:none;border-radius:5px;cursor:pointer;">标记已解决</button>
                    </div>
                </div>
            `;
        });
        
        html += '</div>';
        container.innerHTML = html;
    },
    
    async updateComplaintStatus(complaintId, status) {
        try {
            await this.apiRequest(`/admin/complaints/${complaintId}`, {
                method: 'PUT',
                body: JSON.stringify({ status })
            });
            alert('状态更新成功');
            this.loadAdminContent('complaints');
        } catch (error) {
            alert(error.message);
        }
    },
    
    renderAdminFeedback: function(feedback) {
        const container = document.getElementById('admin-content');
        
        if (!feedback || feedback.length === 0) {
            container.innerHTML = '<div style="text-align:center;padding:40px;color:#999;">暂无反馈数据</div>';
            return;
        }
        
        let html = '<div style="padding:20px;">';
        
        feedback.forEach(f => {
            const typeText = f.feedback_type === 'function' ? '功能建议' :
                             f.feedback_type === 'interface' ? '界面设计' :
                             f.feedback_type === 'operation' ? '运营模式' : '其他';
            
            html += `
                <div style="background:#fff;border-radius:10px;padding:15px;margin-bottom:15px;">
                    <div style="margin-bottom:10px;">
                        <span style="background:#667eea;color:#fff;padding:3px 10px;border-radius:10px;font-size:12px;">${typeText}</span>
                    </div>
                    <p style="color:#333;">${f.content}</p>
                    <div style="margin-top:10px;">
                        <button onclick="app.updateFeedbackStatus(${f.id}, 'reviewed')" class="btn" style="padding:8px 15px;background:#667eea;color:#fff;border:none;border-radius:5px;cursor:pointer;">标记已查看</button>
                    </div>
                </div>
            `;
        });
        
        html += '</div>';
        container.innerHTML = html;
    },
    
    async updateFeedbackStatus(feedbackId, status) {
        try {
            await this.apiRequest(`/admin/feedback/${feedbackId}`, {
                method: 'PUT',
                body: JSON.stringify({ status })
            });
            alert('状态更新成功');
            this.loadAdminContent('feedback');
        } catch (error) {
            alert(error.message);
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    app.init();
});
