import worker from '../cloudflare-worker/worker.js';

const DEFAULT_UPSTREAM_BRIDGE_URL = 'https://udt-studio.vercel.app/api/bridge';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-UDT-Token, X-Bridge-Secret',
  'Access-Control-Max-Age': '86400',
};

function withCors(headersInit = {}) {
  const h = new Headers(headersInit);
  for (const [k, v] of Object.entries(CORS_HEADERS)) h.set(k, v);
  return h;
}

function jsonResp(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: withCors({ 'Content-Type': 'application/json; charset=utf-8' }),
  });
}

/**
 * Vercel Serverless Function entrypoint for the Andev Studio Google/Gemini bridge.
 * Runs locally when secrets are configured, and relays to the shared upstream bridge otherwise.
 */
export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: withCors() });
    }

    const env = process.env || {};
    const hasComposio = !!(env.COMPOSIO_API_KEY && String(env.COMPOSIO_API_KEY).trim());
    const hasGemini = !!(env.GEMINI_API_KEY && String(env.GEMINI_API_KEY).trim());

    if (hasComposio) {
      return worker.fetch(request, env);
    }

    let rawBody = '';
    let parsedBody = null;
    if (request.method === 'POST') {
      try {
        rawBody = await request.text();
        parsedBody = rawBody ? JSON.parse(rawBody) : null;
      } catch {
        return jsonResp({ ok: false, error: 'Payload JSON tidak valid.' }, 400);
      }

      if (parsedBody?.tool === 'resolve_bm_pubchem_ai' && hasGemini) {
        const localReq = new Request(request.url, {
          method: 'POST',
          headers: request.headers,
          body: rawBody,
        });
        return worker.fetch(localReq, env);
      }
    }

    // Relay server-to-server ke upstream bridge bila secrets belum dipasang di deployment Vercel ini.
    const reqUrl = new URL(request.url);
    const upstreamBase = (env.UPSTREAM_BRIDGE_URL || DEFAULT_UPSTREAM_BRIDGE_URL).trim();
    const targetUrl = new URL(upstreamBase);
    if (reqUrl.search) targetUrl.search = reqUrl.search;

    if (targetUrl.hostname === reqUrl.hostname || request.headers.get('x-andev-relayed') === '1') {
      return jsonResp({
        ok: false,
        error: 'COMPOSIO_API_KEY belum diset pada Secrets Vercel Deployment ini.',
      }, 500);
    }

    const forwardHeaders = new Headers();
    const contentType = request.headers.get('content-type');
    if (contentType) forwardHeaders.set('content-type', contentType);
    const auth = request.headers.get('authorization');
    if (auth) forwardHeaders.set('authorization', auth);
    const bridgeSecret = request.headers.get('x-bridge-secret');
    if (bridgeSecret) forwardHeaders.set('x-bridge-secret', bridgeSecret);
    const udtToken = request.headers.get('x-udt-token');
    if (udtToken) forwardHeaders.set('x-udt-token', udtToken);
    forwardHeaders.set('x-andev-relayed', '1');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      const upstreamRes = await fetch(targetUrl.toString(), {
        method: request.method,
        headers: forwardHeaders,
        body: request.method === 'POST' ? rawBody : undefined,
        signal: controller.signal,
      });
      const respBody = await upstreamRes.arrayBuffer();
      const respHeaders = withCors();
      const upType = upstreamRes.headers.get('content-type');
      respHeaders.set('Content-Type', upType || 'application/json; charset=utf-8');
      return new Response(respBody, {
        status: upstreamRes.status,
        headers: respHeaders,
      });
    } catch (err) {
      const isTimeout = err?.name === 'AbortError';
      return jsonResp({
        ok: false,
        error: isTimeout
          ? 'Upstream Backend Bridge timeout (>25 dtk).'
          : `Gagal menghubungi Upstream Backend Bridge: ${err?.message || err}`,
      }, 502);
    } finally {
      clearTimeout(timer);
    }
  }
};
