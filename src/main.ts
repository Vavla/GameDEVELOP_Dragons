import './style.css';
import { createGame } from './game/config';
import { isPortrait } from './game/layout';

// Класс режима на body: CSS подстраивает контейнер под вертикальный/горизонтальный
// профиль, зафиксированный при запуске (ориентация в игре не меняется).
document.body.classList.toggle('mode-portrait', isPortrait());
document.body.classList.toggle('mode-landscape', !isPortrait());

createGame('game');
