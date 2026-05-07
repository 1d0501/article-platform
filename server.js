const express = require('express');
const cors = require('cors');
const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// ★ 提供前端页面（public 文件夹下的 index.html 会被自动提供）
app.use(express.static(path.join(__dirname, 'public')));

// 初始化数据库
const adapter = new FileSync('db.json');
const db = low(adapter);
db.defaults({
  users: [
    { id: 'u1', name: '张三', role: 'author', avatar: '张' },
    { id: 'u2', name: '李四', role: 'author', avatar: '李' },
    { id: 'u3', name: '王经理', role: 'reviewer', avatar: '王' },
    { id: 'u4', name: '赵主管', role: 'reviewer', avatar: '赵' }
  ],
  articles: []
}).write();

// ==================== API 路由 ====================
app.get('/api/users', (req, res) => res.json(db.get('users').value()));

app.get('/api/articles', (req, res) => {
  let articles = db.get('articles').value();
  const { authorId, reviewerId } = req.query;
  if (authorId) articles = articles.filter(a => a.authorId === authorId);
  if (reviewerId) articles = articles.filter(a => a.reviewerId === reviewerId);
  res.json(articles);
});

app.post('/api/articles', (req, res) => {
  const article = req.body;
  article.id = 'art_' + Date.now() + Math.random().toString(36).substr(2, 6);
  article.createdAt = new Date().toISOString();
  article.status = 'pending';
  article.score = null;
  article.reviewComment = '';
  db.get('articles').push(article).write();
  res.status(201).json(article);
});

app.put('/api/articles/:id', (req, res) => {
  const { id } = req.params;
  const article = db.get('articles').find({ id }).value();
  if (!article) return res.status(404).json({ error: '文章不存在' });
  db.get('articles').find({ id }).assign(req.body).write();
  res.json(db.get('articles').find({ id }).value());
});

app.delete('/api/articles/:id', (req, res) => {
  db.get('articles').remove({ id: req.params.id }).write();
  res.json({ success: true });
});

// ==================== 启动服务器 ====================
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ 文章平台已启动，端口：${PORT}`);
});