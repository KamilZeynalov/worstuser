// Small portraits, drawn as SVG so reports need no image files.
const INK = '#1a1b30';
const eyes = (m, y = 64) => m === 'skipped'
  ? `<path d="M41 ${y}q5 4 10 0M69 ${y}q5 4 10 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`
  : `<circle cx="46" cy="${y}" r="4" fill="${INK}"/><circle cx="74" cy="${y}" r="4" fill="${INK}"/>`;
const brows = (m, y = 53) => m === 'left' ? `<path d="M38 ${y - 3}l13 5M82 ${y - 3}l-13 5" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`
  : m === 'annoyed' ? `<path d="M39 ${y}h12M69 ${y - 4}l12 -2" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` : '';
const mouth = (m, y = 82) => `<path d="${m === 'left' ? `M49 ${y + 4}q11 -10 22 0` : m === 'annoyed' ? `M50 ${y + 1}l20 -3` : m === 'skipped' ? `M55 ${y}h10` : `M48 ${y - 3}q12 12 24 0`}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
const head = (skin) => `<rect x="50" y="86" width="20" height="24" fill="${skin}"/><rect x="31" y="34" width="58" height="66" rx="28" fill="${skin}"/>`;
const body = (c) => `<path d="M14 124c2-20 18-27 46-27s44 7 46 27z" fill="${c}"/>`;

const people = {
  klaus: { bg: '#ffc93c', draw: (m) => body('#2c6e49') + head('#f3c5a5') + eyes(m) + brows(m) +
    `<path d="M22 42h76l-8-8c-3-16-12-22-30-22s-27 6-30 22z" fill="#2c6e49"/><path d="M29 34h62v7H29z" fill="${INK}"/><path d="M86 34q12-10 8-28q-14 8-14 26z" fill="#e5392b"/>` + mouth(m, 88) +
    `<path d="M60 74c-6-5-16-3-22 5c-3 4-8 4-11 1c3 10 22 12 33 1c11 11 30 9 33-1c-3 3-8 3-11-1c-6-8-16-10-22-5z" fill="#8a4b2a"/>` },
  fatima: { bg: '#8fd6c4', draw: (m) => `<path d="M12 124c0-24 8-30 12-40c4-40 16-66 36-66s32 26 36 66c4 10 12 16 12 40z" fill="#7a2e6b"/><ellipse cx="60" cy="64" rx="26" ry="32" fill="#e0a479"/><path d="M33 56c2-20 12-30 27-30s25 10 27 30c-8-14-16-18-27-18s-19 4-27 18z" fill="#92408a"/>` + eyes(m) + brows(m) + mouth(m) },
  aliaga: { bg: '#7cb8ff', draw: (m) => body('#24344d') + head('#dba27a') + `<path d="M31 56v-8h58v8l-4 2v-8H35v8z" fill="#22242e"/>` + eyes(m) + brows(m) +
    `<path d="M12 40c4-20 22-28 48-28s44 8 48 28c-20 7-76 7-96 0z" fill="#3b3f4d"/><path d="M28 42c18 6 46 6 64 0l6 6c-20 8-56 8-76 0z" fill="#22242e"/><path d="M44 78q8-7 16-2q8-5 16 2q-8 4-16 1q-8 3-16-1z" fill="#22242e"/>` + mouth(m, 88) },
  rose: { bg: '#ffb3c1', draw: (m) => `<circle cx="60" cy="16" r="13" fill="#e9e6f2"/>` + body('#5a4fcf') + `<rect x="24" y="24" width="72" height="58" rx="32" fill="#e9e6f2"/>` + head('#f6cdb2') +
    `<path d="M31 56c2-20 14-24 29-24s27 4 29 24c-10-10-18-13-29-13s-19 3-29 13z" fill="#e9e6f2"/>` + eyes(m) + brows(m, 48) + `<g fill="none" stroke="#e5392b" stroke-width="3.5"><circle cx="45" cy="64" r="12"/><circle cx="75" cy="64" r="12"/><path d="M57 62q3-3 6 0"/></g>` + mouth(m, 87) },
  pete: { bg: '#b7e36b', draw: (m) => body('#f26a2e') + head('#c98a5e') + eyes(m) + brows(m) + `<path d="M29 48c0-24 12-34 31-34s31 10 31 34z" fill="#2b3bff"/><rect x="26" y="40" width="68" height="13" rx="6" fill="#1b27b8"/><circle cx="60" cy="12" r="7" fill="#fff"/>` + mouth(m) +
    `<rect x="88" y="84" width="18" height="30" rx="4" fill="${INK}"/><rect x="91" y="88" width="12" height="20" rx="1" fill="#fff"/>` },
  nora: { bg: '#d6c8ff', draw: (m) => `<path d="M24 92c-4-50 8-72 36-72s40 22 36 72z" fill="#d9572b"/>` + body('#fff') + head('#fbd9c0') + `<path d="M31 58c0-18 10-28 26-28c18 0 32 10 32 28c-14-2-22-8-26-16c-6 8-18 14-32 16z" fill="#d9572b"/>` + eyes(m) + brows(m) + mouth(m) +
    `<rect x="68" y="103" width="30" height="16" rx="3" fill="#e5392b"/><rect x="71" y="109" width="24" height="7" fill="#fff"/>` },
  dan: { bg: '#ffd9a0', draw: (m) => body('#3a7d7c') + head('#f0bf98') + `<path d="M29 60c-3-30 10-42 31-42s34 12 31 42c-6-6-10-14-12-22c-8-2-14-4-19-8c-5 4-11 6-19 8c-2 8-6 16-12 22z" fill="#6b4a2f"/>` + eyes(m) + brows(m) + mouth(m) +
    `<path d="M26 62C24 6 96 6 94 62" fill="none" stroke="${INK}" stroke-width="5"/><rect x="20" y="56" width="13" height="24" rx="6" fill="${INK}"/><rect x="87" y="56" width="13" height="24" rx="6" fill="${INK}"/>` },
  max: { bg: '#79dca4', draw: (m) => body(INK) + `<path d="M60 98l-12 6v-12zM60 98l12 6v-12z" fill="#e5392b"/>` + head('#f4c9ab') + `<path d="M31 56h6v14h-6zM83 56h6v14h-6z" fill="#b9b6c6"/>` + eyes(m) + brows(m) + `<path d="M36 6h48v34H36z" fill="${INK}"/><path d="M36 29h48v8H36z" fill="#e5392b"/><rect x="22" y="37" width="76" height="8" rx="4" fill="${INK}"/><circle cx="74" cy="64" r="12" fill="none" stroke="#c98a00" stroke-width="3.5"/><path d="M86 66q6 20-2 34" fill="none" stroke="#c98a00" stroke-width="2.5"/>` + mouth(m, 86) },
  sam: { bg: '#c3cbe0', draw: (m) => `<path d="M16 124c0-26 6-32 8-50c2-34 14-56 36-56s34 22 36 56c2 18 8 24 8 50z" fill="#4a5bd4"/><rect x="34" y="34" width="52" height="66" rx="26" fill="#2f3c9c"/><rect x="37" y="42" width="46" height="56" rx="22" fill="#8a5a3c"/>` + eyes(m, 66) + brows(m, 56) + mouth(m, 84) + `<path d="M52 102v18M68 102v18" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` },
  kim: { bg: '#ff9d7a', draw: (m) => `<rect x="22" y="22" width="76" height="68" rx="26" fill="#1d1e30"/>` + body('#f7f4ff') + head('#f2c9a1') + `<path d="M31 58V44c4-12 14-16 29-16s25 4 29 16v14c-4-3-6-6-7-10H38c-1 4-3 7-7 10z" fill="#1d1e30"/>` + eyes(m) + brows(m) + mouth(m) +
    `<rect x="70" y="96" width="42" height="24" rx="6" fill="#2b3bff"/><rect x="73" y="97" width="36" height="18" rx="4" fill="#5563ff"/><path d="M80 106h18m-6-5l6 5l-6 5M102 101v10" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` },
  iris: { bg: '#d9d9de', draw: (m) => `<path d="M26 88c-8-46 8-70 34-70s42 24 34 70c-8-4-10-10-10-20H36c0 10-2 16-10 20z" fill="#3a3a44"/>` + body('#77777f') + head('#d2d2d6') + `<path d="M31 56c4-14 16-20 40-22c10 4 16 12 18 22c-10-2-16-6-20-12c-8 8-22 12-38 12z" fill="#3a3a44"/>` + eyes(m) + brows(m) + mouth(m) + `<path d="M34 112h52" stroke="#fff" stroke-width="5" stroke-dasharray="9 5"/>` },
  sofia: { bg: '#a8e0e8', draw: (m) => `<circle cx="30" cy="38" r="16" fill="#4b2c20"/><circle cx="90" cy="38" r="16" fill="#4b2c20"/>` + body('#e0578a') + head('#c68863') + `<path d="M31 58c0-20 12-28 29-28s29 8 29 28c-6-8-16-14-29-14s-23 6-29 14z" fill="#4b2c20"/>` + eyes(m) + brows(m) + mouth(m) + `<circle cx="98" cy="100" r="13" fill="#fff"/><path d="M98 92v8l6 4" stroke="${INK}" stroke-width="3.4" fill="none" stroke-linecap="round"/>` },
  noah: { bg: '#3b3f8f', draw: (m) => `<path d="M98 12a13 13 0 1 0 10 20a15 15 0 0 1-10-20z" fill="#ffe08a"/>` + body('#20224f') + head('#e8b78f') + `<path d="M30 58c-4-26 10-38 32-38c20 0 32 12 28 38l-5-8c-2-6-4-8-8-10l-8 6l-6-7l-8 7l-7-6c-6 3-10 8-13 10z" fill="#c9772c"/>` + eyes(m) + brows(m) + `<path d="M39 72q7 4 14 0M67 72q7 4 14 0" stroke="#a77755" stroke-width="3" fill="none" stroke-linecap="round"/>` + mouth(m, 86) },
  tomas: { bg: '#ffa8d2', draw: (m) => body('#f4f0ff') + `<path d="M22 116l16-18M98 116L82 98" stroke="#2b3bff" stroke-width="6"/>` + head('#d99f73') + eyes(m) + brows(m) + `<path d="M18 44c6-6 20-8 42-8s36 2 42 8c-10 8-74 8-84 0z" fill="#e8c77c"/><path d="M32 40c0-20 8-28 28-28s28 8 28 28c-14-4-42-4-56 0z" fill="#f3d894"/><path d="M32 40c14-4 42-4 56 0v-7c-14-4-42-4-56 0z" fill="#e5392b"/>` + mouth(m) + `<rect x="44" y="103" width="32" height="18" rx="4" fill="${INK}"/><circle cx="60" cy="112" r="6" fill="#8fd6ff"/>` },
};
const guest = { bg: '#dfe3ee', draw: (m) => body('#59607a') + head('#d9b08f') + eyes(m) + brows(m) + mouth(m) };

export const backdrop = (id) => (people[id] || guest).bg;
export const avatar = (id, mood = 'happy', size = 120) => {
  const p = people[id] || guest;
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true"><rect width="120" height="120" fill="${p.bg}"/>${p.draw(mood)}</svg>`;
};
