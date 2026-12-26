import {
  AiDifficulty,
  CardBackStyle,
  CardFaceStyle,
  Language,
  Rank,
  Seat,
  Suit,
  TopTrumpMode,
  TrumpRevealStyle,
} from '../game/types';

export interface Translations {
  appTitle: string;
  teamYou: string;
  teamOpponents: string;
  seatNames: Record<Seat, string>;
  round: string;
  penalty: string;
  points: string;
  tricks: string;
  trump: string;
  topTrumpName: Record<TopTrumpMode, string>;
  topTrumpBadge: Record<TopTrumpMode, string>;
  eggsBadge: string;
  yourTurn: string;
  waitingFor: (name: string) => string;
  trickWonBy: (name: string, pts: number) => string;
  queenCaughtBanner: (catcher: string, topMode: TopTrumpMode) => string;
  rules: string;
  settings: string;
  newMatch: string;
  nextRound: string;
  playAgain: string;
  close: string;
  roundOverTitle: string;
  matchOverWinTitle: string;
  matchOverLoseTitle: string;
  matchOverWinDesc: string;
  matchOverLoseDesc: string;
  reasonNormal: string;
  reasonUnder30: string;
  reasonShutout: string;
  reasonEggs: string;
  reasonQueenCaught: (topMode: TopTrumpMode) => string;
  penaltyAdded: (teamName: string, amount: number) => string;
  eggsCarriedText: (bonus: number) => string;

  // Trump selection & 3 reveal styles
  firstTrumpYourTitle: string;
  firstTrumpYourDesc: string;
  firstTrumpAiBanner: (name: string) => string;
  chooseStyleYourTitle: string;
  chooseStyleYourDesc: string;
  chooseStyleAiBanner: (name: string) => string;
  revealStyleTitle: Record<TrumpRevealStyle, string>;
  revealStyleDesc: Record<TrumpRevealStyle, string>;
  revealInProgress: (name: string, styleName: string) => string;
  revealOpeningTitle: (name: string) => string;
  revealHighCardTag: string;
  revealNormalCardTag: string;
  revealRedealBanner: string;
  revealRedealQueenBanner: string;
  revealRedealTopTrumpBanner: (mode: TopTrumpMode) => string;
  revealReshuffleCardTag: string;
  revealBlindYourTitle: string;
  revealBlindYourDesc: string;
  revealBlindAiWait: (name: string) => string;
  revealDecidedBanner: (suitName: string) => string;
  dominantSuitLabel: string;
  startRoundBtn: string;
  redealNowBtn: string;

  // Single-trump partner swap
  swapHumanOfferTitle: string;
  swapHumanOfferDesc: string;
  swapGiveToPartnerBtn: string;
  swapKeepBtn: string;
  swapPartnerOfferTitle: (partnerName: string) => string;
  swapPartnerOfferDesc: string;
  swapTakeTrumpBtn: string;
  swapDeclineBtn: string;
  swapPickReturnTitle: string;
  swapPickReturnDesc: string;
  swapResultTeamATitle: string;
  swapGaveLabel: string;
  swapReceivedLabel: string;
  swapResultOpponents: (giver: string, receiver: string) => string;
  swapContinueBtn: string;

  // Settings
  settingsTitle: string;
  settingsSectionAppearance: string;
  settingsSectionRules: string;
  settingsSectionGameplay: string;
  settingCardFace: string;
  settingCardBack: string;
  cardFaceLabels: Record<CardFaceStyle, string>;
  cardBackLabels: Record<CardBackStyle, string>;
  settingTopTrump: string;
  settingTopTrumpSeven: string;
  settingTopTrumpSix: string;
  settingTopTrumpNote: string;
  settingTrumpSelectionMode: string;
  settingTrumpModeOpenAlways: string;
  settingTrumpModeChoose3: string;
  settingSingleTrumpSwap: string;
  settingSingleTrumpSwapDesc: string;
  settingEven30: string;
  settingEven30Penalty4: string;
  settingEven30Penalty2: string;
  settingQueenCatch: string;
  settingQueenCatchDesc: (topMode: TopTrumpMode) => string;
  settingAiDifficulty: string;
  aiDifficultyLabels: Record<AiDifficulty, string>;
  settingAiSpeed: string;
  speedFast: string;
  speedNormal: string;
  speedRelaxed: string;
  settingLanguage: string;

  // Rules Modal
  rulesTitle: string;
  rulesOverviewTitle: string;
  rulesOverviewBody: string;
  rulesTrumpSelectionTitle: string;
  rulesTrumpSelectionBullets: string[];
  rulesTrumpsTitle: (count: number) => string;
  rulesTrumpsNote: (topMode: TopTrumpMode) => string;
  rulesPointsTitle: string;
  rulesPointsBody: string;
  rulesScoringTitle: string;
  rulesScoringBullets: (topMode: TopTrumpMode, even30Is4: boolean) => string[];

  suitNames: Record<Suit, string>;
  rankShort: Record<Rank, string>;
  cardsLeft: (n: number) => string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  ru: {
    appTitle: 'Козёл',
    teamYou: 'Ваша пара',
    teamOpponents: 'Соперники',
    seatNames: {
      0: 'Вы',
      1: 'Иван',
      2: 'Напарник',
      3: 'Ольга',
    },
    round: 'Кон',
    penalty: 'Штраф',
    points: 'Очки',
    tricks: 'Взятки',
    trump: 'Козырь',
    topTrumpName: {
      seven: 'Кочерга',
      six: 'Шаха',
    },
    topTrumpBadge: {
      seven: '♣7★',
      six: '♣6★',
    },
    eggsBadge: 'Яйца',
    yourTurn: 'Ваш ход',
    waitingFor: (name) => `Ходит ${name}…`,
    trickWonBy: (name, pts) => `Взятка: ${name} (+${pts})`,
    queenCaughtBanner: (catcher, mode) =>
      `${mode === 'six' ? '♣6 Шаха' : '♣7 Кочерга'} поймала ♣Д! (${catcher})`,
    rules: 'Правила',
    settings: 'Настройки',
    newMatch: 'Новая партия',
    nextRound: 'Следующий кон',
    playAgain: 'Сыграть снова',
    close: 'Закрыть',
    roundOverTitle: 'Итоги кона',
    matchOverWinTitle: 'Победа!',
    matchOverLoseTitle: 'Вы — Козёл!',
    matchOverWinDesc: 'Соперники набрали 12 штрафных очков и проиграли партию.',
    matchOverLoseDesc: 'Ваша пара набрала 12 штрафных очков. Попробуйте отыграться!',
    reasonNormal: 'Обычный проигрыш (< 60 очков)',
    reasonUnder30: 'Меньше 30 очков (×2)',
    reasonShutout: 'Всухую — 0 взяток!',
    reasonEggs: 'Ничья 60 : 60 — «Яйца»!',
    reasonQueenCaught: (mode) =>
      `${mode === 'six' ? '♣6 Шаха' : '♣7 Кочерга'} поймала ♣Д соперника!`,
    penaltyAdded: (teamName, amount) => `${teamName}: +${amount} штр.`,
    eggsCarriedText: (bonus) =>
      `На следующий кон перенесено +${bonus} штр. («Яйца»)`,

    firstTrumpYourTitle: 'У вас ♣Валет — выберите козырь!',
    firstTrumpYourDesc:
      'В первом кону игрок с трефовым валетом назначает козырную масть и делает первый ход.',
    firstTrumpAiBanner: (name) => `${name} держит ♣Валет и выбирает козырь…`,
    chooseStyleYourTitle: 'Ваш черёд выбирать козырь',
    chooseStyleYourDesc: 'Выберите способ определения козырной масти для этого кона:',
    chooseStyleAiBanner: (name) => `${name} выбирает способ вскрытия козыря…`,
    revealStyleTitle: {
      openTop: '1. Открыть верхнюю карту',
      blindThree: '2. 3 карты втёмную',
      fourTableCards: '3. 4 открытые карты на стол',
    },
    revealStyleDesc: {
      openTop: 'Открываем карту сверху: если не В/Д — это козырь; иначе ещё одна (3 В/Д = пересдача).',
      blindThree: 'Берёте 3 карты и сами объявляете любую козырную масть.',
      fourTableCards: 'По очереди 1 открытая + 7 карт каждому игроку; 4 карты на столе решают козырь.',
    },
    revealInProgress: (name, styleName) => `${name}: ${styleName}`,
    revealOpeningTitle: (name) => `Открытие козыря · ${name}`,
    revealHighCardTag: 'Старшая → ещё',
    revealNormalCardTag: 'Главная масть!',
    revealRedealBanner: '3 старшие карты! Перетасовка колоды…',
    revealRedealQueenBanner: 'Открыта ♣Дама — перетасовка колоды!',
    revealRedealTopTrumpBanner: (mode) =>
      `Открыта ${mode === 'six' ? '♣6 Шаха' : '♣7 Кочерга'} — перетасовка колоды!`,
    revealReshuffleCardTag: 'Перетасовка!',
    revealBlindYourTitle: 'Ваши 3 карты — выберите козырь',
    revealBlindYourDesc: 'Оцените первые 3 карты и объявите козырную масть.',
    revealBlindAiWait: (name) => `${name} смотрит 3 карты и выбирает козырь…`,
    revealDecidedBanner: (suitName) => `Главная масть: ${suitName}`,
    dominantSuitLabel: 'Козырь',
    startRoundBtn: 'Играть',
    redealNowBtn: 'Перетасовать',

    swapHumanOfferTitle: 'У вас 1 козырь — отдать напарнику?',
    swapHumanOfferDesc:
      'Вы можете отдать свой единственный козырь напарнику, а он вернёт вам 1 некозырную карту.',
    swapGiveToPartnerBtn: 'Отдать напарнику',
    swapKeepBtn: 'Оставить себе',
    swapPartnerOfferTitle: (partnerName) =>
      `${partnerName} отдаёт последний козырь!`,
    swapPartnerOfferDesc:
      'Заберите единственный козырь напарника и отдайте ему 1 некозырную карту взамен.',
    swapTakeTrumpBtn: 'Забрать козырь',
    swapDeclineBtn: 'Не надо',
    swapPickReturnTitle: 'Выберите карту для напарника',
    swapPickReturnDesc:
      'Нажмите на любую некозырную карту в вашей руке, чтобы отдать её напарнику.',
    swapResultTeamATitle: 'Обмен с напарником',
    swapGaveLabel: 'Вы отдали',
    swapReceivedLabel: 'Вы получили',
    swapResultOpponents: (giver, receiver) =>
      `${giver} отдал последний козырь игроку ${receiver}`,
    swapContinueBtn: 'Играть',

    settingsTitle: 'Настройки',
    settingsSectionAppearance: 'Внешний вид карт',
    settingsSectionRules: 'Правила игры',
    settingsSectionGameplay: 'ИИ и интерфейс',
    settingCardFace: 'Стиль карт',
    settingCardBack: 'Рубашка карт',
    cardFaceLabels: {
      classic: 'Классика',
      russian: 'Атласная',
      minimal: 'Яркая',
    },
    cardBackLabels: {
      crimson: 'Бордо',
      navy: 'Синяя',
      emerald: 'Изумруд',
      obsidian: 'Ночь',
    },
    settingTopTrump: 'Старший козырь',
    settingTopTrumpSeven: '♣7 Кочерга',
    settingTopTrumpSix: '♣6 Шаха',
    settingTopTrumpNote: 'Применяется с нового кона или новой партии.',
    settingTrumpSelectionMode: 'Определение козыря',
    settingTrumpModeOpenAlways: 'Открытие карты',
    settingTrumpModeChoose3: 'Выбор из 3 стилей',
    settingSingleTrumpSwap: 'Отдача последнего козыря',
    settingSingleTrumpSwapDesc:
      'Игрок с 1 козырем может передать его напарнику в обмен на 1 карту',
    settingEven30: 'При счёте ровно 30 / 90',
    settingEven30Penalty4: '30 = +4 штр. (строго >30)',
    settingEven30Penalty2: '30 = +2 штр. (30 спасает)',
    settingQueenCatch: 'Поимка ♣Д старшим козырем',
    settingQueenCatchDesc: (mode) =>
      `Если ${mode === 'six' ? '♣6 Шаха' : '♣7 Кочерга'} бьёт ♣Д соперника в одной взятке, кон сразу заканчивается (+4 штр.)`,
    settingAiDifficulty: 'Сложность ИИ',
    aiDifficultyLabels: {
      easy: 'Лёгкий',
      medium: 'Средний',
      hard: 'Сложный',
    },
    settingAiSpeed: 'Скорость ботов',
    speedFast: 'Быстро',
    speedNormal: 'Обычно',
    speedRelaxed: 'Спокойно',
    settingLanguage: 'Язык / Language',

    rulesTitle: 'Правила игры «Козёл»',
    rulesOverviewTitle: 'Основы (4 игрока, 2 на 2)',
    rulesOverviewBody:
      'Играют колодой из 32 карт по 8 карт каждому. Вы и Напарник (сверху) играете против пары слева и справа. Нужно ходить в масть захода; если масти нет — можно бить козырем или скинуть любую карту.',
    rulesTrumpSelectionTitle: 'Выбор козыря',
    rulesTrumpSelectionBullets: [
      '1-й кон: игрок с ♣Валетом выбирает козырную масть и ходит первым.',
      'Далее право выбора переходит по часовой стрелке, и игрок выбирает 1 из 3 способов:',
      '① Открыть верхнюю карту (если В/Д — тянем ещё; 3 В/Д подряд = пересдача).',
      '② 3 карты втёмную — игрок смотрит 3 карты и сам назначает козырь.',
      '③ 4 карты на стол — по очереди 1 открытая + 7 карт каждому игроку; 4 открытые карты определяют козырь.',
    ],
    rulesTrumpsTitle: (count) => `Козыри кона (${count} шт., от старшего к младшему)`,
    rulesTrumpsNote: (mode) =>
      `Все Дамы, все Валеты и ${mode === 'six' ? '♣6 (Шаха)' : '♣7 (Кочерга)'} всегда козыри, независимо от выбранной масти.`,
    rulesPointsTitle: 'Стоимость карт (всего 120 очков)',
    rulesPointsBody:
      'Туз — 11 · Десятка — 10 · Король — 4 · Дама — 3 · Валет — 2 · 9, 8, 7, 6 — 0',
    rulesScoringTitle: 'Штрафные очки (партия до 12)',
    rulesScoringBullets: (mode, even30Is4) => [
      even30Is4
        ? '31–59 очков у проигравших: +2 штр.; 1–30 очков (включая ровно 30): +4 штр.'
        : '30–59 очков у проигравших (ровно 30 спасает): +2 штр.; 1–29 очков: +4 штр.',
      '0 взяток («всухую»): +6 штрафных очков',
      '60 : 60 («Яйца»): 0 сейчас, +2 переносится на следующий кон',
      `${mode === 'six' ? '♣6 (Шаха)' : '♣7 (Кочерга)'} поймала ♣Д соперника: сразу +4 штр.`,
      'Пара, набравшая 12 штрафных очков, становится «Козлом» и проигрывает.',
    ],

    suitNames: {
      clubs: 'Трефы ♣',
      spades: 'Пики ♠',
      hearts: 'Черви ♥',
      diamonds: 'Бубны ♦',
    },
    rankShort: {
      '6': '6',
      '7': '7',
      '8': '8',
      '9': '9',
      '10': '10',
      J: 'В',
      Q: 'Д',
      K: 'К',
      A: 'Т',
    },
    cardsLeft: (n) => `${n}`,
  },
  en: {
    appTitle: 'Kozel',
    teamYou: 'Your Team',
    teamOpponents: 'Opponents',
    seatNames: {
      0: 'You',
      1: 'Ivan',
      2: 'Partner',
      3: 'Olga',
    },
    round: 'Round',
    penalty: 'Penalty',
    points: 'Points',
    tricks: 'Tricks',
    trump: 'Trump',
    topTrumpName: {
      seven: 'Kocherga',
      six: 'Shakha',
    },
    topTrumpBadge: {
      seven: '♣7★',
      six: '♣6★',
    },
    eggsBadge: 'Eggs',
    yourTurn: 'Your turn',
    waitingFor: (name) => `${name}'s turn…`,
    trickWonBy: (name, pts) => `Trick: ${name} (+${pts})`,
    queenCaughtBanner: (catcher, mode) =>
      `${mode === 'six' ? '♣6 Shakha' : '♣7 Kocherga'} caught ♣Q! (${catcher})`,
    rules: 'Rules',
    settings: 'Settings',
    newMatch: 'New Match',
    nextRound: 'Next Round',
    playAgain: 'Play Again',
    close: 'Close',
    roundOverTitle: 'Round Summary',
    matchOverWinTitle: 'Victory!',
    matchOverLoseTitle: 'You are the Kozel!',
    matchOverWinDesc: 'Opponents reached 12 penalty points and lost the match.',
    matchOverLoseDesc: 'Your team reached 12 penalty points. Ready for a rematch?',
    reasonNormal: 'Standard loss (< 60 pts)',
    reasonUnder30: 'Under 30 threshold (×2)',
    reasonShutout: 'Shutout — 0 tricks!',
    reasonEggs: '60 : 60 Tie — Eggs!',
    reasonQueenCaught: (mode) =>
      `${mode === 'six' ? '♣6 Shakha' : '♣7 Kocherga'} caught opposing ♣Q!`,
    penaltyAdded: (teamName, amount) => `${teamName}: +${amount} pen.`,
    eggsCarriedText: (bonus) => `+${bonus} Eggs bonus carries over to next round`,

    firstTrumpYourTitle: 'You hold ♣Jack — Choose Trump!',
    firstTrumpYourDesc:
      'In Round 1, the player holding the Jack of Clubs chooses the trump suit and leads.',
    firstTrumpAiBanner: (name) => `${name} holds ♣Jack and is choosing trump…`,
    chooseStyleYourTitle: 'Choose Trump Reveal Method',
    chooseStyleYourDesc: 'Pick how to determine the trump suit for this round:',
    chooseStyleAiBanner: (name) => `${name} is choosing a trump reveal style…`,
    revealStyleTitle: {
      openTop: '1. Open Top Card',
      blindThree: '2. Deal 3 Cards Blind',
      fourTableCards: '3. Four Table Cards',
    },
    revealStyleDesc: {
      openTop: 'Flip top card: if not J/Q, its suit is trump; else flip another (3× J/Q = redeal).',
      blindThree: 'Receive 3 cards first, then pick any trump suit yourself.',
      fourTableCards: 'Deal 1 open + 7 cards per player clockwise; those 4 open cards decide trump.',
    },
    revealInProgress: (name, styleName) => `${name}: ${styleName}`,
    revealOpeningTitle: (name) => `Opening Trump Card · ${name}`,
    revealHighCardTag: 'High card → next',
    revealNormalCardTag: 'Dominant suit!',
    revealRedealBanner: '3 high cards in a row! Reshuffling deck…',
    revealRedealQueenBanner: 'Opened ♣Queen — Reshuffling deck!',
    revealRedealTopTrumpBanner: (mode) =>
      `Opened ${mode === 'six' ? '♣6 Shakha' : '♣7 Kocherga'} — Reshuffling deck!`,
    revealReshuffleCardTag: 'Reshuffle!',
    revealBlindYourTitle: 'Your 3 Blind Cards — Pick Trump',
    revealBlindYourDesc: 'Inspect your first 3 cards and declare the trump suit.',
    revealBlindAiWait: (name) => `${name} is checking 3 blind cards…`,
    revealDecidedBanner: (suitName) => `Dominant Suit: ${suitName}`,
    dominantSuitLabel: 'Trump',
    startRoundBtn: 'Play Round',
    redealNowBtn: 'Reshuffle',

    swapHumanOfferTitle: 'You have 1 trump — give to Partner?',
    swapHumanOfferDesc:
      'You can pass your only high/trump card to your partner and receive 1 non-trump card back.',
    swapGiveToPartnerBtn: 'Give to Partner',
    swapKeepBtn: 'Keep It',
    swapPartnerOfferTitle: (partnerName) =>
      `${partnerName} offers their last trump!`,
    swapPartnerOfferDesc:
      'Take your partner’s only high/trump card and send 1 non-trump card back.',
    swapTakeTrumpBtn: 'Take Trump',
    swapDeclineBtn: 'Decline',
    swapPickReturnTitle: 'Pick a Card for Your Partner',
    swapPickReturnDesc:
      'Tap any highlighted non-trump card in your hand to send back to your partner.',
    swapResultTeamATitle: 'Partner Swap Complete',
    swapGaveLabel: 'You gave',
    swapReceivedLabel: 'You received',
    swapResultOpponents: (giver, receiver) =>
      `${giver} passed their last trump to ${receiver}`,
    swapContinueBtn: 'Play',

    settingsTitle: 'Settings',
    settingsSectionAppearance: 'Card Appearance',
    settingsSectionRules: 'Game Rules',
    settingsSectionGameplay: 'AI & Interface',
    settingCardFace: 'Card Style',
    settingCardBack: 'Card Background',
    cardFaceLabels: {
      classic: 'Classic',
      russian: 'Atlas',
      minimal: 'Modern',
    },
    cardBackLabels: {
      crimson: 'Crimson',
      navy: 'Navy',
      emerald: 'Emerald',
      obsidian: 'Noir',
    },
    settingTopTrump: 'Highest Trump',
    settingTopTrumpSeven: '♣7 Kocherga',
    settingTopTrumpSix: '♣6 Shakha',
    settingTopTrumpNote: 'Applies on the next deal or new match.',
    settingTrumpSelectionMode: 'Trump Reveal Mode',
    settingTrumpModeOpenAlways: 'Open Top Card',
    settingTrumpModeChoose3: 'Choose (3 Styles)',
    settingSingleTrumpSwap: 'Single-Trump Partner Swap',
    settingSingleTrumpSwapDesc:
      'Player holding only 1 trump may pass it to partner in exchange for 1 card back',
    settingEven30: 'Exact 30 / 90 Split',
    settingEven30Penalty4: '30 = +4 pen. (strict >30)',
    settingEven30Penalty2: '30 = +2 pen. (30 is safe)',
    settingQueenCatch: 'Top trump catches ♣Q',
    settingQueenCatchDesc: (mode) =>
      `If ${mode === 'six' ? '♣6 Shakha' : '♣7 Kocherga'} beats opposing ♣Q in one trick, round ends immediately (+4 pen.)`,
    settingAiDifficulty: 'AI Difficulty',
    aiDifficultyLabels: {
      easy: 'Easy',
      medium: 'Medium',
      hard: 'Hard',
    },
    settingAiSpeed: 'Bot Speed',
    speedFast: 'Fast',
    speedNormal: 'Normal',
    speedRelaxed: 'Relaxed',
    settingLanguage: 'Language / Язык',

    rulesTitle: 'How to Play Kozel',
    rulesOverviewTitle: 'Basics (4 Players, 2 vs 2)',
    rulesOverviewBody:
      'Played with a 32-card deck, 8 cards each. You and your Partner (top) play against West & East. Follow the led suit if able; otherwise trump or discard.',
    rulesTrumpSelectionTitle: 'Choosing Trump Each Round',
    rulesTrumpSelectionBullets: [
      'Round 1: Whoever holds ♣Jack chooses the first trump suit and leads.',
      'Each next round, the trump chooser rotates clockwise and picks 1 of 3 methods:',
      '① Open top card (if J/Q, flip next; 3 J/Q in a row triggers a redeal).',
      '② Deal 3 cards blind and declare your chosen trump suit.',
      '③ Open 1 card + deal 7 to each player in turn; the 4 open table cards decide trump.',
    ],
    rulesTrumpsTitle: (count) => `Round Trumps (${count} cards, Highest to Lowest)`,
    rulesTrumpsNote: (mode) =>
      `All Queens, all Jacks, and ${mode === 'six' ? '♣6 (Shakha)' : '♣7 (Kocherga)'} are always permanent trumps.`,
    rulesPointsTitle: 'Card Values (120 Total Points)',
    rulesPointsBody: 'Ace 11 · Ten 10 · King 4 · Queen 3 · Jack 2 · 9, 8, 7, 6 = 0',
    rulesScoringTitle: 'Penalty Points (Match to 12)',
    rulesScoringBullets: (mode, even30Is4) => [
      even30Is4
        ? 'Loser scores 31–59 pts: +2 pen.; 1–30 pts (including exact 30): +4 pen.'
        : 'Loser scores 30–59 pts (exact 30 is safe): +2 pen.; 1–29 pts: +4 pen.',
      'Loser takes 0 tricks (shutout): +6 penalty points',
      '60 : 60 tie (Eggs): 0 now, +2 carries over to the next round loser',
      `${mode === 'six' ? '♣6 (Shakha)' : '♣7 (Kocherga)'} catches opposing ♣Q: immediate +4 pen.`,
      'First team to reach 12 penalty points becomes the Kozel (loses).',
    ],

    suitNames: {
      clubs: 'Clubs ♣',
      spades: 'Spades ♠',
      hearts: 'Hearts ♥',
      diamonds: 'Diamonds ♦',
    },
    rankShort: {
      '6': '6',
      '7': '7',
      '8': '8',
      '9': '9',
      '10': '10',
      J: 'J',
      Q: 'Q',
      K: 'K',
      A: 'A',
    },
    cardsLeft: (n) => `${n}`,
  },
};
