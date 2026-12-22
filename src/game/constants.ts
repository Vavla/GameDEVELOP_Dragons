/** Скорость движения дракона (пикселей в секунду). */
export const PLAYER_SPEED = 310;

/** Цена усиления «Ускорение 1,5x» в магазине «Гнездо». */
export const SPEED_BOOST_PRICE = 10;

/** Множитель скорости дракона при активном усилении. */
export const SPEED_BOOST_MULTIPLIER = 1.5;

/** На сколько раундов действует усиление «Ускорение 1,5x». */
export const SPEED_BOOST_LEVELS = 2;

/** Цена щита в магазине «Гнездо». */
export const SHIELD_PRICE = 30;

/** Сколько попаданий выдерживает купленный щит. */
export const SHIELD_HITS = 5;

/** Цена огня в магазине «Гнездо». */
export const FIRE_PRICE = 25;

/** Сколько снарядов огня даёт одна покупка. */
export const FIRE_SHOTS = 5;

/** Уровень, с которого в магазине доступны щит и огонь. */
export const SHOP_UNLOCK_LEVEL = 15;

/** Целевая ширина дракона на экране (пикселей). */
export const PLAYER_TARGET_WIDTH = 350;

/** Минимальный непрерывный пустой отрезок в ряду препятствий (равен ширине дракона). */
export const MIN_ROW_FREE_WIDTH = PLAYER_TARGET_WIDTH;


/** Стартовое количество жизней. */
export const START_LIVES = 3;

/** Монеты за прохождение уровня без потери жизней. */
export const COINS_PER_LEVEL = 10;

/** Монеты за прохождение уровня, если жизни были потеряны. */
export const COINS_PER_LEVEL_DAMAGED = 5;

/** Количество препятствий на первом уровне. */
export const BASE_OBSTACLES = 10;

/** Радиус препятствия. */
export const OBSTACLE_SIZE = 90;

/** Диаметр препятствия (для проверки 2/3 ряда). */
export const OBSTACLE_DIAMETER = OBSTACLE_SIZE * 2;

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
export const START_X = 480;

/** Стартовая позиция дракона по Y. */
export const START_Y = 520;

/** Линия финиша (появляется сверху после 40 секунд). */
export const FINISH_Y = 40;

/** Лимит попыток размещения препятствия в ряду. */
export const MAX_PLACEMENT_ATTEMPTS = 300;

/** Минимальный X для препятствий. */
export const OBSTACLE_MIN_X = 60;

/** Максимальный X для препятствий. */
export const OBSTACLE_MAX_X = 900;

/** Вертикальная позиция заголовка на стартовом экране (пикселей). */
export const MENU_TITLE_Y = 230;

/** Отступ от заголовка до первой кнопки стартового экрана (пикселей). */
export const MENU_TITLE_BUTTON_GAP = 20;

/** Отступ между кнопками стартового экрана (пикселей). */
export const MENU_BUTTON_GAP = 35;

/** Ключ текстуры летящего дракона-врага. */
export const ANGRY_DRAGON_TEXTURE_KEY = 'angry-dragon';

/** Целевая ширина летящего дракона-врага на экране (пикселей). */
export const ENEMY_DRAGON_WIDTH = 180;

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

/** Ключ текстуры снаряда «дыхание дракона» (pictures/fire.png). */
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
export const HINT_WRAP_WIDTH = 600;

/** Размер иконок в HUD (пикселей). */
export const HUD_ICON_SIZE = 45;

/** Отступ между иконкой и числом в HUD (пикселей). */
export const HUD_ICON_GAP = 8;

/** Отступ строки HUD от правого верхнего края экрана (пикселей). */
export const HUD_MARGIN = 24;

/** Вертикальная позиция строки HUD в правом верхнем углу (пикселей). */
export const HUD_TOP_Y = 34;

/** Отступ между группами «уровень», «жизни», «монеты», «меню» (пикселей). */
export const HUD_ITEM_GAP = 18;

/** Текст памятки «Правила» в меню внутри игры: управление и основные правила. */
export const RULES_TEXT =
  'Управление\n' +
  'WASD или стрелки — двигать дракона\n' +
  'Q — дыхание огня (тратит снаряд)\n' +
  'R — щит (гасит удар, тратит прочность)\n' +
  'P или Esc — пауза\n' +
  'Enter — продолжить полёт\n' +
  '\n' +
  'Правила\n' +
  'Долети до Гнезда, уклоняясь от препятствий и враждебных драконов. Собирай монеты и трать их в Гнезде.\n' +
  'Вражеское дыхание отнимает много жизней, защищайся или атакуй первым.';

/** Глубина игрового слоя: препятствия, враги и монеты — позади меню и подсказок. */
export const GAMEPLAY_DEPTH = 1;

/** Глубина летящего дракона-врага: выше препятствий и игрока, чтобы не перекрывался. */
export const ENEMY_DEPTH = 3;

/** Ключ текстуры щита игрока (полупрозрачная выпуклая вверх поверхность). */
export const SHIELD_TEXTURE_KEY = 'player-shield';

/** Высота выпуклости щита (пикселей). */
export const SHIELD_HEIGHT = 70;

/** Прозрачность щита. */
export const SHIELD_ALPHA = 0.35;

/** Глубина отрисовки щита: поверх препятствий, игрока и врагов. */
export const SHIELD_DEPTH = 4;

/** Глубина оверлея сообщений (щит, текст, кнопки) — выше игрового слоя и HUD. */
export const MESSAGE_DEPTH = 8;

/** Уровень, на котором показывается обучение. */
export const TUTORIAL_LEVEL = 1;

/** Длительность этапа со стрелками обучения (мс). */
export const TUTORIAL_ARROW_MS = 3000;

/** Смещение стрелок обучения от края дракона (пикселей). */
export const TUTORIAL_ARROW_OFFSET = 40;

/** Количество монет, после накопления которых начинается вторая фаза. */
export const PHASE_2_COINS = 10;

/** Множитель скорости и количества препятствий во второй фазе. */
export const PHASE_2_MULTIPLIER = 1.2;

/**
 * Максимальное количество препятствий в одном ряду.
 * Больше двух не помещается вместе с проходом шириной с дракона:
 * 3 × 180 = 540 px, а свободного места остаётся 840 − 540 = 300 < 350.
 */
export const MAX_OBSTACLES_PER_ROW = 2;

/** Уровень, с которого в полёте появляются монеты для сбора. */
export const COIN_PICKUPS_START_LEVEL = 4;

/** Сколько монет появляется за уровень. */
export const COIN_PICKUPS_PER_LEVEL = 5;

/** Ключ текстуры монеты. */
export const COIN_TEXTURE_KEY = 'coin';

/** Размер монеты на экране (пикселей). */
export const COIN_SIZE = 50;

/** Сколько монет начисляет одна собранная монета. */
export const COIN_VALUE = 1;

/**
 * Расстояние между рядами препятствий при данной скорости мира.
 * Поток должен покрывать раунд и заканчиваться до появления финиша.
 */
export function rowSpacingFor(speed: number, duration: number): number {
  return (speed * (duration - FINISH_QUIET_SECONDS)) / ROWS;
}
