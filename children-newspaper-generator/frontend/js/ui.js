/**
 * UI 交互管理
 * 处理用户界面交互和DOM操作
 */

class UIManager {
  constructor() {
    // DOM 元素引用
    this.elements = {
      apiKeyInput: document.getElementById('apiKeyInput'),
      themeGrid: document.getElementById('themeGrid'),
      titleInput: document.getElementById('titleInput'),
      vocabularyPreview: document.getElementById('vocabularyPreview'),
      aspectRatio: document.getElementById('aspectRatio'),
      resolution: document.getElementById('resolution'),
      generateBtn: document.getElementById('generateBtn'),
      resultSection: document.getElementById('resultSection'),
      closeResult: document.getElementById('closeResult'),
      progressContainer: document.getElementById('progressContainer'),
      progressText: document.getElementById('progressText'),
      progressFill: document.getElementById('progressFill'),
      progressAttempts: document.getElementById('progressAttempts'),
      progressState: document.getElementById('progressState'),
      imageContainer: document.getElementById('imageContainer'),
      resultImage: document.getElementById('resultImage'),
      downloadBtn: document.getElementById('downloadBtn'),
      regenerateBtn: document.getElementById('regenerateBtn'),
      errorContainer: document.getElementById('errorContainer'),
      errorText: document.getElementById('errorText'),
      retryBtn: document.getElementById('retryBtn')
    };

    // 状态
    this.selectedTheme = null;
    this.isGenerating = false;
  }

  /**
   * 渲染主题卡片列表
   * @param {Array} themes - 主题数组
   */
  renderThemes(themes) {
    const { themeGrid } = this.elements;

    // 清空现有内容
    themeGrid.innerHTML = '';

    // 创建主题卡片
    themes.forEach(theme => {
      const card = document.createElement('div');
      card.className = 'theme-card';
      card.dataset.themeId = theme.id;

      card.innerHTML = `
        <div class="theme-card-icon">${this.getThemeIcon(theme.id)}</div>
        <div class="theme-card-name">${theme.name}</div>
        <div class="theme-card-desc">${theme.description}</div>
      `;

      // 点击事件
      card.addEventListener('click', () => this.selectTheme(theme));

      themeGrid.appendChild(card);
    });
  }

  /**
   * 根据主题ID获取图标
   * @param {string} themeId - 主题ID
   * @returns {string} emoji图标
   */
  getThemeIcon(themeId) {
    const icons = {
      supermarket: '🛒',
      hospital: '🏥',
      park: '🌳',
      school: '🏫',
      home: '🏠',
      zoo: '🦁',
      library: '📖',
      kitchen: '🍳'
    };
    return icons[themeId] || '📚';
  }

  /**
   * 选择主题
   * @param {Object} theme - 主题对象
   */
  selectTheme(theme) {
    this.selectedTheme = theme;

    // 更新卡片选中状态
    document.querySelectorAll('.theme-card').forEach(card => {
      if (card.dataset.themeId === theme.id) {
        card.classList.add('selected');
      } else {
        card.classList.remove('selected');
      }
    });

    // 更新标题输入框的占位符
    this.elements.titleInput.placeholder = `使用默认标题："${theme.title_suggestion}" 或输入自定义标题`;

    // 渲染词汇预览
    this.renderVocabulary(theme);

    // 启用生成按钮
    this.elements.generateBtn.disabled = false;
  }

  /**
   * 渲染词汇预览
   * @param {Object} theme - 主题对象
   */
  renderVocabulary(theme) {
    const { vocabularyPreview } = this.elements;
    vocabularyPreview.innerHTML = '';

    const allVocabulary = [
      ...(theme.vocabulary.core || []),
      ...(theme.vocabulary.items || []),
      ...(theme.vocabulary.environment || [])
    ];

    // 只显示前12个词汇，避免过多
    const displayVocabulary = allVocabulary.slice(0, 12);

    displayVocabulary.forEach(word => {
      const tag = document.createElement('span');
      tag.className = 'vocabulary-tag';

      // 解析拼音和汉字
      const match = word.match(/^([a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ\s]+)\s+(.+)$/);
      if (match) {
        tag.innerHTML = `
          <span class="pinyin">${match[1]}</span>
          <span class="hanzi">${match[2]}</span>
        `;
      } else {
        tag.textContent = word;
      }

      vocabularyPreview.appendChild(tag);
    });

    // 如果词汇总数超过显示数量，添加省略提示
    if (allVocabulary.length > displayVocabulary.length) {
      const moreTag = document.createElement('span');
      moreTag.className = 'vocabulary-tag';
      moreTag.textContent = `+${allVocabulary.length - displayVocabulary.length}个更多`;
      vocabularyPreview.appendChild(moreTag);
    }
  }

  /**
   * 显示结果区域
   */
  showResult() {
    this.elements.resultSection.classList.remove('hidden');
  }

  /**
   * 隐藏结果区域
   */
  hideResult() {
    this.elements.resultSection.classList.add('hidden');
    this.resetResultState();
  }

  /**
   * 重置结果状态
   */
  resetResultState() {
    this.elements.progressContainer.classList.remove('hidden');
    this.elements.imageContainer.classList.add('hidden');
    this.elements.errorContainer.classList.add('hidden');
    this.elements.resultImage.src = '';
  }

  /**
   * 显示进度
   * @param {Object} progress - 进度信息
   */
  showProgress(progress) {
    const { progressText, progressAttempts, progressState } = this.elements;

    progressAttempts.textContent = `已尝试: ${progress.attempts}次`;

    const stateTexts = {
      'waiting': '等待处理',
      'processing': '正在生成',
      'success': '生成成功',
      'fail': '生成失败'
    };

    progressState.textContent = `状态: ${stateTexts[progress.state] || progress.state}`;

    if (progress.state === 'waiting' || progress.state === 'processing') {
      progressText.textContent = '正在生成中，请稍候...';
    }
  }

  /**
   * 显示生成的图片
   * @param {string} imageUrl - 图片URL
   */
  showImage(imageUrl) {
    const { resultImage, progressContainer, imageContainer } = this.elements;

    resultImage.src = imageUrl;

    resultImage.onload = () => {
      progressContainer.classList.add('hidden');
      imageContainer.classList.remove('hidden');
    };

    resultImage.onerror = () => {
      this.showError('图片加载失败');
    };
  }

  /**
   * 显示错误
   * @param {string} message - 错误信息
   */
  showError(message) {
    const { progressContainer, errorContainer, errorText } = this.elements;

    progressContainer.classList.add('hidden');
    imageContainer.classList.add('hidden');
    errorContainer.classList.remove('hidden');

    errorText.textContent = message;
  }

  /**
   * 设置生成按钮状态
   * @param {boolean} disabled - 是否禁用
   */
  setGenerateButtonState(disabled) {
    this.elements.generateBtn.disabled = disabled;
    this.isGenerating = disabled;
  }

  /**
   * 保存 API Key 到 localStorage
   * @param {string} apiKey - API 密钥
   */
  saveApiKey(apiKey) {
    if (apiKey && apiKey.trim()) {
      localStorage.setItem('nanoBananaApiKey', apiKey.trim());
    } else {
      localStorage.removeItem('nanoBananaApiKey');
    }
  }

  /**
   * 从 localStorage 获取 API Key
   * @returns {string|null} API 密钥
   */
  getApiKey() {
    return localStorage.getItem('nanoBananaApiKey');
  }

  /**
   * 加载保存的 API Key 到输入框
   */
  loadSavedApiKey() {
    const savedKey = this.getApiKey();
    if (savedKey) {
      this.elements.apiKeyInput.value = savedKey;
    }
  }

  /**
   * 获取用户配置
   * @returns {Object} 用户配置对象
   */
  getUserConfig() {
    return {
      apiKey: this.elements.apiKeyInput.value.trim(),
      theme: this.selectedTheme,
      title: this.elements.titleInput.value.trim() || null,
      aspectRatio: this.elements.aspectRatio.value,
      resolution: this.elements.resolution.value
    };
  }

  /**
   * 绑定事件监听器
   * @param {Object} handlers - 事件处理器
   */
  bindEvents(handlers) {
    // 生成按钮
    this.elements.generateBtn.addEventListener('click', handlers.onGenerate);

    // 关闭结果
    this.elements.closeResult.addEventListener('click', handlers.onCloseResult);

    // 下载按钮
    this.elements.downloadBtn.addEventListener('click', handlers.onDownload);

    // 重新生成按钮
    this.elements.regenerateBtn.addEventListener('click', handlers.onRegenerate);

    // 重试按钮
    this.elements.retryBtn.addEventListener('click', handlers.onRetry);
  }

  /**
   * 下载图片
   * @param {string} url - 图片URL
   * @param {string} filename - 文件名
   */
  async downloadImage(url, filename) {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error('下载失败:', error);
      // 备用方案：直接打开新窗口
      window.open(url, '_blank');
    }
  }

  /**
   * 显示提示信息
   * @param {string} message - 提示信息
   * @param {string} type - 类型 (success, error, info)
   */
  showToast(message, type = 'info') {
    // 创建toast元素
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;

    // 添加样式（如果还没有toast样式）
    if (!document.querySelector('#toast-styles')) {
      const style = document.createElement('style');
      style.id = 'toast-styles';
      style.textContent = `
        .toast {
          position: fixed;
          bottom: 20px;
          left: 50%;
          transform: translateX(-50%);
          padding: 12px 24px;
          border-radius: 8px;
          color: white;
          font-size: 14px;
          z-index: 1000;
          animation: slideUp 0.3s ease;
        }
        .toast-success { background: #4ECDC4; }
        .toast-error { background: #FF6B6B; }
        .toast-info { background: #2C3E50; }
        @keyframes slideUp {
          from { opacity: 0; transform: translate(-50%, 20px); }
          to { opacity: 1; transform: translate(-50%, 0); }
        }
      `;
      document.head.appendChild(style);
    }

    document.body.appendChild(toast);

    // 3秒后移除
    setTimeout(() => {
      toast.remove();
    }, 3000);
  }
}

// 导出到全局
window.UIManager = UIManager;
