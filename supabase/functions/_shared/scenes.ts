// Partagé entre le site (mode scénario) et la fonction serveur (mode Claude).
export type Who = 'lara' | 'gino';
export interface Line { who: Who; text: string; lang: 'it' | 'fr'; fr: string; say?: string }
export interface Goal { id: string; label: string; it: string; fr: string; key: RegExp; next: Line }
export interface Scene { id: string; title: string; desc: string; place: 'bar' | 'taxi' | 'resto' | 'hotel' | 'farmacia' | 'treno'; ctx: string; open: Line[]; goals: Goal[] }

const l = (text: string, fr: string): Line => ({ who: 'lara', text, lang: 'it', fr });
const g = (text: string, fr: string): Line => ({ who: 'gino', text, lang: 'it', fr });
// key : ce qui suffit pour être compris, sur un texte en minuscules, sans accents ni ponctuation.
const goal = (id: string, label: string, it: string, fr: string, key: RegExp, next: Line): Goal => ({ id, label, it, fr, key, next });

export const SCENES: Scene[] = [
{ id: 'bar', title: 'Un caffè al bar', desc: 'Commander, payer, survivre à Gino au comptoir.', place: 'bar',
  ctx: "Un petit bar à Rome, le matin. Lara est derrière le comptoir et sert l'apprenant. Gino, habitué, boit son café à côté et commente tout.",
  open: [l('Ciao! Io sono Lara. Che bello vederti!', 'Salut ! Moi, c\'est Lara. Ça fait plaisir de te voir !'), g('Un\'altra faccia da turista del cazzo. Almeno saluta!', 'Encore une putain de tête de touriste. Dis bonjour, au moins !')],
  goals: [
    goal('saluer', 'Saluer', 'Buongiorno!', 'Bonjour !', /\b(buongiorno|ciao|salve|buonasera)\b/, l('Buongiorno! Che cosa ti porto da bere?', 'Bonjour ! Je te sers quoi à boire ?')),
    goal('boire', 'Commander à boire', 'Vorrei un caffè, per favore.', "Je voudrais un café, s'il vous plaît.", /\b(caffe|cappuccino|te|acqua|succo|caffellatte|birra|spremuta)\b/, l('Subito! E da mangiare?', 'Tout de suite ! Et à manger ?')),
    goal('manger', 'Prendre un truc à manger', 'Un cornetto, per favore.', "Un croissant, s'il vous plaît.", /\b(cornetto|cornetti|panino|pane|toast|biscott\w|torta|pizza|brioche)\b/, g('Ecco, si ingozza pure! E i soldi ce li hai?', "Voilà, il se goinfre en plus ! Et l'argent, tu l'as ?")),
    goal('prix', 'Demander le prix', "Quant'è?", 'Ça fait combien ?', /\b(quant e|quanto|costa|prezzo)\b/, l('Sono tre euro e cinquanta. Come paghi?', 'Ça fait trois euros cinquante. Tu paies comment ?')),
    goal('payer', 'Payer', 'Posso pagare con la carta?', 'Je peux payer par carte ?', /\b(carta|contanti|pagare|pago|ecco|bancomat)\b/, l('Perfetto, grazie mille! A domani!', 'Parfait, merci beaucoup ! À demain !'))] },
{ id: 'taxi', title: 'Il taxi di Gino', desc: 'Donner une adresse et arriver vivant.', place: 'taxi',
  ctx: "Le taxi de Gino, à Naples, en plein embouteillage. Gino conduit comme un fou et mène la scène. Lara est sur le siège passager et aide l'apprenant.",
  open: [g('Sali, stronzo! Dove cazzo andiamo?', 'Monte, connard ! On va où, putain ?'), l('Non preoccuparti, fa sempre così. Digli dove vai.', 'T\'inquiète, il est toujours comme ça. Dis-lui où tu vas.')],
  goals: [
    goal('dest', 'Dire où tu vas', 'Mi porta alla stazione, per favore?', "Vous m'emmenez à la gare, s'il vous plaît ?", /\b(stazione|aeroporto|albergo|hotel|centro|porto|via|piazza|museo)\b/, g('C\'è un traffico di merda. Hai fretta?', 'Y a une circulation de merde. T\'es pressé ?')),
    goal('temps', 'Demander la durée', 'Quanto ci vuole?', 'Ça prend combien de temps ?', /\b(vuole|tempo|minuti|quanto dura|a che ora)\b/, g('Venti minuti, se quel coglione si sposta!', 'Vingt minutes, si ce couillon se pousse !')),
    goal('prix', 'Demander le prix', 'Quanto costa?', 'Ça coûte combien ?', /\b(costa|prezzo|quant e|euro|pagare)\b/, g('Trenta euro. Guarda come guido, è gratis!', 'Trente euros. Regarde comme je conduis, c\'est offert !')),
    goal('lent', 'Le faire ralentir', 'Può andare più piano?', 'Vous pouvez aller moins vite ?', /\b(piano|rallent\w+|calma|lentamente)\b/, l('Ben detto! Siamo quasi arrivati.', 'Bien dit ! On est presque arrivés.')),
    goal('stop', "Demander l'arrêt", 'Si fermi qui, per favore.', "Arrêtez-vous ici, s'il vous plaît.", /\b(ferm\w+|qui|scendo)\b/, g('Finalmente! Scendi, che ho da fare.', 'Enfin ! Descends, j\'ai à faire.'))] },
{ id: 'resto', title: 'A cena in trattoria', desc: "De la table à l'addition, avec Gino en face.", place: 'resto',
  ctx: "Une trattoria à Rome, le soir. Lara y fait un extra comme serveuse. L'apprenant dîne avec Gino, qui juge chacun de ses choix culinaires.",
  open: [l('Buonasera! Ditemi.', 'Bonsoir ! Je vous écoute.'), g('Parla tu, coglione. Io ho fame!', "Parle, toi, couillon. Moi j'ai faim !")],
  goals: [
    goal('table', 'Demander une table', 'Un tavolo per due, per favore.', "Une table pour deux, s'il vous plaît.", /\b(tavolo|prenotazione|prenotato|per due)\b/, l('Certo, venite! Ecco il menù.', 'Bien sûr, venez ! Voici le menu.')),
    goal('conseil', 'Demander conseil', 'Che cosa mi consiglia?', "Qu'est-ce que vous me conseillez ?", /\b(consigli\w*|specialita|piatto del giorno)\b/, l('La carbonara è la nostra specialità!', 'La carbonara, c\'est notre spécialité !')),
    goal('plat', 'Commander un plat', 'Prendo la carbonara.', 'Je prends la carbonara.', /\b(prendo|vorrei|carbonara|pizza|pasta|risotto|lasagne)\b/, g('Se chiedi la panna, me ne vado. E da bere?', 'Si tu demandes de la crème, je me casse. Et à boire ?')),
    goal('boire', 'Commander à boire', "Una bottiglia d'acqua, per favore.", "Une bouteille d'eau, s'il vous plaît.", /\b(acqua|vino|birra|bottiglia)\b/, l('Tutto bene? Volete altro?', 'Tout va bien ? Vous voulez autre chose ?')),
    goal('addition', "Demander l'addition", 'Il conto, per favore.', "L'addition, s'il vous plaît.", /\bconto\b/, g('Paghi tu, vero? Bravo stronzo.', 'C\'est toi qui paies, hein ? Brave connard.'))] },
{ id: 'hotel', title: 'Una notte in albergo', desc: 'Obtenir une chambre et une douche qui marche.', place: 'hotel',
  ctx: "La réception d'un petit hôtel à Florence. Lara est à l'accueil. Gino, qui a porté la valise de l'apprenant depuis le taxi, traîne dans le hall et réclame un pourboire.",
  open: [l('Buonasera! Come posso aiutare?', 'Bonsoir ! Comment puis-je aider ?'), g('Che cazzo hai in questa valigia, i sassi?', 'T\'as quoi dans cette valise, putain, des cailloux ?')],
  goals: [
    goal('chambre', 'Demander une chambre', 'Avete una camera libera?', 'Vous avez une chambre libre ?', /\b(camera|prenotazione|stanza)\b/, l('Sì, certo! Per quante notti?', 'Oui, bien sûr ! Pour combien de nuits ?')),
    goal('nuits', 'Dire combien de nuits', 'Per due notti.', 'Pour deux nuits.', /\bnott[ei]\b/, l('Va bene. Ha altre domande?', 'Très bien. Vous avez d\'autres questions ?')),
    goal('petitdej', 'Le petit-déjeuner', 'La colazione è inclusa?', 'Le petit-déjeuner est inclus ?', /\bcolazione\b/, l('Sì, dalle sette alle dieci. La camera va bene?', 'Oui, de sept à dix heures. La chambre vous convient ?')),
    goal('douche', 'Signaler un problème', 'La doccia non funziona.', 'La douche ne marche pas.', /\b(non funziona|rumore|rott[oa]|problema|non c e)\b/, g('Che palle! Lavati nella fontana!', 'Fait chier ! Lave-toi dans la fontaine !')),
    goal('serviette', 'Demander une serviette', 'Potrei avere un asciugamano?', 'Je pourrais avoir une serviette ?', /\basciugaman[oi]\b/, l('Eccolo! Buonanotte e sogni d\'oro.', 'La voici ! Bonne nuit et fais de beaux rêves.'))] },
{ id: 'farmacia', title: 'In farmacia', desc: 'Expliquer que Gino t\'a donné mal à la tête.', place: 'farmacia',
  ctx: "Une pharmacie à Bologne. Lara est la pharmacienne. Gino fait la queue derrière l'apprenant, s'impatiente et donne des remèdes de grand-mère absurdes.",
  open: [l('Buongiorno, mi dica.', 'Bonjour, je vous écoute.'), g('Muoviti, che qui si muore di vecchiaia!', 'Grouille, on meurt de vieillesse, ici !')],
  goals: [
    goal('mal', 'Dire où tu as mal', 'Mi fa male la testa.', "J'ai mal à la tête.", /\b(male|dolore|febbre|testa|pancia|gola)\b/, l('Mi dispiace! Da quando?', 'Désolée pour vous ! Depuis quand ?')),
    goal('quand', 'Dire depuis quand', 'Da ieri.', 'Depuis hier.', /\b(ieri|stamattina|oggi|giorn[oi]|ore)\b/, g('Bevi una grappa e non rompere!', 'Bois une grappa et fais pas chier !')),
    goal('remede', 'Demander un remède', 'Ha qualcosa per la testa?', 'Vous avez quelque chose pour la tête ?', /\b(qualcosa|medicina|aspirina|pastigli[ae]|sciroppo)\b/, l('Sì, queste pastiglie. È allergico a qualcosa?', 'Oui, ces comprimés. Vous êtes allergique à quelque chose ?')),
    goal('allergie', 'Parler des allergies', "Sono allergico all'aspirina.", "Je suis allergique à l'aspirine.", /\b(allergi\w+|no)\b/, l('Capito. Una pastiglia dopo i pasti.', 'Compris. Un comprimé après les repas.')),
    goal('prix', 'Demander le prix', 'Quanto costa?', 'Ça coûte combien ?', /\b(quanto|quant e|costa)\b/, l('Sei euro. Guarisca presto!', 'Six euros. Bon rétablissement !'))] },
{ id: 'treno', title: 'Il treno in ritardo', desc: 'Un billet, un quai, une grève.', place: 'treno',
  ctx: "La gare centrale de Milan, jour de grève. Lara tient le guichet. Gino est derrière, furieux contre les trains, qu'il considère comme des concurrents déloyaux de son taxi.",
  open: [l('Buongiorno, dove va?', 'Bonjour, vous allez où ?'), g('Il treno, che schifo! Vieni in taxi, pezzente!', 'Le train, quelle horreur ! Viens en taxi, crevard !')],
  goals: [
    goal('billet', 'Acheter un billet', 'Un biglietto per Napoli, per favore.', "Un billet pour Naples, s'il vous plaît.", /\b(biglietto|biglietti)\b/, l('Solo andata o andata e ritorno?', 'Aller simple ou aller-retour ?')),
    goal('retour', 'Préciser aller ou retour', 'Andata e ritorno.', 'Aller-retour.', /\b(andata|ritorno)\b/, l('Benissimo. Sono quaranta euro.', 'Très bien. Ça fait quarante euros.')),
    goal('heure', "Demander l'heure de départ", 'A che ora parte?', 'À quelle heure part-il ?', /\b(che ora|quando|parte)\b/, l('Alle nove e mezza, forse.', 'À neuf heures et demie, peut-être.')),
    goal('quai', 'Demander le quai', 'Da quale binario?', 'De quel quai ?', /\bbinario\b/, g('Binario sette. Sette, non sete!', 'Quai sept. Sept, pas soif !')),
    goal('retard', 'Demander s\'il est en retard', 'Il treno è in ritardo?', 'Le train est en retard ?', /\b(ritardo|sciopero|orario)\b/, l('Due ore di ritardo... C\'è sciopero. Buon viaggio!', 'Deux heures de retard... C\'est la grève. Bon voyage !'))] },
];
