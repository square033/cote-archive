// Vercel Serverless Function — 로그인한 사용자만 쓸 수 있는 Gemini 호출
// 방어 순서: IP 제한 → 입력 검사 → 로그인 확인 → 사용량 제한(DB) → Gemini
// API 키는 서버 환경변수에만 있고, 오류가 나도 내부 정보는 응답에 싣지 않는다.
import { TASKS } from './_tasks.js';

const MODEL = 'gemini-2.5-flash';
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

// 인스턴스별 메모리 카운터 (1차 방어용. 정확한 제한은 DB가 담당)
const hits = new Map();
function allow(key, max, windowMs) {
  const now = Date.now();
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
    if (hits.size > 5000 && !hits.has(key)) return false;
  }
  const h = hits.get(key);
  if (!h || h.reset <= now) {
    hits.set(key, { n: 1, reset: now + windowMs });
    return true;
  }
  h.n += 1;
  return h.n <= max;
}

const LIMIT_MESSAGES = {
  user_minute: 'AI 요청이 너무 잦아요. 1분쯤 후에 다시 시도해 주세요.',
  user_day: '오늘 사용할 수 있는 AI 횟수를 모두 썼어요. 내일 다시 시도해 주세요.',
  global_minute: '지금 AI 요청이 몰리고 있어요. 1분쯤 후에 다시 시도해 주세요.',
  global_day: '오늘 서비스 전체 AI 사용량이 모두 소진됐어요. 내일 다시 시도해 주세요.',
};

// 허용이면 null, 초과면 사유를 돌려준다
async function checkQuota(base, headers, userId) {
  const r = await fetch(`${base}/rest/v1/rpc/consume_ai_quota`, {
    method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: '{}',
    signal: AbortSignal.timeout(8000),
  });
  if (r.status === 404) {
    // supabase-ai-limit.sql 을 아직 실행하지 않은 경우
    console.warn('consume_ai_quota 함수가 없어 메모리 제한만 적용합니다. supabase-ai-limit.sql 을 실행하세요.');
    if (!allow(`um:${userId}`, 5, MINUTE)) return 'user_minute';
    if (!allow(`ud:${userId}`, 30, DAY)) return 'user_day';
    if (!allow('gm', 10, MINUTE)) return 'global_minute';
    if (!allow('gd', 200, DAY)) return 'global_day';
    return null;
  }
  if (!r.ok) throw new Error(`quota ${r.status}`); // 확인할 수 없으면 막는다
  const result = await r.json();
  return result === 'ok' ? null : result;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const fail = (status, error) => res.status(status).json({ error });

  if (req.method !== 'POST') return fail(405, 'Method not allowed');

  const ip = String(req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
  if (!allow(`ip:${ip}`, 20, MINUTE)) return fail(429, LIMIT_MESSAGES.user_minute);

  const base = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!process.env.GEMINI_API_KEY || !base || !anonKey) {
    console.error('환경변수가 설정돼 있지 않아요.');
    return fail(500, 'AI 서버 설정에 문제가 있어요.');
  }

  const token = /^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/.exec(req.headers.authorization || '')?.[1];
  if (!token) return fail(401, 'AI 기능은 로그인 후 사용할 수 있어요.');

  try {
    const input = req.body && typeof req.body === 'object' ? req.body : {};
    const task = Object.hasOwn(TASKS, input.task) ? TASKS[input.task] : null;
    if (!task || !task.valid(input)) return fail(400, '요청 형식이 올바르지 않아요. 새로고침 후 다시 시도해 주세요.');

    const headers = { apikey: anonKey, Authorization: `Bearer ${token}` };
    const who = await fetch(`${base}/auth/v1/user`, { headers, signal: AbortSignal.timeout(8000) });
    if (who.status >= 500 || who.status === 429) throw new Error(`auth ${who.status}`);
    const user = who.ok ? await who.json() : null;
    if (!user?.id) return fail(401, '로그인이 만료됐어요. 다시 로그인해 주세요.');

    const blocked = await checkQuota(base, headers, user.id);
    if (blocked) return fail(429, LIMIT_MESSAGES[blocked] || LIMIT_MESSAGES.user_minute);

    const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      signal: AbortSignal.timeout(55_000),
      body: JSON.stringify({
        contents: [{ parts: [{ text: task.prompt(input) }] }],
        generationConfig: {
          maxOutputTokens: task.maxTokens,
          responseMimeType: 'application/json', // JSON 모드 — 깔끔한 JSON 응답 유도
          temperature: 0.3,
          // thinking 토큰이 답변 분량을 잡아먹지 않도록 끈다
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
    });

    if (!upstream.ok) {
      console.error('Gemini 오류', upstream.status, (await upstream.text()).slice(0, 500));
      return upstream.status === 429
        ? fail(429, 'AI 무료 사용량 한도에 도달했어요. 잠시 후 다시 시도해 주세요.')
        : fail(502, 'AI 응답을 받지 못했어요. 잠시 후 다시 시도해 주세요.');
    }

    const cand = (await upstream.json()).candidates?.[0];
    const text = cand?.content?.parts?.map((p) => p.text || '').join('') || '';
    // 응답이 토큰 한도로 잘렸는지 알려줌 (디버깅용)
    return res.status(200).json({ text, truncated: cand?.finishReason === 'MAX_TOKENS' });
  } catch (e) {
    console.error('AI 요청 실패', e);
    return fail(503, 'AI 요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.');
  }
}
