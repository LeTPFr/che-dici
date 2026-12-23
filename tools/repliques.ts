// Liste les répliques en JSON pour voix.py. Lancé par Vite, qui sait lire les imports du projet.
import { createServer } from 'vite';
const s = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { allLines } = await s.ssrLoadModule('/src/lib/lines.ts');
const { voiceId } = await s.ssrLoadModule('/src/lib/voiceId.ts');
console.log(JSON.stringify(allLines().map((l: { who: string; lang: string; text: string }) => ({ id: voiceId(l), ...l }))));
await s.close();
