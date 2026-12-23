/** Nom de fichier d'une réplique enregistrée (cyrb53 de « qui|langue|texte »). */
export const voiceId = (l: { who: string; lang: string; text: string }) => {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (const ch of `${l.who}|${l.lang}|${l.text}`) {
    const c = ch.codePointAt(0)!;
    a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (b >>> 0).toString(16).padStart(8, '0') + (a >>> 0).toString(16).padStart(8, '0');
};
