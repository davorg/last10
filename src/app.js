import { fetchTopArtists, normalizeUsername } from './lastfm.js';
import { drawPoster, exampleChart, pngFilename } from './poster.js';

const form = document.querySelector('#chart-form');
const usernameInput = document.querySelector('#username');
const generateButton = document.querySelector('#generate');
const downloadButton = document.querySelector('#download');
const canvas = document.querySelector('#chart');
const status = document.querySelector('#status');
const previewLabel = document.querySelector('#preview-label');
const caption = document.querySelector('#chart-caption');
const artistList = document.querySelector('#artist-list');
let activeRequest;
let currentChart;

function setStatus(message, kind = '') {
  status.textContent = message;
  status.dataset.kind = kind;
}

function showChart(chart, example = false) {
  drawPoster(canvas, chart, { example });
  canvas.setAttribute('aria-label', example
    ? 'Example weekly artist chart. Enter your Last.fm username to create your own.'
    : `${chart.username}’s top ${chart.artists.length} artists over the last 7 days. Artist names and play counts follow.`);
  artistList.replaceChildren(...chart.artists.map((artist) => {
    const item = document.createElement('li');
    item.textContent = `${artist.name}: ${artist.plays.toLocaleString('en-GB')} ${artist.plays === 1 ? 'play' : 'plays'}${example ? ' (example)' : ''}`;
    return item;
  }));
}

function clearResult() {
  currentChart = undefined;
  downloadButton.disabled = true;
  previewLabel.textContent = 'A LOOK AT YOUR NEXT CHART';
  caption.textContent = 'Example chart. Yours will have your own favourites.';
  showChart(exampleChart, true);
}

usernameInput.addEventListener('input', () => usernameInput.removeAttribute('aria-invalid'));

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  let username;
  try {
    username = normalizeUsername(usernameInput.value);
  } catch (error) {
    usernameInput.setAttribute('aria-invalid', 'true');
    setStatus(error.message, 'error');
    usernameInput.focus();
    return;
  }

  const controller = new AbortController();
  // Abort an older request before allowing a new result to own the preview.
  activeRequest?.abort();
  activeRequest = controller;
  const timeout = setTimeout(() => controller.abort(new DOMException('Request timed out', 'TimeoutError')), 20000);
  usernameInput.value = username;
  generateButton.disabled = true;
  generateButton.setAttribute('aria-busy', 'true');
  generateButton.querySelector('span').textContent = 'Getting your week…';
  clearResult();
  setStatus(`Finding ${username}’s most-played artists…`);

  try {
    const chart = await fetchTopArtists(username, { signal: controller.signal });
    if (activeRequest !== controller) return;
    if (chart.artists.length === 0) {
      setStatus(`No artists found for ${chart.username} over the last 7 days. Try again after some more scrobbling.`, 'error');
      return;
    }
    showChart(chart);
    currentChart = chart;
    previewLabel.textContent = 'YOUR WEEK IN MUSIC';
    caption.textContent = `@${chart.username} · Last 7 days · ${chart.artists.length} artist${chart.artists.length === 1 ? '' : 's'}`;
    downloadButton.disabled = false;
    const count = chart.artists.length;
    setStatus(count < 10
      ? `Your chart is ready. Last.fm returned ${count} artist${count === 1 ? '' : 's'} for this week.`
      : 'Your chart is ready. Save it, share it, play it all again.', 'success');
  } catch (error) {
    if (activeRequest !== controller) return;
    setStatus(controller.signal.aborted
      ? 'Last.fm took too long to respond. Please try again.'
      : error.message, 'error');
  } finally {
    clearTimeout(timeout);
    if (activeRequest === controller) {
      activeRequest = undefined;
      generateButton.disabled = false;
      generateButton.removeAttribute('aria-busy');
      generateButton.querySelector('span').textContent = 'Make my chart';
    }
  }
});

downloadButton.addEventListener('click', async () => {
  if (!currentChart) return;
  const chart = currentChart;
  downloadButton.disabled = true;
  try {
    const blob = await new Promise((resolve, reject) => canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('Could not create the PNG. Please try again.'));
    }, 'image/png'));
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = pngFilename(chart.username);
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    setStatus('Your PNG is ready. Check your browser’s downloads.', 'success');
  } catch (error) {
    setStatus(error.message || 'Could not download the image. Please try again.', 'error');
  } finally {
    downloadButton.disabled = !currentChart;
  }
});

try {
  clearResult();
} catch (error) {
  setStatus(error.message, 'error');
  generateButton.disabled = true;
}
