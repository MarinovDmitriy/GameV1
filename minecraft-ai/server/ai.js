// Клиент для любого сервиса с OpenAI-совместимым API (Gemini, Groq, OpenRouter и др.).
export class AiError extends Error {}

const HINTS = {
  400: 'сервис не принял запрос (неверный ключ, модель или регион)',
  401: 'ключ не подошёл, запусти npm run setup',
  403: 'доступ запрещён (ключ или регион)',
  404: 'такой модели нет, запусти npm run setup и выбери другую',
  429: 'кончился лимит запросов, подожди немного',
};

async function request(config, path, options = {}) {
  let res;
  try {
    res = await fetch(config.baseUrl.replace(/\/+$/, '') + path, {
      ...options,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${config.apiKey}` },
      signal: options.signal ?? AbortSignal.timeout(20_000),
    });
  } catch (e) {
    if (options.signal?.aborted && options.signal.reason?.name !== 'TimeoutError') throw e;
    throw new AiError(e.name === 'TimeoutError' ? 'нейросеть слишком долго не отвечает' : 'нет связи с нейросетью');
  }
  if (!res.ok) {
    console.error(`Ошибка ИИ ${res.status}:`, (await res.text()).slice(0, 600));
    throw new AiError(HINTS[res.status] ?? `ошибка сервиса ${res.status}`);
  }
  return res.json();
}

export async function listModels(config) {
  const { data = [] } = await request(config, '/models');
  return data.map((m) => m.id.replace(/^models\//, ''));
}

export async function chat(config, messages, tools, signal) {
  const timeout = AbortSignal.timeout(90_000);
  const body = await request(config, '/chat/completions', {
    method: 'POST',
    body: JSON.stringify({ model: config.model, messages, ...(tools?.length ? { tools } : {}) }),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  const message = body.choices?.[0]?.message;
  if (!message) throw new AiError('нейросеть прислала пустой ответ');
  // tool_calls возвращаем как есть: Gemini хранит внутри них служебную подпись.
  return {
    role: 'assistant',
    content: message.content ?? '',
    ...(message.tool_calls?.length ? { tool_calls: message.tool_calls } : {}),
  };
}
