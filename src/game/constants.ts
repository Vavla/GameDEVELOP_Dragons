import { LAYOUT } from './layout';

/** Скорость движения дракона (пикселей в секунду) — для клавиатуры и джойстика. */
export const PLAYER_SPEED = 310;

/** Количество вертикальных линий поля: враги выходят на одной из линий. */
export const LINE_COUNT = LAYOUT.lineCount;

/** Высота полосы джойстика внизу экрана (пикселей). */
export const JOYSTICK_ZONE_HEIGHT = 160;

/**
 * Нижняя граница игрового поля (пикселей): в вертикальной раскладке поле
 * укорочено снизу на высоту джойстика — дракон, препятствия, враги и монеты
 * живут выше него. В горизонтальной раскладке джойстик накладывается на поле.
 */
export function fieldBottomY(): number {
  return LAYOUT.mode === 'portrait' ? LAYOUT.height - JOYSTICK_ZONE_HEIGHT : LAYOUT.height;
}

/** Множитель скорости перелёта между линиями при активном «Ускорение 1,5x». */
export const SPEED_BOOST_MULTIPLIER = 1.5;

/** Цена усиления «Ускорение 1,5x» в «Драконьей лавке». */
export const SPEED_BOOST_PRICE = 10;

/** На сколько раундов действует усиление «Ускорение 1,5x». */
export const SPEED_BOOST_LEVELS = 2;

/** Цена щита в «Драконьей лавке». */
export const SHIELD_PRICE = 30;

/** Сколько попаданий выдерживает купленный щит. */
export const SHIELD_HITS = 5;

/** Цена огня в «Драконьей лавке». */
export const FIRE_PRICE = 25;

/** Сколько снарядов огня даёт одна покупка. */
export const FIRE_SHOTS = 5;

/** Уровень, с которого в магазине доступны щит и огонь. */
export const SHOP_UNLOCK_LEVEL = 15;

/** Целевая ширина дракона на экране (пикселей). */
export const PLAYER_TARGET_WIDTH = LAYOUT.playerWidth;

/**
 * Минимальный непрерывный пустой отрезок в ряду препятствий. В мобильной
 * версии (портрет) он чуть шире дракона, а на десктопе — ровно по его
 * ширину: столкновение считается по видимым пикселям, и проход «впритык»
 * остаётся непроходимым. Множитель задаёт профиль в layout.ts.
 */
export const MIN_ROW_FREE_WIDTH = PLAYER_TARGET_WIDTH * LAYOUT.freeGapMultiplier;


/** Стартовое количество жизней. */
export const START_LIVES = 3;

/** Монеты за прохождение уровня без потери жизней. */
export const COINS_PER_LEVEL = 10;

/** Монеты за прохождение уровня, если жизни были потеряны. */
export const COINS_PER_LEVEL_DAMAGED = 5;

/** Количество препятствий на первом уровне. */
export const BASE_OBSTACLES = 10;

/** Радиус препятствия. */
export const OBSTACLE_SIZE = LAYOUT.obstacleSize;

/** Диаметр препятствия (для проверки 2/3 ряда). */
export const OBSTACLE_DIAMETER = LAYOUT.obstacleDiameter;

/** Максимальная доля ширины ряда, которую могут занимать препятствия. */
export const MAX_ROW_OCCUPANCY = 2 / 3;

/** Количество горизонтальных рядов препятствий на уровне. */
export const ROWS = 10;

/** Скорость движения мира навстречу дракону (пикселей в секунду). */
export const SCROLL_SPEED = 250;

/** Длительность раунда в секундах. */
export const ROUND_DURATION = 30;

/** Сколько секунд до финиша новые ряды препятствий уже не появляются. */
export const FINISH_QUIET_SECONDS = 3;

/** Длительность микро-паузы после удара (мс). */
export const HIT_FREEZE_MS = 350;

/** Стартовая позиция дракона по X. */
export const START_X = LAYOUT.startX;

/** Стартовая позиция дракона по Y. */
export const START_Y = LAYOUT.startY;

/** Линия финиша (появляется сверху после 40 секунд). */
export const FINISH_Y = LAYOUT.finishY;

/** Лимит попыток размещения препятствия в ряду. */
export const MAX_PLACEMENT_ATTEMPTS = 300;

/** Минимальный X для препятствий. */
export const OBSTACLE_MIN_X = LAYOUT.obstacleMinX;

/** Максимальный X для препятствий. */
export const OBSTACLE_MAX_X = LAYOUT.obstacleMaxX;

/** Вертикальная позиция заголовка на стартовом экране (пикселей). */
export const MENU_TITLE_Y = LAYOUT.menuTitleY;

/** Отступ от заголовка до первой кнопки стартового экрана (пикселей). */
export const MENU_TITLE_BUTTON_GAP = LAYOUT.menuTitleButtonGap;

/** Отступ между кнопками стартового экрана (пикселей). */
export const MENU_BUTTON_GAP = LAYOUT.menuButtonGap;

/** Ключ текстуры летящего дракона-врага. */
export const ANGRY_DRAGON_TEXTURE_KEY = 'angry-dragon';

/** Целевая ширина летящего дракона-врага на экране (пикселей). */
export const ENEMY_DRAGON_WIDTH = LAYOUT.enemyDragonWidth;

/** Сколько жизней отнимает столкновение с летящим драконом. */
export const ENEMY_DRAGON_DAMAGE = 2;

/** Сколько жизней отнимает попадание вражеского дыхания (с 20 уровня). */
export const ENEMY_BREATH_DAMAGE = 3;

/** Насколько снаряд дыхания быстрее врага, чтобы не догонять его (пикселей в секунду). */
export const ENEMY_BREATH_EXTRA_SPEED = 90;

/** Верхняя граница поля, выше которой дракон дышит: струя всегда идёт издалека. */
export const ENEMY_BREATH_MAX_Y = 220;

/** Масштаб снаряда вражеского дыхания (та же картинка fire.png). */
export const ENEMY_BREATH_SCALE = 0.35;

/** Оттенок вражеского дыхания, чтобы отличать его от огня игрока. */
export const ENEMY_BREATH_TINT = 0xff6644;

/** Задержка перед первым выдохом врага (секунды). */
export const ENEMY_BREATH_DELAY = 0.3;

/** Пауза между выдохами врага (секунды). */
export const ENEMY_BREATH_INTERVAL = 1.4;

/** Ключ текстуры снаряда «дыхание дракона» (pictures/fire.webp). */
export const FIRE_TEXTURE_KEY = 'fire-breath';

/** Масштаб снаряда относительно исходной картинки (fire.png 450×450). */
export const FIRE_SCALE = 0.3;

/** Скорость снаряда «дыхание дракона» вверх (пикселей в секунду). */
export const FIRE_SPEED = 700;

/** Уровень, с которого включается цикл сложности (после 3-го). */
export const LEVEL_DIFFICULTY_START = 4;

/** Варианты сложности уровня. */
export type LevelDifficulty = 'easy' | 'medium' | 'hard';

/** Цикл после 3-го уровня: простой, сложный, два средних, повтор. */
export const LEVEL_DIFFICULTY_PATTERN: readonly LevelDifficulty[] = [
  'easy',
  'hard',
  'medium',
  'medium',
];

/** Добавка препятствий к базовому количеству уровня. */
export const DIFFICULTY_EXTRA_OBSTACLES: Record<LevelDifficulty, number> = {
  easy: 0,
  medium: 2,
  hard: 4,
};

/** Множитель скорости препятствий. */
export const DIFFICULTY_SPEED_MULTIPLIER: Record<LevelDifficulty, number> = {
  easy: 1,
  medium: 1.2,
  hard: 1.5,
};

/** Доля скорости мира, с которой движется фон (не зависит от фазы). */
export const BACKGROUND_SCROLL_FACTOR = 0.4;

/** Количество плиток фона для бесконечной вертикальной прокрутки. */
export const BACKGROUND_TILES = 2;

/** Насколько затемнять фон (0 — не затемнять, 1 — полностью чёрный). */
export const BACKGROUND_DIM_ALPHA = 0.35;

/** Количество лёгких «перьевых» облаков над фоном. */
export const CLOUD_COUNT = 6;

/** Доля скорости мира, с которой плывут облака (меньше — облака «выше»). */
export const CLOUD_SCROLL_FACTOR = 0.25;

/** Минимальная и максимальная прозрачность облака. */
export const CLOUD_MIN_ALPHA = 0.4;
export const CLOUD_MAX_ALPHA = 0.8;

/** Минимальный и максимальный масштаб облака. */
export const CLOUD_MIN_SCALE = 0.8;
export const CLOUD_MAX_SCALE = 1.8;

/** Ширина переноса подсказки внизу игрового экрана. */
export const HINT_WRAP_WIDTH = LAYOUT.hintWrapWidth;

/** Размер иконок в HUD (пикселей). */
export const HUD_ICON_SIZE = LAYOUT.hudIconSize;

/** Отступ между иконкой и числом в HUD (пикселей). */
export const HUD_ICON_GAP = LAYOUT.hudIconGap;

/** Отступ строки HUD от правого верхнего края экрана (пикселей). */
export const HUD_MARGIN = LAYOUT.hudMargin;

/** Вертикальная позиция строки HUD в правом верхнем углу (пикселей). */
export const HUD_TOP_Y = LAYOUT.hudTopY;

/** Отступ между группами «уровень», «жизни», «монеты», «меню» (пикселей). */
export const HUD_ITEM_GAP = LAYOUT.hudItemGap;

/** Текст памятки «Правила» в меню внутри игры: управление и основные правила. */
export const RULES_TEXT =
  'Управление\n' +
  'Джойстик внизу экрана — отклони ручку, и дракон полетит в эту сторону\n' +
  'WASD или стрелки — свободное движение (клавиатура)\n' +
  'Q — дыхание огня (тратит снаряд)\n' +
  'R — щит (гасит удар, тратит прочность)\n' +
  'P или Esc — пауза\n' +
  'Enter — продолжить полёт\n' +
  '\n' +
  'Правила\n' +
  'Долети до Гнезда, уклоняясь от препятствий и враждебных драконов. Собирай монеты и трать их в Драконьей лавке.\n' +
  'Вражеское дыхание отнимает много жизней, защищайся или атакуй первым.';

/** Вступительный текст первой сцены: завязка и краткие правила. */
export const INTRO_LORE =
  'Молодой северный дракон летит к Гнезду через штормовое небо.\n' +
  'Дорогу стерегут духи бури и другие существа, с которыми тебе еще предстоит столкнуться. Чтобы справиться со всеми препятствиями пригодится скорость и внимательность\n' +
  'Но старейшины северного племени не оставят твоего дракона без помощи - золото предков поможет окрепнуть в пути.\n' +
  'Уклоняйся, собирай монеты и долети до финиша. И не забывай запастись новыми силами и снаряжением в Драконьей лавке.';

/** Содержимое обучающего хаба: заголовок и текст памятки. */
export interface HubContent {
  title: string;
  text: string;
}

/**
 * Хабы по уровням: короткие памятки об уроне, новых врагах и снаряжении.
 * Показываются при старте соответствующего уровня и замирают мир.
 */
export const LEVEL_HUBS: Record<number, HubContent> = {
  5: {
    title: 'Новая угроза близко',
    text:
      'Кажется, вдалеке слышны тяжелые удары крыльев, будь внимательнее \n' +
      'Столкновение отнимает 2 жизни —\n' +
      'уворачивайся или сбивай их огнём.',
  },
  6: {
    title: 'Пепельные драконы',
    text:
      'Кажется, духи погоды привлекли на свою сторону пепельных драконов. Пока они не опытны и летят напролом, пытаясь сбить тебя с курса. Их чешуя прочна и отнимает 2 единицы здоровья. \n' +
      'Уворачивайся еще проворнее.',
  },
  10: {
    title: 'Твоя новая сила уже в Драконьей лавке',
    text:
      'Старейшины северного племени считают, ты стал достаточно опытен для нового оружия - дыхания предков. Один снаряд уничтожает любое препятствие на своем пути, даже пепельного дракона. \n' +
      'Для получения силы загляни в Драконью лавку.',
  },
  15: {
    title: 'Защита',
    text:
      'Загляни в Драконью лавку, тебя уже ждет щит воина. Он поможет тебе лететь напролом, не боясь попадания врага. Но помни, его прочность не вечна, используй с умом\n' +
      'И не забывай убирать щит при использовании дыхания.\n'
  },
  20: {
    title: 'Огнедышащий враг',
    text:
      'Еще опаснее... Вражеский дракон теперь дышит огнём, его пламя разрушает всё на своем пути.\n' +
      'Одно попадание и потеря 3 жизней неизбежна —' +
      'держи щит или уходи в сторону.',
  },
};

/** Глубина игрового слоя: препятствия, враги и монеты — позади меню и подсказок. */
export const GAMEPLAY_DEPTH = 1;

/** Глубина летящего дракона-врага: выше препятствий и игрока, чтобы не перекрывался. */
export const ENEMY_DEPTH = 3;

/** Ключ текстуры щита игрока (полупрозрачная выпуклая вверх поверхность). */
export const SHIELD_TEXTURE_KEY = 'player-shield';

/** Высота выпуклости щита (пикселей). */
export const SHIELD_HEIGHT = LAYOUT.shieldHeight;

/** Прозрачность щита. */
export const SHIELD_ALPHA = 0.35;

/** Глубина отрисовки щита: поверх препятствий, игрока и врагов. */
export const SHIELD_DEPTH = 4;

/** Глубина оверлея сообщений (щит, текст, кнопки) — выше игрового слоя и HUD. */
export const MESSAGE_DEPTH = 8;

/**
 * Доля высоты поля, которую занимает картинка щита сообщений в горизонтальной
 * раскладке: на высоком портрете щит и так соразмерен тексту, а в ландшафте
 * (поле 960×640) прежнее масштабирование делало её выше экрана.
 */
export const MESSAGE_SHIELD_HEIGHT_FRACTION = 0.4;

/** Уровень, на котором показывается обучение. */
export const TUTORIAL_LEVEL = 1;

/** Длительность этапа со стрелками обучения (мс). */
export const TUTORIAL_ARROW_MS = 3000;

/** Смещение стрелок обучения от края дракона (пикселей). */
export const TUTORIAL_ARROW_OFFSET = LAYOUT.tutorialArrowOffset;

/** Количество монет, после накопления которых начинается вторая фаза. */
export const PHASE_2_COINS = 10;

/** Множитель скорости и количества препятствий во второй фазе. */
export const PHASE_2_MULTIPLIER = 1.2;

/**
 * Максимальное количество препятствий в одном ряду.
 * Больше двух не помещается вместе с проходом шириной с дракона:
 * 3 × 180 = 540 px, а свободного места остаётся 840 − 540 = 300 < 350.
 */
export const MAX_OBSTACLES_PER_ROW = LAYOUT.maxObstaclesPerRow;

/** Уровень, с которого в полёте появляются монеты для сбора. */
export const COIN_PICKUPS_START_LEVEL = 4;

/** Сколько монет появляется за уровень. */
export const COIN_PICKUPS_PER_LEVEL = 5;

/** Ключ текстуры монеты. */
export const COIN_TEXTURE_KEY = 'coin';

/** Размер монеты на экране (пикселей). */
export const COIN_SIZE = LAYOUT.coinSize;

/** Сколько монет начисляет одна собранная монета. */
export const COIN_VALUE = 1;

/**
 * Расстояние между рядами препятствий при данной скорости мира.
 * Поток должен покрывать раунд и заканчиваться до появления финиша.
 */
export function rowSpacingFor(speed: number, duration: number): number {
  return (speed * (duration - FINISH_QUIET_SECONDS)) / ROWS;
}
