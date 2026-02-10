/**
 * server.js - 核心后端服务 (修复版)
 */
const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const bodyParser = require('body-parser');
const session = require('express-session');

const app = express();
const PORT = 3000; // 本地运行端口
const DATA_FILE = path.join(__dirname, 'data', 'lab_data.json');

// 1. 中间件配置
app.use(bodyParser.json({ limit: '50mb' })); // 允许大的数据包
app.use(express.static(path.join(__dirname, 'public'))); // 托管前端页面

// 兼容旧图片路径及新上传路径
app.use('/data', express.static(path.join(__dirname, 'public/uploads'))); 
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads'))); 
app.use('/data/paper', express.static(path.join(__dirname, 'public/uploads'))); 

// Session 配置 (简易登录验证)
app.use(session({
    name: 'connect.sid', // 显式指定 Cookie 名称，方便退出时清除
    secret: 'lab_secret_key_123', 
    resave: false,
    saveUninitialized: false, // 建议改为 false，未登录不创建 Session
    cookie: { 
        maxAge: 3600000 * 24, // 24小时过期
        httpOnly: true // 增强安全性
    } 
}));

// 2. 文件上传配置 (Multer)
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        let uploadPath = 'public/uploads/others'; // 默认文件夹
        
        // 判定文件类型并分流
        if (file.mimetype.startsWith('image/')) {
            uploadPath = 'public/uploads/image'; // 图片存这里
        } else if (file.mimetype === 'application/pdf') {
            uploadPath = 'public/uploads/paper'; // PDF 存这里
        }
        
        // 自动创建文件夹 (如果不存在)
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
        }
        cb(null, uploadPath);
    },
    filename: function (req, file, cb) {
        // 解决中文乱码，保留扩展名
        const name = Buffer.from(file.originalname, "latin1").toString("utf8");
        // 为了防止文件名冲突，添加时间戳
        cb(null, Date.now() + '-' + name);
    }
});
const upload = multer({ storage: storage });

// 3. 辅助函数
const readData = () => {
    if (!fs.existsSync(DATA_FILE)) return {}; // 防止文件不存在报错
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
};
const writeData = (data) => fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');

// 4. API 接口

// 获取数据 (公开)
app.get('/api/data', (req, res) => {
    try {
        res.json(readData());
    } catch (err) {
        res.status(500).json({ error: "无法读取数据" });
    }
});

// 登录接口
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    // --- ⚠️ 注意：正式上线请修改这里的密码 ---
    if (username === 'admin' && password === '888888') { 
        req.session.isLoggedIn = true;
        req.session.user = { username: 'admin' }; // 记录用户信息
        res.json({ success: true });
    } else {
        res.status(401).json({ success: false, message: '账号或密码错误' });
    }
});

// 退出登录接口 (新增修复逻辑)
app.post('/api/logout', (req, res) => {
    // 1. 销毁服务器端 Session
    req.session.destroy((err) => {
        if (err) {
            console.error('Logout error:', err);
            return res.status(500).json({ success: false });
        }
        
        // 2. 强制清除浏览器端的 Cookie
        res.clearCookie('connect.sid'); 
        
        res.json({ success: true });
    });
});

// 验证登录中间件
const requireAuth = (req, res, next) => {
    if (req.session && req.session.isLoggedIn) next();
    else res.status(403).json({ error: "未登录" });
};

// 检查登录状态 (修复缓存问题)
app.get('/api/check-auth', (req, res) => {
    // 禁止浏览器缓存此请求，确保每次刷新都去服务器验证
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.set('Expires', '-1');
    res.set('Pragma', 'no-cache');

    if (req.session && req.session.isLoggedIn) {
        res.json({ isLoggedIn: true });
    } else {
        res.json({ isLoggedIn: false });
    }
});

// 保存数据 (需登录)
app.post('/api/save', requireAuth, (req, res) => {
    try {
        writeData(req.body);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false });
    }
});

// 上传文件 (需登录)
app.post('/api/upload', requireAuth, upload.single('file'), (req, res) => {
    if (!req.file) return res.status(400).json({ message: "无文件" });
    
    // 将反斜杠 \ 转换为正斜杠 /，并去掉 public/ 前缀
    const relativePath = req.file.path.replace(/\\/g, '/').replace('public/', '');
    
    res.json({ success: true, url: relativePath });
});

// 启动服务
app.listen(PORT, () => {
    console.log(`服务器运行中: http://localhost:${PORT}`);
    console.log(`请访问: http://localhost:${PORT}/admin.html 进行管理`);
});