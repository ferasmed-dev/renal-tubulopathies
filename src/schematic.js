// Schematic in two levels. Top: the nephron (glomerulus → proximal tubule → loop of Henle → distal tubule →
// collecting duct) with the segment of the selected tubulopathy lit. Bottom: one epithelial cell of that segment,
// lumen on the left and blood on the right, with each transporter drawn on the membrane where it sits. Working
// transporters move ions across the cell; a broken one (loss of function) is crossed out and its ions stay in the
// lumen and run on to the urine; a gain-of-function one (Liddle, Gordon) is flagged ↑ and pumps harder. Urine
// output and stones sit on the right. Built once per entity and language, then only updated.
import { stage, set, txt, show, hot, clamp, esc } from './kit.js';

// where each transporter sits: A apical (lumen side), B basolateral (blood side), P paracellular, L inside the cell
const SITES = {
  tcp: [['sglt2', 'A'], ['nhe3', 'A'], ['napi', 'A'], ['rbat', 'A'], ['urat1', 'A'], ['ca', 'P'], ['nbce1', 'B'], ['ctns', 'L']],
  asa: [['nkcc2', 'A'], ['romk', 'A'], ['clckb', 'B']],
  tcd: [['ncc', 'A'], ['trpm6', 'A']],
  colector: [['enac', 'A'], ['hatpasa', 'A'], ['mr', 'L'], ['v2', 'B']],
};
const MAP = { // nephron strip: path per segment
  tcp: 'M64 64 C 80 40 96 88 112 64 C 128 40 144 88 160 64 C 176 40 192 88 206 64',
  asa: 'M214 64 V 118 C 214 138 244 138 244 118 V 64',
  tcd: 'M252 64 C 268 44 284 84 300 64 C 316 44 332 84 352 64',
  colector: 'M360 64 H 440 V 136',
};
const AX = 168, BX = 470; // apical and basolateral membranes

function build(e, tr) {
  const L = (k) => esc(tr(`schem.${k}`));
  const hit = new Set(e.tr || []);
  const gain = e.mode === 'gain';
  const whole = e.key === 'fanconi' || e.key === 'cistinosis';
  const seg = e.loc;
  // a tubule: wall, lumen and light, the segment of the disorder in blue
  const strip = Object.entries(MAP).map(([k, d]) => {
    const on = k === seg || (whole && k === 'tcp');
    return `<path d="${d}" fill="none" stroke="${on ? '#3F72B5' : '#E0A48C'}" stroke-width="${on ? 12 : 10}" stroke-linecap="round" filter="url(#rel)"/><path d="${d}" fill="none" stroke="${on ? '#DCEBFA' : '#FBEBD8'}" stroke-width="3" stroke-linecap="round"/>`;
  }).join('');
  const lab = [['tcp', 136], ['asa', 229], ['tcd', 302], ['colector', 400]].map(([k, x]) =>
    `<text x="${x}" y="${k === 'asa' ? 156 : 34}" text-anchor="middle" class="small${k === seg || (whole && k === 'tcp') ? ' is-hot' : ''}">${L(k)}</text>`).join('');
  // the cell of the selected segment
  const list = SITES[seg] || [];
  const ap = list.filter(([, s]) => s === 'A'), bl = list.filter(([, s]) => s === 'B'), pc = list.filter(([, s]) => s === 'P'), li = list.filter(([, s]) => s === 'L');
  const yOf = (i, n) => 214 + (n === 1 ? 70 : (i * 150) / Math.max(1, n - 1));
  let body = '';
  ap.forEach(([id], i) => {
    const y = yOf(i, ap.length), on = hit.has(id);
    body += `<g data-r="t_${id}">
      <rect x="${AX - 11}" y="${y - 11}" width="22" height="22" rx="7" fill="${on ? 'url(#gPrR)' : 'url(#gPrB)'}" stroke="${on ? '#6A201C' : '#1F4472'}" stroke-width="2"/>
      ${on && !gain ? `<path d="M${AX - 8} ${y - 8} l16 16 M${AX + 8} ${y - 8} l-16 16" stroke="#fff" stroke-width="3"/>` : ''}
      <text x="${AX - 18}" y="${y + 4}" text-anchor="end" class="small${on ? ' is-hot' : ''}">${esc(tr(`schem.tr.${id}`))}${on && gain ? ' ↑' : ''}</text>
      ${on && !gain
        ? `<path data-r="f_${id}" class="flow" d="M${AX - 16} ${y + 12} V ${y + 34}" stroke="var(--hot)" stroke-width="3" fill="none" marker-end="url(#leak)"/>`
        : `<path data-r="f_${id}" class="flow" d="M${AX + 12} ${y} H ${BX + 36}" stroke="var(--s1)" stroke-width="${on && gain ? 5 : 2}" fill="none" opacity=".75" marker-end="url(#pass)"/>`}
    </g>`;
  });
  bl.forEach(([id], i) => {
    const y = yOf(i, bl.length), on = hit.has(id);
    body += `<g data-r="t_${id}">
      <rect x="${BX - 11}" y="${y - 11}" width="22" height="22" rx="7" fill="${on ? 'url(#gPrR)' : 'url(#gPrB)'}" stroke="${on ? '#6A201C' : '#1F4472'}" stroke-width="2"/>
      ${on && !gain ? `<path d="M${BX - 8} ${y - 8} l16 16 M${BX + 8} ${y - 8} l-16 16" stroke="#fff" stroke-width="3"/>` : ''}
      <text x="${BX + 18}" y="${y + 4}" class="small${on ? ' is-hot' : ''}">${esc(tr(`schem.tr.${id}`))}${on && gain ? ' ↑' : ''}</text>
    </g>`;
  });
  pc.forEach(([id]) => {
    const on = hit.has(id);
    body += `<g data-r="t_${id}"><path d="M${AX - 30} 404 H ${BX + 30}" stroke="${on ? 'var(--hot)' : 'var(--s1)'}" stroke-width="${on ? 4 : 2}" stroke-dasharray="4 4" class="flow"/>
      <text x="${(AX + BX) / 2}" y="398" text-anchor="middle" class="small${on ? ' is-hot' : ''}"${on ? '' : ' style="fill:#3E1E18"'}>${esc(tr(`schem.tr.${id}`))} · ${L('paracelular')}${on && gain ? ' ↑' : ''}</text></g>`;
  });
  li.forEach(([id], i) => {
    const on = hit.has(id);
    const cx = id === 'mr' ? 330 : 380, cy = id === 'mr' ? 300 : 250;
    body += `<g data-r="t_${id}"><circle cx="${cx}" cy="${cy}" r="${id === 'mr' ? 26 : 16}" fill="${id === 'mr' ? 'url(#gNuc)' : 'url(#gPrB)'}" stroke="${on ? 'var(--hot)' : 'var(--tissue-line)'}" stroke-width="${on ? 2.5 : 1.5}"/>
      ${on && !gain ? `<path d="M${cx - 9} ${cy - 9} l18 18 M${cx + 9} ${cy - 9} l-18 18" stroke="var(--hot)" stroke-width="2.5"/>` : ''}
      <text x="${cx}" y="${cy + (id === 'mr' ? 42 : 32)}" text-anchor="middle" class="small${on ? ' is-hot' : ''}"${on ? '' : ' style="fill:#3E1E18"'}>${esc(tr(`schem.tr.${id}`))}</text></g>`;
  });
  return `<svg viewBox="0 0 720 420" role="img" aria-label="${L('aria')}">
  <defs><marker id="leak" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="var(--hot)"/></marker><marker id="pass" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="var(--s1)"/></marker></defs>
  <!-- nephron strip -->
  <circle cx="44" cy="64" r="19" fill="#FBEBD8" stroke="#D98F7E" stroke-width="4" filter="url(#rel)"/>
  <path d="M33 58 q5 -9 11 0 q6 9 11 0 M33 70 q5 -9 11 0 q6 9 11 0" fill="none" stroke="#C4483F" stroke-width="4.5" stroke-linecap="round" filter="url(#rel)"/><path d="M34 64q5 -8 10 0q5 8 10 0M44 50V46M44 78V82" fill="none" stroke="#D9483B" stroke-width="4" stroke-linecap="round" filter="url(#rel)"/>
  <text x="44" y="100" text-anchor="middle" class="small">${L('glomerulo')}</text>
  ${strip}${lab}
  <!-- cell zoom -->
  <path d="M440 136 L ${AX + 30} 186 M440 136 L ${BX - 30} 186" stroke="var(--axis)" stroke-dasharray="3 4"/>
  <rect x="20" y="186" width="${AX - 20}" height="226" fill="#F2D266" opacity=".22"/>
  <text x="30" y="204" class="small">${L('luz')}</text>
  <text x="30" y="404" class="small is-hot">↓ ${L('orina')}</text>
  <rect x="${BX}" y="186" width="${600 - BX}" height="226" fill="#D9483B" opacity=".13"/>${[[492,232],[566,262],[584,330],[500,352],[556,392],[584,222]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="9" fill="url(#gRbc)" stroke="#8C2F2B" stroke-width=".8" opacity=".55"/>`).join('')}
  <text x="${BX + 10}" y="204" class="small">${L('sangre')}</text>
  <rect x="${AX}" y="186" width="${BX - AX}" height="226" rx="16" fill="url(#gCel)" stroke="#A8604E" stroke-width="4" filter="url(#relB)"/>
  ${seg === 'tcp' ? `<path d="${Array.from({ length: 27 }, (_, i) => `M${AX} ${200 + i * 7.6}h-9`).join('')}" stroke="#C4836E" stroke-width="4" stroke-linecap="round"/>` : ''}
  ${[[430,232,20],[436,276,-14],[428,330,24],[434,376,-8],[250,384,12],[238,236,-20]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})" opacity=".85"><ellipse rx="19" ry="8.5" fill="#EBA27A" stroke="#A85A34" stroke-width="1.6"/><path d="M-13 -4q3 8 6 0t6 0t6 0t6 0" fill="none" stroke="#A85A34" stroke-width="1.6"/></g>`).join('')}
  <ellipse cx="${(AX + BX) / 2 - 20}" cy="300" rx="38" ry="26" fill="url(#gNuc)" stroke="#3E2466" stroke-width="1.4" opacity=".9"/><circle cx="${(AX + BX) / 2 - 30}" cy="294" r="7" fill="#3E2466" opacity=".6"/>
  <text x="${(AX + BX) / 2}" y="206" text-anchor="middle" class="ttl" style="fill:#3E1E18">${L(seg)}</text>
  ${body}
  <!-- urine -->
  <text x="620" y="204" class="ttl">${L('orina')}</text>
  <text data-r="diur" x="620" y="226" class="val"></text>
  ${Array.from({ length: 10 }, (_, i) => `<path data-r="d${i}" d="M${630 + (i % 4) * 18} ${246 + Math.floor(i / 4) * 22} q-6 9 0 13 q6 -4 0 -13z" fill="#E3B23A" stroke="#A9791B" stroke-width=".8" opacity="0"/>`).join('')}
  <text data-r="stT" x="620" y="332" class="small is-hot" opacity="0">${L('calculos')}</text>
  ${Array.from({ length: 8 }, (_, i) => `<polygon data-r="st${i}" points="${626 + (i % 4) * 22},${358 + Math.floor(i / 4) * 22} ${632 + (i % 4) * 22},${344 + Math.floor(i / 4) * 22} ${642 + (i % 4) * 22},${346 + Math.floor(i / 4) * 22} ${644 + (i % 4) * 22},${358 + Math.floor(i / 4) * 22}" fill="#C9A66B" stroke="#6E5326" stroke-width="1.4" stroke-linejoin="round" opacity="0"/>`).join('')}
</svg>`;
}

export function drawSchematic(box, e, pt, tr) {
  const R = stage(box, `${e.key}|${tr('schem.aria')}`, () => build(e, tr));
  const g = pt.g;
  // the broken transporter's leak grows with the disorder's severity
  const sev = clamp(pt.lesion ?? 1, 0.15, 1);
  for (const id of e.tr || []) set(R[`f_${id}`], { opacity: e.mode === 'gain' ? 0.75 + 0.25 * sev : 0.3 + 0.7 * sev });
  txt(R.diur, `${(+g.diuresis).toFixed(1)} L/24 h`);
  const drops = Math.max(1, Math.min(10, Math.round(g.diuresis)));
  for (let i = 0; i < 10; i++) show(R[`d${i}`], i < drops, 0.85);
  const stones = Math.min(8, Math.floor((g.litiasis || 0) + 1e-9));
  show(R.stT, stones > 0);
  for (let i = 0; i < 8; i++) show(R[`st${i}`], i < stones, 0.85);
}
