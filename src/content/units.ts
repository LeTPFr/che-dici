// Le cours. Format des lignes : "italien|français" ; "/" sépare les variantes italiennes acceptées.
// Trous : "phrase avec ___|bonne réponse|mauvaises, réponses|traduction".
export interface Item { it: string; alt: string[]; fr: string }
export interface Fill { text: string; answer: string; wrong: string[]; fr: string }
export interface Trap { claim: string; truth: boolean; why: string }
export interface Unit {
  id: string; title: string; goal: string;
  tip: { title: string; body: string[] };
  words: Item[]; phrases: Item[]; fills: Fill[]; traps: Trap[]; retort: Item;
}

const item = (l: string): Item => {
  const [it, fr] = l.split('|');
  const [main, ...alt] = it.split('/');
  return { it: main, alt, fr };
};
const items = (s: string) => s.trim().split('\n').map(l => item(l.trim()));
const fills = (s: string): Fill[] => s.trim().split('\n').map(l => {
  const [text, answer, wrong, fr] = l.trim().split('|');
  return { text, answer, wrong: wrong.split(',').map(w => w.trim()), fr };
});

export const UNITS: Unit[] = [
{ id: 'ciao', title: 'Ciao!', goal: 'Saluer, remercier, te présenter',
  tip: { title: 'Tu ou vous ?', body: [
    "Ciao, c'est pour les gens que tu tutoies. À un inconnu, dis buongiorno, puis buonasera dès la fin d'après-midi.",
    "Le vous de politesse, c'est Lei, avec le verbe à la troisième personne : Come sta? (vous) contre Come stai? (tu).",
    "On ne met presque jamais le pronom : « sono » suffit pour « je suis »."] },
  words: items(`ciao|salut
buongiorno|bonjour
buonasera|bonsoir
arrivederci|au revoir
grazie|merci
prego|de rien
per favore/per piacere|s'il vous plaît
scusi|excusez-moi
sì|oui
no|non`),
  phrases: items(`Come stai?|Comment vas-tu ?
Sto bene, grazie.|Je vais bien, merci.
Come ti chiami?|Comment t'appelles-tu ?
Mi chiamo Luca.|Je m'appelle Luca.
Sono francese.|Je suis de nationalité française.
Non parlo bene italiano.|Je ne parle pas bien italien.
Può ripetere, per favore?|Vous pouvez répéter, s'il vous plaît ?`),
  fills: fills(`Mi ___ Luca.|chiamo|chiami, chiama|Je m'appelle Luca.
Come ___, signora?|sta|stai, sto|Comment allez-vous, madame ?
___ francese.|Sono|Sei, Ho|Je suis de nationalité française.`),
  traps: [
    { claim: "« Salve », c'est ce qu'on dit quand tu éternues.", truth: false, why: 'Salve veut dire bonjour, à mi-chemin entre ciao et buongiorno. Quand on éternue, on dit salute!' },
    { claim: "« Prego » veut dire de rien, mais aussi je vous en prie, allez-y.", truth: true, why: "Prego sert à tout : de rien, après vous, je vous écoute." }],
  retort: item('Chi ti ha chiesto niente?|Qui t\'a demandé quelque chose ?') },

{ id: 'bar', title: 'Al bar', goal: 'Commander un café sans te faire virer',
  tip: { title: 'Vorrei, le mot magique', body: [
    'Vorrei = je voudrais. Avec per favore derrière, tu peux tout commander.',
    "Un caffè, c'est un espresso. Un latte, c'est un verre de lait : demande un caffellatte.",
    'Au comptoir, on paie souvent à la caisse d\'abord.'] },
  words: items(`il caffè|le café
il burro|le beurre
il latte|le lait
l'acqua|l'eau
lo zucchero|le sucre
il cornetto|le croissant
il pane|le pain
la birra|la bière
il ghiaccio|la glace (glaçons)
lo scontrino|le ticket de caisse`),
  phrases: items(`Vorrei un caffè, per favore.|Je voudrais un café, s'il vous plaît.
Quant'è?/Quanto costa?|Ça fait combien ?
Posso pagare con la carta?|Je peux payer par carte ?
Un bicchiere d'acqua, per favore.|Un verre d'eau, s'il vous plaît.
Senza zucchero, grazie.|Sans sucre, merci.
Dov'è il bagno?|Où sont les toilettes ?`),
  fills: fills(`___ un caffè, per favore.|Vorrei|Voglia, Volere|Je voudrais un café, s'il vous plaît.
Un caffè ___ zucchero.|senza|sensa, sans|Un café sans sucre.
Posso pagare ___ la carta?|con|per, di|Je peux payer par carte ?`),
  traps: [
    { claim: "« Burro », ça veut dire âne.", truth: false, why: "Ça, c'est en espagnol. En italien, burro c'est le beurre ; l'âne, c'est l'asino." },
    { claim: "Si tu demandes « un latte », on te sert un verre de lait.", truth: true, why: 'Latte = lait. Le café au lait, c\'est caffellatte ou latte macchiato.' }],
  retort: item('Bevi il caffè e stai zitto!|Bois ton café et tais-toi !') },

{ id: 'essere', title: 'Essere e avere', goal: 'Être et avoir, les deux piliers',
  tip: { title: 'Être et avoir', body: [
    'Essere : sono, sei, è, siamo, siete, sono.',
    'Avere : ho, hai, ha, abbiamo, avete, hanno. Le h ne se prononce jamais.',
    'Comme en français, on a faim, soif et sommeil : ho fame, ho sete, ho sonno.'] },
  words: items(`io sono|je suis
tu sei|tu es
lui è|il est
noi siamo|nous sommes
io ho|j'ai
tu hai|tu as
lei ha|elle a
noi abbiamo|nous avons
la fame|la faim
la sete|la soif`),
  phrases: items(`Ho fame.|J'ai faim.
Hai sete?|Tu as soif ?
Siamo in vacanza.|Nous sommes en vacances.
Non ho capito.|Je n'ai pas compris.
Ho una prenotazione.|J'ai une réservation.
È troppo caro.|C'est trop cher.
Abbiamo fretta.|Nous sommes pressés.`),
  fills: fills(`Noi ___ in vacanza.|siamo|siete, sono|Nous sommes en vacances.
Tu ___ fame?|hai|ho, sei|Tu as faim ?
Loro ___ simpatici.|sono|hanno, siamo|Ils sont sympas.
Io ___ sonno.|ho|sono, ha|J'ai sommeil.`),
  traps: [
    { claim: "Pour « j'ai faim », on dit « sono fame ».", truth: false, why: "Comme en français, on utilise avoir : ho fame. Sono fame, ce serait « je suis faim »." },
    { claim: "« È » avec accent veut dire est, « e » sans accent veut dire et.", truth: true, why: "L'accent change tout : è = est, e = et." }],
  retort: item('Sei proprio simpatico, eh?|T\'es vraiment sympa, hein ?') },

{ id: 'articoli', title: 'Il, lo, la', goal: 'Genre, articles et pluriels',
  tip: { title: 'Les petits mots devant', body: [
    'Masculin : il libro. Lo devant z ou s + consonne : lo zaino, lo studente. Féminin : la casa. Devant voyelle : l\'amico, l\'acqua.',
    'Un, uno (comme lo), una, un\' (féminin devant voyelle).',
    'Pluriel : -o devient -i, -a devient -e, -e devient -i. Il libro, i libri ; la casa, le case.'] },
  words: items(`il libro|le livre
i libri|les livres
la casa|la maison
le case|les maisons
lo zaino|le sac à dos
gli amici|les amis
la chiave|la clé
le chiavi|les clés
il telefono|le téléphone
la macchina|la voiture`),
  phrases: items(`Dove sono le chiavi?|Où sont les clés ?
La casa è bella.|La maison est belle.
I miei amici sono qui.|Mes amis sont ici.
Ho perso lo zaino.|J'ai perdu le sac à dos.
Il telefono non funziona.|Le téléphone ne marche pas.
Questa è la mia macchina.|C'est ma voiture.`),
  fills: fills(`___ zaino è pesante.|Lo|Il, La|Le sac à dos est lourd.
Le ___ sono belle.|case|casa, casi|Les maisons sont belles.
___ amici arrivano.|Gli|I, Le|Les amis arrivent.
Vorrei ___ birra.|una|un, uno|Je voudrais une bière.`),
  traps: [
    { claim: "« La macchina », c'est la machine à laver.", truth: false, why: 'Macchina seul veut dire voiture. La machine à laver, c\'est la lavatrice.' },
    { claim: "« Il problema » est masculin, même avec un -a à la fin.", truth: true, why: 'Il problema, i problemi : comme en français, le problème est masculin.' }],
  retort: item('Il problema sei tu!|Le problème, c\'est toi !') },

{ id: 'numeri', title: 'Numeri e ore', goal: "Compter, payer, donner l'heure",
  tip: { title: "L'heure", body: [
    'Che ore sono? Sono le tre. Seule exception : è l\'una (une heure).',
    'Et demie : e mezza. Et quart : e un quarto.',
    'Un rendez-vous à huit heures : alle otto.'] },
  words: items(`uno|un
due|deux
tre|trois
cinque|cinq
sette|sept
dieci|dix
venti|vingt
cento|cent
oggi|aujourd'hui
domani|demain`),
  phrases: items(`Che ore sono?/Che ora è?|Quelle heure est-il ?
Sono le otto.|Il est huit heures.
Costa dieci euro.|Ça coûte dix euros.
Ci vediamo domani.|On se voit demain.
A che ora apre?|À quelle heure ça ouvre ?
Sono in ritardo.|Je suis en retard.`),
  fills: fills(`Sono ___ tre.|le|la, i|Il est trois heures.
___ l'una.|È|Sono, Ha|Il est une heure.
Ci vediamo ___ otto.|alle|a, le|On se voit à huit heures.`),
  traps: [
    { claim: "« Sette » veut dire sept et « sete » veut dire soif.", truth: true, why: 'La double consonne compte : sette se prononce avec un t appuyé.' },
    { claim: "« Domani » veut dire dimanche.", truth: false, why: 'Domani = demain. Dimanche, c\'est domenica.' }],
  retort: item('Hai finito di rompere?|T\'as fini de me gonfler ?') },

{ id: 'ristorante', title: 'A tavola', goal: 'Manger sans provoquer un drame',
  tip: { title: 'Le menu', body: [
    "Antipasto, primo (pâtes, risotto), secondo (viande, poisson), contorno (légumes), dolce.",
    'Mi piace + singulier : mi piace la pasta. Mi piacciono + pluriel : mi piacciono i funghi.',
    'Pas de cappuccino après le repas. Jamais de crème dans la carbonara.'] },
  words: items(`il tavolo|la table
il formaggio|le fromage
la carne|la viande
il pesce|le poisson
la verdura|les légumes
il vino|le vin
il prosciutto|le jambon
l'aglio|l'ail
il conto|l'addition
la forchetta|la fourchette`),
  phrases: items(`Un tavolo per due, per favore.|Une table pour deux, s'il vous plaît.
Che cosa mi consiglia?|Qu'est-ce que vous me conseillez ?
Prendo la carbonara.|Je prends la carbonara.
Mi piace il formaggio.|J'aime le fromage.
Sono allergico alle noci./Sono allergica alle noci.|Je suis allergique aux noix.
Il conto, per favore.|L'addition, s'il vous plaît.
Era buonissimo.|C'était délicieux.`),
  fills: fills(`Mi ___ i funghi.|piacciono|piace, piaci|J'aime les champignons.
Mi ___ il pesce.|piace|piacciono, piaccio|J'aime le poisson.
Un tavolo ___ due.|per|pour, da|Une table pour deux.`),
  traps: [
    { claim: "Dans la vraie carbonara, on met de la crème.", truth: false, why: 'Œufs, pecorino, guanciale, poivre. Gino vient de tester ta loyauté.' },
    { claim: "« Peperoni » sur une pizza, ce sont des poivrons.", truth: true, why: 'Peperoni = poivrons. Le saucisson piquant, c\'est salame piccante.' }],
  retort: item('Parla come mangi!|Parle comme tu manges ! (arrête de faire le malin)') },

{ id: 'verbi', title: 'I verbi', goal: 'Conjuguer au présent',
  tip: { title: 'Trois familles', body: [
    'Parlare : parlo, parli, parla, parliamo, parlate, parlano.',
    'Prendere : prendo, prendi, prende. Dormire : dormo, dormi, dorme.',
    "-o c'est moi, -i c'est toi. Deux irréguliers vitaux : vado (je vais), faccio (je fais)."] },
  words: items(`parlare|parler
mangiare|manger
prendere|prendre
dormire|dormir
andare|aller
fare|faire
volere|vouloir
potere|pouvoir
capire|comprendre
pagare|payer`),
  phrases: items(`Parlo un po' di italiano.|Je parle un peu italien.
Non capisco.|Je ne comprends pas.
Vado a Roma.|Je vais à Rome.
Che cosa fai?|Qu'est-ce que tu fais ?
Voglio dormire.|Je veux dormir.
Possiamo mangiare qui?|On peut manger ici ?
Prendo il treno.|Je prends le train.`),
  fills: fills(`Io ___ a Roma.|vado|vai, andare|Je vais à Rome.
Tu ___ italiano?|parli|parlo, parla|Tu parles italien ?
Noi ___ la pizza.|mangiamo|mangiate, mangiano|Nous mangeons la pizza.
Io non ___.|capisco|capire, capisci|Je ne comprends pas.`),
  traps: [
    { claim: "« Guardare », ça veut dire garder.", truth: false, why: 'Guardare = regarder. Garder, c\'est tenere.' },
    { claim: "« Salire » veut dire monter.", truth: true, why: 'Salire = monter. Salir, c\'est sporcare.' }],
  retort: item('Impara tu a parlare!|Apprends à parler, toi !') },

{ id: 'strada', title: 'Per strada', goal: 'Demander ton chemin',
  tip: { title: 'À, dans, chez', body: [
    'A + ville : vado a Napoli. In + pays : vado in Italia.',
    'Les prépositions fusionnent avec l\'article : a + il = al, a + la = alla, di + il = del, in + il = nel.',
    'C\'è = il y a (singulier), ci sono = il y a (pluriel).'] },
  words: items(`a destra|à droite
a sinistra|à gauche
sempre dritto|tout droit
vicino|près
lontano|loin
la strada|la rue
la piazza|la place
la stazione|la gare
la chiesa|l'église
il ponte|le pont`),
  phrases: items(`Dov'è la stazione?|Où est la gare ?
È lontano da qui?|C'est loin d'ici ?
Giri a destra.|Tournez à droite.
Vada sempre dritto.|Allez tout droit.
C'è una farmacia qui vicino?|Il y a une pharmacie près d'ici ?
Mi sono perso./Mi sono persa.|Je me suis perdu.`),
  fills: fills(`Vado ___ stazione.|alla|al, a|Je vais à la gare.
Vado ___ Italia.|in|a, alla|Je vais en Italie.
___ una farmacia qui vicino?|C'è|Ci sono, È|Il y a une pharmacie près d'ici ?`),
  traps: [
    { claim: "« Fermata » veut dire fermé.", truth: false, why: 'La fermata, c\'est l\'arrêt de bus. Fermé se dit chiuso.' },
    { claim: "« Dritto » veut dire tout droit, pas à droite.", truth: true, why: 'Dritto = tout droit. À droite = a destra.' }],
  retort: item('Fatti i fatti tuoi!|Mêle-toi de tes affaires !') },

{ id: 'trasporti', title: 'Taxi e treni', goal: 'Te déplacer et rester en vie',
  tip: { title: 'Demander poliment', body: [
    'Può + infinitif : Può andare più piano? Vous pouvez aller moins vite ?',
    'Più = plus, meno = moins, troppo = trop.',
    "Composte ton billet régional avant de monter : l'amende est salée."] },
  words: items(`il treno|le train
il biglietto|le billet
il binario|le quai
l'aereo|l'avion
la fermata|l'arrêt de bus
la valigia|la valise
l'andata e ritorno|l'aller-retour
lo sciopero|la grève
piano|doucement
veloce|rapide`),
  phrases: items(`Mi porta alla stazione, per favore?|Vous m'emmenez à la gare, s'il vous plaît ?
Quanto ci vuole?|Ça prend combien de temps ?
Può andare più piano?|Vous pouvez aller moins vite ?
Si fermi qui, per favore.|Arrêtez-vous ici, s'il vous plaît.
Un biglietto per Napoli.|Un billet pour Naples.
Da quale binario parte?|De quel quai part-il ?
Il treno è in ritardo.|Le train est en retard.`),
  fills: fills(`Può andare ___ piano?|più|plus, molto|Vous pouvez aller moins vite ?
Un biglietto ___ Napoli.|per|pour, in|Un billet pour Naples.
Il treno ___ alle nove.|parte|parti, partire|Le train part à neuf heures.`),
  traps: [
    { claim: "« Binario », c'est un ordinateur.", truth: false, why: 'Il binario, c\'est la voie, le quai du train.' },
    { claim: "« Piano » veut dire doucement, et aussi étage.", truth: true, why: 'Più piano! = moins vite ! Al terzo piano = au troisième étage.' }],
  retort: item('Stai zitto e guida!|Tais-toi et conduis !') },

{ id: 'albergo', title: "In albergo", goal: 'Dormir quelque part',
  tip: { title: 'Dire que ça ne va pas', body: [
    'Non funziona = ça ne marche pas. Manca... = il manque...',
    'C\'è troppo rumore = il y a trop de bruit.',
    'Potrei avere...? = je pourrais avoir... ? Encore plus poli que vorrei.'] },
  words: items(`l'albergo|l'hôtel
la camera|la chambre
il letto|le lit
la doccia|la douche
l'asciugamano|la serviette
la colazione|le petit-déjeuner
il piano|l'étage
la finestra|la fenêtre
la notte|la nuit
il rumore|le bruit`),
  phrases: items(`Avete una camera libera?|Vous avez une chambre libre ?
Per due notti.|Pour deux nuits.
La colazione è inclusa?|Le petit-déjeuner est inclus ?
La doccia non funziona.|La douche ne marche pas.
C'è troppo rumore.|Il y a trop de bruit.
Potrei avere un asciugamano?|Je pourrais avoir une serviette ?`),
  fills: fills(`La doccia non ___.|funziona|funzioni, marcia|La douche ne marche pas.
Per due ___.|notti|notte, notta|Pour deux nuits.
C'è ___ rumore.|troppo|troppa, trop|Il y a trop de bruit.`),
  traps: [
    { claim: "« Camera », c'est l'appareil photo.", truth: false, why: 'La camera, c\'est la chambre. L\'appareil photo, c\'est la macchina fotografica.' },
    { claim: "« Rumore » veut dire bruit.", truth: true, why: 'Rumore = bruit. Une rumeur, c\'est una voce ou un pettegolezzo.' }],
  retort: item('Che palle che sei!|Qu\'est-ce que t\'es chiant !') },

{ id: 'salute', title: 'Aiuto!', goal: 'Gérer une galère ou un bobo',
  tip: { title: 'J\'ai mal', body: [
    'Mi fa male + singulier : mi fa male la testa. Mi fanno male + pluriel : mi fanno male i piedi.',
    'Ho bisogno di... = j\'ai besoin de...',
    'Numéro d\'urgence en Italie comme partout en Europe : 112.'] },
  words: items(`la testa|la tête
la pancia|le ventre
la gola|la gorge
il piede|le pied
il medico|le médecin
la farmacia|la pharmacie
la febbre|la fièvre
la ricetta|l'ordonnance
aiuto|au secours
la polizia|la police`),
  phrases: items(`Mi fa male la testa.|J'ai mal à la tête.
Ho bisogno di un medico.|J'ai besoin d'un médecin.
Mi hanno rubato il portafoglio.|On m'a volé mon portefeuille.
Ho la febbre.|J'ai de la fièvre.
Può aiutarmi?|Vous pouvez m'aider ?
Ha qualcosa per la gola?|Vous avez quelque chose pour la gorge ?`),
  fills: fills(`Mi ___ male i piedi.|fanno|fa, faccio|J'ai mal aux pieds.
Ho bisogno ___ un medico.|di|per, a|J'ai besoin d'un médecin.
___ la febbre.|Ho|Sono, È|J'ai de la fièvre.`),
  traps: [
    { claim: "« Ricetta » veut dire recette de cuisine et aussi ordonnance.", truth: true, why: 'Même mot pour le tiramisù et les antibiotiques.' },
    { claim: "« Morbido » veut dire morbide.", truth: false, why: 'Morbido = doux, moelleux. Un cuscino morbido, c\'est un coussin moelleux.' }],
  retort: item('Mi fai venire il mal di testa!|Tu me donnes mal à la tête !') },

{ id: 'passato', title: 'Ieri', goal: 'Raconter ce que tu as fait',
  tip: { title: 'Le passé composé italien', body: [
    'Avere ou essere + participe : ho mangiato, sono andato.',
    '-are donne -ato, -ere donne -uto, -ire donne -ito. Irréguliers utiles : fatto (fait), visto (vu), preso (pris), detto (dit).',
    'Avec essere, le participe s\'accorde : sono andato (homme), sono andata (femme).'] },
  words: items(`ieri|hier
stamattina|ce matin
mangiato|mangé
andato|allé
fatto|fait
visto|vu
preso|pris
detto|dit
la settimana scorsa|la semaine dernière
già|déjà`),
  phrases: items(`Ieri ho mangiato una pizza.|Hier, j'ai mangé une pizza.
Che cosa hai fatto?|Qu'est-ce que tu as fait ?
Ho visto il Colosseo.|J'ai vu le Colisée.
Abbiamo preso il treno.|Nous avons pris le train.
Che cosa hai detto?|Qu'est-ce que tu as dit ?
Ho già pagato.|J'ai déjà payé.`),
  fills: fills(`Ieri ___ andati a Napoli.|siamo|abbiamo, sono|Hier, nous sommes allés à Naples.
Ho ___ il Colosseo.|visto|veduta, vedere|J'ai vu le Colisée.
Ho già ___.|pagato|pagare, pagito|J'ai déjà payé.`),
  traps: [
    { claim: "Pour « j'ai fait », on dit « ho faciuto ».", truth: false, why: 'Ho fatto. Irrégulier, comme la moitié des verbes utiles.' },
    { claim: "« Sono stato » veut dire j'ai été.", truth: true, why: 'Essere se conjugue avec lui-même : sono stato, sono stata.' }],
  retort: item('Hai detto una cazzata!|T\'as dit une connerie !') },
];
