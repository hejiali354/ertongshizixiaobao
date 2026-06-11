/**
 * 儿童识字小报生成器 - 主应用
 * 整合提示词生成、API调用和UI交互
 */

class NewspaperApp {
  constructor() {
    this.ui = new UIManager();
    this.apiClient = new NanoBananaClient();
    this.vocabularyDB = null;
    this.currentTaskId = null;
    this.currentImageUrl = null;
  }

  /**
   * 初始化应用
   */
  async init() {
    try {
      // 加载保存的 API Key
      this.ui.loadSavedApiKey();

      // 加载词库数据
      await this.loadVocabularyDB();

      // 渲染主题列表
      this.ui.renderThemes(this.vocabularyDB.themes);

      // 绑定事件
      this.bindEvents();

      console.log('应用初始化成功');
    } catch (error) {
      console.error('初始化失败:', error);
      this.ui.showToast('加载失败，请刷新页面重试', 'error');
    }
  }

  /**
   * 加载词库数据
   */
  async loadVocabularyDB() {
    try {
      const response = await fetch('./vocabulary-db.json');

      if (!response.ok) {
        throw new Error('加载词库失败');
      }

      this.vocabularyDB = await response.json();
    } catch (error) {
      console.error('加载词库失败:', error);
      throw error;
    }
  }

  /**
   * 绑定事件处理器
   */
  bindEvents() {
    this.ui.bindEvents({
      onGenerate: () => this.handleGenerate(),
      onCloseResult: () => this.handleCloseResult(),
      onDownload: () => this.handleDownload(),
      onRegenerate: () => this.handleRegenerate(),
      onRetry: () => this.handleGenerate()
    });
  }

  /**
   * 处理生成请求
   */
  async handleGenerate() {
    const config = this.ui.getUserConfig();

    // 检查 API Key
    if (!config.apiKey) {
      this.ui.showToast('请先输入 API Key', 'error');
      this.ui.elements.apiKeyInput.focus();
      return;
    }

    // 保存 API Key
    this.ui.saveApiKey(config.apiKey);

    // 设置 API Key 到客户端
    this.apiClient.setApiKey(config.apiKey);

    if (!config.theme) {
      this.ui.showToast('请先选择一个主题', 'error');
      return;
    }

    // 禁用生成按钮
    this.ui.setGenerateButtonState(true);

    // 显示结果区域
    this.ui.showResult();
    this.ui.resetResultState();

    try {
      // 生成提示词
      const prompt = generateSimplifiedPrompt(
        config.theme,
        config.title
      );

      console.log('生成的提示词:', prompt);

      // 调用API生成图片
      const result = await this.apiClient.generateImage(
        {
          prompt,
          aspectRatio: config.aspectRatio,
          resolution: config.resolution,
          outputFormat: 'png'
        },
        {
          onTaskCreated: (result) => {
            this.currentTaskId = result.taskId;
            console.log('任务已创建:', result.taskId);
          },
          onProgress: (progress) => {
            this.ui.showProgress(progress);
          },
          onSuccess: (result) => {
            console.log('生成成功:', result);
            if (result.images && result.images.length > 0) {
              this.currentImageUrl = result.images[0];
              this.ui.showImage(this.currentImageUrl);
              this.ui.showToast('生成成功！', 'success');
            }
          },
          onError: (error) => {
            console.error('生成失败:', error);
            this.ui.showError(error.message || '生成失败，请重试');
          }
        }
      );

      // 保存结果
      if (result.success && result.images.length > 0) {
        this.currentImageUrl = result.images[0];
      }

    } catch (error) {
      console.error('生成过程出错:', error);
      this.ui.showError(error.message || '生成失败，请重试');
    } finally {
      // 重新启用生成按钮
      this.ui.setGenerateButtonState(false);
    }
  }

  /**
   * 关闭结果区域
   */
  handleCloseResult() {
    this.ui.hideResult();
    this.currentTaskId = null;
    this.currentImageUrl = null;
  }

  /**
   * 下载图片
   */
  async handleDownload() {
    if (!this.currentImageUrl) {
      this.ui.showToast('没有可下载的图片', 'error');
      return;
    }

    const config = this.ui.getUserConfig();
    const themeName = config.theme ? config.theme.name : '识字小报';
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `${themeName}_${timestamp}.png`;

    this.ui.downloadImage(this.currentImageUrl, filename);
  }

  /**
   * 重新生成
   */
  handleRegenerate() {
    this.handleGenerate();
  }

  /**
   * 获取主题列表
   * @returns {Array} 主题数组
   */
  getThemes() {
    return this.vocabularyDB ? this.vocabularyDB.themes : [];
  }

  /**
   * 根据ID获取主题
   * @param {string} id - 主题ID
   * @returns {Object|null} 主题对象
   */
  getThemeById(id) {
    if (!this.vocabularyDB || !this.vocabularyDB.themes) {
      return null;
    }

    return this.vocabularyDB.themes.find(theme => theme.id === id) || null;
  }
}

// 应用启动
document.addEventListener('DOMContentLoaded', async () => {
  const app = new NewspaperApp();

  // 将app实例挂载到window，方便调试
  window.app = app;

  try {
    await app.init();
  } catch (error) {
    console.error('应用启动失败:', error);
    document.body.innerHTML = `
      <div style="text-align: center; padding: 50px;">
        <h2>😔 应用加载失败</h2>
        <p>请检查网络连接后刷新页面重试</p>
      </div>
    `;
  }
});
