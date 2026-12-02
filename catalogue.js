// PROTOTYPE - NOT FOR PRODUCTION
// Le catalogue des jeux : une entrée par jeu. Pour en ajouter un, copie un bloc et change ses valeurs.
//   dossier : le dossier du jeu dans prototypes/ (son index.html est lancé par « Jouer »)
//   image   : une capture du jeu, relative à prototypes/
//   ajoute  : date d'ajout au catalogue (AAAA-MM-JJ)
//   etoilesMot : (facultatif) le mot du compteur, [singulier, pluriel] ; sinon « étoile(s) gagnée(s) »
//   rubrique: la section de la page où le jeu apparaît (« Arcade », « Jeux de réflexion »...)
window.CATALOGUE = [
  {
    titre: 'Gravity Run',
    dossier: 'gravity-run',
    image: 'img/gravity-run.png',
    pitch: 'Bascule entre le sol et le plafond d\'un couloir néon pour éviter pics, trous et lames, de plus en plus vite.',
    controles: 'Espace, clic ou toucher',
    tags: ['Runner sans fin', 'Gravité', 'Réflexes'],
    ajoute: '2026-11-29',
    rubrique: 'Arcade',
    recordCle: 'gravity-run-best', // clé localStorage du record, pour l'afficher sur la carte
  },
  {
    titre: 'Tunnel Quatre Faces',
    dossier: 'tunnel-quatre-faces',
    image: 'img/tunnel-quatre-faces.png',
    pitch: 'Fonce dans un tube carré néon : chaque appui tourne la gravité d\'un quart de tour vers le mur suivant, pour esquiver pics et trous.',
    controles: 'Espace, clic ou toucher',
    tags: ['Runner sans fin', 'Gravité', 'Perspective'],
    ajoute: '2026-11-29',
    rubrique: 'Arcade',
    recordCle: 'tunnel-quatre-faces-best',
  },
  {
    titre: 'Robot Codeur',
    dossier: 'robot-codeur',
    image: 'img/robot-codeur.png',
    pitch: 'Guide un petit robot jusqu\'à son étoile en lui écrivant un programme de flèches. Trois niveaux : Petits, Moyens, Grands.',
    controles: 'Souris, doigt ou clavier · 3 à 12 ans',
    tags: ['Logique', 'Programmation', 'Enfants'],
    ajoute: '2026-12-01',
    rubrique: 'Jeux de réflexion',
    etoilesCle: 'robot-codeur-stars', // clé localStorage des étoiles gagnées, pour les afficher sur la carte
  },
  {
    titre: 'Mémo-Constellations',
    dossier: 'memo-constellations',
    image: 'img/memo-constellations.png',
    pitch: 'Le ciel joue une mélodie d\'étoiles : rejoue-la, et les étoiles dessinent un animal. Trois niveaux : Petits, Moyens, Grands.',
    controles: 'Souris, doigt ou clavier · 3 à 12 ans',
    tags: ['Mémoire', 'Attention', 'Enfants'],
    ajoute: '2026-12-01',
    rubrique: 'Jeux de réflexion',
    etoilesCle: 'memo-constellations-album', // l'album garde une liste par âge
    etoilesMot: ['constellation trouvée', 'constellations trouvées'], // le mot du compteur, au singulier et au pluriel
  },
  {
    titre: 'La Balance du Marché',
    dossier: 'balance-du-marche',
    image: 'img/balance-du-marche.png',
    pitch: 'Aide Pico le hérisson à équilibrer sa balance : compter des pommes, additionner des poids, deviner un sac mystère.',
    controles: 'Souris, doigt ou clavier · 3 à 12 ans',
    tags: ['Calcul', 'Logique', 'Enfants'],
    ajoute: '2026-12-01',
    rubrique: 'Jeux de réflexion',
    etoilesCle: 'balance-du-marche-stars',
  },
  {
    titre: 'Le Jardin à Pousser',
    dossier: 'jardin-a-pousser',
    image: 'img/jardin-a-pousser.png',
    pitch: 'Aide Lila la lapine à pousser chaque pot jusqu\'au soleil pour faire éclore les fleurs. Retour illimité.',
    controles: 'Flèches, doigt ou souris · 3 à 12 ans',
    tags: ['Logique', 'Anticipation', 'Enfants'],
    ajoute: '2026-12-01',
    rubrique: 'Jeux de réflexion',
    etoilesCle: 'jardin-a-pousser-stars',
  },
  {
    titre: 'Mots en Fusée',
    dossier: 'mots-en-fusee',
    image: 'img/mots-en-fusee.png',
    pitch: 'Remets les lettres dans l\'ordre : chaque bonne lettre allume la fusée, la dernière la fait décoller.',
    controles: 'Souris, doigt ou clavier · 3 à 12 ans',
    tags: ['Lecture', 'Orthographe', 'Enfants'],
    ajoute: '2026-12-01',
    rubrique: 'Jeux de réflexion',
    etoilesCle: 'mots-en-fusee-stars',
  },
  {
    titre: 'Le Détective des Formes',
    dossier: 'detective-des-formes',
    image: 'img/detective-des-formes.png',
    pitch: 'Avec Hulotte la chouette, trouve la forme qui vient ensuite ou l\'intrus, puis découvre la règle à la loupe.',
    controles: 'Souris, doigt ou clavier · 3 à 12 ans',
    tags: ['Logique', 'Observation', 'Enfants'],
    ajoute: '2026-12-01',
    rubrique: 'Jeux de réflexion',
    etoilesCle: 'detective-des-formes-stars',
  },
  {
    titre: 'Les Tuyaux du Jardin',
    dossier: 'tuyaux-du-jardin',
    image: 'img/tuyaux-du-jardin.png',
    pitch: "Fais tourner les tuyaux de papier pour amener l’eau du puits jusqu’à chaque fleur. 15 niveaux en 3 jardins.",
    controles: 'Souris, doigt ou clavier · tous âges',
    tags: ['Casse-tête', 'Logique', 'Tous âges'],
    ajoute: '2026-12-02',
    rubrique: 'Casse-têtes',
    etoilesCle: 'tuyaux-du-jardin-stars',
    etoilesMot: ['niveau réussi', 'niveaux réussis'],
  },
];
