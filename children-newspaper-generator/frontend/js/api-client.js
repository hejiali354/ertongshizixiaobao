/**
 * API 客户端
 * 用于与 Cloudflare Workers 后端通信，调用 Nano Banana Pro API
 */

// API 配置
const API_CONFIG = {
  // Nano Banana Pro API 直接调用（不通过 Worker）
  baseURL: 'https://api.kie.ai/api/v1/jobs',
  createTaskPath: '/createTask',
  queryStatusPath: '/recordInfo',

  // 轮询配置
  pollingInterval: 2000,  // 每2秒轮询一次
  maxPollingAttempts: 150, // 最多轮询150次（5分钟）
  requestTimeout: 30000    // 请求超时时间
};

/**
 * API 错误类
 */
class APIError extends Error {
  constructor(message, code = null, details = null) {
    super(message);
    this.name = 'APIError';
    this.code = code;
    this.details = details;
  }
}

/**
 * Nano Banana Pro API 客户端类
 */
class NanoBananaClient {
  constructor() {
    this.apiKey = null;
  }

  /**
   * 设置 API Key
   * @param {string} apiKey - API 密钥
   */
  setApiKey(apiKey) {
    this.apiKey = apiKey;
  }

  /**
   * 创建图片生成任务
   * @param {Object} options - 生成选项
   * @param {string} options.prompt - 提示词
   * @param {string} options.aspectRatio - 宽高比 (1:1, 2:3, 3:2, 3:4, 4:3, 9:16, 16:9)
   * @param {string} options.resolution - 分辨率 (1K, 2K, 4K)
   * @param {string} options.outputFormat - 输出格式 (png, jpg)
   * @returns {Promise<Object>} 任务ID和初始状态
   */
  async createTask(options) {
    const { prompt, aspectRatio = '3:4', resolution = '2K', outputFormat = 'png' } = options;

    if (!this.apiKey) {
      throw new APIError('请先设置 API Key', 'MISSING_API_KEY');
    }

    try {
      const response = await fetch(`${API_CONFIG.baseURL}${API_CONFIG.createTaskPath}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: 'nano-banana-pro',
          input: {
            prompt,
            image_input: [],
            aspect_ratio: aspectRatio,
            resolution,
            output_format: outputFormat
          }
        }),
        signal: AbortSignal.timeout(API_CONFIG.requestTimeout)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new APIError(
          data.msg || '创建任务失败',
          data.code || response.status,
          data
        );
      }

      return {
        success: true,
        taskId: data.data.taskId,
        message: '任务创建成功'
      };
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new APIError('请求超时，请检查网络连接', 'TIMEOUT');
      }
      if (error instanceof APIError) {
        throw error;
      }
      throw new APIError(`网络错误: ${error.message}`, 'NETWORK_ERROR');
    }
  }

  /**
   * 查询任务状态
   * @param {string} taskId - 任务ID
   * @returns {Promise<Object>} 任务状态信息
   */
  async queryStatus(taskId) {
    if (!this.apiKey) {
      throw new APIError('请先设置 API Key', 'MISSING_API_KEY');
    }

    try {
      const response = await fetch(`${API_CONFIG.baseURL}${API_CONFIG.queryStatusPath}?taskId=${taskId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        },
        signal: AbortSignal.timeout(API_CONFIG.requestTimeout)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new APIError(
          data.msg || '查询状态失败',
          data.code || response.status,
          data
        );
      }

      return {
        success: true,
        data: data.data
      };
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new APIError('请求超时', 'TIMEOUT');
      }
      if (error instanceof APIError) {
        throw error;
      }
      throw new APIError(`网络错误: ${error.message}`, 'NETWORK_ERROR');
    }
  }

  /**
   * 轮询任务结果
   * @param {string} taskId - 任务ID
   * @param {Object} callbacks - 回调函数
   * @param {Function} callbacks.onProgress - 进度回调
   * @param {Function} callbacks.onSuccess - 成功回调
   * @param {Function} callbacks.onError - 错误回调
   * @returns {Promise<Object>} 最终结果
   */
  async pollForResult(taskId, callbacks = {}) {
    const { onProgress, onSuccess, onError } = callbacks;
    let attempts = 0;

    return new Promise((resolve, reject) => {
      const poll = async () => {
        attempts++;

        try {
          const result = await this.queryStatus(taskId);

          if (result.success && result.data) {
            const { state, resultJson, failMsg } = result.data;

            // 调用进度回调
            if (onProgress) {
              onProgress({
                attempts,
                state,
                taskId
              });
            }

            // 检查任务状态
            if (state === 'success') {
              // 解析结果
              const resultData = JSON.parse(resultJson || '{}');
              const finalResult = {
                success: true,
                taskId,
                images: resultData.resultUrls || [],
                raw: result.data
              };

              if (onSuccess) {
                await onSuccess(finalResult);
              }

              resolve(finalResult);
              return;
            }

            if (state === 'fail') {
              const error = new APIError(
                failMsg || '图片生成失败',
                'TASK_FAILED',
                result.data
              );

              if (onError) {
                await onError(error);
              }

              reject(error);
              return;
            }

            // 继续轮询
            if (attempts < API_CONFIG.maxPollingAttempts) {
              setTimeout(poll, API_CONFIG.pollingInterval);
            } else {
              const timeoutError = new APIError(
                '任务处理超时，请稍后重试',
                'TIMEOUT'
              );

              if (onError) {
                await onError(timeoutError);
              }

              reject(timeoutError);
            }
          }
        } catch (error) {
          if (onError) {
            await onError(error);
          }
          reject(error);
        }
      };

      // 开始轮询
      poll();
    });
  }

  /**
   * 生成图片（一站式方法：创建任务 + 轮询结果）
   * @param {Object} options - 生成选项
   * @param {Object} callbacks - 回调函数
   * @returns {Promise<Object>} 生成结果
   */
  async generateImage(options, callbacks = {}) {
    try {
      // 1. 创建任务
      const { onTaskCreated } = callbacks;
      const createResult = await this.createTask(options);

      if (onTaskCreated) {
        await onTaskCreated(createResult);
      }

      // 2. 轮询结果
      const result = await this.pollForResult(createResult.taskId, callbacks);

      return result;
    } catch (error) {
      throw error;
    }
  }

  /**
   * 取消轮询（用于组件卸载时）
   * 注意：这只是标记，实际的轮询会在下一次检查时停止
   */
  cancel() {
    // 可以添加取消逻辑
  }
}

/**
 * 配置 API 基础 URL
 * @param {string} url - 新的基础 URL
 */
function setBaseURL(url) {
  API_CONFIG.baseURL = url;
}

/**
 * 获取当前 API 配置
 * @returns {Object} 配置对象
 */
function getConfig() {
  return { ...API_CONFIG };
}

// 导出到全局
window.NanoBananaClient = NanoBananaClient;
window.APIError = APIError;
window.setBaseURL = setBaseURL;
window.getAPIConfig = getConfig;
