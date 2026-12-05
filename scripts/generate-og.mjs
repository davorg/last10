import { mkdir, writeFile } from 'node:fs/promises';
import { createCanvas } from '@napi-rs/canvas';
import { drawPoster, exampleChart } from '../src/poster.js';

// Reuse the front-page sample and renderer so the social card stays consistent.
const poster = createCanvas(1080, 1350);
drawPoster(poster, exampleChart, { example: true });

const canvas = createCanvas(1200, 630);
const ctx = canvas.getContext('2d');
ctx.fillStyle = '#f3f4ef';
ctx.fillRect(0, 0, canvas.width, canvas.height);

ctx.fillStyle = '#202321';
ctx.beginPath();
ctx.arc(88, 76, 25, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = '#d7fc70';
ctx.font = '700 26px Arial, sans-serif';
ctx.textAlign = 'center';
ctx.fillText('10', 88, 85);
ctx.textAlign = 'left';
ctx.fillStyle = '#202321';
ctx.font = '700 34px Arial, sans-serif';
ctx.fillText('last10.', 128, 88);

ctx.fillStyle = '#656c60';
ctx.font = '700 17px Arial, sans-serif';
ctx.fillText('SEVEN DAYS. TEN ARTISTS.', 64, 168);

ctx.fillStyle = '#202321';
ctx.font = '800 78px Arial, sans-serif';
ctx.fillText('Your week.', 60, 266);
ctx.fillText('On repeat.', 60, 350);
ctx.strokeStyle = '#b6d75e';
ctx.lineWidth = 8;
ctx.lineCap = 'round';
ctx.beginPath();
ctx.moveTo(195, 368);
ctx.quadraticCurveTo(330, 353, 433, 365);
ctx.stroke();

ctx.fillStyle = '#656c60';
ctx.font = '400 27px Arial, sans-serif';
ctx.fillText('Your Last.fm top artists.', 64, 423);
ctx.fillText('One chart worth sharing.', 64, 463);
ctx.fillStyle = '#202321';
ctx.font = '600 24px Arial, sans-serif';
ctx.fillText('davorg.dev/last10', 64, 563);

ctx.save();
ctx.translate(928, 315);
ctx.rotate(1.5 * Math.PI / 180);
ctx.shadowColor = '#26301b44';
ctx.shadowBlur = 24;
ctx.shadowOffsetY = 10;
ctx.drawImage(poster, -224, -280, 448, 560);
ctx.restore();

const assetDirectory = new URL('../assets/', import.meta.url);
await mkdir(assetDirectory, { recursive: true });
await writeFile(new URL('og-image.png', assetDirectory), await canvas.encode('png'));
console.log('Generated assets/og-image.png (1200 × 630)');
