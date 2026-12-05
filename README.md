# Last 10

A small, dependency-free web app that turns a Last.fm user's top 10 artists over the last 7 days into a downloadable 1080 × 1350 PNG, including each artist's play count.

**App:** [davorg.dev/last10](https://davorg.dev/last10) · **Made by:** [@davorg](https://davecross.co.uk/)

## Use the app

1. Enter a Last.fm username, without the `@` or profile URL.
2. Select **Make my chart** to fetch that user's most-played artists for the last 7 days.
3. Check the preview, then select **Download PNG** to save the image.

The image includes ranked artists, play counts, the username, the generation date, and the app's address. You can look up any available Last.fm profile; signing in is not required.

## Run locally

Requires Node.js 20 or newer. No dependency installation is needed.

```sh
npm start
```

Open http://localhost:3000. Set `PORT` to use a different port.

```sh
PORT=8080 npm start
```

`npm run dev` starts the same local server. Use a modern browser with JavaScript and canvas support.

## How it works

The browser requests:

```text
https://proxy.davecross.co.uk/lastfm?method=user.gettopartists&user=USERNAME&period=7day&limit=10&format=json
```

The proxy adds the API key. No key or user sign-in is required by this app. The proxy must permit cross-origin browser requests from the app's origin (CORS). This is Last.fm's rolling `7day` chart, rather than a calendar week. Users with fewer than ten artists receive a chart with all available artists. The initial preview is explicitly marked as example data and cannot be downloaded.

The preview and download use the same canvas. Images are generated locally, with no remote fonts, artist images, or image-generation service. Full artist names and play counts are also available to screen readers; very long names are fitted or truncated in the image.

## Test

```sh
npm test
```

The automated tests cover the API request, response validation, and error handling using mocked responses. They do not require network access.

## Project structure

| File | Purpose |
| --- | --- |
| `index.html` | Page content and accessible chart output |
| `styles.css` | Responsive layout and focus styling |
| `src/app.js` | Form, loading states, preview, and download interactions |
| `src/lastfm.js` | Proxy requests and API response validation |
| `src/poster.js` | Canvas chart rendering and PNG filenames |
| `scripts/serve.mjs` | Local preview server |
| `scripts/generate-og.mjs` | Generates the social preview using the sample chart |
| `assets/og-image.png` | Static Open Graph and Twitter card image |
| `test/lastfm.test.js` | Automated tests |

## Host

Serve `index.html`, `styles.css`, `src/`, and `assets/` on any static host. No build step is needed. `scripts/serve.mjs` is a local preview server.

Assets use relative paths, so the app can be hosted under a subdirectory such as `/last10/`. The public address printed on images is set in `src/poster.js`; the page's app link is in `index.html`.

### GitHub Pages

Push the app to a GitHub repository, then open **Settings → Pages**. Select **Deploy from a branch**, choose **main** and **/ (root)**, and save. Future pushes to `main` will update the site. The `.nojekyll` file tells Pages to serve the static app without Jekyll processing.

Alternatively, enable Pages with the GitHub CLI after pushing to `davorg/last10`:

```sh
gh api --method POST repos/davorg/last10/pages \
  -f build_type=legacy \
  -f 'source[branch]=main' \
  -f 'source[path]=/'
```

This requires repository administration permission. If the account's main Pages site already uses `davorg.dev`, this project can inherit that domain at `https://davorg.dev/last10/`.

## Social preview

The page includes Open Graph and Twitter card tags pointing to `https://davorg.dev/last10/assets/og-image.png`. The 1200 × 630 image uses the same sample data and canvas renderer as the front page, alongside the app's title and address. It is committed as a static asset so link previews work without JavaScript or API access.

To regenerate it after changing the sample chart or its styling, install the development dependencies and run:

```sh
npm ci
npm run og:image
```

The canvas package is used only to generate this image; running or hosting the app does not require it. If the public address changes, also update the canonical and social URLs in `index.html`.
