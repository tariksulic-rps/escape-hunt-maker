// Simple line icons, 24 x 24, drawn for this project.
const P = {
  chat: 'M4 5h16v11H10l-4 4v-4H4z', list: 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2', sort: 'M7 4v16M7 20l-3-3M7 20l3-3M13 6h8M13 12h6M13 18h4',
  link: 'M5 7h5M14 17h5M10 7c5 0 0 10 4 10M4 7a1 1 0 1 0 2 0a1 1 0 1 0-2 0M18 17a1 1 0 1 0 2 0a1 1 0 1 0-2 0M5 17h3M16 7h3', calc: 'M5 3h14v18H5zM8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01',
  whistle: 'M3 10h11a5.5 5.5 0 1 1-5.4 6.5L3 13zM12 7V4M16 7l1.5-2.5M8 7L6.5 4.5', key: 'M8 15a4 4 0 1 1 0-8a4 4 0 0 1 0 8zM12 11h9M18 11v4M21 11v3', shift: 'M4 8h13M14 4l4 4-4 4M20 16H7M10 12l-4 4 4 4',
  bulb: 'M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 4H9c0-2 0-3-1-4z', text: 'M4 5h16M4 10h16M4 15h10M4 20h7M17 15v6M14 18h6', stairs: 'M3 20h5v-5h5v-5h5V5h3', grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  code: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16', flag: 'M6 21V4h12l-3 4 3 4H6', qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 20h2', tv: 'M3 5h18v12H3zM8 21h8M12 17v4',
  phone: 'M7 2h10v20H7zM11 18h2', print: 'M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z', play: 'M7 4l13 8-13 8z', stop: 'M6 6h12v12H6z', plus: 'M12 5v14M5 12h14', up: 'M6 14l6-6 6 6', down: 'M6 10l6 6 6-6', trash: 'M5 7h14M10 7V4h4v3M7 7l1 14h8l1-14M10 11v6M14 11v6',
  copy: 'M8 8h12v12H8zM16 8V4H4v12h4', edit: 'M4 20l1-5L16 4l4 4L9 19z', eye: 'M2 12c4-7 16-7 20 0c-4 7-16 7-20 0zM12 15a3 3 0 1 0 0-6a3 3 0 0 0 0 6z', lock: 'M6 11h12v10H6zM8 11V8a4 4 0 0 1 8 0v3', open: 'M6 11h12v10H6zM8 11V8a4 4 0 0 1 7.5-2', check: 'M5 13l4 4L19 7', warn: 'M12 3l10 18H2zM12 10v5M12 18h.01', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7',
  sound: 'M4 9h4l5-4v14l-5-4H4zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11', mute: 'M4 9h4l5-4v14l-5-4H4zM17 9.5l5 5M22 9.5l-5 5', help: 'M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1 .9-1 1.7M12 17h.01',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13a6.5 6.5 0 0 0 0 13zM15.5 15.500L21 21', pause: 'M8 5v14M16 5v14', megaphone: 'M4 10v4h3l9 5V5L7 10zM19 9a4 4 0 0 1 0 6M8 14l1 6h3l-1-4', award: 'M12 14a5.5 5.5 0 1 0 0-11a5.5 5.5 0 0 0 0 11zM8.5 13L7 21l5-3 5 3-1.5-8',
  clock: 'M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18zM12 7v5l3 2', team: 'M9 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 0 0 0 7zM2 20c0-5 14-5 14 0M16 11a3 3 0 1 0-1-5.8M18 14c2.5 .5 4 2.5 4 5', share: 'M12 15V3M8 7l4-4 4 4M5 12v9h14v-9', cam: 'M4 7h4l2-3h4l2 3h4v13H4zM12 17a4 4 0 1 0 0-8a4 4 0 0 0 0 8z', down2: 'M12 3v12M8 11l4 4 4-4M5 17v4h14v-4', close: 'M6 6l12 12M18 6L6 18', star: 'M12 3l2.7 6 6.3 .6-4.8 4.2 1.5 6.2L12 16.8 6.3 20l1.5-6.2L3 9.6 9.3 9z', spark: 'M12 3l1.8 6.2L20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8z', pin: 'M12 21c6-7 7-9 7-12a7 7 0 1 0-14 0c0 3 1 5 7 12zM12 11.5a2.5 2.5 0 1 0 0-5a2.5 2.5 0 0 0 0 5z'
};
export function icon(name, size = 20) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'ico' })) s.setAttribute(k, v);
  const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', P[name] || P.flag); s.append(p); return s;
}
