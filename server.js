// ShevaAI server: no dependencies, Node.js 18+
const http = require('http'), fs = require('fs'), path = require('path');
try {
  for (const l of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/)) {
    const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
} catch {}
const env = process.env, KEY = env.ANTHROPIC_API_KEY, MODEL = env.MODEL || 'claude-fable-5-2';
const PORT = +env.PORT || 3000, HOST = env.HOST || '127.0.0.1', LOCK = env.SHEVA_API_KEY;
const UPSTREAM = env.ANTHROPIC_URL || 'https://api.anthropic.com/v1/messages';
if (HOST !== '127.0.0.1' && !LOCK) { console.error('HOST requires SHEVA_API_KEY in .env'); process.exit(1); }

const FILES = { '/': ['index.html', 'text/html; charset=utf-8'], '/marked.js': ['marked.js', 'text/javascript'], '/purify.js': ['purify.js', 'text/javascript'], '/logo.png': ['logo.png', 'image/png'] };
const json = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };

async function chat(req, res) {
  if (!KEY || !KEY.startsWith('sk-')) return json(res, 500, { error: 'API გასაღები არ არის. ჩაწერე ANTHROPIC_API_KEY .env ფაილში და ხელახლა ჩართე.' });
  let b;
  try {
    let size = 0; const parts = [];
    for await (const c of req) { if ((size += c.length) > 30e6) throw new Error('მოთხოვნა 30MB-ზე დიდია'); parts.push(c); }
    b = JSON.parse(Buffer.concat(parts));
    if (!Array.isArray(b.messages) || !b.messages.length) throw new Error('messages აუცილებელია');
  } catch (e) { return json(res, 400, { error: e.message }); }

  const abort = new AbortController();
  res.on('close', () => abort.abort());
  const body = {
    model: MODEL, max_tokens: 64000, stream: true, messages: b.messages,
    cache_control: { type: 'ephemeral' },
    output_config: { effort: ['low', 'medium', 'high', 'xhigh', 'max'].includes(b.effort) ? b.effort : 'medium' },
    system: `Your name is ShevaAI. You are a skilled assistant for coding, writing, design and analysis. Reply in the user's language (Georgian if they write Georgian, even in Latin letters). Deliver complete, working results and say when you are unsure. Today is ${new Date().toISOString().slice(0, 10)}.` + (b.system ? '\n' + b.system : ''),
  };
  if (b.web_search) body.tools = [{ type: 'web_search_20250305', name: 'web_search', max_uses: 5 }];

  const streaming = b.stream !== false, sources = new Map();
  const send = o => streaming && res.write(`data: ${JSON.stringify(o)}\n\n`);
  let text = '', reason = null;
  try {
    const r = await fetch(UPSTREAM, { method: 'POST', signal: abort.signal, body: JSON.stringify(body),
      headers: { 'x-api-key': KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' } });
    if (!r.ok) { const e = await r.json().catch(() => ({})); return json(res, r.status, { error: e.error?.message || `API error ${r.status}` }); }
    if (streaming) res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-cache' });
    const dec = new TextDecoder(); let buf = '';
    for await (const chunk of r.body) {
      buf += dec.decode(chunk, { stream: true });
      const lines = buf.split('\n'); buf = lines.pop();
      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        const e = JSON.parse(line.slice(5)), d = e.delta;
        if (e.type === 'error') throw new Error(e.error.message);
        if (d?.type === 'text_delta') { text += d.text; send({ text: d.text }); }
        if (d?.citation?.url) { const s = { url: d.citation.url, title: d.citation.title }; sources.set(s.url, s); send({ source: s }); }
        if (e.type === 'message_delta') reason = d.stop_reason;
      }
    }
    if (streaming) { send({ done: reason }); res.end(); }
    else json(res, 200, { reply: text, sources: [...sources.values()], stop_reason: reason });
  } catch (e) {
    if (res.headersSent) { send({ error: e.message }); res.end(); } else json(res, 502, { error: e.message });
  }
}

http.createServer((req, res) => {
  if (!LOCK && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host)) return json(res, 403, { error: 'forbidden' });
  if (req.method === 'POST' && req.url === '/v1/chat') {
    if (LOCK && req.headers.authorization !== `Bearer ${LOCK}`) return json(res, 401, { error: 'არასწორი წვდომის გასაღები' });
    if (!req.headers['content-type']?.startsWith('application/json')) return json(res, 415, { error: 'Content-Type: application/json' });
    return chat(req, res);
  }
  const f = req.method === 'GET' && Object.hasOwn(FILES, req.url) && FILES[req.url];
  if (!f) return json(res, 404, { error: 'not found' });
  fs.readFile(path.join(__dirname, 'public', f[0]), (err, data) => {
    if (err) return json(res, 404, { error: 'not found' });
    res.writeHead(200, { 'content-type': f[1] }); res.end(data);
  });
}).listen(PORT, HOST, () => console.log(`ShevaAI: http://localhost:${PORT}  (${MODEL})`));
