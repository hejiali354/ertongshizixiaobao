/**
 * 提示词生成器
 * 基于识字小报模板，将主题和词汇填充成完整的AI绘图提示词
 */

/**
 * 生成儿童识字小报提示词
 * @param {Object} themeData - 主题数据（从vocabulary-db.json中获取）
 * @param {string} customTitle - 用户自定义标题（可选）
 * @returns {string} 完整的提示词
 */
function generateNewspaperPrompt(themeData, customTitle = null) {
  const { name, description, character, vocabulary, title_suggestion } = themeData;

  // 使用用户自定义标题或预设标题
  const title = customTitle || title_suggestion;

  // 生成提示词
  const prompt = `请生成一张儿童识字小报《${name}》，竖版 A4，学习小报版式，适合 5–9 岁孩子 认字与看图识物。

# 一、小报标题区（顶部）

**顶部居中大标题**：《${title}》
* **风格**：十字小报 / 儿童学习报感
* **文本要求**：大字、醒目、卡通手写体、彩色描边
* **装饰**：周围添加与 ${name} 相关的贴纸风装饰，颜色鲜艳

# 二、小报主体（中间主画面）

画面中心是一幅 **卡通插画风的「${name}」场景**：
* **整体气氛**：明亮、温暖、积极
* **构图**：物体边界清晰，方便对应文字，不要过于拥挤。

**场景分区与核心内容**
1.  **核心区域 A（主要对象）**：表现 ${name} 的核心活动。
2.  **核心区域 B（配套设施）**：展示相关的工具或物品。
3.  **核心区域 C（环境背景）**：体现环境特征（如墙面、指示牌等）。

**主题人物**
* **角色**：1 位可爱卡通人物（职业/身份：${character}）。
* **动作**：正在进行与场景相关的自然互动。

# 三、必画物体与识字清单

**请务必在画面中清晰绘制以下物体，并为其预留贴标签的位置：**

**1. 核心角色与设施：**
${vocabulary.core.map(v => `* ${v}`).join('\n')}

**2. 常见物品/工具：**
${vocabulary.items.map(v => `* ${v}`).join('\n')}

**3. 环境与装饰：**
${vocabulary.environment.map(v => `* ${v}`).join('\n')}

*(注意：画面中的物体数量不限于此，但以上列表必须作为重点描绘对象)*

# 四、识字标注规则

对上述清单中的物体，贴上中文识字标签：
* **格式**：两行制（第一行拼音带声调，第二行简体汉字）。
* **样式**：彩色小贴纸风格，白底黑字或深色字，清晰可读。
* **排版**：标签靠近对应的物体，不遮挡主体。

# 五、画风参数
* **风格**：儿童绘本风 + 识字小报风
* **色彩**：高饱和、明快、温暖 (High Saturation, Warm Tone)
* **质量**：8k resolution, high detail, vector illustration style, clean lines.`;

  return prompt;
}

/**
 * 生成用于API的简化版提示词（英文版，适合图像生成模型）
 * @param {Object} themeData - 主题数据
 * @param {string} customTitle - 用户自定义标题
 * @returns {string} 简化的英文提示词
 */
function generateSimplifiedPrompt(themeData, customTitle = null) {
  const { name, description, character, vocabulary, title_suggestion } = themeData;
  const title = customTitle || title_suggestion;

  // 合并所有词汇
  const allVocabulary = [
    ...vocabulary.core,
    ...vocabulary.items,
    ...vocabulary.environment
  ];

  // 为图像生成模型优化的英文提示词
  const simplifiedPrompt = `A vertical A4 children's educational poster about "${name}" titled "${title}", suitable for children aged 5-9 to learn Chinese vocabulary.

**Layout:**
- Top: Large colorful cartoon-style title with hand-written font and decorative ${name}-themed stickers
- Center: Bright, warm cartoon illustration of a ${name} scene with a cute ${character} character
- Objects: Clear boundaries with adjacent vocabulary labels

**Illustration Details:**
Core elements to include: ${allVocabulary.slice(0, 10).join(', ')}

Each object should have a colorful sticker-style label nearby showing:
- Line 1: Pinyin with tones
- Line 2: Simplified Chinese characters

**Style:** Children's picture book style + literacy newspaper style, high saturation, warm bright colors, 8K resolution, vector illustration, clean lines.`;

  return simplifiedPrompt;
}

/**
 * 验证词汇格式（确保是拼音+汉字的组合）
 * @param {string} word - 词汇字符串
 * @returns {boolean} 是否有效
 */
function validateVocabularyFormat(word) {
  // 检查是否包含汉字
  const hasChinese = /[一-龥]/.test(word);
  // 检查是否包含拼音（拉丁字母加声调标记）
  const hasPinyin = /[a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(word);

  return hasChinese && hasPinyin;
}

/**
 * 从主题数据中提取词汇列表
 * @param {Object} themeData - 主题数据
 * @returns {Array} 词汇数组
 */
function getVocabularyList(themeData) {
  if (!themeData || !themeData.vocabulary) {
    return [];
  }

  const { vocabulary } = themeData;
  return [
    ...(vocabulary.core || []),
    ...(vocabulary.items || []),
    ...(vocabulary.environment || [])
  ];
}

// 导出函数（如果使用模块化）
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    generateNewspaperPrompt,
    generateSimplifiedPrompt,
    validateVocabularyFormat,
    getVocabularyList
  };
}
