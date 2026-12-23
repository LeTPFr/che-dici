# Che dici?

Apprendre l'italien avec Lara, qui t'aide, et Gino, chauffeur de taxi odieux qui se moque de tes fautes exactes.

- **Cours** : 12 unités, 36 leçons (découverte, écoute, association, phrases à remettre en ordre, trous, oral, pièges de Gino).
- **Come si dice?** : 8 mots, quelques secondes chacun, au micro.
- **Missions** : bar, taxi, trattoria, hôtel, pharmacie, gare. Trois jokers Lara, des reparties à envoyer à Gino.
- **Révision espacée**, mur de la honte, trois niveaux de troll.

Sans serveur, tout marche sur l'appareil : les missions suivent un scénario. Avec Supabase et une clé Claude, la conversation est libre et la progression suit le compte.

## Lancer en local

```sh
npm install
npm run dev
npm test
```

## Mettre en ligne

1. **Site** : Settings > Pages > Source : **GitHub Actions**. Chaque envoi sur `main` publie. (Avec un dépôt privé, GitHub Pages demande une offre payante.)
2. **Supabase** : crée un projet dédié. Dans Authentication > URL Configuration, mets l'adresse du site en *Site URL* et en *Redirect URLs*. Laisse la confirmation des e-mails activée.
3. **GitHub**, Settings > Secrets and variables > Actions :
   - Variables : `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_PROJECT_REF`
   - Secrets : `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`
4. **Supabase**, Edge Functions > Secrets :
   - `ANTHROPIC_API_KEY` : ta clé Claude. Jamais dans le dépôt ni dans le site.
   - `ALLOWED_EMAILS` : adresses autorisées à utiliser Claude, séparées par des virgules. Vide = personne.
   - Facultatif : `DAILY_LIMIT` (appels par jour et par personne, 200 par défaut), `CLAUDE_MODEL`.
5. Onglet Actions : lance **Supabase**, puis relance **Site**.

Le modèle par défaut, Claude Opus 5.6, impose une conservation des données de 30 jours côté Anthropic. Si un filtre refuse une réplique, l'API relance d'elle-même sur un autre modèle.

## Où est quoi

| Dossier | Contenu |
|---|---|
| `src/content/units.ts` | Le cours : une ligne par mot ou phrase |
| `supabase/functions/_shared/scenes.ts` | Les missions, partagées entre site et serveur |
| `src/lib/roast.ts` | Les vannes de Gino hors ligne |
| `supabase/functions/gino/prompt.ts` | La personnalité de Gino et Lara pour Claude |
| `supabase/migrations/` | Tables et règles d'accès |

## Les voix

Les répliques fixes de Lara et Gino sont enregistrées dans `public/voix/` avec [Kokoro](https://github.com/thewh1teagle/kokoro-onnx), une voix neuronale libre (Apache 2.0). Après avoir ajouté ou modifié un texte, relance `python tools/voix.py DOSSIER_DU_MODELE` (mode d'emploi en tête du fichier) : seules les nouvelles répliques sont générées, et un test signale celles qui manquent. Ce que Claude improvise dans les missions passe encore par la voix du navigateur.
