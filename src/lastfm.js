export const API_URL = 'https://proxy.davecross.co.uk/lastfm';

export class LastFmError extends Error {
  constructor(message) {
    super(message);
    this.name = 'LastFmError';
  }
}

export function normalizeUsername(value) {
  const username = String(value ?? '').trim();
  if (!username || username.length > 100 || /[\s/\\?#\u0000-\u001f\u007f]/u.test(username)) {
    throw new LastFmError('Enter a Last.fm username, rather than a profile URL.');
  }
  return username;
}

export function parseTopArtists(data, requestedUsername) {
  if (data?.error) {
    const messages = {
      6: 'That Last.fm user could not be found. Check the username and try again.',
      8: 'Last.fm is having trouble right now. Please try again shortly.',
      10: 'The Last.fm proxy could not authenticate. Please try again later.',
      16: 'Last.fm is temporarily unavailable. Please try again shortly.',
      17: 'This Last.fm profile is not available to view.',
      29: 'Last.fm is receiving too many requests. Please wait a moment and try again.',
    };
    throw new LastFmError(messages[data.error] ?? 'Last.fm could not load this chart. Please try again.');
  }

  const top = data?.topartists;
  if (!top || !Array.isArray(top.artist)) {
    throw new LastFmError('Last.fm returned an unexpected response. Please try again.');
  }
  // The API returns artists in descending play-count order. Preserve ties in that order.
  const artists = top.artist.slice(0, 10).map((artist) => {
    const name = typeof artist?.name === 'string' ? artist.name.trim() : '';
    const rawCount = artist?.playcount;
    const plays = typeof rawCount === 'number' || (typeof rawCount === 'string' && /^\d+$/.test(rawCount))
      ? Number(rawCount) : NaN;
    if (!name || !Number.isSafeInteger(plays) || plays < 0) {
      throw new LastFmError('Last.fm returned incomplete artist data. Please try again.');
    }
    return { name, plays };
  });

  return {
    username: typeof top['@attr']?.user === 'string' && top['@attr'].user.trim()
      ? top['@attr'].user.trim() : requestedUsername,
    artists,
  };
}

export async function fetchTopArtists(value, { fetchImpl = globalThis.fetch, signal } = {}) {
  const username = normalizeUsername(value);
  const url = new URL(API_URL);
  url.search = new URLSearchParams({
    method: 'user.gettopartists', user: username, period: '7day', limit: '10', format: 'json',
  }).toString();

  try {
    const response = await fetchImpl(url, { signal, headers: { Accept: 'application/json' } });
    if (!response.ok) {
      throw new LastFmError(response.status === 429
        ? 'Too many requests. Please wait a moment and try again.'
        : 'The Last.fm proxy is unavailable. Please try again shortly.');
    }
    return parseTopArtists(await response.json(), username);
  } catch (error) {
    if (error instanceof LastFmError || signal?.aborted) throw error;
    throw new LastFmError('Could not reach Last.fm. Check your connection and try again.');
  }
}
