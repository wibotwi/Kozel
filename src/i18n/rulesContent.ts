import { GameSettings, Language } from '../game/types';

export type RulesSectionId =
  | 'basics'
  | 'trumps'
  | 'scoring'
  | 'titles'
  | 'variations';

export interface RulesTabDef {
  id: RulesSectionId;
  label: string;
}

export interface RulesBulletBlock {
  heading: string;
  body?: string;
  bullets?: string[];
}

export interface RulesTitleCard {
  icon: string;
  name: string;
  desc: string;
}

export interface RulesVariationItem {
  title: string;
  currentValue: string;
  isEnabled?: boolean;
  desc: string;
}

export interface LocalizedRulesContent {
  modalTitle: string;
  closeBtn: string;
  tabs: RulesTabDef[];
  basics: {
    blocks: RulesBulletBlock[];
    cardValuesTitle: string;
    cardValuesBody: string;
  };
  trumps: {
    stripTitle: (count: number) => string;
    stripNote: string;
    blocks: RulesBulletBlock[];
  };
  scoring: {
    activeModeBanner: string;
    blocks: RulesBulletBlock[];
  };
  titles: {
    intro: string;
    items: RulesTitleCard[];
  };
  variations: {
    intro: string;
    currentPrefix: string;
    items: RulesVariationItem[];
  };
}

export function getLocalizedRulesContent(
  lang: Language,
  settings: GameSettings
): LocalizedRulesContent {
  const isSix = settings.topTrumpMode === 'six';
  const topCard = isSix ? '♣\uFE0E6 (Шаха)' : '♣\uFE0E7 (Кочерга)';
  const topCardEn = isSix ? '♣\uFE0E6 (Shakha)' : '♣\uFE0E7 (Kocherga)';

  if (lang === 'ru') {
    const shutoutCurrent =
      settings.shutoutRule === 'dryKozel'
        ? 'Сухой козёл'
        : settings.shutoutRule === 'clearOpponentScore'
          ? 'Сброс счёта'
          : '6 очков';

    const eggsCurrent =
      settings.eggsRule === 'carryPlus2' ? '+2 к след. кону' : 'Только титул';

    const fourQueensCurrent =
      settings.fourQueensRule === 'orderGame'
        ? 'Заказ игры'
        : settings.fourQueensRule === 'autoReshuffle'
          ? 'Пересдача'
          : 'Выкл';

    const revealExtras: string[] = [];
    if (settings.allowBlindThree) revealExtras.push('3 втёмную');
    if (settings.allowFourTableCards) revealExtras.push('4 на стол');
    const revealCurrent =
      revealExtras.length > 0 ? `Открытие + ${revealExtras.join(', ')}` : 'Только открытие';

    return {
      modalTitle: 'Правила «Козла»',
      closeBtn: 'Закрыть',
      tabs: [
        { id: 'basics', label: 'Основы' },
        { id: 'trumps', label: 'Козыри' },
        { id: 'scoring', label: 'Счёт' },
        { id: 'titles', label: 'Титулы' },
        { id: 'variations', label: 'Вариации' },
      ],
      basics: {
        blocks: [
          {
            heading: 'Команды и колода',
            bullets: [
              '4 игрока (2 на 2): Красные против Чёрных. Ваш напарник сидит напротив.',
              'Колода — 32 карты (от 6/7 до Туза). Обычно сдают по 8 карт; при «4 картах на стол» — 1 открытая в первую взятку и 7 на руки.',
            ],
          },
          {
            heading: 'Ход игры и взятки',
            bullets: [
              'Нужно ходить в масть захода. Все Дамы, Валеты и старший козырь всегда относятся к козырям, а не к своей масти.',
              'Если нужной масти нет — можно побить козырем или сбросить любую карту.',
              'Право захода с козыря (★): заходить с козыря может только пара, которой принадлежит козырь (отмечена звездой ★). Соперники могут пойти с козыря, только если на руках остались одни козыри.',
            ],
          },
        ],
        cardValuesTitle: 'Стоимость карт (всего 120 очков)',
        cardValuesBody:
          'Туз — 11 · Десятка — 10 · Король — 4 · Дама — 3 · Валет — 2 · 9, 8, 7, 6 — 0',
      },
      trumps: {
        stripTitle: (count) => `Старшинство козырей (${count} карт)`,
        stripNote: `Постоянные козыри: ${topCard}, все Дамы (♣︎ ♠︎ ♥︎ ♦︎) и все Валеты (♣︎ ♠︎ ♥︎ ♦︎), затем карты козырной масти (Т, 10, К, 9, 8, 7/6).`,
        blocks: [
          {
            heading: 'Как определяется козырь',
            bullets: [
              '1-я раздача игры: игрок с ♣︎Валетом всегда выбирает козырь и ходит первым.',
              '2-я и далее: право переходит по часовой стрелке. Доступны способы вскрытия:',
              '• Открыть верхнюю карту (всегда доступно): обычная карта задаёт козырь; В или Д — тянем следующую (3 подряд — перетасовка); ♣︎Д или ' +
                topCard +
                ' — немедленная перетасовка.',
              '• 3 карты втёмную (если включено): игрок берёт 3 карты и сам объявляет любую масть.',
              '• 4 открытые карты на стол (если включено): каждому сдаётся 1 открытая карта на стол + 7 на руки. Эти 4 карты сразу разыгрываются как 1-я взятка; козырь задаёт 1-я обычная карта (если все 4 старшие — 1-я старшая). Если ' +
                topCard +
                ' ловит ♣︎Д соперника — перетасовка.',
            ],
          },
        ],
      },
      scoring: {
        activeModeBanner:
          settings.scoringMode === 'win'
            ? 'Сейчас: Очки победы — побеждает пара, первой набравшая 12 очков.'
            : 'Сейчас: Штрафные очки — пара, набравшая 12 очков, проигрывает («Козлы»).',
        blocks: [
          {
            heading: 'Очки за раздачу (до 12 в игре)',
            bullets: [
              settings.even30Rule === 'penalty4'
                ? '31–59 очков у проигравших: 2 очка · 1–30 очков (ровно 30 не спасает): 4 очка.'
                : '30–59 очков у проигравших (ровно 30 спасает): 2 очка · 1–29 очков: 4 очка.',
              settings.shutoutRule === 'dryKozel'
                ? '120 : 0 (всухую) — «Сухой козёл»: сразу +1 победа в серии, текущая игра продолжается (+0 очков).'
                : settings.shutoutRule === 'clearOpponentScore'
                  ? '120 : 0 (всухую) — Сброс счёта: обнуляет очки соперника (или ваши штрафные очки) до 0.'
                  : '120 : 0 (всухую): 6 очков.',
              settings.eggsRule === 'carryPlus2'
                ? '60 : 60 («Яйца»): 0 сейчас, +2 переносится на следующую раздачу, а проигравший в конце игры получит «Тухлые яйца».'
                : '60 : 60 («Яйца»): 0 очков, но проигравший эту игру получит титул «Тухлые яйца».',
              `Поимка ♣︎Дамы (${topCard} бьёт ♣︎Д соперника): раздача сразу заканчивается — 4 очка.`,
            ],
          },
          {
            heading: 'Серия игр',
            bullets: [
              'Каждая завершённая игра до 12 (или «Сухой козёл») приносит +1 победу в общий счёт серии.',
              'Все завершённые игры и титулы автоматически сохраняются в разделе «Статистика».',
            ],
          },
        ],
      },
      titles: {
        intro: 'Особые титулы и концовки, которые фиксируются по итогам игры и в статистике:',
        items: [
          {
            icon: '✨',
            name: 'Победа с хвостами (14+ очков)',
            desc: 'Присуждается, если победитель перешагнул порог 12 и закончил игру с 14 или более очками.',
          },
          {
            icon: '🙈',
            name: 'Слепые (12:0 или 14:0)',
            desc: 'Проигравшая команда не набрала ни одного очка за всю игру.',
          },
          {
            icon: '👁',
            name: 'Одноглазые (12:2 или 14:2)',
            desc: 'Проигравшая команда завершила игру всего с 2 очками.',
          },
          {
            icon: '🥚',
            name: 'Тухлые яйца',
            desc: 'Если по ходу игры хотя бы одна раздача завершилась вничью 60 : 60 («Яйца»), проигравшая пара получает «Тухлые яйца».',
          },
          {
            icon: '🏆',
            name: 'Сухой козёл (120:0)',
            desc: 'При включённой опции «Сухой козёл» взятие всех 120 очков сразу даёт +1 победу в серии без добавления очков в текущую игру.',
          },
        ],
      },
      variations: {
        intro:
          'Все модификации ниже настраиваются в «Настройках» (многие действуют сразу прямо по ходу партии):',
        currentPrefix: 'Сейчас',
        items: [
          {
            title: 'Старший козырь (Кочерга / Шаха)',
            currentValue: topCard,
            desc: 'Выбор главного козыря колоды: ♣︎7 «Кочерга» (в колоде 7–Т) или ♣︎6 «Шаха» (♣︎7 заменяется на ♣︎6). Карты обновляются мгновенно прямо во время игры.',
          },
          {
            title: 'Режим счёта (Штрафы / Победы)',
            currentValue: settings.scoringMode === 'win' ? 'Очки победы' : 'Штрафные очки',
            desc: 'Классический «Козёл» идёт на штрафные очки (12 — поражение). Можно переключить на очки победы (12 — победа).',
          },
          {
            title: 'Правило 120 : 0 (всухую)',
            currentValue: shutoutCurrent,
            desc: 'Три варианта на выбор: «6 очков», «Сухой козёл» (+1 победа в серии, +0 в игру) или «Сброс счёта» (обнуление счёта соперника в режиме побед или ваших штрафов в штрафном режиме).',
          },
          {
            title: 'Ничья 60 : 60 («Яйца»)',
            currentValue: eggsCurrent,
            desc: '«Только титул» (отмечает «Тухлые яйца» к концу игры без бонусных очков) или «+2 к след. кону» (переносит +2 очка на победителя следующей раздачи).',
          },
          {
            title: 'Порог ровно 30 / 90 очков',
            currentValue: settings.even30Rule === 'penalty4' ? '30 = 4 очк.' : '30 = 2 очк.',
            desc: 'Решает, спасают ли проигравших ровно 30 очков (2 очка) или для спасения нужно строго больше 30 (31+ → 2 очка, 30 → 4 очка).',
          },
          {
            title: 'Пересдача при ≤ 13 очках',
            currentValue: settings.redealUnder13Points ? 'Вкл' : 'Выкл',
            isEnabled: settings.redealUnder13Points,
            desc: 'Если у любого игрока после полной раздачи (8 карт) на руках 13 очков или меньше — карты пересдаются. Автоматически пропускается при «4 картах на стол» (там по 7 карт).',
          },
          {
            title: 'Все 4 Дамы в одной руке',
            currentValue: fourQueensCurrent,
            isEnabled: settings.fourQueensRule !== 'off',
            desc: '«Пересдача» — автоматическая перетасовка. «Заказ игры» — игрок выбирает: пересдать или сыграть (тогда его пара обязана забрать все оставшиеся взятки, иначе мгновенно проигрывает 4 очка).',
          },
          {
            title: 'Отдача последнего козыря',
            currentValue: settings.allowSingleTrumpSwap ? 'Вкл' : 'Выкл',
            isEnabled: settings.allowSingleTrumpSwap,
            desc: 'Если перед началом раздачи у игрока ровно 1 козырь, он может отдать его напарнику, получив взамен 1 некозырную карту.',
          },
          {
            title: 'Поимка ♣︎Дамы старшим козырем',
            currentValue: settings.catchQueenOfClubsRule ? 'Вкл' : 'Выкл',
            isEnabled: settings.catchQueenOfClubsRule,
            desc: `Если ${topCard} бьёт ♣︎Даму соперника в одной взятке, раздача немедленно завершается и засчитываются 4 очка.`,
          },
          {
            title: 'Способы вскрытия козыря',
            currentValue: revealCurrent,
            desc: 'Открытие верхней карты доступно всегда. В настройках можно отдельно разрешать или запрещать «3 карты втёмную» и «4 карты на стол».',
          },
          {
            title: 'Показывать очки кона',
            currentValue: settings.showPreliminaryRoundPoints ? 'Вкл' : 'Выкл',
            isEnabled: settings.showPreliminaryRoundPoints,
            desc: 'Показывает или скрывает текущую сумму набранных в раздаче очков (0–120) до завершения всех взяток.',
          },
        ],
      },
    };
  }

  // English localization
  const shutoutCurrentEn =
    settings.shutoutRule === 'dryKozel'
      ? 'Dry Kozel'
      : settings.shutoutRule === 'clearOpponentScore'
        ? 'Clear Score'
        : '6 Points';

  const eggsCurrentEn =
    settings.eggsRule === 'carryPlus2' ? '+2 Next Deal' : 'Title Only';

  const fourQueensCurrentEn =
    settings.fourQueensRule === 'orderGame'
      ? 'Order Game'
      : settings.fourQueensRule === 'autoReshuffle'
        ? 'Auto Reshuffle'
        : 'Off';

  const revealExtrasEn: string[] = [];
  if (settings.allowBlindThree) revealExtrasEn.push('Blind 3');
  if (settings.allowFourTableCards) revealExtrasEn.push('4 Table Cards');
  const revealCurrentEn =
    revealExtrasEn.length > 0 ? `Open Top + ${revealExtrasEn.join(', ')}` : 'Open Top Only';

  return {
    modalTitle: 'Kozel Rules',
    closeBtn: 'Close',
    tabs: [
      { id: 'basics', label: 'Basics' },
      { id: 'trumps', label: 'Trumps' },
      { id: 'scoring', label: 'Scoring' },
      { id: 'titles', label: 'Titles' },
      { id: 'variations', label: 'Variations' },
    ],
    basics: {
      blocks: [
        {
          heading: 'Teams & Deck',
          bullets: [
            '4 players (2 vs 2): Reds vs Blacks. Your partner sits directly across from you.',
            '32-card deck (6/7 through Ace). Players receive 8 cards each (or 7 cards in 4-Table-Cards mode where 4 open cards form Trick 1).',
          ],
        },
        {
          heading: 'Trick Play',
          bullets: [
            'Follow the led suit if able. All Queens, Jacks, and the top trump always belong to the trump suit — never their printed suit.',
            'If void in the led suit, you may trump or discard any card.',
            'Trump-owner lead rule (★): Only the team owning trump (marked with ★) may lead a trump card. The opposing team can lead trump only if their hand holds nothing but trumps.',
          ],
        },
      ],
      cardValuesTitle: 'Card Values (120 Points Total)',
      cardValuesBody:
        'Ace 11 · Ten 10 · King 4 · Queen 3 · Jack 2 · 9, 8, 7, 6 = 0',
    },
    trumps: {
      stripTitle: (count) => `Trump Hierarchy (${count} Cards)`,
      stripNote: `Permanent trumps: ${topCardEn}, all Queens (♣︎ ♠︎ ♥︎ ♦︎), all Jacks (♣︎ ♠︎ ♥︎ ♦︎), followed by the trump suit (A, 10, K, 9, 8, 7/6).`,
      blocks: [
        {
          heading: 'Determining Trump Each Deal',
          bullets: [
            'Deal 1: Whoever holds ♣︎Jack always chooses the first trump suit and leads.',
            'Deal 2+: Right rotates clockwise using the enabled reveal styles:',
            `• Open Top Card (always enabled): first normal card sets trump; Q/J flips next (3 high cards in a row reshuffles); ♣︎Q or ${topCardEn} reshuffles immediately.`,
            '• 3 Cards Blind (optional): take 3 cards first and declare any trump suit.',
            `• 4 Open Table Cards (optional): 1 open card on table + 7 cards in hand clockwise. Those 4 open cards immediately play as Trick 1; the first normal card names trump (if all 4 are specials, the first special names trump). If ${topCardEn} catches opposing ♣︎Q on the table, reshuffle.`,
          ],
        },
      ],
    },
    scoring: {
      activeModeBanner:
        settings.scoringMode === 'win'
          ? 'Active: Win Points — first team to 12 wins the game.'
          : 'Active: Penalty Points — first team to 12 loses (becomes the Kozel).',
      blocks: [
        {
          heading: 'Deal Points (Game to 12)',
          bullets: [
            settings.even30Rule === 'penalty4'
              ? 'Loser scores 31–59 pts: 2 pts · 1–30 pts (exact 30 is NOT safe): 4 pts.'
              : 'Loser scores 30–59 pts (exact 30 is safe): 2 pts · 1–29 pts: 4 pts.',
            settings.shutoutRule === 'dryKozel'
              ? '120 : 0 (Dry Kozel): +1 series win immediately; current game continues (+0 pts).'
              : settings.shutoutRule === 'clearOpponentScore'
                ? '120 : 0 (Clear Score): resets opponent win score (or your penalty score) to 0.'
                : '120 : 0 (Shutout): 6 points.',
            settings.eggsRule === 'carryPlus2'
              ? '60 : 60 (Eggs): 0 now, +2 carries to the next deal, and the game loser gets Rotten Eggs.'
              : '60 : 60 (Eggs): 0 pts now; the eventual game loser receives the Rotten Eggs title.',
            `Catching ♣︎Q (${topCardEn} beats opposing ♣︎Q in a trick): deal ends immediately for 4 pts.`,
          ],
        },
        {
          heading: 'Series & Stats',
          bullets: [
            'Each completed game to 12 (or Dry Kozel) awards +1 win to the series tally.',
            'All finished games and earned titles are saved automatically in Stats.',
          ],
        },
      ],
    },
    titles: {
      intro: 'Special honors and titles recorded at the end of each game and in Stats:',
      items: [
        {
          icon: '✨',
          name: 'Win with Tails (14+ pts)',
          desc: 'Awarded when the winning team crosses 12 and finishes at 14 or more points.',
        },
        {
          icon: '🙈',
          name: 'Blind (12:0 or 14:0)',
          desc: 'The losing team finished the game with 0 points.',
        },
        {
          icon: '👁',
          name: 'One-Eyed (12:2 or 14:2)',
          desc: 'The losing team finished the game with only 2 points.',
        },
        {
          icon: '🥚',
          name: 'Rotten Eggs',
          desc: 'If any deal during the game ended in a 60 : 60 tie, the team that loses the game gets Rotten Eggs.',
        },
        {
          icon: '🏆',
          name: 'Dry Kozel (120:0)',
          desc: 'When enabled, a 120:0 shutout grants +1 series win immediately while the current game continues at 0 added points.',
        },
      ],
    },
    variations: {
      intro:
        'All rule variations below can be toggled in Settings (most take effect immediately mid-game):',
      currentPrefix: 'Current',
      items: [
        {
          title: 'Top Trump (Kocherga / Shakha)',
          currentValue: topCardEn,
          desc: 'Switch between ♣︎7 Kocherga and ♣︎6 Shakha as the highest permanent trump. Cards update live even mid-deal.',
        },
        {
          title: 'Scoring Mode (Penalty / Win)',
          currentValue: settings.scoringMode === 'win' ? 'Win Points' : 'Penalty Points',
          desc: 'Classic Kozel counts penalty points to 12 (losing). Switch to Win Points so reaching 12 wins instead.',
        },
        {
          title: '120 : 0 Shutout Rule',
          currentValue: shutoutCurrentEn,
          desc: 'Choose between 6 Points, Dry Kozel (+1 series win, +0 game pts), or Clear Score (resets opponent win score or your penalty score to 0).',
        },
        {
          title: '60 : 60 Tie (Eggs)',
          currentValue: eggsCurrentEn,
          desc: 'Choose Title Only (awards Rotten Eggs at game end with no extra pts) or +2 Next Deal (carries a +2 bonus to the next winner).',
        },
        {
          title: 'Exact 30 / 90 Threshold',
          currentValue: settings.even30Rule === 'penalty4' ? '30 = 4 pts' : '30 = 2 pts',
          desc: 'Decides whether scoring exactly 30 points saves the losing team (2 pts) or triggers double points (4 pts).',
        },
        {
          title: 'Redeal on ≤ 13 Points',
          currentValue: settings.redealUnder13Points ? 'On' : 'Off',
          isEnabled: settings.redealUnder13Points,
          desc: 'Automatically redeals if any full 8-card hand holds 13 or fewer points. Auto-skipped in 4 Table Cards (7 cards in hand).',
        },
        {
          title: 'All 4 Queens in One Hand',
          currentValue: fourQueensCurrentEn,
          isEnabled: settings.fourQueensRule !== 'off',
          desc: 'Auto Reshuffle redeals immediately. Order Game lets the holder reshuffle or order the deal — their team must take every remaining trick or immediately lose 4 pts.',
        },
        {
          title: 'Single-Trump Partner Swap',
          currentValue: settings.allowSingleTrumpSwap ? 'On' : 'Off',
          isEnabled: settings.allowSingleTrumpSwap,
          desc: 'A player dealt exactly 1 trump may pass it to their partner before play begins in exchange for 1 non-trump card.',
        },
        {
          title: 'Catching ♣︎Queen with Top Trump',
          currentValue: settings.catchQueenOfClubsRule ? 'On' : 'Off',
          isEnabled: settings.catchQueenOfClubsRule,
          desc: `If ${topCardEn} captures the opposing team’s ♣︎Queen in a trick, the deal ends immediately for 4 points.`,
        },
        {
          title: 'Trump Reveal Styles',
          currentValue: revealCurrentEn,
          desc: 'Open Top Card is always enabled. Individually allow or disallow 3 Cards Blind and 4 Open Table Cards for Deal 2+.',
        },
        {
          title: 'Show Live Deal Points',
          currentValue: settings.showPreliminaryRoundPoints ? 'On' : 'Off',
          isEnabled: settings.showPreliminaryRoundPoints,
          desc: 'Show or hide the running 0–120 trick point totals while the deal is in progress.',
        },
      ],
    },
  };
}
