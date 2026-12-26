import './style.css';
import { createGame } from './game/config';
import { isPortrait } from './game/layout';
import { APP_VERSION, initAnalytics, track } from './game/analytics';
import { hasProgress } from './game/progress';

// Класс режима на body: CSS подстраивает контейнер под вертикальный/горизонтальный
// профиль, зафиксированный при запуске (ориентация в игре не меняется).
document.body.classList.toggle('mode-portrait', isPortrait());
document.body.classList.toggle('mode-landscape', !isPortrait());

// Тач-устройство определяем по «грубому» указателю: для аналитики этого
// достаточно, игровое управление считает тач по-своему (см. isTouchDevice).
const isTouch =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(pointer: coarse)').matches
    : false;

initAnalytics({
  layoutMode: isPortrait() ? 'portrait' : 'landscape',
  isTouch,
  appVersion: APP_VERSION,
});
track('session_start', { has_progress: hasProgress() });

createGame('game');
