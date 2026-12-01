/** Скорость движения дракона (пикселей в секунду). */
export const PLAYER_SPEED = 310;

/** Масштаб картинки дракона (исходник 88×88). */
export const PLAYER_SCALE = 0.5;

/** Радиус коллизии дракона. */
export const PLAYER_RADIUS = 22;

/** Размер исходной картинки дракона (пикселей). */
export const DRAGON_IMAGE_SIZE = 88;

/** Итоговая ширина дракона на экране (исходник × масштаб). */
export const PLAYER_DISPLAY_WIDTH = DRAGON_IMAGE_SIZE * PLAYER_SCALE;

/** Минимальный непрерывный пустой отрезок в ряду препятствий (равен ширине дракона). */
export const MIN_ROW_FREE_WIDTH = PLAYER_DISPLAY_WIDTH;

/** Верх зоны столкновения дракона — 30px от верха картинки. */
export const PLAYER_HIT_TOP = 30;

/** Низ горизонтальной полосы креста — 80px от верха картинки. */
export const PLAYER_HIT_DOWN = 80;

/** Низ центральной вертикали креста — низ центральной трети картинки. */
export const PLAYER_HIT_BOTTOM = (2 / 3) * DRAGON_IMAGE_SIZE;

/** Ширина центральной вертикали креста — центральная треть картинки. */
export const PLAYER_HIT_STRIP_WIDTH = DRAGON_IMAGE_SIZE / 3;

/** Стартовое количество жизней. */
export const START_LIVES = 3;

/** Монеты за успешное прохождение уровня. */
export const COINS_PER_LEVEL = 10;

/** Количество препятствий на первом уровне. */
export const BASE_OBSTACLES = 10;

/** Радиус препятствия. */
export const OBSTACLE_SIZE = 45;

/** Диаметр препятствия (для проверки 2/3 ряда). */
export const OBSTACLE_DIAMETER = OBSTACLE_SIZE * 2;

/** Размер текстуры препятствия. */
export const OBSTACLE_TEXTURE_SIZE = OBSTACLE_SIZE * 3;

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

/** Отступ между кнопками стартового экрана (пикселей). */
export const MENU_BUTTON_GAP = 35;

/** После прохождения этого уровня дракон (грузятся новые картинки). */
export const ANGRY_DRAGON_AFTER_LEVEL = 5;

/** Доля скорости мира, с которой движется фон (не зависит от фазы). */
export const BACKGROUND_SCROLL_FACTOR = 0.4;

/** Количество плиток фона для бесконечной вертикальной прокрутки. */
export const BACKGROUND_TILES = 2;

/** Амплитуда покачивания фона по горизонтали (пикселей). */
export const BG_SWAY_AMPLITUDE = 60;

/** Частота покачивания фона (радиан в секунду). */
export const BG_SWAY_SPEED = 0.6;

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
