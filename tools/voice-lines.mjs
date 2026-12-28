/** Schreibt alle zu vertonenden Sätze als JSON. Aufruf: node tools/voice-lines.mjs ausgabe.json */
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { allLines } = await vite.ssrLoadModule('/src/voice/lines.ts');
const lines = allLines();
writeFileSync(process.argv[2], JSON.stringify(lines, null, 1));
await vite.close();
console.log(`${lines.length} Sätze, ${lines.reduce((n, l) => n + l.text.length, 0)} Zeichen`);
