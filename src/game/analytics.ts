/**
 * Аналитика игры поверх Яндекс.Метрики.
 *
 * Счётчик подключён в index.html. Каждое игровое событие отправляется как
 * отдельная цель «JavaScript-событие» в Метрике: идентификатор цели совпадает
 * с именем события, а игровые параметры передаются объектом. Карта событий и
 * список целей — в docs/ANALYTICS_PLAN.md.
 *
 * Новых зависимостей нет: используется глобальная функция `window.ym`.
 */

/** Идентификатор счётчика Яндекс.Метрики (см. index.html). */
const COUNTER_ID = 114793164;

/** Версия сборки для параметров визита. */
export const APP_VERSION = '1.0.0';

/** Обезличенный идентификатор сессии: связывает события одного захода. */
const sessionId = createSessionId();

declare global {
  interface Window {
    /** Функция Яндекс.Метрики, появляется после загрузки tag.js. */
    ym?: (counterId: number, action: string, ...args: unknown[]) => void;
  }
}

function createSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** Задаёт общие параметры визита: профиль раскладки, тач, версию. */
export function initAnalytics(meta: {
  layoutMode: string;
  isTouch: boolean;
  appVersion: string;
}): void {
  window.ym?.(COUNTER_ID, 'params', {
    layout_mode: meta.layoutMode,
    is_touch: meta.isTouch,
    app_version: meta.appVersion,
  });
}

/**
 * Отправляет игровое событие в Яндекс.Метрику.
 *
 * Если счётчик заблокирован (AdBlock, приватный режим) — вызов молча
 * пропускается, игра продолжает работать. В режиме разработки событие
 * дополнительно пишется в консоль.
 */
export function track(event: string, params: Record<string, unknown> = {}): void {
  const payload = { event, session_id: sessionId, ts: Date.now(), ...params };
  if (import.meta.env.DEV) {
    console.debug('[track]', event, payload);
  }
  window.ym?.(COUNTER_ID, 'reachGoal', event, payload);
}
