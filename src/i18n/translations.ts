import { Language, Rank, Seat, Suit } from '../game/types';

export interface Translations {
  appTitle: string;
  subtitle: string;
  teamYou: string;
  teamOpponents: string;
  seatNames: Record<Seat, string>;
  round: string;
  penalty: string;
  points: string;
  tricks: string;
  trump: string;
  kocherga: string;
  eggsBadge: string;
  yourTurn: string;
  waitingFor: (name: string) => string;
  trickWonBy: (name: string, pts: number) => string;
  queenCaughtBanner: (catcher: string) => string;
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
  reasonQueenCaught: string;
  penaltyAdded: (teamName: string, amount: number) => string;
  eggsCarriedText: (bonus: number) => string;
  settingsTitle: string;
  settingLanguage: string;
  settingQueenCatch: string;
  settingQueenCatchDesc: string;
  settingAiSpeed: string;
  speedFast: string;
  speedNormal: string;
  speedRelaxed: string;
  rulesTitle: string;
  rulesOverviewTitle: string;
  rulesOverviewBody: string;
  rulesTrumpsTitle: string;
  rulesTrumpsNote: string;
  rulesPointsTitle: string;
  rulesPointsBody: string;
  rulesScoringTitle: string;
  rulesScoringBullets: string[];
  suitNames: Record<Suit, string>;
  rankShort: Record<Rank, string>;
  cardsLeft: (n: number) => string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  ru: {
    appTitle: 'Козёл',
    subtitle: 'Классический 2×2 · ♣7 Кочерга',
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
    kocherga: 'Кочерга',
    eggsBadge: 'Яйца',
    yourTurn: 'Ваш ход',
    waitingFor: (name) => `Ходит ${name}…`,
    trickWonBy: (name, pts) => `Взятка: ${name} (+${pts})`,
    queenCaughtBanner: (catcher) => `♣7 Кочерга поймала ♣Д! (${catcher})`,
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
    reasonQueenCaught: '♣7 Кочерга поймала ♣Д соперника!',
    penaltyAdded: (teamName, amount) => `${teamName}: +${amount} штр.`,
    eggsCarriedText: (bonus) => `На следующий кон перенесено +${bonus} штр. («Яйца»)`,
    settingsTitle: 'Настройки игры',
    settingLanguage: 'Язык / Language',
    settingQueenCatch: 'Поимка ♣Д «Кочергой» (♣7)',
    settingQueenCatchDesc: 'Если ♣7 бьёт ♣Д соперника в одной взятке, кон сразу заканчивается (+4 штр.)',
    settingAiSpeed: 'Скорость ботов',
    speedFast: 'Быстро',
    speedNormal: 'Обычно',
    speedRelaxed: 'Спокойно',
    rulesTitle: 'Правила игры «Козёл»',
    rulesOverviewTitle: 'Основы (4 игрока, 2 на 2)',
    rulesOverviewBody:
      'Играют колодой из 32 карт (от 7 до Туза) по 8 карт каждому. Вы и Напарник (сверху) играете против пары слева и справа. Нужно ходить в масть захода; если масти нет — можно бить козырем или скинуть любую карту.',
    rulesTrumpsTitle: '14 козырей (от старшего к младшему)',
    rulesTrumpsNote:
      'Все Дамы, все Валеты и ♣7 всегда считаются козырями, а не картами своей масти.',
    rulesPointsTitle: 'Стоимость карт (всего 120 очков)',
    rulesPointsBody: 'Туз — 11 · Десятка — 10 · Король — 4 · Дама — 3 · Валет — 2 · 9, 8, 7 — 0',
    rulesScoringTitle: 'Штрафные очки (партия до 12)',
    rulesScoringBullets: [
      '31–59 очков у проигравших: +2 штрафных очка',
      '1–30 очков у проигравших: +4 штрафных очка',
      '0 взяток («всухую»): +6 штрафных очков',
      '60 : 60 («Яйца»): никто не получает штраф, +2 переносится на следующий кон',
      '♣7 («Кочерга») поймала ♣Д соперника: сразу +4 штрафных очка',
      'Пара, набравшая 12 штрафных очков, становится «Козлом» и проигрывает.',
    ],
    suitNames: {
      clubs: 'Трефы ♣',
      spades: 'Пики ♠',
      hearts: 'Черви ♥',
      diamonds: 'Бубны ♦',
    },
    rankShort: {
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
    subtitle: 'Classic 2v2 · ♣7 Kocherga',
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
    kocherga: 'Kocherga',
    eggsBadge: 'Eggs',
    yourTurn: 'Your turn',
    waitingFor: (name) => `${name}'s turn…`,
    trickWonBy: (name, pts) => `Trick: ${name} (+${pts})`,
    queenCaughtBanner: (catcher) => `♣7 caught ♣Q! (${catcher})`,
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
    reasonUnder30: '30 points or less (×2)',
    reasonShutout: 'Shutout — 0 tricks!',
    reasonEggs: '60 : 60 Tie — Eggs!',
    reasonQueenCaught: '♣7 Kocherga caught opposing ♣Q!',
    penaltyAdded: (teamName, amount) => `${teamName}: +${amount} pen.`,
    eggsCarriedText: (bonus) => `+${bonus} Eggs bonus carries over to the next round`,
    settingsTitle: 'Game Settings',
    settingLanguage: 'Language / Язык',
    settingQueenCatch: '♣7 catches ♣Q rule',
    settingQueenCatchDesc: 'If ♣7 beats an opposing ♣Q in the same trick, the round ends immediately (+4 penalty)',
    settingAiSpeed: 'Bot Speed',
    speedFast: 'Fast',
    speedNormal: 'Normal',
    speedRelaxed: 'Relaxed',
    rulesTitle: 'How to Play Kozel',
    rulesOverviewTitle: 'Basics (4 Players, 2 vs 2)',
    rulesOverviewBody:
      'Played with a 32-card deck (7 to Ace), 8 cards each. You and your Partner (top) play against West & East. You must follow the led suit if able; otherwise trump or discard any card.',
    rulesTrumpsTitle: '14 Trumps (Highest to Lowest)',
    rulesTrumpsNote:
      'All Queens, all Jacks, and ♣7 always count as trumps — never as their printed plain suit.',
    rulesPointsTitle: 'Card Values (120 Total Points)',
    rulesPointsBody: 'Ace 11 · Ten 10 · King 4 · Queen 3 · Jack 2 · 9, 8, 7 = 0',
    rulesScoringTitle: 'Penalty Points (Match to 12)',
    rulesScoringBullets: [
      'Loser scores 31–59 pts: +2 penalty points',
      'Loser scores 1–30 pts: +4 penalty points',
      'Loser takes 0 tricks (shutout): +6 penalty points',
      '60 : 60 tie (Eggs): 0 now, +2 carries over to the next round loser',
      '♣7 (Kocherga) catches opposing ♣Q: immediate +4 penalty points',
      'First team to reach 12 penalty points becomes the Kozel (loses).',
    ],
    suitNames: {
      clubs: 'Clubs ♣',
      spades: 'Spades ♠',
      hearts: 'Hearts ♥',
      diamonds: 'Diamonds ♦',
    },
    rankShort: {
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
