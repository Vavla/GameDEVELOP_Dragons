/**
 * Профили раскладки игрового поля.
 *
 * Режим (горизонтальный или вертикальный) определяется один раз при запуске
 * страницы и в процессе игры не меняется: поворот устройства не переключает
 * профиль. Вертикальный профиль включается на узких экранах в портретной
 * ориентации, а горизонтальный — на десктопе и в ландшафте.
 */

export type LayoutMode = 'landscape' | 'portrait';

export interface Layout {
  mode: LayoutMode;
  /** Логические размеры поля (ширина × высота). */
  width: number;
  height: number;

  /** Целевая ширина дракона игрока (пикселей). */
  playerWidth: number;
  /** Насколько гарантированный проход шире дракона (1 — ровно по ширину). */
  freeGapMultiplier: number;
  /** Радиус препятствия. */
  obstacleSize: number;
  /** Диаметр препятствия (для проверки вместимости ряда). */
  obstacleDiameter: number;
  /** Допустимые X-границы препятствий. */
  obstacleMinX: number;
  obstacleMaxX: number;
  /** Максимальное количество препятствий в одном ряду. */
  maxObstaclesPerRow: number;
  /** Стартовая позиция дракона. */
  startX: number;
  startY: number;
  /** Количество вертикальных линий поля: свайп смещает дракона на одну линию. */
  lineCount: number;
  /** Линия финиша по Y. */
  finishY: number;
  /** Размер монеты на экране. */
  coinSize: number;
  /** Целевая ширина летящего дракона-врага. */
  enemyDragonWidth: number;
  /** Высота выпуклости щита игрока. */
  shieldHeight: number;

  /** Размер иконок HUD. */
  hudIconSize: number;
  /** Отступ строки HUD от края экрана. */
  hudMargin: number;
  /** Вертикальная позиция строки HUD. */
  hudTopY: number;
  /** Отступ между группами HUD. */
  hudItemGap: number;
  /** Отступ между иконкой и числом в HUD. */
  hudIconGap: number;
  /** Ширина переноса подсказки внизу экрана. */
  hintWrapWidth: number;

  /** Вертикальная позиция заголовка меню. */
  menuTitleY: number;
  /** Отступ от заголовка до первой кнопки меню. */
  menuTitleButtonGap: number;
  /** Отступ между кнопками меню. */
  menuButtonGap: number;
  /** Смещение стрелок обучения от края дракона. */
  tutorialArrowOffset: number;
}

/** Ширина поля в вертикальном профиле (высота считается из пропорций окна). */
const PORTRAIT_WIDTH = 540;

/** Допустимый диапазон высоты вертикального поля. */
const PORTRAIT_MIN_HEIGHT = 900;
const PORTRAIT_MAX_HEIGHT = 1400;

/** Максимальная ширина окна, при которой портретная ориентация считается узкой. */
const PORTRAIT_MAX_WIDTH = 820;

/**
 * Максимальное число препятствий в ряду при заданных размерах поля:
 * столько, сколько помещается с гарантированным проходом шириной с дракона.
 */
export function computeMaxObstaclesPerRow(
  width: number,
  obstacleDiameter: number,
  freeWidth: number,
): number {
  for (let count = 2; count > 0; count -= 1) {
    if (count * obstacleDiameter <= (2 / 3) * width && width - count * obstacleDiameter >= freeWidth) {
      return count;
    }
  }
  return 1;
}

function buildLayout(): Layout {
  const viewWidth = typeof window !== 'undefined' ? window.innerWidth : 960;
  const viewHeight = typeof window !== 'undefined' ? window.innerHeight : 640;
  const isPortrait = viewWidth <= PORTRAIT_MAX_WIDTH && viewHeight > viewWidth;

  if (!isPortrait) {
    const obstacleSize = 90;
    const obstacleDiameter = obstacleSize * 2;
    return {
      mode: 'landscape',
      width: 960,
      height: 640,
      playerWidth: 350,
      // На десктопе коридор ровно по ширину дракона, как было до правки.
      freeGapMultiplier: 1,
      obstacleSize,
      obstacleDiameter,
      obstacleMinX: 60,
      obstacleMaxX: 900,
      maxObstaclesPerRow: computeMaxObstaclesPerRow(960, obstacleDiameter, 350),
      startX: 480,
      startY: 520,
      // Линии движения: 7 колонок по ~137 px — дракон шириной 350 px
      // занимает две соседние линии, свайп сдвигает его на одну.
      lineCount: 7,
      finishY: 40,
      coinSize: 50,
      enemyDragonWidth: 180,
      shieldHeight: 70,
      hudIconSize: 45,
      hudMargin: 24,
      hudTopY: 34,
      hudItemGap: 18,
      hudIconGap: 8,
      hintWrapWidth: 600,
      menuTitleY: 230,
      menuTitleButtonGap: 20,
      menuButtonGap: 44,
      tutorialArrowOffset: 40,
    };
  }

  const height = Math.min(
    PORTRAIT_MAX_HEIGHT,
    Math.max(PORTRAIT_MIN_HEIGHT, Math.round((PORTRAIT_WIDTH * viewHeight) / viewWidth)),
  );
  const obstacleSize = 62;
  const obstacleDiameter = obstacleSize * 2;
  const playerWidth = 200;
  return {
    mode: 'portrait',
    width: PORTRAIT_WIDTH,
    height,
    playerWidth,
    // В мобильной версии дракон шире линии поля, поэтому гарантированный
    // проход делается чуть шире дракона — иначе пройти нельзя.
    freeGapMultiplier: 1.3,
    obstacleSize,
    obstacleDiameter,
    obstacleMinX: 40,
    obstacleMaxX: PORTRAIT_WIDTH - 40,
    maxObstaclesPerRow: computeMaxObstaclesPerRow(PORTRAIT_WIDTH, obstacleDiameter, playerWidth),
    startX: PORTRAIT_WIDTH / 2,
    startY: height - 150,
    // Линии движения: 5 колонок по 108 px; дракон шириной 200 px
    // занимает две соседние линии, свайп сдвигает его на одну.
    lineCount: 5,
    finishY: 60,
    coinSize: 40,
    enemyDragonWidth: 120,
    shieldHeight: 48,
    hudIconSize: 36,
    hudMargin: 16,
    hudTopY: 30,
    hudItemGap: 12,
    hudIconGap: 6,
    hintWrapWidth: PORTRAIT_WIDTH - 40,
    menuTitleY: Math.round(height * 0.22),
    menuTitleButtonGap: 20,
    menuButtonGap: 32,
    tutorialArrowOffset: 28,
  };
}

/** Профиль раскладки, зафиксированный при запуске страницы. */
export const LAYOUT: Layout = buildLayout();

/** Включён ли вертикальный профиль. */
export function isPortrait(): boolean {
  return LAYOUT.mode === 'portrait';
}