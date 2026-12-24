// PROTOTYPE - NOT FOR PRODUCTION
// Question: Le suspense entre la réponse et la révélation donne-t-il envie de refaire une partie ?
// Date: 2026-12-24
// n : niveau (1 accessible, 2 moyen, 3 difficile). r : les réponses, la bonne toujours en premier (le jeu les mélange).
// s : page de Wikipédia en français où la réponse a été contrôlée (evidence/sources.tsv).
(function (root) {
  const Q = [
    { n: 1, t: 'Géographie', q: 'Quelle est la capitale du Portugal ?', r: ['Lisbonne', 'Porto', 'Madrid', 'Coimbra'], e: "Lisbonne est bâtie sur l'estuaire du Tage.", s: 'Lisbonne' },
    { n: 1, t: 'Sport', q: "Au football, combien de joueurs chaque équipe a-t-elle sur le terrain au coup d'envoi ?", r: ['11', '9', '10', '12'], e: 'Onze joueurs, gardien compris.', s: 'Football' },
    { n: 1, t: 'Sciences', q: 'Quelle planète est la plus proche du Soleil ?', r: ['Mercure', 'Vénus', 'Mars', 'La Terre'], e: 'Mercure est aussi la plus petite planète du Système solaire.', s: 'Mercure (planète)' },
    { n: 1, t: 'Nature', q: 'Combien de pattes une araignée a-t-elle ?', r: ['8', '6', '10', '12'], e: "Les insectes, eux, en ont six.", s: 'Araignée' },
    { n: 1, t: 'Arts', q: 'Qui a peint la Joconde ?', r: ['Léonard de Vinci', 'Michel-Ange', 'Raphaël', 'Claude Monet'], e: 'Le tableau est exposé au musée du Louvre, à Paris.', s: 'La Joconde' },
    { n: 1, t: 'Nature', q: 'Quel est le plus grand animal vivant ?', r: ['La baleine bleue', "L'éléphant d'Afrique", 'Le requin-baleine', 'La girafe'], e: 'La baleine bleue est aussi appelée rorqual bleu.', s: 'Baleine bleue' },
    { n: 1, t: 'Histoire', q: 'Dans quel pays se trouve la pyramide de Khéops ?', r: ['En Égypte', 'Au Mexique', 'Au Soudan', 'Au Pérou'], e: 'Elle se dresse sur le plateau de Gizeh.', s: 'Pyramide de Khéops' },
    { n: 1, t: 'Sciences', q: "Quel gaz les plantes absorbent-elles dans l'air pour la photosynthèse ?", r: ['Le dioxyde de carbone', "L'oxygène", "L'azote", "L'hélium"], e: "Avec ce gaz, de l'eau et de la lumière, elles fabriquent des sucres.", s: 'Photosynthèse' },
    { n: 1, t: 'Littérature', q: 'Qui a écrit « Les Misérables » ?', r: ['Victor Hugo', 'Émile Zola', 'Alexandre Dumas', 'Jules Verne'], e: 'Le roman est paru en 1862.', s: 'Les Misérables' },
    { n: 1, t: 'Histoire', q: 'En quelle année un homme a-t-il marché sur la Lune pour la première fois ?', r: ['1969', '1959', '1975', '1981'], e: "Neil Armstrong, pendant la mission Apollo 11.", s: 'Apollo 11' },
    { n: 1, t: 'Musique', q: 'Combien de cordes un violon a-t-il ?', r: ['4', '3', '5', '6'], e: 'Elles sont accordées en sol, ré, la et mi.', s: 'Violon' },
    { n: 1, t: 'Cuisine', q: 'Quel fruit est la base du guacamole ?', r: ["L'avocat", 'La tomate', 'Le citron vert', 'La mangue'], e: 'Le guacamole est une préparation mexicaine.', s: 'Guacamole' },

    { n: 2, t: 'Géographie', q: "Quelle est la capitale de l'Australie ?", r: ['Canberra', 'Sydney', 'Melbourne', 'Perth'], e: 'Sydney est plus peuplée, mais la capitale est Canberra.', s: 'Canberra' },
    { n: 2, t: 'Sciences', q: "Combien d'os le squelette d'un adulte compte-t-il en général ?", r: ['206', '106', '306', '406'], e: 'À la naissance, on en a environ 270.', s: 'Squelette humain' },
    { n: 2, t: 'Sciences', q: 'Quel métal est liquide à température ambiante ?', r: ['Le mercure', 'Le plomb', "L'étain", 'Le zinc'], e: 'On le trouvait autrefois dans les thermomètres.', s: 'Mercure (chimie)' },
    { n: 2, t: 'Musique', q: 'Qui a composé « Les Quatre Saisons » ?', r: ['Antonio Vivaldi', 'Jean-Sébastien Bach', 'Wolfgang Amadeus Mozart', 'Frédéric Chopin'], e: 'Ce sont quatre concertos pour violon.', s: 'Les Quatre Saisons' },
    { n: 2, t: 'Histoire', q: 'En quelle année le mur de Berlin est-il tombé ?', r: ['1989', '1979', '1985', '1993'], e: 'Dans la nuit du 9 novembre 1989.', s: 'Mur de Berlin' },
    { n: 2, t: 'Sport', q: 'Quel pays a gagné la première Coupe du monde de football, en 1930 ?', r: ["L'Uruguay", 'Le Brésil', "L'Argentine", "L'Italie"], e: "L'Uruguay a battu l'Argentine en finale, à Montevideo.", s: 'Coupe du monde de football de 1930' },
    { n: 2, t: 'Géographie', q: "Dans quelle mer le Nil se jette-t-il ?", r: ['La mer Méditerranée', 'La mer Rouge', 'La mer Noire', "La mer d'Arabie"], e: 'Il y arrive par un large delta, au nord du Caire.', s: 'Nil' },
    { n: 2, t: 'Sciences', q: "Quel est le symbole chimique de l'or ?", r: ['Au', 'Or', 'Ag', 'Go'], e: "Au vient du latin aurum. Ag, c'est l'argent.", s: 'Or' },
    { n: 2, t: 'Nature', q: 'Combien de cœurs une pieuvre a-t-elle ?', r: ['3', '1', '2', '8'], e: "Et son sang est bleuté.", s: 'Pieuvre' },
    { n: 2, t: 'Arts', q: 'Qui a peint « Guernica » ?', r: ['Pablo Picasso', 'Salvador Dalí', 'Joan Miró', 'Francisco de Goya'], e: "Picasso l'a peint en 1937, après le bombardement de la ville.", s: 'Guernica (Picasso)' },
    { n: 2, t: 'Cinéma', q: 'Qui a réalisé le film « Les Temps modernes » ?', r: ['Charlie Chaplin', 'Buster Keaton', 'Alfred Hitchcock', 'Fritz Lang'], e: 'Chaplin y joue aussi le rôle principal. Le film date de 1936.', s: 'Les Temps modernes (film)' },
    { n: 2, t: 'Géographie', q: 'Quelle est la monnaie du Japon ?', r: ['Le yen', 'Le yuan', 'Le won', 'Le baht'], e: 'Il a été créé en 1871.', s: 'Yen' },
    { n: 2, t: 'Nature', q: 'De quelle famille de plantes la vanille vient-elle ?', r: ['Les orchidées', 'Les cactus', 'Les palmiers', 'Les rosiers'], e: "La gousse est le fruit d'une orchidée grimpante.", s: 'Vanille' },
    { n: 2, t: 'Jeux', q: 'Combien de cases un échiquier a-t-il ?', r: ['64', '49', '81', '100'], e: 'Huit rangées de huit cases.', s: 'Échiquier' },
    { n: 2, t: 'Sciences', q: 'Qui a découvert la pénicilline en 1928 ?', r: ['Alexander Fleming', 'Louis Pasteur', 'Marie Curie', 'Robert Koch'], e: 'Fleming était britannique. Le médicament est utilisé depuis 1941.', s: 'Pénicilline' },
    { n: 2, t: 'Histoire', q: 'Quel pays a offert la statue de la Liberté aux États-Unis ?', r: ['La France', 'Le Royaume-Uni', "L'Italie", "L'Espagne"], e: "Le sculpteur est Auguste Bartholdi.", s: 'Statue de la Liberté' },

    { n: 3, t: 'Géographie', q: 'Quelle est la capitale du Kazakhstan ?', r: ['Astana', 'Almaty', 'Tachkent', 'Bichkek'], e: 'La ville a porté le nom de Noursoultan de 2019 à 2022.', s: 'Astana' },
    { n: 3, t: 'Sciences', q: 'Quel métal a pour symbole chimique W ?', r: ['Le tungstène', 'Le titane', 'Le vanadium', 'Le zirconium'], e: 'Le W vient de wolfram, son autre nom.', s: 'Tungstène' },
    { n: 3, t: 'Histoire', q: 'En quelle année les Ottomans ont-ils pris Constantinople ?', r: ['1453', '1204', '1492', '1571'], e: "Cette prise marque la fin de l'Empire byzantin.", s: 'Chute de Constantinople' },
    { n: 3, t: 'Littérature', q: 'Qui a écrit « Cent ans de solitude » ?', r: ['Gabriel García Márquez', 'Jorge Luis Borges', 'Pablo Neruda', 'Mario Vargas Llosa'], e: "L'auteur est colombien. Le roman est paru en 1967.", s: 'Cent ans de solitude' },
    { n: 3, t: 'Géographie', q: 'Quel est le lac le plus profond du monde ?', r: ['Le lac Baïkal', 'Le lac Tanganyika', 'Le lac Victoria', 'Le lac Supérieur'], e: 'Il est en Sibérie et dépasse 1 600 mètres de profondeur.', s: 'Lac Baïkal' },
    { n: 3, t: 'Histoire', q: "Qui est la première femme à être allée dans l'espace ?", r: ['Valentina Terechkova', 'Sally Ride', 'Svetlana Savitskaïa', 'Claudie Haigneré'], e: 'La cosmonaute soviétique a volé en juin 1963.', s: 'Valentina Terechkova' },
    { n: 3, t: 'Sciences', q: 'Combien de temps la lumière du Soleil met-elle environ pour arriver sur Terre ?', r: ['8 minutes', '8 secondes', '1 heure', '1 jour'], e: 'La Terre est à environ 150 millions de kilomètres du Soleil.', s: 'Soleil' },
    { n: 3, t: 'Musique', q: 'Qui a composé le « Boléro » créé à Paris en 1928 ?', r: ['Maurice Ravel', 'Claude Debussy', 'Georges Bizet', 'Erik Satie'], e: "C'était à l'origine une musique de ballet.", s: 'Boléro (Ravel)' },
    { n: 3, t: 'Sciences', q: 'Quel est le plus petit os du corps humain ?', r: ["L'étrier", "L'enclume", 'Le marteau', 'La rotule'], e: "Il se trouve dans l'oreille.", s: 'Stapès' },
    { n: 3, t: 'Géographie', q: "Avec ses territoires d'outre-mer, quel pays a le plus de fuseaux horaires ?", r: ['La France', 'La Russie', 'Les États-Unis', 'Le Royaume-Uni'], e: "La France s'étend sur 12 fuseaux, sans compter la Terre Adélie.", s: 'Heure en France' },
    { n: 3, t: 'Sport', q: "Quelle est la distance officielle d'un marathon ?", r: ['42,195 km', '40,000 km', '41,850 km', '43,500 km'], e: "Elle a été fixée d'après le parcours des Jeux de Londres de 1908.", s: 'Marathon (sport)' },
    { n: 3, t: 'Techniques', q: 'Qui a inventé le World Wide Web ?', r: ['Tim Berners-Lee', 'Vint Cerf', 'Bill Gates', 'Steve Jobs'], e: "Il l'a inventé au CERN, en 1989-1990.", s: 'World Wide Web' },
  ];
  Q.forEach((x, i) => { x.id = i + 1; });
  if (typeof module !== 'undefined') module.exports = Q; else root.QUESTIONS = Q;
})(this);
