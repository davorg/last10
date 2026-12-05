import test from 'node:test';
import assert from 'node:assert/strict';
import { API_URL, fetchTopArtists, LastFmError, normalizeUsername, parseTopArtists } from '../src/lastfm.js';
import { pngFilename } from '../src/poster.js';

const response = (artists = [{ name: 'Björk', playcount: '42' }], user = 'ExampleUser') => ({
  topartists: { artist: artists, '@attr': { user } },
});

test('requests the weekly top ten through the supplied proxy without an API key', async () => {
  let requestedUrl;
  let requestedOptions;
  const signal = new AbortController().signal;
  const chart = await fetchTopArtists('  example-user  ', {
    signal,
    fetchImpl: async (url, options) => {
      requestedUrl = url;
      requestedOptions = options;
      return { ok: true, json: async () => response() };
    },
  });
  assert.equal(requestedUrl.origin + requestedUrl.pathname, API_URL);
  assert.deepEqual(Object.fromEntries(requestedUrl.searchParams), {
    method: 'user.gettopartists', user: 'example-user', period: '7day', limit: '10', format: 'json',
  });
  assert.equal(requestedOptions.signal, signal);
  assert.equal(chart.username, 'ExampleUser');
  assert.deepEqual(chart.artists, [{ name: 'Björk', plays: 42 }]);
});

test('rejects missing usernames and profile URLs before making a request', async () => {
  for (const input of ['', '  ', 'https://last.fm/user/test', 'two names', 'abc?x=y', 'x'.repeat(101), 'test\u0000']) {
    assert.throws(() => normalizeUsername(input), LastFmError);
  }
  await assert.rejects(fetchTopArtists('', {
    fetchImpl: () => { assert.fail('Invalid usernames must not be sent'); },
  }), /Enter a Last.fm username/);
  assert.equal(normalizeUsername('  example_user-1  '), 'example_user-1');
});

test('encodes usernames as a query value rather than extra API parameters', async () => {
  await fetchTopArtists('a&method=other', {
    fetchImpl: async (url) => {
      assert.equal(url.searchParams.get('method'), 'user.gettopartists');
      assert.equal(url.searchParams.get('user'), 'a&method=other');
      assert.equal(url.searchParams.getAll('method').length, 1);
      return { ok: true, json: async () => response() };
    },
  });
});

test('keeps API ranking, handles fewer artists, and caps the result at ten', () => {
  const artists = Array.from({ length: 15 }, (_, index) => ({ name: `Artist ${index}`, playcount: String(100 - index) }));
  const chart = parseTopArtists(response(artists), 'test');
  assert.equal(chart.artists.length, 10);
  assert.equal(chart.artists[0].name, 'Artist 0');
  assert.equal(chart.artists[9].plays, 91);
  assert.equal(parseTopArtists(response(artists.slice(0, 1)), 'test').artists.length, 1);
  assert.deepEqual(parseTopArtists(response([]), 'test').artists, []);
  assert.equal(parseTopArtists({ topartists: { artist: [] } }, 'fallback').username, 'fallback');
});

test('preserves Unicode artist names and accepts valid numeric play counts', () => {
  const chart = parseTopArtists(response([
    { name: '  坂本龍一  ', playcount: 2 },
    { name: 'Björk 🎵', playcount: '1' },
  ]), 'test');
  assert.deepEqual(chart.artists, [{ name: '坂本龍一', plays: 2 }, { name: 'Björk 🎵', plays: 1 }]);
});

test('does not turn malformed artist data into misleading charts', () => {
  for (const data of [null, {}, { topartists: {} }, { topartists: { artist: 'bad' } }]) {
    assert.throws(() => parseTopArtists(data, 'test'), /unexpected response/);
  }
  for (const artist of [null, {}, { name: '', playcount: '1' }, { name: 'Artist', playcount: '' },
    { name: 'Artist', playcount: null }, { name: 'Artist', playcount: '-2' },
    { name: 'Artist', playcount: '3x' }, { name: 'Artist', playcount: 1.5 },
    { name: 'Artist', playcount: '9007199254740992' }]) {
    assert.throws(() => parseTopArtists(response([artist]), 'test'), /incomplete artist data/);
  }
});

test('handles Last.fm error bodies returned with HTTP 200', async () => {
  for (const [code, expected] of [[6, /could not be found/], [17, /not available to view/], [29, /too many requests/], [999, /could not load/]]) {
    await assert.rejects(fetchTopArtists('test', {
      fetchImpl: async () => ({ ok: true, json: async () => ({ error: code, message: '<untrusted response>' }) }),
    }), expected);
  }
});

test('handles proxy errors, network errors, and invalid JSON', async () => {
  await assert.rejects(fetchTopArtists('test', {
    fetchImpl: async () => ({ ok: false, status: 502 }),
  }), /proxy is unavailable/);
  await assert.rejects(fetchTopArtists('test', {
    fetchImpl: async () => ({ ok: false, status: 429 }),
  }), /Too many requests/);
  await assert.rejects(fetchTopArtists('test', {
    fetchImpl: async () => { throw new TypeError('Failed to fetch'); },
  }), /Check your connection/);
  await assert.rejects(fetchTopArtists('test', {
    fetchImpl: async () => ({ ok: true, json: async () => { throw new SyntaxError('Invalid JSON'); } }),
  }), /Check your connection/);
});

test('preserves cancellation so the UI can identify timeouts', async () => {
  const controller = new AbortController();
  const reason = new DOMException('Request timed out', 'TimeoutError');
  controller.abort(reason);
  await assert.rejects(fetchTopArtists('test', {
    signal: controller.signal,
    fetchImpl: async (_url, { signal }) => { signal.throwIfAborted(); },
  }), (error) => error === reason);
});

test('generates a safe PNG filename', () => {
  assert.equal(pngFilename('Example_User-1'), 'last10-Example_User-1-last-7-days.png');
  assert.equal(pngFilename('../../test'), 'last10-______test-last-7-days.png');
  assert.equal(pngFilename(''), 'last10-user-last-7-days.png');
});
