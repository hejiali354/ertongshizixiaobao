# 儿童识字小报生成器 📚✨

一个基于 Web 的儿童识字小报生成工具，专为 5-9 岁儿童设计。用户可以选择预设主题，自动生成包含拼音标注的识字学习小报。

![儿童识字小报生成器](https://img.shields.io/badge/状态-开发中-orange) ![License](https://img.shields.io/badge/license-MIT-blue)

## 功能特点

- 🎨 **多主题支持**: 超市、医院、公园、学校、家庭等多种场景
- 📝 **自动词汇生成**: 每个主题预置 15-20 个常用词汇（含拼音+汉字）
- 🖼️ **AI 图像生成**: 使用 Nano Banana Pro 模型生成高质量图像
- 📐 **多种输出格式**: 支持不同宽高比和分辨率
- 💾 **一键下载**: 直接下载生成的图片
- 🌐 **响应式设计**: 适配桌面和移动设备

## 技术栈

- **前端**: 纯 HTML/CSS/JavaScript（无需框架）
- **后端**: Cloudflare Workers（Serverless）
- **AI 模型**: Nano Banana Pro（通过 KIE AI API）

## 项目结构

```
children-newspaper-generator/
├── frontend/              # 前端项目
│   ├── index.html         # 主页面
│   ├── css/
│   │   └── style.css     # 样式文件
│   └── js/
│       ├── app.js        # 前端主逻辑
│       ├── prompt-generator.js  # 提示词生成器
│       ├── api-client.js # API调用封装
│       └── ui.js         # UI交互逻辑
├── worker/               # Cloudflare Workers
│   └── index.js          # API代理服务
├── data/
│   └── vocabulary-db.json  # 预设词库数据
├── wrangler.toml         # Cloudflare Workers配置
└── README.md             # 说明文档
```

## 快速开始

### 1. 克隆项目

```bash
git clone https://github.com/yourusername/children-newspaper-generator.git
cd children-newspaper-generator
```

### 2. 获取 API 密钥

1. 访问 [KIE AI API Key 管理页面](https://kie.ai/api-key)
2. 注册/登录账号
3. 获取你的 API 密钥

### 3. 部署 Cloudflare Worker

```bash
# 安装 Wrangler CLI
npm install -g wrangler

# 登录 Cloudflare
wrangler login

# 配置 API 密钥为环境变量
wrangler secret put NANO_BANANA_API_KEY

# 部署 Worker
wrangler deploy
```

部署成功后，记下你的 Worker URL（格式：`https://your-worker.your-subdomain.workers.dev`）

### 4. 配置前端

打开 `frontend/js/api-client.js`，修改 `baseURL`：

```javascript
baseURL: 'https://your-worker.your-subdomain.workers.dev'
```

### 5. 部署前端

将 `frontend/` 目录部署到任何静态网站托管服务：

- **Cloudflare Pages**（推荐）：与 Worker 同域名，无需 CORS 配置
- **GitHub Pages**
- **Netlify**
- **Vercel**

### 本地开发

```bash
# 启动本地开发服务器（用于前端开发）
cd frontend
python -m http.server 8000
# 或使用 Node.js
npx serve .

# 启动 Worker 本地开发（另开终端）
wrangler dev
```

## 使用说明

1. **选择主题**: 从主题卡片中选择一个场景（如超市、医院）
2. **输入标题**: 使用默认标题或输入自定义标题
3. **查看词汇**: 预览该主题包含的识字词汇
4. **设置参数**: 选择宽高比和分辨率
5. **生成小报**: 点击生成按钮，等待 AI 生成图片
6. **下载保存**: 满意后点击下载按钮保存图片

## 添加新主题

编辑 `data/vocabulary-db.json`，添加新主题：

```json
{
  "id": "beach",
  "name": "海滩",
  "title_suggestion": "海滩游玩",
  "description": "海滩游玩场景，包含沙滩、海浪和各种海边物品",
  "character": "救生员",
  "vocabulary": {
    "core": ["hǎi shuǐ 海水", "shā tān 沙滩", "jiù shēng yuán 救生员"],
    "items": ["qiú 球", "mào zi 帽子", "yǒng yǒng 泳 泳", "shuǐ qián 水潜"],
    "environment": ["yáng guāng 阳光", "hǎi ōu 海鸥", "chuán 船", "yún 云"]
  }
}
```

## API 端点

### POST /api/generate
创建图片生成任务

**请求体**：
```json
{
  "prompt": "图片生成提示词",
  "aspect_ratio": "3:4",
  "resolution": "2K",
  "output_format": "png"
}
```

**响应**：
```json
{
  "code": 200,
  "msg": "success",
  "data": {
    "taskId": "281e5b0*********************f39b9"
  }
}
```

### GET /api/status/:taskId
查询任务状态

**响应**：
```json
{
  "code": 200,
  "msg": "success",
  "data": {
    "taskId": "281e5b0*********************f39b9",
    "state": "success",
    "resultJson": "{\"resultUrls\":[\"https://example.com/image.png\"]}"
  }
}
```

## 配置说明

### 宽高比选项

| 值 | 说明 | 适用场景 |
|---|---|---|
| 3:4 | 竖版 A4 | 打印、A4 纸（推荐） |
| 1:1 | 正方形 | 社交媒体分享 |
| 2:3 | 竖版 | 手机查看 |
| 9:16 | 手机竖版 | 手机壁纸 |
| 16:9 | 横版 | 演示文稿 |
| 4:3 | 横版 | 传统屏幕 |

### 分辨率选项

| 值 | 说明 | 处理时间 |
|---|---|---|
| 1K | 快速预览 | 快 |
| 2K | 推荐使用 | 中等 |
| 4K | 高清输出 | 慢 |

## 常见问题

### Q: 生成时间需要多久？
A: 通常需要 30 秒到 2 分钟，取决于队列状态和图片分辨率。

### Q: 可以修改生成的词汇吗？
A: 当前版本使用预设词库。如需修改，请编辑 `data/vocabulary-db.json` 文件。

### Q: 如何更换 API 密钥？
A: 使用 `wrangler secret put NANO_BANANA_API_KEY` 重新设置。

### Q: 图片生成失败怎么办？
A: 检查 API 密钥是否有效、账户余额是否充足，或稍后重试。

## 许可证

MIT License

## 致谢

- [Nano Banana Pro](https://kie.ai/) - AI 图像生成模型
- [Cloudflare Workers](https://workers.cloudflare.com/) - Serverless 计算平台

## 贡献

欢迎提交 Issue 和 Pull Request！

---

如有问题或建议，请 [提交 Issue](https://github.com/yourusername/children-newspaper-generator/issues)
