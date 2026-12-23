import qrcode from '../../vendor/qrcode.js';
// QR code as crisp SVG (sharp on paper and on a big TV).
export function qrSvg(text, { dark = '#000', light = '#fff', level = 'M' } = {}) {
  const q = qrcode(0, level); q.addData(text); q.make();
  const n = q.getModuleCount(), m = 3; let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  const S = n + 2 * m, svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${S} ${S}`); svg.setAttribute('shape-rendering', 'crispEdges'); svg.setAttribute('class', 'qr');
  svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'QR code');
  const bg = document.createElementNS(svg.namespaceURI, 'rect'); bg.setAttribute('width', S); bg.setAttribute('height', S); bg.setAttribute('fill', light);
  const p = document.createElementNS(svg.namespaceURI, 'path'); p.setAttribute('d', d); p.setAttribute('fill', dark);
  svg.append(bg, p); return svg;
}
