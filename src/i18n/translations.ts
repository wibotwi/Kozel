import {
  AiDifficulty,
  CardBackStyle,
  CardFaceStyle,
  Language,
  Rank,
  ScoringMode,
  Seat,
  ShutoutRule,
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
  scoreLabel: Record<ScoringMode, string>;
  gamesWonLabel: string;
  points: string;
  tricks: string;
  trump: string;
  topTrumpName: Record<TopTrumpMode, string>;
  topTrumpBadge: Record<TopTrumpMode, string>;
  eggsBadge: string;
  yourTurn: string;
  waitingFor: (name: string) => string;
  trickWonBy: (name: string, pts: number) => string;
  trickWonNoPoints: (name: string) => string;
  queenCaughtBanner: (catcher: string, topMode: TopTrumpMode) => string;
  rules: string;
  settings: string;
  endGameBtn: string;
  newMatch: string;
  continueGameBtn: string;
  nextGameBtn: string;
  endThisGameBtn: string;
  close: string;

  // Round & Game Over
  roundOverTitle: string;
  dealSectionTitle: string;
  overallSeriesScore: string;
  gameOverWinTitle: (winnerName: string) => string;
  gameOverWinWithTailsTitle: (winnerName: string) => string;
  gameOverLoseTitle: (teamAName: string) => string;
  gameOverLoserSummary: (
    loserName: string,
    endTitle: 'blind' | 'oneEyed' | null,
    hasRottenEggs: boolean
  ) => string | null;
  gameOverWinDesc: (mode: ScoringMode, teamAName: string, teamBName: string) => string;
  gameOverLoseDesc: (mode: ScoringMode, teamAName: string, teamBName: string) => string;
  reasonNormal: string;
  reasonUnder30: string;
  reasonShutout: string;
  reasonDryKozel: string;
  reasonClearScore: string;
  reasonEggs: string;
  reasonQueenCaught: (topMode: TopTrumpMode) => string;
  reasonFourQueensFailed: string;
  scoreAdded: (teamName: string, amount: number, mode: ScoringMode) => string;
  dryKozelAwardText: (winnerName: string) => string;
  clearedScoreAwardText: (teamName: string) => string;
  wonWithTailsBadge: (winnerName: string) => string;
  blindTitleBadge: (loserName: string) => string;
  oneEyedTitleBadge: (loserName: string) => string;
  rottenEggsBadge: (loserName: string) => string;
  eggsCarriedText: (bonus: number) => string;

  // Final Session Congrats Modal
  sessionEndWinTitle: (teamAName: string) => string;
  sessionEndLoseTitle: string;
  sessionEndTieTitle: string;
  sessionEndWinSubtitle: (teamAName: string) => string;
  sessionEndLoseSubtitle: (teamBName: string) => string;
  sessionEndTieSubtitle: (teamAName: string, teamBName: string) => string;
  sessionGamesWonHeader: string;
  sessionCurrentGameHeader: string;
  sessionRoundsPlayed: (n: number) => string;
  sessionNewBtn: string;
  sessionResumeBtn: string;

  // Trump selection & reveal styles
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
  revealRedealQueenCaughtBanner: (mode: TopTrumpMode) => string;
  revealReshuffleCardTag: string;
  revealBlindYourTitle: string;
  revealBlindYourDesc: string;
  revealBlindAiWait: (name: string) => string;
  revealDecidedBanner: (suitName: string) => string;
  dominantSuitLabel: string;
  startRoundBtn: string;
  redealNowBtn: string;
  tapAnywhereToContinue: string;
  tapAnywhereToReshuffle: string;
  aiChoseFirstTrumpTitle: (name: string) => string;
  aiChoseBlindTrumpTitle: (name: string) => string;

  // Deal Checks (<= 13 pts redeal & All 4 Queens)
  lowPointsRedealTitle: (name: string, pts: number) => string;
  fourQueensAutoRedealTitle: (name: string) => string;
  fourQueensHumanTitle: string;
  fourQueensHumanDesc: string;
  fourQueensOrderBtn: string;
  fourQueensReshuffleBtn: string;
  fourQueensAiOrderedTitle: (name: string) => string;
  fourQueensActiveBadge: string;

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
  cardFaceDescs: Record<CardFaceStyle, string>;
  cardBackLabels: Record<CardBackStyle, string>;
  settingScoringMode: string;
  settingScoringPenalty: string;
  settingScoringWin: string;
  settingShutoutRule: string;
  settingShutoutSix: string;
  settingShutoutDryKozel: string;
  settingShutoutClearScore: string;
  settingShutoutDryKozelNote: string;
  settingEggsRule: string;
  settingEggsTitleOnly: string;
  settingEggsCarryPlus2: string;
  settingRedealUnder13: string;
  settingRedealUnder13Desc: string;
  settingFourQueens: string;
  settingFourQueensOff: string;
  settingFourQueensReshuffle: string;
  settingFourQueensOrder: string;
  settingFourQueensNote: string;
  settingTopTrump: string;
  settingTopTrumpSeven: string;
  settingTopTrumpSix: string;
  settingTopTrumpNote: string;
  settingAllowBlindThree: string;
  settingAllowBlindThreeDesc: string;
  settingAllowFourTableCards: string;
  settingAllowFourTableCardsDesc: string;
  settingSingleTrumpSwap: string;
  settingSingleTrumpSwapDesc: string;
  settingShowPreliminaryScore: string;
  settingShowPreliminaryScoreDesc: string;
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
  rulesScoringTitle: (mode: ScoringMode) => string;
  rulesScoringBullets: (
    topMode: TopTrumpMode,
    even30Is4: boolean,
    scoringMode: ScoringMode,
    shutoutRule: ShutoutRule
  ) => string[];

  // Main Menu, New Game Setup & Stats
  menuSubtitle: string;
  menuContinueGame: string;
  menuStartNewGame: string;
  menuStats: string;
  menuOptions: string;
  menuRules: string;
  backToMenuBtn: string;
  setupTitle: string;
  setupChooseTeam: string;
  setupTeamRed: string;
  setupTeamBlack: string;
  setupAiLevels: string;
  setupPartnerHint: string;
  setupOpponentHint: string;
  setupStartBtn: string;
  statsTitle: string;
  statsEmpty: string;
  statsGamesPlayed: string;
  statsWinsLosses: string;
  statsWinRate: string;
  statsStreak: string;
  statsBestStreak: string;
  statsTailsWins: string;
  statsDryKozelWins: string;
  statsRottenGiven: string;
  statsRottenReceived: string;
  statsHistoryHeader: string;
  statsWonTag: string;
  statsLostTag: string;
  statsClearBtn: string;

  suitNames: Record<Suit, string>;
  rankShort: Record<Rank, string>;
  cardsLeft: (n: number) => string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  ru: {
    appTitle: 'Козёл',
    teamYou: 'Красные',
    teamOpponents: 'Чёрные',
    seatNames: {
      0: 'Вы',
      1: 'Иван',
      2: 'Напарник',
      3: 'Ольга',
    },
    round: 'Кон',
    scoreLabel: {
      penalty: 'Штраф',
      win: 'Побед. очки',
    },
    gamesWonLabel: 'Победы',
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
    trickWonNoPoints: (name) => `Взятка: ${name}`,
    queenCaughtBanner: (catcher, mode) =>
      `${mode === 'six' ? '♣\uFE0E6 Шаха' : '♣\uFE0E7 Кочерга'} поймала ♣\uFE0EД! (${catcher})`,
    rules: 'Правила',
    settings: 'Настройки',
    endGameBtn: 'Финиш',
    newMatch: 'Новая серия',
    continueGameBtn: 'Продолжить',
    nextGameBtn: 'Следующая игра',
    endThisGameBtn: 'Завершить',
    close: 'Закрыть',

    roundOverTitle: 'Раздача',
    dealSectionTitle: 'Раздача',
    overallSeriesScore: 'Общий счёт',
    gameOverWinTitle: (winner) => `${winner} победили!`,
    gameOverWinWithTailsTitle: (winner) => `${winner} победили с хвостами!`,
    gameOverLoseTitle: (teamA) => `${teamA} — Козлы!`,
    gameOverLoserSummary: (loser, endTitle, hasRottenEggs) => {
      const parts: string[] = [];
      if (endTitle === 'blind') parts.push('слепые');
      else if (endTitle === 'oneEyed') parts.push('одноглазые');
      if (hasRottenEggs) parts.push('с тухлыми яйцами');
      if (parts.length === 0) return null;
      if (parts.length === 1 && hasRottenEggs) {
        return `${loser} остались с тухлыми яйцами!`;
      }
      return `${loser} — ${parts.join(' и ')}!`;
    },
    gameOverWinDesc: (mode, teamA, teamB) =>
      mode === 'win'
        ? `${teamA} первыми набрали 12 очков победы (+1 победа в серии)!`
        : `${teamB} набрали 12 штрафных очков (+1 победа команде «${teamA}»)!`,
    gameOverLoseDesc: (mode, teamA, teamB) =>
      mode === 'win'
        ? `${teamB} первыми набрали 12 очков победы.`
        : `${teamA} набрали 12 штрафных очков и проиграли эту игру.`,
    reasonNormal: 'Обычный результат',
    reasonUnder30: 'Соперник не вышел из 30',
    reasonShutout: 'Всухую (120:0)',
    reasonDryKozel: 'Сухой козёл (120:0)',
    reasonClearScore: 'Всухую (120:0)',
    reasonEggs: 'Ничья 60:60 («Яйца»)',
    reasonQueenCaught: (mode) =>
      `${mode === 'six' ? '♣\uFE0E6 Шаха' : '♣\uFE0E7 Кочерга'} поймала ♣\uFE0EД соперника`,
    reasonFourQueensFailed: 'Заказ 4 Дам не выполнен',
    scoreAdded: (teamName, amount, mode) =>
      mode === 'win'
        ? `${teamName} +${amount}`
        : `${teamName} +${amount} штр.`,
    dryKozelAwardText: (winnerName) =>
      `${winnerName}: +1 победа (+0 очк.)`,
    clearedScoreAwardText: (teamName) =>
      `счёт «${teamName}» обнулён`,
    wonWithTailsBadge: (winnerName) =>
      `Победа с хвостами! (${winnerName}, 14+ очк.)`,
    blindTitleBadge: (loserName) =>
      `Слепые! (${loserName} — 0 очков)`,
    oneEyedTitleBadge: (loserName) =>
      `Одноглазые! (${loserName} — 2 очка)`,
    rottenEggsBadge: (loserName) =>
      `Тухлые яйца команде «${loserName}»!`,
    eggsCarriedText: (bonus) =>
      `На следующий кон перенесено +${bonus} («Яйца»)`,

    sessionEndWinTitle: (teamA) => `Поздравляем! ${teamA} победили!`,
    sessionEndLoseTitle: 'Серия завершена',
    sessionEndTieTitle: 'Боевая ничья!',
    sessionEndWinSubtitle: (teamA) =>
      `Отличная командная игра — ${teamA} выиграли эту серию!`,
    sessionEndLoseSubtitle: (teamB) =>
      `${teamB} оказались впереди в этой серии. Готовы к реваншу?`,
    sessionEndTieSubtitle: (teamA, teamB) =>
      `${teamA} и ${teamB} сыграли вничью по победам!`,
    sessionGamesWonHeader: 'Итоговый счёт (победы в играх)',
    sessionCurrentGameHeader: 'Текущая игра',
    sessionRoundsPlayed: (n) => `Сыграно конов: ${n}`,
    sessionNewBtn: 'Начать новую серию',
    sessionResumeBtn: 'Вернуться в игру',

    firstTrumpYourTitle: 'У вас ♣Валет — выберите козырь!',
    firstTrumpYourDesc:
      'В первом кону игрок с трефовым валетом всегда назначает козырную масть и ходит первым.',
    firstTrumpAiBanner: (name) => `${name} держит ♣Валет и выбирает козырь…`,
    chooseStyleYourTitle: 'Ваш черёд выбирать козырь',
    chooseStyleYourDesc: 'Выберите способ определения козырной масти для этого кона:',
    chooseStyleAiBanner: (name) => `${name} выбирает способ вскрытия козыря…`,
    revealStyleTitle: {
      openTop: 'Открыть верхнюю карту',
      blindThree: '3 карты втёмную',
      fourTableCards: '4 открытые карты на стол',
    },
    revealStyleDesc: {
      openTop:
        'Открываем карту сверху: обычная масть = козырь; В/Д — тянем ещё (до 3); ♣Д или ♣7/♣6 = перетасовка.',
      blindThree: 'Берёте 3 карты и сами объявляете любую козырную масть.',
      fourTableCards:
        '1 открытая (первая взятка) + 7 карт каждому; первая обычная карта задаёт козырь (если все 4 старшие — первая).',
    },
    revealInProgress: (name, styleName) => `${name}: ${styleName}`,
    revealOpeningTitle: (name) => `Открытие козыря · ${name}`,
    revealHighCardTag: 'Старшая → ещё',
    revealNormalCardTag: 'Козыри!',
    revealRedealBanner: '3 старшие карты! Перетасовка колоды…',
    revealRedealQueenBanner: 'Открыта ♣Дама — перетасовка колоды!',
    revealRedealTopTrumpBanner: (mode) =>
      `Открыта ${mode === 'six' ? '♣6 Шаха' : '♣7 Кочерга'} — перетасовка колоды!`,
    revealRedealQueenCaughtBanner: (mode) =>
      `${mode === 'six' ? '♣6 Шаха' : '♣7 Кочерга'} поймала ♣Даму на раздаче — перетасовка!`,
    revealReshuffleCardTag: 'Перетасовка!',
    revealBlindYourTitle: 'Ваши 3 карты — выберите козырь',
    revealBlindYourDesc: 'Оцените первые 3 карты и объявите козырную масть.',
    revealBlindAiWait: (name) => `${name} смотрит 3 карты и выбирает козырь…`,
    revealDecidedBanner: (suitName) => `Козыри: ${suitName}`,
    dominantSuitLabel: 'Козырь',
    startRoundBtn: 'Играть',
    redealNowBtn: 'Перетасовать',
    tapAnywhereToContinue: 'Нажмите в любом месте экрана, чтобы продолжить',
    tapAnywhereToReshuffle: 'Нажмите в любом месте экрана для перетасовки',
    aiChoseFirstTrumpTitle: (name) => `${name} держит ♣Валет и выбрал козырь`,
    aiChoseBlindTrumpTitle: (name) => `${name} посмотрел 3 карты и выбрал козырь`,

    lowPointsRedealTitle: (name, pts) =>
      `${name}: на руках ${pts} очк. (≤13) — пересдача!`,
    fourQueensAutoRedealTitle: (name) =>
      `У игрока ${name} все 4 Дамы — пересдача!`,
    fourQueensHumanTitle: 'У вас все 4 Дамы!',
    fourQueensHumanDesc:
      'Заказать игру (нужно взять все 8 взяток, иначе −4 очка) или пересдать?',
    fourQueensOrderBtn: 'Заказать игру',
    fourQueensReshuffleBtn: 'Пересдать',
    fourQueensAiOrderedTitle: (name) =>
      `${name} держит 4 Дамы и заказывает игру (нужны все взятки)!`,
    fourQueensActiveBadge: '👑 4 Дамы: все взятки',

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
    settingsSectionGameplay: 'ИИ и язык',
    settingCardFace: 'Стиль карт',
    settingCardBack: 'Рубашка карт',
    cardFaceLabels: {
      classic: 'Классика',
      russian: 'Атласная',
      minimal: 'Современная (4 цвета)',
    },
    cardFaceDescs: {
      classic: 'Европейские гравированные портреты и классические масти',
      russian: 'Русская «Атласная» колода на тёплой бумаге с золотой рамкой',
      minimal: 'Ар-деко гербы и 4 ярких цвета мастей (♥ ♦ ♣ ♠)',
    },
    cardBackLabels: {
      crimson: 'Бордо Дамаск',
      navy: 'Сапфир',
      emerald: 'Изумруд',
      obsidian: 'Ар-Деко Ночь',
      tartan: 'Шотландка',
      moroccan: 'Мозаика',
      argyle: 'Ромбы',
      gzhel: 'Гжель',
    },
    settingScoringMode: 'Счёт игры (до 12)',
    settingScoringPenalty: 'Штрафные очки',
    settingScoringWin: 'Очки победы',
    settingShutoutRule: 'Если у пары 0 очков (120:0)',
    settingShutoutSix: '6 очков',
    settingShutoutDryKozel: 'Сухой козёл',
    settingShutoutClearScore: 'Сброс счёта',
    settingShutoutDryKozelNote:
      'Сухой козёл: +1 победа в серии (+0 очк.). Сброс счёта: обнуляет очки соперника (или ваши штрафы).',
    settingEggsRule: 'При ничьей 60 : 60 («Яйца»)',
    settingEggsTitleOnly: 'Только титул',
    settingEggsCarryPlus2: '+2 к след. кону',
    settingRedealUnder13: 'Пересдача при ≤ 13 очках',
    settingRedealUnder13Desc:
      'Пересдавать, если у любого игрока на руках ≤ 13 очков (пропускается при «4 картах на стол»)',
    settingFourQueens: 'Все 4 Дамы в одной руке',
    settingFourQueensOff: 'Выкл',
    settingFourQueensReshuffle: 'Пересдача',
    settingFourQueensOrder: 'Заказ игры',
    settingFourQueensNote:
      'Заказ игры: выбор — пересдать или сыграть (нужно взять все 8 взяток, иначе −4 очка).',
    settingTopTrump: 'Старший козырь',
    settingTopTrumpSeven: '♣7 Кочерга',
    settingTopTrumpSix: '♣6 Шаха',
    settingTopTrumpNote: 'Карты обновляются сразу прямо во время игры.',
    settingAllowBlindThree: 'Разрешить «3 карты втёмную»',
    settingAllowBlindThreeDesc:
      'Игрок может брать 3 карты и сам выбирать козырную масть',
    settingAllowFourTableCards: 'Разрешить «4 карты на стол»',
    settingAllowFourTableCardsDesc:
      '1 открытая + 7 карт каждому игроку; 4 открытые карты решают козырь',
    settingSingleTrumpSwap: 'Отдача последнего козыря',
    settingSingleTrumpSwapDesc:
      'Игрок с 1 козырем может передать его напарнику в обмен на 1 карту',
    settingShowPreliminaryScore: 'Показывать очки кона',
    settingShowPreliminaryScoreDesc:
      'Отображать текущие очки взяток (0–120) во время розыгрыша кона',
    settingEven30: 'При счёте ровно 30 / 90',
    settingEven30Penalty4: '30 = 4 очк. (строго >30)',
    settingEven30Penalty2: '30 = 2 очк. (30 спасает)',
    settingQueenCatch: 'Поимка ♣Д старшим козырем',
    settingQueenCatchDesc: (mode) =>
      `Если ${mode === 'six' ? '♣6 Шаха' : '♣7 Кочерга'} бьёт ♣Д соперника в одной взятке, кон сразу заканчивается (4 очк.)`,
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
      '1-й кон: игрок с ♣Валетом всегда выбирает козырь и ходит первым.',
      'Далее право выбора переходит по часовой стрелке: открытие верхней карты (всегда доступно) + при включении в настройках — «3 карты втёмную» и «4 карты на стол».',
      'При открытии карты: ♣Д или ♣7/♣6 вызывают немедленную перетасовку; 3 старшие карты подряд — перетасовка.',
    ],
    rulesTrumpsTitle: (count) => `Козыри кона (${count} шт., от старшего к младшему)`,
    rulesTrumpsNote: (mode) =>
      `Все Дамы, все Валеты и ${mode === 'six' ? '♣6 (Шаха)' : '♣7 (Кочерга)'} всегда козыри.`,
    rulesPointsTitle: 'Стоимость карт (всего 120 очков)',
    rulesPointsBody:
      'Туз — 11 · Десятка — 10 · Король — 4 · Дама — 3 · Валет — 2 · 9, 8, 7, 6 — 0',
    rulesScoringTitle: (mode) =>
      mode === 'win'
        ? 'Очки победы (игра до 12)'
        : 'Штрафные очки (игра до 12)',
    rulesScoringBullets: (mode, even30Is4, scoringMode, shutoutRule) => [
      even30Is4
        ? '31–59 очков у проигравших: 2 очк.; 1–30 очков (включая ровно 30): 4 очк.'
        : '30–59 очков у проигравших (ровно 30 спасает): 2 очк.; 1–29 очков: 4 очк.',
      shutoutRule === 'dryKozel'
        ? '0 очков у проигравших — «Сухой козёл»: +1 победа в серии сразу, текущая игра продолжается (+0 очков).'
        : shutoutRule === 'clearOpponentScore'
        ? '0 очков у проигравших (120:0): обнуление счёта соперника (или ваших штрафных очков) до 0.'
        : '0 очков у проигравших («всухую»): 6 очков.',
      '60 : 60 («Яйца»): титул «Тухлые яйца» проигравшим в конце игры (+2 к следующему кону, если включено в настройках).',
      `${mode === 'six' ? '♣6 (Шаха)' : '♣7 (Кочерга)'} поймала ♣Д соперника: сразу 4 очк.`,
      scoringMode === 'win'
        ? 'Пара, первой набравшая 12 очков победы, выигрывает игру (+1 победа). 12:0 / 14:0 — «Слепые», 12:2 / 14:2 — «Одноглазые», 14+ — «с хвостами».'
        : 'Пара, набравшая 12 штрафных очков, становится «Козлом» (+1 победа соперникам). 12:0 / 14:0 — «Слепые», 12:2 / 14:2 — «Одноглазые», 14+ — «с хвостами».',
    ],

    menuSubtitle: 'Классическая карточная игра 2×2',
    menuContinueGame: 'Продолжить игру',
    menuStartNewGame: 'Новая игра',
    menuStats: 'Статистика',
    menuOptions: 'Настройки',
    menuRules: 'Правила',
    backToMenuBtn: 'Меню',
    setupTitle: 'Новая игра',
    setupChooseTeam: 'Выберите вашу команду',
    setupTeamRed: 'Красные ♥♦',
    setupTeamBlack: 'Чёрные ♠♣',
    setupAiLevels: 'Сложность каждого ИИ-игрока',
    setupPartnerHint: 'Ваш напарник',
    setupOpponentHint: 'Соперник',
    setupStartBtn: 'Начать игру',
    statsTitle: 'Статистика и история',
    statsEmpty: 'Пока нет завершённых игр. Сыграйте партию до 12 очков или «Сухого козла»!',
    statsGamesPlayed: 'Игр сыграно',
    statsWinsLosses: 'Побед / Пораж.',
    statsWinRate: 'Винрейт',
    statsStreak: 'Серия побед',
    statsBestStreak: 'Лучшая серия',
    statsTailsWins: 'С хвостами (14+)',
    statsDryKozelWins: 'Сухой козёл',
    statsRottenGiven: 'Тухлые яйца врагу',
    statsRottenReceived: 'Получено тухлых',
    statsHistoryHeader: 'История завершённых игр',
    statsWonTag: 'Победа',
    statsLostTag: 'Поражение',
    statsClearBtn: 'Очистить статистику',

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
    teamYou: 'Reds',
    teamOpponents: 'Blacks',
    seatNames: {
      0: 'You',
      1: 'Ivan',
      2: 'Partner',
      3: 'Olga',
    },
    round: 'Round',
    scoreLabel: {
      penalty: 'Penalty',
      win: 'Win Pts',
    },
    gamesWonLabel: 'Wins',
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
    trickWonNoPoints: (name) => `Trick: ${name}`,
    queenCaughtBanner: (catcher, mode) =>
      `${mode === 'six' ? '♣\uFE0E6 Shakha' : '♣\uFE0E7 Kocherga'} caught ♣\uFE0EQ! (${catcher})`,
    rules: 'Rules',
    settings: 'Settings',
    endGameBtn: 'End',
    newMatch: 'New Session',
    continueGameBtn: 'Continue Game',
    nextGameBtn: 'Next Game',
    endThisGameBtn: 'End Game',
    close: 'Close',

    roundOverTitle: 'Deal',
    dealSectionTitle: 'Deal',
    overallSeriesScore: 'Series score',
    gameOverWinTitle: (winner) => `${winner} Won!`,
    gameOverWinWithTailsTitle: (winner) => `${winner} Won with Tails!`,
    gameOverLoseTitle: (teamA) => `${teamA} Are the Kozel!`,
    gameOverLoserSummary: (loser, endTitle, hasRottenEggs) => {
      const parts: string[] = [];
      if (endTitle === 'blind') parts.push('Blind');
      else if (endTitle === 'oneEyed') parts.push('One-Eyed');
      if (hasRottenEggs) parts.push('Rotten Eggs');
      if (parts.length === 0) return null;
      if (parts.length === 1 && hasRottenEggs) {
        return `${loser} got Rotten Eggs!`;
      }
      return `${loser} — ${parts.join(' & ')}!`;
    },
    gameOverWinDesc: (mode, teamA, teamB) =>
      mode === 'win'
        ? `${teamA} reached 12 win points first (+1 game win)!`
        : `${teamB} reached 12 penalty points (+1 game win for ${teamA})!`,
    gameOverLoseDesc: (mode, teamA, teamB) =>
      mode === 'win'
        ? `${teamB} reached 12 win points first.`
        : `${teamA} reached 12 penalty points and lost this game.`,
    reasonNormal: 'Standard deal',
    reasonUnder30: 'Under 30 (×2)',
    reasonShutout: 'Shutout (120:0)',
    reasonDryKozel: 'Dry Kozel (120:0)',
    reasonClearScore: 'Shutout (120:0)',
    reasonEggs: '60:60 Tie (Eggs)',
    reasonQueenCaught: (mode) =>
      `${mode === 'six' ? '♣\uFE0E6 Shakha' : '♣\uFE0E7 Kocherga'} caught opposing ♣\uFE0EQ`,
    reasonFourQueensFailed: '4-Queens Order failed',
    scoreAdded: (teamName, amount, mode) =>
      mode === 'win'
        ? `${teamName} +${amount}`
        : `${teamName} +${amount} pen.`,
    dryKozelAwardText: (winnerName) =>
      `${winnerName}: +1 Win (+0 pts)`,
    clearedScoreAwardText: (teamName) =>
      `${teamName} score cleared`,
    wonWithTailsBadge: (winnerName) =>
      `Win with Tails! (${winnerName}, 14+ pts)`,
    blindTitleBadge: (loserName) =>
      `Blind! (${loserName} — 0 pts)`,
    oneEyedTitleBadge: (loserName) =>
      `One-Eyed! (${loserName} — 2 pts)`,
    rottenEggsBadge: (loserName) =>
      `Rotten Eggs for ${loserName}!`,
    eggsCarriedText: (bonus) => `+${bonus} Eggs bonus carries over to next round`,

    sessionEndWinTitle: (teamA) => `Congratulations! ${teamA} Won!`,
    sessionEndLoseTitle: 'Session Complete',
    sessionEndTieTitle: 'It’s a Tie!',
    sessionEndWinSubtitle: (teamA) =>
      `Great teamwork — ${teamA} finished ahead on game wins!`,
    sessionEndLoseSubtitle: (teamB) =>
      `${teamB} finished ahead this session. Ready for a rematch?`,
    sessionEndTieSubtitle: (teamA, teamB) =>
      `${teamA} and ${teamB} finished even on game wins!`,
    sessionGamesWonHeader: 'Final Score (Games Won)',
    sessionCurrentGameHeader: 'Current Game Progress',
    sessionRoundsPlayed: (n) => `Total rounds played: ${n}`,
    sessionNewBtn: 'Start New Session',
    sessionResumeBtn: 'Back to Table',

    firstTrumpYourTitle: 'You hold ♣Jack — Choose Trump!',
    firstTrumpYourDesc:
      'In Round 1, whoever holds the Jack of Clubs always chooses the first trump suit and leads.',
    firstTrumpAiBanner: (name) => `${name} holds ♣Jack and is choosing trump…`,
    chooseStyleYourTitle: 'Choose Trump Reveal Method',
    chooseStyleYourDesc: 'Pick how to determine the dominant suit for this round:',
    chooseStyleAiBanner: (name) => `${name} is choosing a trump reveal style…`,
    revealStyleTitle: {
      openTop: 'Open Top Card',
      blindThree: '3 Cards Blind',
      fourTableCards: 'Four Table Cards',
    },
    revealStyleDesc: {
      openTop:
        'Flip top card: normal suit = trump; Q/J opens next (up to 3); ♣Q or ♣7/♣6 reshuffles immediately.',
      blindThree: 'Receive 3 cards first, then pick any trump suit yourself.',
      fourTableCards:
        '1 open card (Trick 1) + 7 cards each; the first normal card names trump (if all 4 are specials, the first special names trump).',
    },
    revealInProgress: (name, styleName) => `${name}: ${styleName}`,
    revealOpeningTitle: (name) => `Opening Trump Card · ${name}`,
    revealHighCardTag: 'High card → next',
    revealNormalCardTag: 'Trumps!',
    revealRedealBanner: '3 high cards in a row! Reshuffling deck…',
    revealRedealQueenBanner: 'Opened ♣Queen — Reshuffling deck!',
    revealRedealTopTrumpBanner: (mode) =>
      `Opened ${mode === 'six' ? '♣6 Shakha' : '♣7 Kocherga'} — Reshuffling deck!`,
    revealRedealQueenCaughtBanner: (mode) =>
      `${mode === 'six' ? '♣6 Shakha' : '♣7 Kocherga'} caught ♣Queen on table — Reshuffling!`,
    revealReshuffleCardTag: 'Reshuffle!',
    revealBlindYourTitle: 'Your 3 Blind Cards — Pick Trump',
    revealBlindYourDesc: 'Inspect your first 3 cards and declare the trump suit.',
    revealBlindAiWait: (name) => `${name} is checking 3 blind cards…`,
    revealDecidedBanner: (suitName) => `Trumps: ${suitName}`,
    dominantSuitLabel: 'Trump',
    startRoundBtn: 'Play Round',
    redealNowBtn: 'Reshuffle',
    tapAnywhereToContinue: 'Tap anywhere on screen to continue',
    tapAnywhereToReshuffle: 'Tap anywhere on screen to reshuffle',
    aiChoseFirstTrumpTitle: (name) => `${name} holds ♣Jack and chose trump`,
    aiChoseBlindTrumpTitle: (name) => `${name} checked 3 blind cards and chose trump`,

    lowPointsRedealTitle: (name, pts) =>
      `${name} has ${pts} pts (≤13) — Redeal!`,
    fourQueensAutoRedealTitle: (name) =>
      `${name} holds all 4 Queens — Reshuffle!`,
    fourQueensHumanTitle: 'You hold all 4 Queens!',
    fourQueensHumanDesc:
      'Order the game (must take all 8 tricks, or lose 4 pts) or reshuffle?',
    fourQueensOrderBtn: 'Order Game',
    fourQueensReshuffleBtn: 'Reshuffle',
    fourQueensAiOrderedTitle: (name) =>
      `${name} holds 4 Queens & orders the game (must take all tricks)!`,
    fourQueensActiveBadge: '👑 4 Queens: All tricks',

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
    settingsSectionGameplay: 'AI & Language',
    settingCardFace: 'Card Style',
    settingCardBack: 'Card Background',
    cardFaceLabels: {
      classic: 'Classic Royal',
      russian: 'Russian Atlas',
      minimal: 'Modern (4-Color)',
    },
    cardFaceDescs: {
      classic: 'Engraved European court portraits & traditional suit pips',
      russian: 'Vintage Russian Atlas deck on warm satin paper with gold trim',
      minimal: 'Art-Deco heraldic crests & crisp 4-color suits (♥ ♦ ♣ ♠)',
    },
    cardBackLabels: {
      crimson: 'Crimson Damask',
      navy: 'Royal Sapphire',
      emerald: 'Emerald Filigree',
      obsidian: 'Noir Art-Deco',
      tartan: 'Royal Tartan',
      moroccan: 'Moroccan Tile',
      argyle: 'Classic Argyle',
      gzhel: 'Gzhel Porcelain',
    },
    settingScoringMode: 'Scoring Mode (to 12)',
    settingScoringPenalty: 'Penalty Points',
    settingScoringWin: 'Win Points',
    settingShutoutRule: 'When Loser Has 0 Points (120:0)',
    settingShutoutSix: '6 Points',
    settingShutoutDryKozel: 'Dry Kozel',
    settingShutoutClearScore: 'Clear Score',
    settingShutoutDryKozelNote:
      'Dry Kozel: +1 Game Win (+0 pts). Clear Score: resets opponent win pts (or your penalty pts) to 0.',
    settingEggsRule: '60 : 60 Tie ("Eggs")',
    settingEggsTitleOnly: 'Title Only',
    settingEggsCarryPlus2: '+2 Next Round',
    settingRedealUnder13: 'Redeal if ≤ 13 Points',
    settingRedealUnder13Desc:
      'Redeal if any 8-card hand has ≤ 13 points (auto-skipped in 4 Table Cards)',
    settingFourQueens: 'All 4 Queens in One Hand',
    settingFourQueensOff: 'Off',
    settingFourQueensReshuffle: 'Reshuffle',
    settingFourQueensOrder: 'Order Game',
    settingFourQueensNote:
      'Order Game: choose to reshuffle or play (must win all 8 tricks, or lose 4 pts).',
    settingTopTrump: 'Highest Trump',
    settingTopTrumpSeven: '♣7 Kocherga',
    settingTopTrumpSix: '♣6 Shakha',
    settingTopTrumpNote: 'Updates and redraws cards immediately during play.',
    settingAllowBlindThree: 'Allow "3 Cards Blind"',
    settingAllowBlindThreeDesc:
      'Let the starter deal 3 blind cards and pick any trump suit',
    settingAllowFourTableCards: 'Allow "4 Table Cards"',
    settingAllowFourTableCardsDesc:
      'Deal 1 open + 7 cards per player; the 4 open table cards decide trump',
    settingSingleTrumpSwap: 'Single-Trump Partner Swap',
    settingSingleTrumpSwapDesc:
      'Player holding only 1 trump may pass it to partner in exchange for 1 card back',
    settingShowPreliminaryScore: 'Show Live Round Points',
    settingShowPreliminaryScoreDesc:
      'Display preliminary card points (0–120) while playing the current round',
    settingEven30: 'Exact 30 / 90 Split',
    settingEven30Penalty4: '30 = 4 pts (strict >30)',
    settingEven30Penalty2: '30 = 2 pts (30 is safe)',
    settingQueenCatch: 'Top trump catches ♣Q',
    settingQueenCatchDesc: (mode) =>
      `If ${mode === 'six' ? '♣6 Shakha' : '♣7 Kocherga'} beats opposing ♣Q in one trick, round ends immediately (4 pts)`,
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
      'Round 1: Whoever holds ♣Jack always chooses the first trump suit and leads.',
      'Round 2+: Starter rotates clockwise and uses Open Top Card (always enabled) plus "3 Cards Blind" / "4 Table Cards" if allowed in Settings.',
      'Opening card rules: ♣Q or ♣7/♣6 triggers immediate reshuffle; 3 consecutive high cards reshuffles and restarts.',
    ],
    rulesTrumpsTitle: (count) => `Round Trumps (${count} cards, Highest to Lowest)`,
    rulesTrumpsNote: (mode) =>
      `All Queens, all Jacks, and ${mode === 'six' ? '♣6 (Shakha)' : '♣7 (Kocherga)'} are always permanent trumps.`,
    rulesPointsTitle: 'Card Values (120 Total Points)',
    rulesPointsBody: 'Ace 11 · Ten 10 · King 4 · Queen 3 · Jack 2 · 9, 8, 7, 6 = 0',
    rulesScoringTitle: (mode) =>
      mode === 'win' ? 'Win Points (Game to 12)' : 'Penalty Points (Game to 12)',
    rulesScoringBullets: (mode, even30Is4, scoringMode, shutoutRule) => [
      even30Is4
        ? 'Loser scores 31–59 pts: 2 pts; 1–30 pts (including exact 30): 4 pts.'
        : 'Loser scores 30–59 pts (exact 30 is safe): 2 pts; 1–29 pts: 4 pts.',
      shutoutRule === 'dryKozel'
        ? '0 points (Dry Kozel / Сухой козёл): +1 Game Win immediately; current game continues with 0 pts added.'
        : shutoutRule === 'clearOpponentScore'
        ? '0 points (120:0): resets opponent score (or your penalty score) back to 0.'
        : '0 points (Shutout): 6 points.',
      '60 : 60 tie (Eggs): awards Rotten Eggs title to the loser at game end (+2 to next round if enabled in Settings).',
      `${mode === 'six' ? '♣6 (Shakha)' : '♣7 (Kocherga)'} catches opposing ♣Q: immediate 4 pts.`,
      scoringMode === 'win'
        ? 'First team to reach 12 win points wins (+1 game win). 12:0 / 14:0 = Blind, 12:2 / 14:2 = One-Eyed, 14+ = Win with Tails.'
        : 'First team to reach 12 penalty points loses (+1 game win to opponents). 12:0 / 14:0 = Blind, 12:2 / 14:2 = One-Eyed, 14+ = Win with Tails.',
    ],

    menuSubtitle: 'Classic 2v2 Russian Card Game',
    menuContinueGame: 'Continue Game',
    menuStartNewGame: 'Start New Game',
    menuStats: 'Stats',
    menuOptions: 'Options',
    menuRules: 'Rules',
    backToMenuBtn: 'Menu',
    setupTitle: 'New Game Setup',
    setupChooseTeam: 'Choose Your Team',
    setupTeamRed: 'Reds ♥♦',
    setupTeamBlack: 'Blacks ♠♣',
    setupAiLevels: 'Difficulty for Each AI Player',
    setupPartnerHint: 'Your Partner',
    setupOpponentHint: 'Opponent',
    setupStartBtn: 'Start Game',
    statsTitle: 'Stats & Game History',
    statsEmpty: 'No finished games yet. Complete a game to 12 points or win a Dry Kozel!',
    statsGamesPlayed: 'Games Played',
    statsWinsLosses: 'Wins / Losses',
    statsWinRate: 'Win Rate',
    statsStreak: 'Win Streak',
    statsBestStreak: 'Best Streak',
    statsTailsWins: 'Wins w/ Tails (14+)',
    statsDryKozelWins: 'Dry Kozel Wins',
    statsRottenGiven: 'Rotten Eggs Given',
    statsRottenReceived: 'Rotten Eggs Taken',
    statsHistoryHeader: 'Finished Games History',
    statsWonTag: 'Won',
    statsLostTag: 'Lost',
    statsClearBtn: 'Clear Stats',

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
