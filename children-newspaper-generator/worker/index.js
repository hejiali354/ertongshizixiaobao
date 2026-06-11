/**
 * Cloudflare Worker
 * 为儿童识字小报生成器提供API代理服务
 *
 * 功能：
 * - 代理请求到 Nano Banana Pro API
 * - 保护 API 密钥安全
 * - 处理 CORS
 */

// API 配置
const NANO_BANANA_API = {
  baseURL: 'https://api.kie.ai/api/v1/jobs',
  createTask: '/createTask',
  queryStatus: '/recordInfo'
};

/**
 * 处理 CORS 预检请求
 */
function handleCORS(request) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400'
  };

  // 处理预检请求
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: corsHeaders
    });
  }

  return corsHeaders;
}

/**
 * 路由处理
 */
async function handleRoute(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;

  // CORS 头
  const corsHeaders = handleCORS(request);

  // 路由: POST /api/generate - 创建生成任务
  if (path === '/api/generate' && request.method === 'POST') {
    return await createGenerationTask(request, env, corsHeaders);
  }

  // 路由: GET /api/status/:taskId - 查询任务状态
  if (path.startsWith('/api/status/') && request.method === 'GET') {
    const taskId = path.split('/api/status/')[1];
    return await queryTaskStatus(taskId, env, corsHeaders);
  }

  // 路由: GET / - 健康检查
  if (path === '/' && request.method === 'GET') {
    return new Response(JSON.stringify({
      status: 'ok',
      service: 'children-newspaper-generator',
      version: '1.0.0'
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    });
  }

  // 404
  return new Response(JSON.stringify({
    code: 404,
    msg: 'Not Found'
  }), {
    status: 404,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders
    }
  });
}

/**
 * 创建生成任务
 */
async function createGenerationTask(request, env, corsHeaders) {
  try {
    // 获取请求体
    const body = await request.json();

    // 验证必需参数
    if (!body.prompt) {
      return new Response(JSON.stringify({
        code: 400,
        msg: '缺少必需参数: prompt'
      }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders
        }
      });
    }

    // 构建 Nano Banana Pro API 请求
    const nanoRequest = {
      model: 'nano-banana-pro',
      input: {
        prompt: body.prompt,
        image_input: body.image_input || [],
        aspect_ratio: body.aspect_ratio || '3:4',
        resolution: body.resolution || '2K',
        output_format: body.output_format || 'png'
      }
    };

    // 调用 Nano Banana Pro API
    const response = await fetch(`${NANO_BANANA_API.baseURL}${NANO_BANANA_API.createTask}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${env.NANO_BANANA_API_KEY}`
      },
      body: JSON.stringify(nanoRequest)
    });

    const data = await response.json();

    // 返回结果
    return new Response(JSON.stringify(data), {
      status: response.status,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    });

  } catch (error) {
    console.error('创建任务失败:', error);

    return new Response(JSON.stringify({
      code: 500,
      msg: '服务器内部错误',
      error: error.message
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    });
  }
}

/**
 * 查询任务状态
 */
async function queryTaskStatus(taskId, env, corsHeaders) {
  try {
    if (!taskId) {
      return new Response(JSON.stringify({
        code: 400,
        msg: '缺少任务ID'
      }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders
        }
      });
    }

    // 调用 Nano Banana Pro API
    const response = await fetch(`${NANO_BANANA_API.baseURL}${NANO_BANANA_API.queryStatus}?taskId=${taskId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${env.NANO_BANANA_API_KEY}`
      }
    });

    const data = await response.json();

    // 返回结果
    return new Response(JSON.stringify(data), {
      status: response.status,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    });

  } catch (error) {
    console.error('查询状态失败:', error);

    return new Response(JSON.stringify({
      code: 500,
      msg: '服务器内部错误',
      error: error.message
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    });
  }
}

/**
 * 主要的 fetch 处理器
 */
export default {
  async fetch(request, env, ctx) {
    return await handleRoute(request, env);
  }
};
