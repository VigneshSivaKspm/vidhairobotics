// Generates original SVG artwork for the demo catalogue: npm run images
// Replace any file in public/images with real photography at any time.
import { mkdirSync, writeFileSync } from 'node:fs'
import { BRAND_SEEDS, CATEGORY_SEEDS, PRODUCT_SEEDS } from '../src/data/mock/catalog.ts'

const out = new URL('../public/images/', import.meta.url)
for (const d of ['products', 'banners', 'brand']) mkdirSync(new URL(`${d}/`, out), { recursive: true })
const save = (path, svg) => writeFileSync(new URL(path, out), svg.replace(/\n\s*/g, ''))
const slug = (s) => s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

/** Blend a hex colour towards white (t>0) or black (t<0). */
const tone = (hex, t) => {
  const n = parseInt(hex.slice(1), 16)
  const to = t > 0 ? 255 : 0
  return '#' + [16, 8, 0].map((s) => Math.round(((n >> s) & 255) + (to - ((n >> s) & 255)) * Math.abs(t)).toString(16).padStart(2, '0')).join('')
}

/* ---------- drawing primitives ---------- */
const R = (x, y, w, h, r, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`
const C = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`
const E = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`
const P = (d, stroke, width, fill = 'none', extra = '') => `<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="${fill}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`
const T = (x, y, text, size, fill, extra = '') => `<text x="${x}" y="${y}" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="${size}" fill="${fill}" ${extra}>${esc(text)}</text>`
const body = (x, y, w, h, r = 28) => R(x, y, w, h, r, 'url(#body)', 'stroke="#CBD5E1" stroke-width="2"') + R(x + 12, y + 10, w - 24, 10, 5, '#fff', 'opacity=".8"')
const darkBody = (x, y, w, h, r = 28) => R(x, y, w, h, r, 'url(#dark)') + R(x + 14, y + 10, w - 28, 8, 4, '#fff', 'opacity=".12"')
const screen = (x, y, w, h, big, small = '') =>
  R(x - 8, y - 8, w + 16, h + 16, 16, '#0F172A') + R(x, y, w, h, 10, 'url(#lcd)') +
  T(x + w / 2, y + h / 2 + (small ? -2 : 12), big, Math.min(40, h * 0.42), '#ECFDF5', 'text-anchor="middle" font-weight="700"') +
  (small ? T(x + w / 2, y + h - 14, small, Math.min(18, h * 0.18), '#A7F3D0', 'text-anchor="middle"') : '') +
  P(`M${x + 10} ${y + 6}L${x + w * 0.45} ${y + 6}`, '#fff', 4, 'none', 'opacity=".25"')
const led = (x, y, c) => C(x, y, 13, c, 'opacity=".25"') + C(x, y, 7, c)
const leafMark = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})">${P('M0 10C-14 10-20 0-20-12C-6-12 0-2 0 10Z', 'none', 0, c)}${P('M0 4C0-8 8-18 22-18C22-4 14 4 0 4Z', 'none', 0, c, 'opacity=".7"')}</g>`
const antenna = (x, y, h) => R(x - 9, y - 22, 18, 26, 4, '#334155') + R(x - 6, y - h, 12, h - 16, 6, 'url(#dark)')
const keys = (x, y, n, gap, c) => Array.from({ length: n }, (_, i) => C(x + i * gap, y, 17, '#E2E8F0') + C(x + i * gap, y - 2, 13, i === 0 ? c : '#fff')).join('')
const cable = (d, c = '#1E293B', w = 14) => P(d, c, w) + P(d, '#fff', 3, 'none', 'opacity=".18"')
const prong = (x, y, len, w = 26) => P(`M${x - w / 2} ${y}V${y + len - 40}L${x} ${y + len}L${x + w / 2} ${y + len - 40}V${y}Z`, '#94A3B8', 2, 'url(#metal)')
const panel = (x, y, w, h, skew = 36) => {
  let g = P(`M${x + skew} ${y}H${x + w}L${x + w - skew} ${y + h}H${x}Z`, '#CBD5E1', 10, 'url(#solar)')
  for (let i = 1; i < 5; i++) g += P(`M${x + skew + ((w - skew) * i) / 5} ${y}L${x + ((w - skew) * i) / 5} ${y + h}`, '#BFDBFE', 2, 'none', 'opacity=".7"')
  for (let j = 1; j < 3; j++) g += P(`M${x + skew - (skew * j) / 3} ${y + (h * j) / 3}H${x + w - (skew * j) / 3}`, '#BFDBFE', 2, 'none', 'opacity=".7"')
  return g
}
const drop = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-22C10-8 16 0 16 8A16 16 0 0 1-16 8C-16 0-10-8 0-22Z" fill="${c}"/>`
const gland = (x, y) => R(x - 18, y, 36, 22, 4, '#334155') + R(x - 12, y + 20, 24, 14, 3, '#475569')
const pipe = (x, y, w, h, c) => R(x, y, w, h, Math.min(w, h) / 4, c) + R(x + 6, y + 6, Math.max(w - 12, 6), 8, 4, '#fff', 'opacity=".25"')

/* ---------- devices (drawn around 400,400) ---------- */
const ART = {
  controller: (c) => body(180, 180, 440, 420) + R(180, 180, 440, 62, 28, c) + R(180, 215, 440, 27, 0, c) + leafMark(225, 212, 1, '#fff') + screen(235, 275, 330, 130, 'ZONE 3 ON', 'next cycle 06:00') + keys(260, 460, 5, 70, c) + led(245, 525, '#22C55E') + led(285, 525, '#F59E0B') + T(560, 532, '8 ZONES', 22, '#64748B', 'text-anchor="end" font-weight="700"') + gland(270, 598) + gland(400, 598) + gland(530, 598),
  drip: (c) => [0, 1, 2, 3, 4].map((i) => E(330, 470 - i * 14, 190 - i * 6, 105 - i * 3, 'none', `stroke="${i % 2 ? '#334155' : '#0F172A'}" stroke-width="17"`)).join('') + cable('M520 470C600 480 650 560 560 610C480 650 330 610 250 640', '#1E293B', 17) + [260, 350, 440, 540].map((x, i) => C(x, [638, 624, 628, 620][i], 15, c) + drop(x, [682, 668, 672, 664][i], 0.9, '#38BDF8')).join('') + body(440, 170, 190, 230, 36) + screen(470, 215, 130, 80, '06:30', 'DAILY') + keys(500, 345, 3, 36, c) + pipe(505, 395, 60, 70, c),
  valve: (c) => pipe(130, 430, 540, 110, 'url(#metal)') + pipe(150, 415, 70, 140, c) + pipe(580, 415, 70, 140, c) + C(400, 470, 100, 'url(#dark)') + C(400, 470, 55, 'url(#metal)') + body(300, 220, 200, 190, 34) + panel(320, 170, 170, 62, 18) + led(340, 270, '#22C55E') + T(400, 340, 'OPEN', 34, c, 'text-anchor="middle" font-weight="800"') + R(375, 405, 50, 30, 4, '#334155') + antenna(515, 290, 150),
  probe: (c) => darkBody(310, 150, 180, 190, 30) + R(310, 270, 180, 70, 0, c) + leafMark(400, 210, 1.5, '#A7F3D0') + T(400, 318, 'MOISTURE', 22, '#fff', 'text-anchor="middle" font-weight="700" letter-spacing="2"') + prong(352, 336, 340, 40) + prong(448, 336, 340, 40) + cable('M400 150C400 80 560 90 580 180C600 280 540 350 600 440C650 510 600 590 540 580'),
  node: (c) => antenna(465, 260, 190) + body(290, 230, 220, 210, 46) + R(290, 345, 220, 40, 0, c) + leafMark(400, 290, 1.7, c) + led(330, 410, '#22C55E') + R(365, 440, 70, 60, 8, 'url(#dark)') + prong(400, 495, 190, 60) + P('M290 250L210 190', '#64748B', 7) + P('M210 190L140 215L210 245Z', c, 2, c),
  dualprobe: (c) => darkBody(330, 110, 140, 110, 24) + T(400, 176, '2×', 40, '#fff', 'text-anchor="middle" font-weight="800"') + pipe(375, 215, 50, 400, 'url(#metal)') + [300, 500].map((y, i) => R(320, y, 160, 56, 18, c) + T(400, y + 37, i ? '45 cm' : '15 cm', 26, '#fff', 'text-anchor="middle" font-weight="700"')).join('') + P('M375 615L400 690L425 615Z', '#94A3B8', 2, 'url(#metal)') + cable('M400 110C400 60 520 60 560 130C610 220 540 300 620 370'),
  meter: (c) => body(260, 120, 280, 420, 60) + screen(300, 180, 200, 170, '42 %', 'EC 1.2 mS/cm') + keys(340, 415, 3, 60, c) + T(400, 490, 'SOIL READER', 20, '#64748B', 'text-anchor="middle" font-weight="700" letter-spacing="3"') + R(370, 540, 60, 40, 8, 'url(#dark)') + prong(378, 575, 130, 22) + prong(422, 575, 130, 22),
  phkit: (c) => darkBody(130, 420, 540, 230, 30) + R(150, 440, 500, 190, 18, '#1F2937') + [430, 540].map((x, i) => R(x, 500, 80, 120, 16, 'url(#metal)') + R(x + 18, 472, 44, 34, 6, '#334155') + R(x + 8, 535, 64, 46, 8, i ? '#22C55E' : '#EF4444') + T(x + 40, 566, i ? '7.0' : '4.0', 24, '#fff', 'text-anchor="middle" font-weight="800"')).join('') + `<g transform="rotate(-24 280 400)">${body(240, 120, 100, 380, 40)}${screen(258, 190, 64, 90, '6.8')}${R(240, 320, 100, 28, 0, c)}${keys(290, 390, 1, 0, c)}${R(262, 500, 56, 60, 8, 'url(#dark)')}${P('M275 560L290 620L305 560Z', '#94A3B8', 2, 'url(#metal)')}</g>`,
  multiprobe: (c) => darkBody(280, 160, 240, 230, 46) + R(280, 300, 240, 46, 0, c) + leafMark(400, 225, 1.6, '#FDE68A') + T(400, 332, '7-IN-1 SOIL', 24, '#fff', 'text-anchor="middle" font-weight="800"') + [316, 372, 428, 484].map((x) => prong(x, 385, 290, 24)).join('') + cable('M520 240C640 240 650 380 600 440C550 500 650 560 690 520'),
  weather: (c) => pipe(385, 250, 30, 440, 'url(#metal)') + pipe(200, 300, 400, 20, 'url(#metal)') + [[400, 150], [330, 205], [470, 205]].map(([x, y]) => P(`M400 195L${x} ${y}`, '#475569', 8) + C(x, y, 30, 'url(#dark)')).join('') + pipe(392, 190, 16, 70, '#475569') + P('M150 260H260L240 340H170Z', '#94A3B8', 3, 'url(#body)') + E(205, 260, 55, 14, '#334155') + [0, 1, 2, 3, 4].map((i) => E(580, 250 + i * 24, 58, 13, 'url(#body)', 'stroke="#94A3B8" stroke-width="2"')).join('') + panel(230, 370, 160, 110, 26) + body(420, 420, 150, 160, 20) + screen(445, 450, 100, 56, '31°C') + led(455, 545, '#22C55E') + R(445, 532, 105, 8, 4, c, 'opacity="0"') + P('M330 700H470', '#64748B', 14),
  puck: (c) => [0, 1, 2, 3, 4, 5].map((i) => E(400, 240 + i * 48, 150 - (i === 0 ? 30 : 0), 36, 'url(#body)', 'stroke="#94A3B8" stroke-width="3"')).join('') + E(400, 214, 90, 24, c) + R(360, 510, 80, 70, 10, 'url(#dark)') + P('M250 330H170V520H250', '#94A3B8', 18) + cable('M400 575C400 660 520 640 560 690'),
  rain: (c) => `<g transform="rotate(-14 400 340)">${R(230, 180, 340, 300, 24, c)}${R(250, 200, 300, 260, 12, 'url(#metal)')}${[0, 1, 2, 3, 4, 5, 6].map((i) => P(`M270 ${225 + i * 35}H530`, '#475569', 8)).join('')}</g>` + drop(250, 140, 1.6, '#38BDF8') + drop(400, 100, 2, '#60A5FA') + drop(560, 130, 1.4, '#38BDF8') + pipe(385, 480, 30, 110, 'url(#metal)') + body(290, 560, 220, 110, 20) + led(330, 615, '#22C55E') + T(440, 625, 'RELAY', 26, '#475569', 'text-anchor="middle" font-weight="800"'),
  gsm: (c) => antenna(560, 200, 170) + body(190, 170, 420, 470, 22) + R(215, 195, 370, 420, 14, 'none', 'stroke="#CBD5E1" stroke-width="3"') + leafMark(250, 240, 1, c) + T(560, 248, 'GSM STARTER', 26, '#334155', 'text-anchor="end" font-weight="800"') + screen(250, 280, 300, 100, 'PUMP ON', '3Ø 415V  •  8.4A') + C(300, 460, 46, '#E2E8F0') + C(300, 456, 36, '#22C55E') + T(300, 465, 'ON', 24, '#fff', 'text-anchor="middle" font-weight="800"') + C(500, 460, 46, '#E2E8F0') + C(500, 456, 36, '#EF4444') + T(500, 465, 'OFF', 22, '#fff', 'text-anchor="middle" font-weight="800"') + led(370, 560, '#22C55E') + led(400, 560, '#F59E0B') + led(430, 560, '#3B82F6') + gland(300, 638) + gland(500, 638),
  pump: (c) => pipe(120, 560, 190, 70, 'url(#metal)') + C(250, 510, 105, c) + C(250, 510, 45, 'url(#metal)') + R(300, 440, 170, 140, 30, 'url(#dark)') + [0, 1, 2, 3, 4].map((i) => R(325 + i * 28, 440, 10, 140, 4, '#64748B')).join('') + pipe(225, 320, 50, 100, 'url(#metal)') + R(200, 610, 300, 26, 8, '#475569') + body(430, 150, 240, 250, 28) + screen(465, 190, 170, 80, '07:45', 'CYCLIC ON') + keys(500, 330, 3, 50, c) + antenna(650, 175, 110) + cable('M550 400C550 470 500 500 465 505', '#334155', 10),
  protection: (c) => R(130, 500, 540, 46, 6, 'url(#metal)') + body(220, 180, 360, 420, 20) + R(220, 180, 360, 80, 20, '#334155') + T(400, 232, 'MOTOR GUARD', 30, '#fff', 'text-anchor="middle" font-weight="800"') + screen(260, 300, 280, 120, '12.6 A', '418 V  •  3 phase OK') + [280, 360, 440, 520].map((x) => C(x, 480, 24, 'url(#metal)') + P(`M${x - 11} 480H${x + 11}`, '#475569', 5)).join('') + led(280, 545, '#22C55E') + led(320, 545, '#EF4444') + R(420, 530, 120, 30, 6, c),
  level: (c) => R(250, 160, 300, 70, 20, 'url(#dark)') + body(280, 215, 240, 150, 30) + R(280, 300, 240, 26, 0, c) + led(320, 260, '#22C55E') + E(400, 372, 90, 28, 'url(#metal)') + E(400, 374, 48, 15, '#1E293B') + [0, 1, 2].map((i) => P(`M${340 - i * 45} ${440 + i * 55}Q400 ${480 + i * 68} ${460 + i * 45} ${440 + i * 55}`, c, 12, 'none', `opacity="${0.9 - i * 0.25}"`)).join('') + P('M190 660Q245 630 300 660T410 660T520 660T610 660', '#38BDF8', 14),
  tank: (c) => R(130, 230, 250, 420, 60, 'url(#dark)') + R(148, 410, 214, 222, 40, '#38BDF8', 'opacity=".85"') + P('M148 418Q200 398 255 418T362 418', '#BAE6FD', 10) + [290, 350].map((y) => P(`M130 ${y}H380`, '#475569', 8)).join('') + body(195, 180, 120, 62, 16) + led(225, 212, '#22C55E') + body(420, 280, 260, 290, 30) + screen(455, 320, 190, 130, '76 %', 'TANK LEVEL') + keys(495, 510, 3, 55, c),
  borewell: (c) => R(230, 330, 140, 380, 12, '#A8A29E', 'opacity=".45"') + R(245, 340, 110, 360, 8, '#E7E5E4') + R(245, 520, 110, 180, 8, '#38BDF8', 'opacity=".55"') + cable('M300 540V300C300 180 420 180 460 260', '#1E293B', 10) + R(272, 530, 56, 140, 24, 'url(#metal)') + R(272, 565, 56, 22, 0, c) + body(420, 250, 250, 260, 28) + screen(455, 290, 180, 110, '38.2 m', 'water depth') + keys(495, 460, 3, 50, c),
  relay: (c) => R(110, 530, 580, 40, 6, 'url(#metal)') + darkBody(150, 230, 500, 330, 24) + R(180, 260, 440, 70, 10, c) + T(400, 307, '8 CH RELAY', 30, '#fff', 'text-anchor="middle" font-weight="800" letter-spacing="3"') + Array.from({ length: 8 }, (_, i) => R(182 + i * 56, 355, 44, 90, 6, '#3B82F6') + led(204 + i * 56, 475, i % 3 ? '#22C55E' : '#F59E0B') + R(182 + i * 56, 505, 44, 40, 4, '#15803D') + C(204 + i * 56, 525, 9, '#D1D5DB')).join('') + antenna(600, 232, 140),
  fertigation: (c) => body(150, 110, 500, 320, 24) + screen(200, 155, 400, 150, 'DOSING A', 'EC 1.8  •  pH 6.2  •  12.4 L/h') + keys(300, 370, 4, 66, c) + [220, 400, 580].map((x, i) => pipe(x - 60, 450, 120, 120, 'url(#dark)') + C(x, 510, 40, 'url(#metal)') + C(x, 510, 14, ['#22C55E', '#F59E0B', '#3B82F6'][i]) + R(x - 45, 580, 90, 110, 16, ['#22C55E', '#F59E0B', '#3B82F6'][i], 'opacity=".75"') + T(x, 648, 'ABC'[i], 38, '#fff', 'text-anchor="middle" font-weight="800"')).join(''),
  trough: (c) => P('M120 500H680L630 660H170Z', '#64748B', 6, 'url(#metal)') + E(400, 505, 265, 40, '#38BDF8', 'opacity=".85"') + pipe(170, 250, 40, 250, 'url(#metal)') + pipe(170, 250, 150, 40, 'url(#metal)') + R(285, 280, 70, 70, 12, c) + drop(320, 405, 1.8, '#38BDF8') + body(440, 200, 190, 210, 28) + led(480, 250, '#22C55E') + T(535, 320, 'AUTO', 34, c, 'text-anchor="middle" font-weight="800"') + cable('M535 410V470', '#1E293B', 10) + R(515, 455, 40, 80, 8, '#334155'),
  gateway: (c) => pipe(385, 520, 30, 180, 'url(#metal)') + antenna(240, 290, 210) + antenna(560, 290, 210) + body(200, 270, 400, 270, 44) + R(200, 440, 400, 52, 0, c) + leafMark(400, 340, 2, c) + T(400, 405, 'FARM GATEWAY', 28, '#334155', 'text-anchor="middle" font-weight="800" letter-spacing="3"') + [250, 285, 320].map((x, i) => led(x, 466, ['#A7F3D0', '#FDE68A', '#BAE6FD'][i])).join('') + [0, 1].map((i) => P(`M${330 - i * 40} ${200 - i * 35}Q400 ${150 - i * 55} ${470 + i * 40} ${200 - i * 35}`, c, 11, 'none', `opacity="${0.8 - i * 0.3}"`)).join(''),
  hub: (c) => antenna(530, 300, 200) + darkBody(190, 270, 420, 250, 50) + R(230, 320, 340, 70, 14, c) + T(400, 368, 'SENSOR HUB', 30, '#fff', 'text-anchor="middle" font-weight="800" letter-spacing="4"') + led(245, 440, '#22C55E') + led(285, 440, '#3B82F6') + [0, 1, 2, 3, 4, 5].map((i) => C(235 + i * 66, 540, 24, 'url(#metal)') + C(235 + i * 66, 540, 10, '#1E293B')).join('') + [0, 2, 4].map((i) => cable(`M${235 + i * 66} 562C${235 + i * 66} 640 ${150 + i * 90} 620 ${170 + i * 100} 700`, '#475569', 10)).join(''),
  starter: (c) => R(120, 380, 560, 300, 26, c) + R(145, 405, 510, 250, 16, tone(c, 0.82)) + body(175, 440, 190, 130, 22) + antenna(330, 450, 120) + leafMark(250, 505, 1.4, c) + [400, 470, 540].map((x, i) => darkBody(x, 450, 55, 110, 14) + prong(x + 27, 555, 70, 16) + led(x + 27, 480, ['#22C55E', '#F59E0B', '#3B82F6'][i])).join('') + cable('M190 620C260 580 320 660 420 610S580 640 620 600', '#334155', 11) + P('M120 380L170 200H630L680 380Z', tone(c, -0.15), 4, tone(c, 0.12)) + T(400, 300, 'IoT STARTER KIT', 40, '#fff', 'text-anchor="middle" font-weight="800"'),
  rover: (c) => pipe(385, 170, 30, 210, 'url(#metal)') + darkBody(335, 120, 130, 80, 20) + C(400, 160, 26, '#38BDF8') + C(400, 160, 12, '#0F172A') + body(180, 340, 440, 190, 50) + R(180, 440, 440, 50, 0, c) + T(400, 418, 'SCOUT', 44, '#334155', 'text-anchor="middle" font-weight="900" letter-spacing="8"') + antenna(560, 345, 140) + [220, 400, 580].map((x) => C(x, 580, 84, '#1E293B') + C(x, 580, 84, 'none', 'stroke="#475569" stroke-width="16" stroke-dasharray="24 18"') + C(x, 580, 34, 'url(#metal)') + C(x, 580, 10, c)).join(''),
  sower: (c) => P('M250 160H550L490 340H310Z', tone(c, -0.1), 6, tone(c, 0.25)) + [[360, 210], [400, 235], [445, 205], [385, 275], [430, 265]].map(([x, y]) => E(x, y, 13, 18, '#A16207')).join('') + body(200, 340, 400, 180, 34) + R(200, 440, 400, 40, 0, c) + keys(350, 395, 3, 50, c) + [260, 540].map((x) => C(x, 580, 90, '#1E293B') + C(x, 580, 48, 'url(#metal)') + C(x, 580, 14, c)).join('') + pipe(385, 520, 30, 110, 'url(#metal)') + [0, 1, 2].map((i) => E(400 + i * 34, 665 + i * 4, 9, 12, '#A16207')).join(''),
  drone: (c) => [[180, 260], [620, 260], [220, 420], [580, 420]].map(([x, y]) => P(`M400 370L${x} ${y}`, '#334155', 26) + E(x, y - 28, 110, 14, '#64748B', 'opacity=".35"') + E(x, y - 28, 14, 10, '#1E293B') + pipe(x - 22, y - 24, 44, 48, 'url(#dark)') + C(x, y + 30, 7, c)).join('') + body(290, 300, 220, 140, 60) + E(400, 325, 60, 22, c) + led(400, 405, '#22C55E') + pipe(370, 440, 60, 40, '#334155') + C(400, 510, 44, 'url(#dark)') + C(400, 510, 22, '#38BDF8') + P('M320 440L280 580M480 440L520 580M250 580H330M470 580H550', '#334155', 14),
  greenhouse: (c) => body(160, 160, 480, 440, 34) + T(200, 220, 'GREENHOUSE', 28, '#334155', 'font-weight="800" letter-spacing="3"') + leafMark(590, 210, 1.2, c) + screen(205, 255, 390, 210, '28.4 °C', 'RH 68 %  •  Fan ON  •  Mist OFF') + keys(270, 530, 5, 65, c) + gland(280, 598) + gland(520, 598),
  climate: (c) => P('M400 60C340 60 340 150 400 150V200', '#64748B', 14) + body(290, 200, 220, 340, 80) + R(290, 420, 220, 36, 0, c) + [0, 1, 2, 3, 4].map((i) => P(`M330 ${280 + i * 26}H470`, '#94A3B8', 10)).join('') + leafMark(400, 245, 1.4, c) + E(400, 540, 80, 22, 'url(#dark)') + C(400, 498, 24, '#FDE68A') + led(335, 390, '#22C55E'),
  mist: (c) => pipe(120, 180, 560, 24, 'url(#dark)') + [200, 333, 466, 600].map((x) => pipe(x - 12, 200, 24, 56, c) + [[0, 50], [-30, 80], [26, 88], [-8, 115], [-46, 130], [42, 135], [10, 165]].map(([a, b]) => C(x + a, 240 + b, 7, '#7DD3FC', 'opacity=".75"')).join('')).join('') + body(220, 470, 230, 190, 30) + T(335, 575, '100 PSI', 40, c, 'text-anchor="middle" font-weight="900"') + pipe(450, 520, 70, 40, 'url(#metal)') + body(520, 480, 140, 160, 24) + screen(545, 515, 90, 56, '02:00') + cable('M220 560C130 560 100 400 130 200', '#1E293B', 16),
  solarctrl: (c) => panel(160, 120, 480, 220, 60) + pipe(385, 340, 30, 90, 'url(#metal)') + body(210, 420, 380, 240, 28) + R(210, 420, 380, 44, 28, c) + screen(250, 495, 190, 90, 'VALVE 2', 'battery 92 %') + keys(495, 520, 2, 48, c) + led(495, 575, '#22C55E') + antenna(570, 430, 120) + gland(300, 658) + gland(500, 658),
  solarkit: (c) => pipe(385, 200, 30, 500, 'url(#metal)') + panel(200, 90, 400, 200, 54) + body(270, 360, 260, 220, 24) + R(270, 360, 260, 40, 20, c) + screen(305, 435, 190, 80, 'ONLINE', '4 sensors') + led(320, 552, '#22C55E') + antenna(520, 372, 140) + [160, 640].map((x, i) => darkBody(x - 40, 560, 80, 80, 20) + prong(x, 635, 70, 20) + cable(`M${x} 560C${x} 500 ${i ? 560 : 240} 540 ${i ? 530 : 270} 520`, '#475569', 8)).join(''),
  trap: (c) => panel(250, 100, 300, 110, 34) + P('M280 230H520L500 260H300Z', '#334155', 4, '#475569') + R(310, 260, 180, 210, 40, '#A78BFA', 'opacity=".4"') + R(380, 270, 40, 190, 20, '#C4B5FD') + [310, 340].map((y, i) => P(`M310 ${y + i * 40}H490`, '#475569', 6)).join('') + P('M270 480H530L490 560H310Z', tone(c, -0.1), 4, c) + pipe(385, 560, 30, 130, 'url(#metal)') + P('M330 700L400 660L470 700', '#64748B', 14) + [[220, 340], [590, 300], [610, 430]].map(([x, y]) => E(x, y, 9, 6, '#334155') + E(x - 8, y - 7, 9, 5, '#CBD5E1') + E(x + 8, y - 7, 9, 5, '#CBD5E1')).join(''),
  enclosure: (c) => body(170, 160, 460, 440, 36) + R(200, 190, 400, 380, 22, 'none', 'stroke="#94A3B8" stroke-width="4"') + [[225, 215], [575, 215], [225, 545], [575, 545]].map(([x, y]) => C(x, y, 16, 'url(#metal)') + P(`M${x - 7} ${y}H${x + 7}M${x} ${y - 7}V${y + 7}`, '#475569', 4)).join('') + T(400, 390, 'IP66', 82, c, 'text-anchor="middle" font-weight="900"') + leafMark(400, 440, 1.6, '#16A34A') + gland(260, 598) + gland(355, 598) + gland(445, 598) + gland(540, 598),
  antenna: (c) => R(372, 90, 56, 420, 28, 'url(#body)', 'stroke="#94A3B8" stroke-width="3"') + R(365, 440, 70, 90, 10, c) + pipe(385, 525, 30, 60, 'url(#metal)') + P('M300 480H372M300 440V520', '#94A3B8', 20) + cable('M400 585C400 690 560 690 580 600S700 520 660 640', '#1E293B', 14) + C(660, 650, 20, '#D4AF37') + [0, 1, 2].map((i) => P(`M${330 - i * 40} ${110 - i * 8}Q${290 - i * 55} 170 ${330 - i * 40} ${230 + i * 8}`, c, 9, 'none', `opacity="${0.7 - i * 0.2}"`) + P(`M${470 + i * 40} ${110 - i * 8}Q${510 + i * 55} 170 ${470 + i * 40} ${230 + i * 8}`, c, 9, 'none', `opacity="${0.7 - i * 0.2}"`)).join(''),
  solenoid: (c) => pipe(110, 440, 580, 130, 'url(#dark)') + pipe(130, 420, 80, 170, c) + pipe(590, 420, 80, 170, c) + E(400, 440, 150, 55, '#1E293B') + pipe(310, 340, 180, 100, '#334155') + body(340, 180, 120, 170, 20) + R(340, 270, 120, 44, 0, c) + T(400, 301, '24V', 26, '#fff', 'text-anchor="middle" font-weight="800"') + C(530, 390, 40, c) + C(530, 390, 14, 'url(#metal)') + cable('M400 180C400 100 540 100 560 180', '#EF4444', 8) + cable('M380 180C370 90 250 110 240 200', '#1E293B', 8),
}

const defs = (c) => `<defs>
<linearGradient id="body" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#DCE4EC"/></linearGradient>
<linearGradient id="dark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#475569"/><stop offset="1" stop-color="#0F172A"/></linearGradient>
<linearGradient id="metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#94A3B8"/><stop offset=".45" stop-color="#F8FAFC"/><stop offset="1" stop-color="#94A3B8"/></linearGradient>
<linearGradient id="lcd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0F766E"/><stop offset="1" stop-color="#064E3B"/></linearGradient>
<linearGradient id="solar" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2563EB"/><stop offset="1" stop-color="#172554"/></linearGradient>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${tone(c, 0.93)}"/><stop offset="1" stop-color="${tone(c, 0.8)}"/></linearGradient>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BAE6FD"/><stop offset="1" stop-color="#F0FDF4"/></linearGradient>
<radialGradient id="sh"><stop offset="0" stop-color="#0F172A" stop-opacity=".28"/><stop offset="1" stop-color="#0F172A" stop-opacity="0"/></radialGradient>
</defs>`

const svg = (w, h, inner, c = '#16A34A', label = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}">${defs(c)}${inner}</svg>`

const fieldScene = (w, h, horizon) => {
  let g = R(0, 0, w, h, 0, 'url(#sky)') + C(w * 0.82, horizon * 0.42, h * 0.075, '#FDE68A') + C(w * 0.82, horizon * 0.42, h * 0.11, '#FDE68A', 'opacity=".35"')
  g += P(`M0 ${horizon}C${w * 0.2} ${horizon - h * 0.13} ${w * 0.35} ${horizon - h * 0.02} ${w * 0.55} ${horizon - h * 0.08}S${w * 0.85} ${horizon - h * 0.14} ${w} ${horizon - h * 0.05}V${horizon + 30}H0Z`, 'none', 0, '#86EFAC')
  g += R(0, horizon, w, h - horizon, 0, '#4D7C0F')
  const vx = w * 0.52
  for (let i = -9; i <= 9; i++) g += P(`M${vx + i * 8} ${horizon}L${vx + i * w * 0.135 - w * 0.04} ${h}L${vx + i * w * 0.135 + w * 0.04} ${h}Z`, 'none', 0, i % 2 ? '#84CC16' : '#65A30D')
  for (let i = 0; i < 9; i++) g += E((i * w) / 8, horizon - 4, w * 0.035, h * 0.028, '#15803D')
  return g
}

PRODUCT_SEEDS.forEach((p) => {
  const id = slug(p.name)
  const art = ART[p.art](p.color)
  const shadow = E(400, 700, 280, 34, 'url(#sh)')
  const studio = R(0, 0, 800, 800, 0, 'url(#bg)') + C(660, 140, 170, '#fff', 'opacity=".45"') + C(110, 690, 120, '#fff', 'opacity=".35"')
  save(`products/${id}-1.svg`, svg(800, 800, studio + shadow + art, p.color, p.name))
  save(`products/${id}-2.svg`, svg(800, 800, fieldScene(800, 800, 430) + E(400, 728, 260, 34, 'url(#sh)') + `<g transform="translate(108 195) scale(.73)">${art}</g>`, p.color, `${p.name} in a field setting (illustration)`))
  const chips = p.highlights.slice(0, 3).map((h, i) => R(40, 590 + i * 62, 36 + h.length * 12.6, 48, 24, '#fff', 'stroke="#E2E8F0" stroke-width="2"') + C(66, 614 + i * 62, 8, p.color) + T(86, 622 + i * 62, h, 23, '#0F172A', 'font-weight="600"')).join('')
  save(`products/${id}-3.svg`, svg(800, 800, R(0, 0, 800, 800, 0, '#F8FAFC') + C(520, 300, 340, tone(p.color, 0.9)) + `<g transform="translate(-10 -180) scale(1.22)">${art}</g>` + chips, p.color, `${p.name} detail view`))
  save(`products/${id}-cut.svg`, svg(800, 800, shadow + art, p.color, p.name))
})

/* ---------- scene banners (illustrations) ---------- */
const place = (name, x, y, s, color) => `<g transform="translate(${x} ${y}) scale(${s})">${E(400, 705, 250, 30, 'url(#sh)')}${ART[name](color)}</g>`
const farmer = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${E(0, 250, 90, 16, 'url(#sh)')}${P('M-30 120L-38 245M30 120L40 245', '#1E3A8A', 30)}${P('M-48-10C-50-50 50-50 48-10L40 130H-40Z', 'none', 0, '#F8FAFC')}${P('M40 0L80 50L48 78', '#F8FAFC', 26)}${C(48, 82, 14, '#B45309')}${R(36, 56, 30, 50, 6, '#0F172A')}${R(40, 62, 22, 36, 3, '#4ADE80')}${P('M-42 0L-62 80', '#F8FAFC', 26)}${C(-63, 92, 14, '#B45309')}${C(0, -72, 36, '#B45309')}${P('M-40-88C-30-130 30-130 40-88C20-100-20-100-40-88Z', 'none', 0, '#F59E0B')}${P('M-36-60C-10-30 20-30 36-60', '#78350F', 8)}</g>`
const dash = (x, y) => R(x, y, 300, 190, 22, '#fff', 'opacity=".96"') + T(x + 22, y + 36, 'Field A · demo view', 18, '#64748B') + P(`M${x + 22} ${y + 135}l40-22 40 12 40-44 40 18 40-36 56 10`, '#16A34A', 5) + T(x + 22, y + 72, 'Moisture 42%', 26, '#0F172A', 'font-weight="800"') + [0, 1, 2].map((i) => R(x + 22 + i * 90, y + 154, 76, 18, 9, ['#DCFCE7', '#DBEAFE', '#FEF3C7'][i])).join('')
const scenes = {
  hero: place('weather', 700, 130, 0.72, '#0EA5E9') + place('solarctrl', 1010, 330, 0.55, '#F59E0B') + place('probe', 610, 430, 0.42, '#65A30D') + farmer(1320, 570, 1.15) + dash(1150, 190),
  irrigation: place('controller', 780, 260, 0.66, '#2563EB') + place('drip', 1150, 360, 0.62, '#0EA5E9') + [0, 1, 2, 3, 4, 5, 6].map((i) => drop(820 + i * 90, 800 + (i % 2) * 30, 1.4, '#7DD3FC')).join(''),
  soil: place('multiprobe', 760, 230, 0.72, '#A16207') + place('meter', 1130, 280, 0.66, '#A16207') + dash(1180, 120),
  motor: place('gsm', 780, 220, 0.72, '#16A34A') + place('pump', 1100, 330, 0.66, '#15803D') + farmer(1540, 600, 0.9),
  greenhouse: P('M640 620V300Q960 40 1280 300V620Z', '#CBD5E1', 10, '#ECFEFF', 'fill-opacity=".7"') + P('M800 180V620M960 160V620M1120 180V620M640 420H1280', '#CBD5E1', 5) + place('greenhouse', 700, 300, 0.52, '#059669') + place('mist', 1020, 180, 0.55, '#14B8A6') + farmer(1400, 610, 1),
  water: place('tank', 760, 200, 0.78, '#0E7490') + place('level', 1150, 300, 0.6, '#0891B2'),
}
for (const [name, content] of Object.entries(scenes)) save(`banners/${name}.svg`, svg(1600, 900, fieldScene(1600, 900, 520) + content, '#16A34A', `${name} smart farming illustration`))

/* ---------- logos and fallback ---------- */
BRAND_SEEDS.forEach((b) => save(`brand/${slug(b.name)}.svg`, svg(240, 80, R(0, 0, 240, 80, 16, tone(b.color, 0.9)) + leafMark(42, 44, 1.1, b.color) + T(72, 50, b.name, 27, tone(b.color, -0.35), 'font-weight="800"'), b.color, b.name)))
save('placeholder.svg', svg(800, 800, R(0, 0, 800, 800, 0, '#F1F5F9') + leafMark(400, 390, 5, '#94A3B8') + T(400, 540, 'Image unavailable', 34, '#64748B', 'text-anchor="middle"'), '#16A34A', 'Image unavailable'))

console.log(`Generated ${PRODUCT_SEEDS.length * 4} product images, ${Object.keys(scenes).length} scenes for ${CATEGORY_SEEDS.length} categories.`)
