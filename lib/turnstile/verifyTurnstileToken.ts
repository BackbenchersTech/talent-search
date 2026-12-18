import 'server-only';

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export const verifyTurnstileToken = async (token: string) => {
  const secret = process.env.TURNSTILE_SECRET_KEY;

  // A missing key is our setup mistake, so the request goes through rather than being
  // lost. Without the site key there is no widget to make a token either.
  if (!secret || !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
    if (process.env.NODE_ENV === 'production') {
      console.error('A Turnstile key is not set, so a request was not checked.');
    }
    return true;
  }

  if (!token) return false;

  try {
    const response = await fetch(VERIFY_URL, {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(10_000),
    });
    const result = await response.json();

    if (result.success !== true) {
      console.error('Turnstile refused a request:', result['error-codes']);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Could not reach Turnstile to check a request', error);
    return false;
  }
};
