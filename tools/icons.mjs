// Zeichnet die App-Icons.
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/')('playwright');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%"><defs><linearGradient id="h" x2="0" y2="1"><stop stop-color="#1b4b96"/><stop offset="1" stop-color="#9cc4ee"/></linearGradient></defs>
<rect width="512" height="512" fill="url(#h)"/><circle cx="392" cy="122" r="34" fill="#ffe3ad"/>
<path d="M0 372L96 262L150 308L262 116L334 226L368 196L512 356V512H0z" fill="#f6f9fd"/><path d="M262 116L334 226L310 268L330 330L276 292L262 350L236 268L262 206z" fill="#7f9fcd"/><path d="M96 262L150 308L122 350L104 312L76 352L88 300z" fill="#a9c0e2"/><path d="M368 196L512 356V420L420 340L396 286z" fill="#8fabd6"/>
<path d="M286 300C214 334 214 356 292 380C368 404 340 446 208 512" fill="none" stroke="#e2402f" stroke-width="22" stroke-linecap="round"/></svg>`;
const b = await chromium.launch(), p = await b.newPage();
for (const [n, g] of [['icon-512', 512], ['icon-192', 192], ['apple-touch-icon', 180]]) { await p.setViewportSize({ width: g, height: g }); await p.setContent(`<body style="margin:0">${svg}`); await p.screenshot({ path: `icons/${n}.png` }); }
await b.close();
