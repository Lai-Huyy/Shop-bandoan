import { getNicerAccountId, storefrontOrigin } from './nicer-config';

const provider = 'https://autodangbai.doiquanai.vn/api/v1/chatbot';
const conversation =
  /^website\/conversations\/session_[a-zA-Z0-9_-]{1,128}\/(history|operator-messages|operator-messages\/ack|staff-request)$/;

function allowed(method: string, path: string, isSettings: boolean) {
  if (isSettings) return method === 'GET';
  if (path === 'chat' || path === 'website/uploads') return method === 'POST';
  const action = conversation.exec(path)?.[1];
  if (!action) return false;
  if (action === 'staff-request') return method === 'GET' || method === 'POST';
  return method === (action === 'operator-messages/ack' ? 'POST' : 'GET');
}

function fromStorefront(request: Request) {
  const origin = request.headers.get('origin');
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return false;
  if (origin || request.method === 'POST') return origin === storefrontOrigin;
  // Browsers normally omit Origin on same-origin GETs.
  return (
    site === 'same-origin' ||
    request.headers.get('referer')?.startsWith(storefrontOrigin + '/')
  );
}

function failure(status: number) {
  return Response.json(
    { detail: 'Không thể kết nối với hỗ trợ trực tuyến.' },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function forwardNicer(
  request: Request,
  segments: string[],
  send: typeof fetch = fetch,
) {
  const nicerAccountId = getNicerAccountId();
  if (!nicerAccountId) return failure(503);
  const path = segments.join('/');
  const isSettings = path === `website/settings/${nicerAccountId}`;
  const { method, headers } = request;
  if (!allowed(method, path, isSettings)) return failure(404);
  if (!fromStorefront(request)) return failure(403);

  // Never forward the store's cookies, bearer token or full page URL.
  const outgoing = new Headers({
    Origin: storefrontOrigin,
    Referer: storefrontOrigin + '/',
  });
  if (!isSettings) {
    if (headers.get('x-website-account-id') !== nicerAccountId)
      return failure(403);
    outgoing.set('X-Website-Account-Id', nicerAccountId);
  }
  if (path.startsWith('website/conversations/')) {
    const token = headers.get('x-website-visitor-token');
    if (!token || token.length > 256) return failure(403);
    outgoing.set('X-Website-Visitor-Token', token);
  }

  try {
    let body: ArrayBuffer | undefined;
    if (method === 'POST') {
      const upload = path === 'website/uploads';
      const type = headers.get('content-type') ?? '';
      const format = upload ? 'multipart/form-data' : 'application/json';
      if (type.split(';')[0].trim().toLowerCase() !== format)
        return failure(415);
      const limit = upload ? 10 * 1024 * 1024 : 128 * 1024;
      const size = Number(headers.get('content-length'));
      if (!Number.isSafeInteger(size) || size <= 0) return failure(411);
      if (size > limit) return failure(413);
      body = await request.arrayBuffer();
      if (body.byteLength !== size) return failure(400);
      if (path === 'chat') {
        try {
          const message = JSON.parse(new TextDecoder().decode(body));
          if (message?.platform !== 'website' || message.identity)
            return failure(400);
        } catch {
          return failure(400);
        }
      }
      outgoing.set('Content-Type', type);
    }

    const response = await send(`${provider}/${path}`, {
      method,
      headers: outgoing,
      body,
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(60000)]),
    });
    if (!response.ok) return failure(response.status);
    if (
      response.status !== 204 &&
      !response.headers.get('content-type')?.includes('application/json')
    ) {
      return failure(502);
    }
    return new Response(response.body, {
      status: response.status,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return failure(502);
  }
}
