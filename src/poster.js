const INK = '#202321';
const LIME = '#d7fc70';
const CREAM = '#f1f3e9';
const MUTED = '#a8afa1';
const numberFormat = new Intl.NumberFormat('en-GB');

export const exampleChart = {
  username: 'yourusername',
  artists: [
    { name: 'Radiohead', plays: 128 },
    { name: 'Charli xcx', plays: 96 },
    { name: 'Kendrick Lamar', plays: 84 },
    { name: 'Fontaines D.C.', plays: 72 },
    { name: 'The Marías', plays: 65 },
    { name: 'Björk', plays: 58 },
    { name: 'Little Simz', plays: 49 },
    { name: 'Khruangbin', plays: 42 },
    { name: 'Beach House', plays: 36 },
    { name: 'Tyler, The Creator', plays: 31 },
  ],
};

// Segment graphemes so truncation does not split emoji or combining characters.
const segmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;

function fitText(ctx, text, x, y, width, size, { weight = 600, minSize = size } = {}) {
  let current = size;
  ctx.font = `${weight} ${current}px Arial, sans-serif`;
  while (ctx.measureText(text).width > width && current > minSize) {
    current -= 1;
    ctx.font = `${weight} ${current}px Arial, sans-serif`;
  }
  if (ctx.measureText(text).width > width) {
    const chars = segmenter ? Array.from(segmenter.segment(text), (part) => part.segment) : Array.from(text);
    let low = 0;
    let high = chars.length;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (ctx.measureText(`${chars.slice(0, mid).join('')}…`).width <= width) low = mid;
      else high = mid - 1;
    }
    text = `${chars.slice(0, low).join('')}…`;
  }
  ctx.fillText(text, x, y);
}

function line(ctx, y, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(68, y);
  ctx.lineTo(1012, y);
  ctx.stroke();
}

export function drawPoster(canvas, chart, { example = false, date = new Date() } = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not create an image. Please try a different browser.');
  canvas.width = 1080;
  canvas.height = 1350;
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, 1080, 1350);

  ctx.fillStyle = LIME;
  ctx.font = '700 25px Arial, sans-serif';
  ctx.fillText('LAST 10', 68, 90);
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = '400 23px Arial, sans-serif';
  ctx.fillText(example ? 'EXAMPLE CHART' : 'LAST 7 DAYS', 1012, 90);
  ctx.textAlign = 'left';
  line(ctx, 119, '#505748');

  ctx.fillStyle = CREAM;
  ctx.font = '800 106px Arial, sans-serif';
  ctx.fillText('HEAVY', 62, 236);
  ctx.fillStyle = LIME;
  ctx.fillText('ROTATION.', 62, 343);

  ctx.fillStyle = CREAM;
  fitText(ctx, `@${chart.username}`, 68, 407, 640, 29, { weight: 400, minSize: 24 });
  ctx.fillStyle = MUTED;
  ctx.font = '400 24px Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('ARTIST / PLAYS', 1012, 407);
  ctx.textAlign = 'left';
  line(ctx, 442, '#505748');

  const topPlays = chart.artists[0]?.plays || 1;
  chart.artists.forEach((artist, index) => {
    const y = 474 + index * 69;
    ctx.fillStyle = '#30372b';
    ctx.fillRect(128, y + 8, Math.min(1, artist.plays / topPlays) * 680, 43);
    ctx.fillStyle = index === 0 ? LIME : MUTED;
    ctx.font = '400 24px Arial, sans-serif';
    ctx.fillText(String(index + 1).padStart(2, '0'), 68, y + 39);

    const count = numberFormat.format(artist.plays);
    ctx.font = '600 32px Arial, sans-serif';
    const countWidth = ctx.measureText(count).width;
    ctx.fillStyle = index === 0 ? LIME : CREAM;
    fitText(ctx, artist.name, 142, y + 40, 1012 - countWidth - 32 - 142, 37, { minSize: 28 });
    ctx.textAlign = 'right';
    ctx.fillStyle = index === 0 ? LIME : CREAM;
    ctx.font = '600 32px Arial, sans-serif';
    ctx.fillText(count, 1012, y + 39);
    ctx.textAlign = 'left';
  });

  if (chart.artists.length < 10) {
    ctx.fillStyle = MUTED;
    ctx.font = '400 24px Arial, sans-serif';
    const count = chart.artists.length;
    ctx.fillText(`${count} artist${count === 1 ? '' : 's'} on repeat this week.`, 68, 474 + count * 69 + 40);
  }

  line(ctx, 1214, '#505748');
  ctx.fillStyle = LIME;
  ctx.font = '700 24px Arial, sans-serif';
  ctx.fillText('YOUR WEEK. ON REPEAT.', 68, 1274);
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = '400 23px Arial, sans-serif';
  ctx.fillText(example ? 'MAKE IT YOURS' : new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  }).format(date).toUpperCase(), 1012, 1274);
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = '400 20px Arial, sans-serif';
  ctx.fillText('Listening data from Last.fm', 68, 1310);
  ctx.textAlign = 'right';
  ctx.fillText('davorg.dev/last10', 1012, 1310);
  ctx.textAlign = 'left';
  return canvas;
}

export function pngFilename(username) {
  const safeName = username.replace(/[^a-z0-9_-]/gi, '_').slice(0, 100) || 'user';
  return `last10-${safeName}-last-7-days.png`;
}
