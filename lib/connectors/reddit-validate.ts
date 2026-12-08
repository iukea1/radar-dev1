// Checks Reddit credentials before they are saved, so a wrong value
// (e.g. a Devvit token pasted as the secret) fails at save time instead of
// showing up later as a red dot on the sources page.

const ID_RE = /^[A-Za-z0-9_-]{10,30}$/;
const SECRET_RE = /^[A-Za-z0-9_-]{20,40}$/;

/** Shape check only: no network. Returns an error message or null. */
export function checkRedditCredentialShape(id: string, secret: string): string | null {
  if (!ID_RE.test(id)) {
    return `Client ID doesn't look like a Reddit client ID (expected 10–30 letters/digits, got ${id.length} characters).`;
  }
  if (!SECRET_RE.test(secret)) {
    return `Client Secret doesn't look like a Reddit secret (expected ~27–30 letters/digits, got ${secret.length} characters). A Devvit token is not a Reddit secret.`;
  }
  return null;
}

/** Shape check, then a real client_credentials token request. */
export async function validateRedditCredentials(
  id: string,
  secret: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string | null> {
  const shape = checkRedditCredentialShape(id, secret);
  if (shape) return shape;
  try {
    const res = await fetchImpl('https://www.reddit.com/api/v1/access_token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'SocialRadar/1.0',
      },
      body: 'grant_type=client_credentials',
      signal: AbortSignal.timeout(15000),
    });
    if (res.status === 401) return 'Reddit rejected these credentials (HTTP 401). Check the Client ID and Secret, and that your app is approved.';
    if (!res.ok) return `Reddit token check failed (HTTP ${res.status}). Try again in a minute.`;
    const data = (await res.json().catch(() => ({}))) as { access_token?: string; error?: string };
    if (!data.access_token) return `Reddit token check failed${data.error ? `: ${data.error}` : ''}.`;
    return null;
  } catch (e) {
    return `Couldn't reach Reddit to check the credentials (${(e as Error).message}).`;
  }
}
