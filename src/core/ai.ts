/** Groq, with the user's own key. The key lives only in this browser: never in the code, backups or exports. */
const KEY = 'got-groq-key', MODEL = 'got-groq-model';
export const TEXT_MODEL = 'openai/gpt-oss-120b';
export const VISION_MODEL = 'qwen/qwen3.8-27b';
const read = (k: string) => { try { return localStorage.getItem(k) ?? ''; } catch { return ''; } };
export const getKey = () => read(KEY);
export const getModel = () => read(MODEL) || TEXT_MODEL;
export function saveSettings(key: string, model: string) {
  if (key) localStorage.setItem(KEY, key.trim()); else localStorage.removeItem(KEY);
  localStorage.setItem(MODEL, model.trim() || TEXT_MODEL);
}
const SYSTEM = 'You are a thoughtful companion inside a personal intellectual playground. Be honest and specific, including about weaknesses. No scores or grades. Never rewrite the person’s work for them. Say when you are unsure, and never invent quotations, sources or etymologies. Answer in plain text without Markdown, under 350 words.';

export async function ask(prompt: string, opt: { image?: string; json?: boolean; signal?: AbortSignal; system?: string } = {}) {
  const key = getKey();
  if (!key) throw new Error('Add your Groq key in Settings first.');
  const model = opt.image ? VISION_MODEL : getModel();
  let res: Response;
  try {
    res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST', signal: opt.signal,
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model, max_completion_tokens: 2500,
        ...(opt.json ? { response_format: { type: 'json_object' } } : {}),
        messages: [{ role: 'system', content: opt.system ?? SYSTEM }, { role: 'user', content: opt.image ? [{ type: 'text', text: prompt }, { type: 'image_url', image_url: { url: opt.image } }] : prompt }],
      }),
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new Error('Could not reach Groq. Check your connection. Your work is unaffected.');
  }
  if (res.status === 401) throw new Error('Groq rejected the key. Check it in Settings.');
  if (res.status === 429) throw new Error(`Free-tier limit reached. Try again${res.headers.get('retry-after') ? ` in about ${res.headers.get('retry-after')} seconds` : ' later'}.`);
  if (!res.ok) { const d = await res.json().catch(() => null); throw new Error(`Groq error ${res.status}: ${d?.error?.message ?? 'request failed'}. If the model was withdrawn, change it in Settings.`); }
  const text: string = (await res.json())?.choices?.[0]?.message?.content?.replace(/<think>[\s\S]*?<\/think>/g, '').trim() ?? '';
  if (!text) throw new Error('Groq returned an empty reply. Please try again.');
  return { text, model };
}
