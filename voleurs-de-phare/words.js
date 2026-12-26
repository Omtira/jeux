// PROTOTYPE - NOT FOR PRODUCTION
// Question: Avancer ensemble d'ombre en ombre sous le faisceau du phare donne-t-il envie de préparer un plan à plusieurs ?
// Date: 2026-12-25
// Tous les mots affichés, à un seul endroit, pour pouvoir ajouter une langue plus tard.
window.T_ = {
  title: 'Voleurs de Phare', tag: 'Volez la lentille. Rentrez dans le noir.',
  yourName: 'Ton prénom', friends: 'Jouer avec des amis', solo: "S'entraîner seul", how: 'Comment jouer', back: 'Retour', ready: 'Compris',
  open: 'Ouvrir un salon', join: 'Rejoindre', orCode: 'ou écris le code de ton ami', opening: 'Ouverture du salon…', joining: 'Connexion au salon…',
  room: 'Le salon', codeIs: 'Code', scan: 'Fais scanner ce code à tes amis', copy: 'Copier le lien', copyCode: 'Copier le code', send: 'Envoyer le lien', copied: 'Copié', cantCopy: 'Donne-leur le code',
  pick: 'Choisis ton personnage', start: 'En route', needTwo: 'Il faut au moins 2 joueurs', hostStarts: "L'hôte lance la partie", running: 'Une partie est en cours, tu entreras à la prochaine', free: 'place libre', you: 'toi', host: 'hôte',
  openFailed: "Le salon ne s'est pas ouvert. Vérifie ta connexion et réessaie.", noRoom: c => `Aucun salon ne porte le code ${c}.`, noNetwork: 'La connexion a échoué. Réessaie, ou change de réseau.', four: 'Le code a quatre lettres.', full: 'Ce salon est complet.', closed: "L'hôte a fermé le salon.", lostRoom: 'La connexion au salon est perdue.',
  no3d: 'Ce navigateur ne peut pas afficher la 3D. Essaie avec une version récente de Chrome ou de Safari.',
  loading: "Chargement de l'île…", loadFailed: "L'île n'a pas pu se charger. Vérifie ta connexion, puis recharge la page.", fine: ['Image : fine', 'Image : moyenne', 'Image : légère'],
  invite: c => `Viens voler un phare avec moi. Code du salon : ${c}`,
  roles: {
    meche: { name: 'Mèche', job: 'crocheteuse', what: 'Ouvre les serrures et les cages 3 fois plus vite. Éteint les lampes.', button: 'Éteindre', none: 'Aucune lampe allumée assez près' },
    bosco: { name: 'Bosco', job: 'docker', what: 'Assomme un garde par derrière. Pas les chiens.', button: 'Assommer', none: 'Approche un garde par derrière' },
    zephyr: { name: 'Zéphyr', job: 'siffleur', what: 'Lance un bruit où il veut. Les gardes vont voir.', button: 'Siffler', aim: 'Touche où lancer le bruit' },
    perle: { name: 'Perle', job: 'comédienne', what: 'Se déguise en douanière quelques secondes. Les chiens la sentent quand même.', button: 'Se déguiser' },
  },
  guards: { douanier: 'Douanier', vigie: 'Vigie', chien: 'Chien' },
  run: 'Courir', walk: 'Discret', signal: 'Signaler', aimSignal: "Touche l'endroit à montrer", pass: 'Passer',
  goal: { gate: 'Ouvrez le portail', keys: n => `Trouvez les clés : ${n} sur 2`, door: 'Ouvrez la porte du phare', wheels: 'Tournez les 2 roues en même temps', wheelsSolo: "Tourne une roue, puis cours à l'autre", lens: 'Prenez la lentille', bring: 'Porte la lentille au bateau', guard: n => `Protégez ${n} jusqu'au bateau`, pick: 'Ramassez la lentille', wait: 'Attends les autres au bateau', board: 'Tout le monde au bateau' },
  caged: 'Tu es en cage. Un ami peut te délivrer.', allCaught: 'Toute l’équipe est prise', chancesLeft: n => n > 1 ? `Il vous reste ${n} chances` : 'Dernière chance', regroup: 'Reprise au début de la zone',
  thing: { portail: 'Ouvrir', porte: 'Ouvrir', roue: 'Tourner', serrure: 'Ouvrir', lentille: 'Prendre', cage: 'Délivrer' },
  zones: ['Les quais', 'La cour', 'Le phare'], dark: 'Le phare est éteint. Fuyez !',
  tips: {
    move: 'Utilise les flèches, ou touche le sol pour marcher.', stick: 'Pousse le joystick, ou touche le sol pour marcher.', cone: 'Reste hors de la lumière du garde. Derrière lui, il ne te voit pas.', bush: 'Un buisson te cache.', gate: 'Près du portail, touche Ouvrir.',
    beam: 'Quand le faisceau passe, mets-toi à l’ombre d’un mur.', dog: 'Le chien sent tout autour de lui. Garde tes distances.', watch: 'La vigie voit loin, mais son regard tourne.', carry: 'La lentille est lourde. Tu peux la passer à un ami proche.', run: 'Courir fait du bruit.',
  },
  paused: 'Pause', resume: 'Reprendre', quit: 'Quitter', sound: 'Son', soundOff: 'Son coupé', hostPaused: "L'hôte a mis la partie en pause", hostAway: "L'hôte a quitté l'écran, la partie attend", weak: 'Connexion perdue, nouvel essai…', left: 'coupé', inCage: 'en cage',
  won: 'La lentille est à vous !', lostDawn: "L'aube vous a surpris", lostCage: "Toute l'équipe est sous clé", lostHint: { chances: 'Restez séparés : un seul joueur libre peut sauver les autres.', aube: 'Le jour se lève après 12 minutes.' },
  stars: ['Personne laissé derrière', 'Aucune chance perdue', 'Les 3 caisses'], time: 'Temps', again: 'Revanche', againGuest: 'On remet ça', againSent: "L'hôte est prévenu", backRoom: 'Changer de personnages', wants: n => n > 1 ? `${n} amis veulent leur revanche` : '1 ami veut sa revanche',
  did: { serrures: n => `${n} passage${n > 1 ? 's' : ''} ouvert${n > 1 ? 's' : ''}`, gardes: n => `${n} garde${n > 1 ? 's' : ''} assommé${n > 1 ? 's' : ''}`, leurres: n => `talent utilisé ${n} fois`, caches: n => `${n} objet${n > 1 ? 's' : ''} trouvé${n > 1 ? 's' : ''}`, sauves: n => `${n} ami${n > 1 ? 's' : ''} délivré${n > 1 ? 's' : ''}`, pris: n => `pris ${n} fois`, rien: 'est resté dans l’ombre' },
  help: [
    ['Avancer', 'Joystick, flèches du clavier ou doigt au sol pour marcher. Près d’un objet, touche son bouton. Glisse le doigt pour regarder plus loin.'],
    ['Se cacher', 'La zone claire devant un garde est ce qu’il voit. Les murs, les caisses et les buissons cachent.'],
    ['Le phare', 'Son faisceau vous trahit. À l’ombre d’un mur, il ne vous touche pas.'],
    ['Ensemble', 'Un joueur pris va en cage. Un ami libre le délivre. Toute l’équipe en cage, et vous perdez une chance.'],
    ['Gagner', 'Volez la lentille, puis ramenez-la au bateau avec tous les joueurs libres, avant l’aube.'],
  ],
  keys: 'Clavier : flèches ou ZQSD, E agir, Espace talent, C courir, P pause, M son',
};
