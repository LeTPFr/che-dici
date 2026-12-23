import type { Scene } from '../../supabase/functions/_shared/scenes';

const lara = (x: number, y: number, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-34-6C-40-44-14-52 4-48 34-50 42-20 37 10 46 34 38 54 26 60L-28 60C-42 48-42 26-34-6Z" fill="#4a1f1a"/><path d="M-46 92C-46 58-28 46 0 46S46 58 46 92Z" fill="#fff"/><path d="M14 47c22 4 32 16 32 45H22Z" fill="#e3d3de"/><path d="M-22 92V64h44v28Z" fill="#12a5a5"/><path d="M-19 48-22 65M19 48 22 65" stroke="#12a5a5" stroke-width="6"/><path d="M-9 28h18v20q-9 9-18 0Z" fill="#d1946a"/><ellipse cy="5" rx="24" ry="30" fill="#efb88d"/><path d="M-25 2C-30-28-8-36 4-33 24-34 30-14 25 4 20-12 8-18-4-20-14-16-22-10-25 2Z" fill="#4a1f1a"/><path d="M-16-3q5-4 11 0M6-3q6-4 11 0" stroke="#4a1f1a" stroke-width="2.6" fill="none" stroke-linecap="round"/><ellipse cx="-10" cy="4" rx="2.8" ry="3.3" fill="#22100d"/><ellipse cx="11" cy="4" rx="2.8" ry="3.3" fill="#22100d"/><circle cx="-16" cy="13" r="4" fill="#ff6a2b" opacity=".35"/><circle cx="17" cy="13" r="4" fill="#ff6a2b" opacity=".35"/><path d="M0 6q4 7-1 8" stroke="#c07e57" stroke-width="2.2" fill="none"/><path d="M-10 19q10 12 20 0Z" fill="#b3182b"/><circle cx="-25" cy="16" r="3" fill="#ffdc3d"/><circle cx="25" cy="16" r="3" fill="#ffdc3d"/></g>`;
const gino = (x: number, y: number, s = 1, p = 5) => {
  const k = ['#e2402f', '#e2553c', '#e26a4a', '#e07b56', '#de8a62', '#de9468'][p], a = 5 - p;
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-62 92C-62 54-36 42 0 42S62 54 62 92Z" fill="#7a2f8f"/><path d="M22 45C48 50 62 62 62 92H34Z" fill="#5d2170"/><g fill="#ffdc3d"><circle cx="-42" cy="72" r="6"/><circle cx="-26" cy="86" r="5"/><circle cx="44" cy="70" r="6"/><circle cx="30" cy="86" r="5"/></g><path d="M-16 43 0 70 16 43Z" fill="${k}"/><path d="M-15 46Q0 68 15 46" stroke="#ffdc3d" stroke-width="3" fill="none"/><ellipse cx="-35" cy="8" rx="6" ry="9" fill="${k}"/><ellipse cx="35" cy="8" rx="6" ry="9" fill="${k}"/><path d="M-34 6C-36-26-20-34 0-34S36-26 34 6C36 30 20 42 0 42S-36 30-34 6Z" fill="${k}"/><path d="M-35-2q-3-14 6-20l2 18ZM35-2q3-14-6-20l-2 18Z" fill="#4a4048"/><path d="M-27-20h23l-3 10q-9 6-17 0ZM4-20h23l-3 10q-8 6-17 0Z" fill="#241019"/><path d="M-5-18H5" stroke="#241019" stroke-width="3"/><path d="M-24 ${1 - a}L0 ${3 + a}L24 ${1 - a}" stroke="#241019" stroke-width="7" fill="none" stroke-linejoin="round"/><circle cx="-12" cy="10" r="3" fill="#241019"/><circle cx="12" cy="10" r="3" fill="#241019"/><path d="M-6 18q6 7 12 0" stroke="#9c3b2c" stroke-width="3" fill="none"/>${p > 3 ? '<path d="M-11 30q11-6 22 0" stroke="#5e1518" stroke-width="3.5" fill="none" stroke-linecap="round"/>' : `<ellipse cy="30" rx="${10 + a}" ry="${3 + a}" fill="#5e1518"/><path d="M${-7 - a / 2} ${28 - a / 2}h${14 + a}" stroke="#fff" stroke-width="3"/>`}</g>`;
};

type Place = Scene['place'];
const BG: Record<Place, string> = {
  bar: '<rect width="360" height="200" fill="#ffb27d"/><path d="M0 40h360M0 84h360" stroke="#a64a2c" stroke-width="5"/><g fill="#6d2a58"><path d="M16 38V16l4-8h6l4 8v22ZM72 38V20h16v18ZM258 38V14l4-7h6l4 7v24ZM330 38V20h14v18Z"/></g><g fill="#ffdc3d"><path d="M44 38V12h12v26ZM296 38V18h18v20ZM20 82V58h16v24Z"/></g>',
  taxi: '<rect width="360" height="200" fill="#ffc48f"/><circle cx="292" cy="42" r="22" fill="#ffdc3d"/><path d="M0 130C60 120 92 52 122 44q14 10 26 2c30 14 60 70 212 80v74H0Z" fill="#c2587a"/><path d="M0 128h360v72H0Z" fill="#6d2a58"/><path d="M0 0h360v14H0ZM0 0h12v200H0ZM348 0h12v200h-12Z" fill="#35102a"/><rect x="146" y="10" width="68" height="20" rx="8" fill="#35102a"/>',
  resto: '<rect width="360" height="200" fill="#8b3560"/><g fill="#ffdc3d"><path d="M60 0h3v26h-3ZM178 0h3v18h-3ZM298 0h3v26h-3Z"/><path d="M44 42q18-34 36 0ZM162 34q18-34 36 0ZM282 42q18-34 36 0Z"/></g>',
  hotel: '<rect width="360" height="200" fill="#c2587a"/><g fill="#8b3560"><rect x="20" y="20" width="110" height="66"/></g><g fill="#ffdc3d">' + [0, 1, 2, 3, 4, 5].map(i => `<circle cx="${40 + (i % 3) * 35}" cy="${40 + (i > 2 ? 28 : 0)}" r="6"/>`).join('') + '</g><path d="M290 24h50v110h-50Z" fill="#6d2a58"/><circle cx="332" cy="84" r="3" fill="#ffdc3d"/>',
  farmacia: '<rect width="360" height="200" fill="#bfe6d4"/><path d="M168 14h24v20h20v24h-20v20h-24V58h-20V34h20Z" fill="#1c7a4c"/><path d="M0 92h360" stroke="#1c7a4c" stroke-width="5"/><g fill="#fff"><path d="M18 60h18v30H18ZM46 68h26v22H46ZM290 56h16v34h-16ZM316 66h26v24h-26Z"/></g>',
  treno: '<rect width="360" height="200" fill="#ffd9a8"/><path d="M0 60Q180-40 360 60" stroke="#6d2a58" stroke-width="8" fill="none"/><path d="M60 34v120M300 34v120M180 10v120" stroke="#6d2a58" stroke-width="5"/><rect x="120" y="22" width="120" height="30" rx="5" fill="#35102a"/><path d="M130 32h60M130 42h44M206 32h24M206 42h24" stroke="#ffdc3d" stroke-width="4"/>',
};
const counter = '<path d="M0 158h360v42H0Z" fill="#6d2a58"/><path d="M0 150h360v10H0Z" fill="#fff"/>';
const FG: Record<Place, string> = {
  bar: counter + '<path d="M166 132h24v10q-2 8-12 8t-12-8Z" fill="#fff"/><path d="M190 135q9 0 0 9" stroke="#fff" stroke-width="3" fill="none"/>',
  taxi: '<path d="M0 162q180-26 360 0v38H0Z" fill="#35102a"/><path d="M194 200a50 50 0 0 1 100 0" stroke="#ffdc3d" stroke-width="9" fill="none"/>',
  resto: '<path d="M0 156h360v44H0Z" fill="#fff"/><g fill="#ff6a2b">' + Array.from({ length: 12 }, (_, i) => `<path d="M${i * 30} ${156 + (i % 2) * 15}h15v15h-15Z"/>`).join('') + '</g><ellipse cx="180" cy="160" rx="34" ry="8" fill="#e3d3de"/><path d="M158 158q22-26 44 0Z" fill="#ffdc3d"/>',
  hotel: counter + '<path d="M168 150q12-22 24 0Z" fill="#ffdc3d"/><circle cx="180" cy="134" r="3" fill="#ffdc3d"/>',
  farmacia: counter + '<rect x="166" y="136" width="28" height="14" rx="3" fill="#1c7a4c"/>',
  treno: counter,
};

const Svg = ({ html, box, label, cover }: { html: string; box: string; label?: string; cover?: boolean }) =>
  <svg viewBox={box} preserveAspectRatio={cover ? 'xMidYMax slice' : undefined} role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label} dangerouslySetInnerHTML={{ __html: html }} />;

export const Stage = ({ place, mood = 5 }: { place: Place; mood?: number }) =>
  <Svg cover box="0 0 360 200" label={`Lara et Gino, patience de Gino ${mood} sur 5`} html={BG[place] + lara(104, 82, 1.05) + gino(246, 78, 1.05, mood) + FG[place]} />;
export const Thumb = ({ place }: { place: Place }) =>
  <Svg cover box="80 20 200 180" html={BG[place] + (place === 'taxi' ? gino(180, 78, 1.1, 3) : lara(180, 80, 1.1)) + FG[place]} />;
export const Duo = () =>
  <Svg box="0 0 360 165" label="Lara et Gino" html={`<circle cx="180" cy="120" r="104" fill="#ffdc3d"/>${lara(112, 74)}${gino(238, 72, 1.02, 2)}`} />;
export const Face = ({ who, mood = 2 }: { who: 'lara' | 'gino'; mood?: number }) =>
  <span className="face"><Svg box="-50 -52 100 108" html={who === 'lara' ? lara(0, 0) : gino(0, 0, 1, mood)} /></span>;
