import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkRedditCredentialShape, validateRedditCredentials } from '../lib/connectors/reddit-validate';

const ID = 'abcDEF123456_-xyz';
const SECRET = 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4o5';

const fakeFetch = (status: number, body: unknown) =>
  (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

test('accepts well-formed credentials', () => {
  assert.equal(checkRedditCredentialShape(ID, SECRET), null);
});

test('rejects a long Devvit-style token as the secret', () => {
  // Synthetic value: not a real token. Same length and shape as a Devvit token.
  const devvit = 'Ch5GQUtFZmFrZUZBS0VmYWtlRkFLRWZha2UwLUZBS0USCHNhbXBsZS0wGg1mYWtlLXNhbXBsZS0w';
  assert.match(checkRedditCredentialShape(ID, devvit) ?? '', /Devvit/);
});

test('rejects a short or spaced client ID', () => {
  assert.ok(checkRedditCredentialShape('abc', SECRET));
  assert.ok(checkRedditCredentialShape('abc def ghi jkl', SECRET));
});

test('token request: 200 with access_token passes', async () => {
  assert.equal(await validateRedditCredentials(ID, SECRET, fakeFetch(200, { access_token: 't' })), null);
});

test('token request: 401 is reported as rejected', async () => {
  assert.match(await validateRedditCredentials(ID, SECRET, fakeFetch(401, {})) ?? '', /rejected/);
});

test('token request: network error is reported', async () => {
  const boom = (async () => { throw new Error('ECONNRESET'); }) as unknown as typeof fetch;
  assert.match(await validateRedditCredentials(ID, SECRET, boom) ?? '', /ECONNRESET/);
});
