import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, beforeEach, test } from 'node:test';
import {
  getNicerAccountId,
  storefrontOrigin,
} from '../src/features/chatbot/nicer-config';
import { forwardNicer } from '../src/features/chatbot/nicer-proxy';

const originalId = process.env.NEXT_PUBLIC_DOIQUANAI_ACCOUNT_ID;
const nicerAccountId = randomUUID();
beforeEach(() => {
  process.env.NEXT_PUBLIC_DOIQUANAI_ACCOUNT_ID = nicerAccountId;
});
after(() => {
  if (originalId === undefined)
    delete process.env.NEXT_PUBLIC_DOIQUANAI_ACCOUNT_ID;
  else process.env.NEXT_PUBLIC_DOIQUANAI_ACCOUNT_ID = originalId;
});

const base = storefrontOrigin + '/nicer/api/v1/chatbot/';
const account = { 'x-website-account-id': nicerAccountId };
const visitor = { 'x-website-visitor-token': 'visitor_test' };
const message = JSON.stringify({ platform: 'website', query: 'Chào' });

function post(body = message, headers: Record<string, string> = {}) {
  return new Request(base + 'chat', {
    method: 'POST',
    headers: {
      ...account,
      origin: storefrontOrigin,
      'content-type': 'application/json',
      'content-length': String(Buffer.byteLength(body)),
      ...headers,
    },
    body,
  });
}

test('widget and relay stay disabled without a valid website account', async () => {
  let calls = 0;
  for (const invalid of ['', 'not-a-uuid']) {
    process.env.NEXT_PUBLIC_DOIQUANAI_ACCOUNT_ID = invalid;
    assert.equal(getNicerAccountId(), undefined);
    const result = await forwardNicer(post(), ['chat'], async () => {
      calls++;
      return Response.json({});
    });
    assert.equal(result.status, 503);
  }
  assert.equal(calls, 0);
});

test('guest chat forwards only widget credentials and returns private JSON', async () => {
  const request = post(message, {
    cookie: 'session=private',
    authorization: 'Bearer private',
  });
  let forwarded: Request | undefined;
  const response = await forwardNicer(request, ['chat'], async (url, init) => {
    forwarded = new Request(url, init);
    return Response.json(
      { ok: true },
      { headers: { 'set-cookie': 'provider=private' } },
    );
  });
  assert.ok(forwarded);
  assert.equal(
    forwarded.url,
    'https://autodangbai.doiquanai.vn/api/v1/chatbot/chat',
  );
  assert.equal(forwarded.headers.get('origin'), storefrontOrigin);
  assert.equal(forwarded.headers.get('x-website-account-id'), nicerAccountId);
  assert.equal(forwarded.headers.has('cookie'), false);
  assert.equal(forwarded.headers.has('authorization'), false);
  assert.equal(await forwarded.text(), message);
  assert.equal(response.headers.has('set-cookie'), false);
  assert.match(response.headers.get('cache-control') ?? '', /no-store/);
  assert.deepEqual(await response.json(), { ok: true });
});

test('settings and visitor history work without an Origin header on same-origin GETs', async () => {
  for (const path of [
    'website/settings/' + nicerAccountId,
    'website/conversations/session_test/history',
  ]) {
    const history = path.endsWith('/history');
    const headers = new Headers({ 'sec-fetch-site': 'same-origin' });
    if (history) {
      headers.set('x-website-account-id', nicerAccountId);
      headers.set(
        'x-website-visitor-token',
        visitor['x-website-visitor-token'],
      );
    }
    const result = await forwardNicer(
      new Request(base + path, { headers }),
      path.split('/'),
      async (_, init) => {
        return Response.json({
          token: new Headers(init?.headers).get('x-website-visitor-token'),
        });
      },
    );
    assert.deepEqual(await result.json(), {
      token: history ? 'visitor_test' : null,
    });
  }
});

test('upload keeps multipart boundary and bytes', async () => {
  const body = '--test--';
  const type = 'multipart/form-data; boundary=test';
  const result = await forwardNicer(
    post(body, { 'content-type': type }),
    ['website', 'uploads'],
    async (url, init) => {
      const upload = new Request(url, init);
      return Response.json([
        upload.headers.get('content-type'),
        await upload.text(),
      ]);
    },
  );
  assert.deepEqual(await result.json(), [type, body]);
});

test('rejects unrelated routes, accounts, origins and unsupported payloads locally', async () => {
  let calls = 0;
  const blocked: typeof fetch = async () => {
    calls++;
    return Response.json({});
  };
  const cases: [Request, string, number][] = [
    [post(), '../chat', 404],
    [post(), 'website/settings/' + nicerAccountId, 404],
    [post(), 'website/conversations/session_test/staff-request', 403],
    [post(message, { origin: 'https://example.org' }), 'chat', 403],
    [post(message, { 'x-website-account-id': 'other' }), 'chat', 403],
    [post('{"platform":"other"}'), 'chat', 400],
    [post(message, { 'content-type': 'text/html' }), 'chat', 415],
    [post(message, { 'content-length': '9999999' }), 'chat', 413],
  ];
  for (const [request, path, status] of cases) {
    assert.equal(
      (await forwardNicer(request, path.split('/'), blocked)).status,
      status,
    );
  }
  assert.equal(calls, 0);
});

test('provider refusals and outages do not leak internal errors', async () => {
  const refused = await forwardNicer(
    post(),
    ['chat'],
    async () => new Response('private', { status: 403 }),
  );
  assert.equal(refused.status, 403);
  assert.doesNotMatch(await refused.text(), /private/);
  const unavailable = await forwardNicer(post(), ['chat'], async () => {
    throw new Error('private');
  });
  assert.equal(unavailable.status, 502);
  assert.doesNotMatch(await unavailable.text(), /private/);
});
