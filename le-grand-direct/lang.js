// PROTOTYPE - NOT FOR PRODUCTION
// Question: Le suspense entre la réponse et la révélation donne-t-il envie de refaire une partie ?
// Date: 2026-12-25
// Every word the game shows, in French, English and Arabic. Phones exchange the French questions; each
// one translates them for its own player (say), so friends can share a room in different languages.
(function (root) {
  const iso = s => '\u2066' + s + '\u2069'; // keeps a name, a code or a signed number in its own direction inside a sentence
  const WORDS = {
    fr: {
      tab: 'FR', rtl: false, thousands: '\u202f',
      page: 'Le Grand Direct, un quiz en dix questions', catalogue: 'Catalogue', yourName: 'Ton prénom', roomCodeLabel: 'Code du salon',
      heroes: ['Le renard', 'Le robot', 'Le hibou', 'La pieuvre', 'Le cactus', 'La girafe'], bots: ['Rusé', 'Boulon', 'Hulotte', 'Tentacule', 'Piquant', 'Zéphyr'],
      levels: ['Débutant', 'Malin', 'Expert'], me: 'Toi', meTag: 'TOI', cpuTag: 'ORDI', cpu: n => `${n} (ordi)`, player: 'Joueur', away: 'Absent',
      places: ['', 'Tu remportes la partie !', 'Tu finis deuxième', 'Tu finis troisième', 'Tu finis quatrième', 'Tu finis cinquième', 'Tu finis sixième', 'Tu finis septième', 'Tu finis huitième'],
      slogan: 'Dix questions, un seul gagnant', sloganWide: 'Dix questions, un seul gagnant, seul ou entre amis', yourHero: 'Ton candidat',
      invited: c => `Tu es invité dans le salon ${c}`, joinGame: 'Rejoindre la partie', cpuLevel: 'Niveau des ordinateurs, si tu joues seul', withFriends: 'Avec mes amis', alone: 'Jouer seul',
      keys: inv => `Entrée : ${inv ? 'rejoindre' : 'jouer seul'}   ·   1 à 4 : répondre   ·   P : pause   ·   M : son`, best: n => `Record ${n}`,
      friends: 'Jouer avec mes amis', friendsSub: 'Chacun sur son téléphone, de 2 à 8 joueurs', opening: 'Ouverture du salon...', joining: c => `Connexion au salon ${c}...`, cancel: 'Annuler',
      create: 'Créer un salon', orCode: 'ou entre le code reçu', join: 'Rejoindre', back: 'Retour',
      code: 'Code du salon', sendLink: 'Envoyer le lien', copyLink: 'Copier le lien', copyCode: 'Copier le code', linkCopied: 'Lien copié', codeCopied: 'Code copié', giveCode: 'Donne ce code à tes amis.',
      invite: c => `Rejoins ma partie du Grand Direct, code ${c}`, inRoom: n => `${n} joueurs dans le salon`, nobody: 'Les prénoms de tes amis vont s\'afficher ici', meHost: 'Toi, hôte', host: 'Hôte', theHost: 'L\'hôte',
      launch: 'Lancer la partie', needTwo: 'Il faut au moins deux joueurs pour lancer.', running: 'Une partie est en cours. Tu joueras la prochaine.', soon: n => `${n} va lancer la partie. Garde ton téléphone allumé.`,
      quit: 'Quitter', scan: 'Scanne pour rejoindre la partie', closeQr: c => `Code ${c}   ·   touche pour fermer`,
      openFailed: 'Le salon n\'a pas pu s\'ouvrir. Vérifie ta connexion, puis réessaie.', fourLetters: 'Le code du salon a quatre lettres.', noRoom: c => `Aucun salon ouvert avec le code ${c}.`, noNetwork: 'La connexion n\'a pas abouti. Essaie un autre réseau, Wi-Fi ou mobile.',
      full: 'Ce salon est complet : huit joueurs au plus.', closed: 'L\'hôte a fermé le salon.', lostRoom: 'La connexion avec le salon est perdue.', waitHost: 'On attend le téléphone de l\'hôte...', retry: 'Connexion perdue, on réessaie...',
      lastQuestion: 'Dernière question', questionOf: (i, n) => `Question ${i} sur ${n}`, last: 'Dernière', question: 'Question', of: (i, n) => `${i} sur ${n}`,
      well: n => `Bien joué, +${n} points`, late: 'Trop tard, tu n\'as pas répondu', missed: 'Raté, ce n\'est pas ça',
      found: n => n === 0 ? 'Personne n\'a trouvé.' : n === 1 ? 'Une seule bonne réponse sur le plateau.' : `${n} bonnes réponses sur le plateau.`,
      noted: 'C\'est noté. On attend les autres.', tapIt: 'Touche ta réponse. Vite, c\'est plus de points.', notedWide: 'C\'est noté. Les autres répondent, leurs choix restent cachés.', tapWide: 'Clique ou tape 1 à 4. Plus tu réponds vite, plus tu marques.',
      next: 'Suite', enter: 'Entrée', soonAnswers: 'Les réponses arrivent...', suspense: 'Et la bonne réponse est...', finalBoard: 'Classement final', boardAfter: n => `Classement après ${n} question${n > 1 ? 's' : ''}`, board: 'Classement',
      leaveAsk: 'Quitter la partie ?', leaveHost: 'Elle s\'arrête pour tout le monde.', leaveGuest: 'Les autres continuent sans toi.', stay: 'Rester', pause: 'Pause', hidden: 'La question est cachée jusqu\'à la reprise.', resume: 'Reprendre', leaveGame: 'Quitter la partie',
      pts: n => `${n} pts`, total: (r, n, s) => `${r} bonne${r > 1 ? 's' : ''} réponse${r > 1 ? 's' : ''} sur ${n}   ·   ${s} points`, record: 'ton record', hostAgain: 'L\'hôte peut lancer la revanche', again: 'Revanche', againKey: 'Revanche (Entrée)', room: 'Salon', change: 'Changer',
      themes: {},
    },
    en: {
      tab: 'EN', rtl: false, thousands: ',',
      page: 'Le Grand Direct, a ten-question quiz', catalogue: 'All games', yourName: 'Your name', roomCodeLabel: 'Room code',
      heroes: ['The fox', 'The robot', 'The owl', 'The octopus', 'The cactus', 'The giraffe'], bots: ['Foxy', 'Bolt', 'Hoot', 'Inky', 'Spike', 'Breeze'],
      levels: ['Beginner', 'Clever', 'Expert'], me: 'You', meTag: 'YOU', cpuTag: 'CPU', cpu: n => `${n} (CPU)`, player: 'Player', away: 'Away',
      places: ['', 'You win the game!', 'You finish second', 'You finish third', 'You finish fourth', 'You finish fifth', 'You finish sixth', 'You finish seventh', 'You finish eighth'],
      slogan: 'Ten questions, only one winner', sloganWide: 'Ten questions, only one winner, alone or with friends', yourHero: 'Your contestant',
      invited: c => `You are invited to room ${c}`, joinGame: 'Join the game', cpuLevel: 'Computer level, if you play alone', withFriends: 'With friends', alone: 'Play alone',
      keys: inv => `Enter: ${inv ? 'join' : 'play alone'}   ·   1 to 4: answer   ·   P: pause   ·   M: sound`, best: n => `Best ${n}`,
      friends: 'Play with friends', friendsSub: 'Each on their own phone, 2 to 8 players', opening: 'Opening the room...', joining: c => `Joining room ${c}...`, cancel: 'Cancel',
      create: 'Create a room', orCode: 'or enter the code you were given', join: 'Join', back: 'Back',
      code: 'Room code', sendLink: 'Send the link', copyLink: 'Copy the link', copyCode: 'Copy the code', linkCopied: 'Link copied', codeCopied: 'Code copied', giveCode: 'Give this code to your friends.',
      invite: c => `Join my game of Le Grand Direct, code ${c}`, inRoom: n => `${n} players in the room`, nobody: 'Your friends\' names will show up here', meHost: 'You, host', host: 'Host', theHost: 'The host',
      launch: 'Start the game', needTwo: 'You need at least two players to start.', running: 'A game is in progress. You will play in the next one.', soon: n => `${n} is about to start the game. Keep your phone on.`,
      quit: 'Leave', scan: 'Scan to join the game', closeQr: c => `Code ${c}   ·   tap to close`,
      openFailed: 'The room could not be opened. Check your connection and try again.', fourLetters: 'A room code has four letters.', noRoom: c => `There is no open room with code ${c}.`, noNetwork: 'The connection failed. Try another network, Wi-Fi or mobile.',
      full: 'This room is full, with eight players at most.', closed: 'The host closed the room.', lostRoom: 'The connection to the room was lost.', waitHost: 'Waiting for the host\'s phone...', retry: 'Connection lost, trying again...',
      lastQuestion: 'Last question', questionOf: (i, n) => `Question ${i} of ${n}`, last: 'Last one', question: 'Question', of: (i, n) => `${i} of ${n}`,
      well: n => `Well done, +${n} points`, late: 'Too late, you did not answer', missed: 'Wrong, that is not it',
      found: n => n === 0 ? 'Nobody got it.' : n === 1 ? 'Only one right answer on the set.' : `${n} right answers on the set.`,
      noted: 'Got it. Waiting for the others.', tapIt: 'Tap your answer. Faster means more points.', notedWide: 'Got it. The others are answering, their choices stay hidden.', tapWide: 'Click or press 1 to 4. The faster you answer, the more you score.',
      next: 'Next', enter: 'Enter', soonAnswers: 'The answers are coming...', suspense: 'And the right answer is...', finalBoard: 'Final standings', boardAfter: n => `Standings after ${n} question${n > 1 ? 's' : ''}`, board: 'Standings',
      leaveAsk: 'Leave the game?', leaveHost: 'It will end for everyone.', leaveGuest: 'The others will go on without you.', stay: 'Stay', pause: 'Paused', hidden: 'The question is hidden until you resume.', resume: 'Resume', leaveGame: 'Leave the game',
      pts: n => `${n} pts`, total: (r, n, s) => `${r} right answer${r === 1 ? '' : 's'} out of ${n}   ·   ${s} points`, record: 'your best', hostAgain: 'The host can start a rematch', again: 'Rematch', againKey: 'Rematch (Enter)', room: 'Room', change: 'Change',
      themes: { 'Football': 'Football', 'Géographie': 'Geography', 'Histoire': 'History', 'Culture générale': 'General knowledge' },
    },
    ar: {
      tab: 'عربي', rtl: true, thousands: '\u202f',
      page: 'Le Grand Direct، مسابقة من عشرة أسئلة', catalogue: 'كل الألعاب', yourName: 'اسمك', roomCodeLabel: 'رمز الغرفة',
      heroes: ['الثعلب', 'الروبوت', 'البومة', 'الأخطبوط', 'الصبار', 'الزرافة'], bots: ['مكّار', 'برغي', 'بومة', 'أخطبوط', 'شوكة', 'نسيم'],
      levels: ['مبتدئ', 'ذكي', 'خبير'], me: 'أنت', meTag: 'أنت', cpuTag: 'حاسوب', cpu: n => `${iso(n)} (حاسوب)`, player: 'لاعب', away: 'غائب',
      places: ['', 'فزت بالمباراة!', 'أنهيت في المركز الثاني', 'أنهيت في المركز الثالث', 'أنهيت في المركز الرابع', 'أنهيت في المركز الخامس', 'أنهيت في المركز السادس', 'أنهيت في المركز السابع', 'أنهيت في المركز الثامن'],
      slogan: 'عشرة أسئلة وفائز واحد', sloganWide: 'عشرة أسئلة وفائز واحد، وحدك أو مع أصدقائك', yourHero: 'اختر شخصيتك',
      invited: c => `أنت مدعو إلى الغرفة ${iso(c)}`, joinGame: 'انضم إلى اللعبة', cpuLevel: 'مستوى الحاسوب إذا لعبت وحدك', withFriends: 'مع أصدقائي', alone: 'ألعب وحدي',
      keys: inv => `${iso('Enter')}: ${inv ? 'انضمام' : 'اللعب وحدك'}   ·   1 إلى 4: إجابة   ·   ${iso('P')}: توقف   ·   ${iso('M')}: الصوت`, best: n => `أفضل نتيجة ${n}`,
      friends: 'اللعب مع الأصدقاء', friendsSub: 'كل لاعب على هاتفه، من 2 إلى 8 لاعبين', opening: 'جارٍ فتح الغرفة...', joining: c => `جارٍ الاتصال بالغرفة ${iso(c)}...`, cancel: 'إلغاء',
      create: 'أنشئ غرفة', orCode: 'أو أدخل الرمز الذي وصلك', join: 'انضمام', back: 'رجوع',
      code: 'رمز الغرفة', sendLink: 'أرسل الرابط', copyLink: 'انسخ الرابط', copyCode: 'انسخ الرمز', linkCopied: 'تم نسخ الرابط', codeCopied: 'تم نسخ الرمز', giveCode: 'أعطِ هذا الرمز لأصدقائك.',
      invite: c => `انضم إلى لعبتي في Le Grand Direct، الرمز ${c}`, inRoom: n => n === 2 ? 'لاعبان في الغرفة' : `${n} لاعبين في الغرفة`, nobody: 'ستظهر أسماء أصدقائك هنا', meHost: 'أنت، المضيف', host: 'المضيف', theHost: 'المضيف',
      launch: 'ابدأ اللعبة', needTwo: 'يلزم لاعبان على الأقل للبدء.', running: 'هناك مباراة جارية. ستلعب في المباراة القادمة.', soon: n => `سيبدأ ${iso(n)} اللعبة قريبًا. أبقِ هاتفك مفتوحًا.`,
      quit: 'خروج', scan: 'امسح الرمز للانضمام إلى اللعبة', closeQr: c => `الرمز ${iso(c)}   ·   المس للإغلاق`,
      openFailed: 'تعذّر فتح الغرفة. تحقق من اتصالك ثم أعد المحاولة.', fourLetters: 'رمز الغرفة من أربعة أحرف لاتينية.', noRoom: c => `لا توجد غرفة مفتوحة بالرمز ${iso(c)}.`, noNetwork: 'فشل الاتصال. جرّب شبكة أخرى، واي فاي أو بيانات الهاتف.',
      full: 'هذه الغرفة ممتلئة، والحد الأقصى ثمانية لاعبين.', closed: 'أغلق المضيف الغرفة.', lostRoom: 'انقطع الاتصال بالغرفة.', waitHost: 'في انتظار هاتف المضيف...', retry: 'انقطع الاتصال، نعيد المحاولة...',
      lastQuestion: 'السؤال الأخير', questionOf: (i, n) => `السؤال ${i} من ${n}`, last: 'الأخير', question: 'السؤال', of: (i, n) => `${i} من ${n}`,
      well: n => `أحسنت، ${iso('+' + n)} نقطة`, late: 'فات الأوان، لم تُجب', missed: 'إجابة خاطئة',
      found: n => n === 0 ? 'لم يعرفها أحد.' : n === 1 ? 'إجابة صحيحة واحدة فقط.' : n === 2 ? 'إجابتان صحيحتان.' : `${n} إجابات صحيحة.`,
      noted: 'تم تسجيل إجابتك. ننتظر الآخرين.', tapIt: 'المس إجابتك. السرعة تمنحك نقاطًا أكثر.', notedWide: 'تم تسجيل إجابتك. الآخرون يجيبون، وتبقى اختياراتهم مخفية.', tapWide: 'انقر أو اضغط من 1 إلى 4. كلما أجبت أسرع، ربحت نقاطًا أكثر.',
      next: 'التالي', enter: 'Enter', soonAnswers: 'الإجابات قادمة...', suspense: 'والإجابة الصحيحة هي...', finalBoard: 'الترتيب النهائي', boardAfter: n => `الترتيب بعد السؤال ${n}`, board: 'الترتيب',
      leaveAsk: 'هل تريد الخروج من المباراة؟', leaveHost: 'ستنتهي المباراة للجميع.', leaveGuest: 'سيواصل الآخرون من دونك.', stay: 'البقاء', pause: 'توقف مؤقت', hidden: 'السؤال مخفي حتى تعود إلى اللعب.', resume: 'متابعة', leaveGame: 'الخروج من المباراة',
      pts: n => `${n} نقطة`, total: (r, n, s) => `الإجابات الصحيحة: ${r} من ${n}   ·   النقاط: ${s}`, record: 'أفضل نتيجة لك', hostAgain: 'يمكن للمضيف بدء مباراة جديدة', again: 'مباراة جديدة', againKey: 'مباراة جديدة', room: 'الغرفة', change: 'تغيير',
      themes: { 'Football': 'كرة القدم', 'Géographie': 'الجغرافيا', 'Histoire': 'التاريخ', 'Culture générale': 'ثقافة عامة' },
    },
  };
  // The language: ?lang= in the address, then the one chosen before, then the phone's own; English for the others.
  const pick = (...wishes) => { for (const w of wishes) { const k = String(w || '').slice(0, 2).toLowerCase(); if (WORDS[k]) return k; } return 'en'; };
  // A question as sent by the host, in the player's language. One this phone does not know stays in French.
  function translator(all, sets) {
    const known = new Map(all.map((q, i) => [q.q, { q, i }]));
    return (question, lang) => {
      if (lang === 'fr') return question;
      const theme = WORDS[lang].themes[question.theme] || question.theme, k = known.get(question.text), t = k && sets[lang][k.i];
      if (!t) return { ...question, theme };
      return { ...question, theme, text: t[0], options: question.options && question.options.map(o => t[1][k.q.r.indexOf(o)] ?? o), why: question.why && t[2] };
    };
  }
  const api = { WORDS, pick, translator };
  if (typeof module !== 'undefined') module.exports = api; else root.LANG = api;
})(this);
