# 🧊 Ledovina — Fan Game Collection

> Персонаж **Ледовина (Ledovina)** придуман **Владимиром, 9 лет** — как идея для Chapter 6 игры Poppy Playtime.
>
> **Fan-made prototype. Not affiliated with Mob Entertainment or Poppy Playtime.**

---

## 📦 Состав архива

```
ledovina-complete.tar.gz (71 KB)
├── ledovina-game/    ← 2D Canvas версия (10 файлов, 936 строк)
└── ledovina-3d/      ← 3D First-Person версия (8 файлов, 1133 строки)
```

Ноль зависимостей. Ноль сборщиков. Всё работает прямо в браузере.

---

## 🚀 Быстрый старт

### 1. Распаковать архив

```bash
tar -xzf ledovina-complete.tar.gz
```

### 2. Запустить сервер

Нужен **любой** локальный HTTP-сервер (ES6 модули не работают через `file://`).

**Вариант A — Python (есть на macOS/Linux из коробки):**
```bash
# 2D версия — порт 3000
python3 -m http.server 3000 --directory ledovina-game

# 3D версия — порт 3001 (в другом терминале)
python3 -m http.server 3001 --directory ledovina-3d
```

**Вариант B — Node.js:**
```bash
npx serve ledovina-game -l 3000
npx serve ledovina-3d -l 3001
```

**Вариант C — PHP:**
```bash
php -S localhost:3000 -t ledovina-game
php -S localhost:3001 -t ledovina-3d
```

### 3. Открыть в браузере

| Версия | URL | Рекомендуемый браузер |
|--------|-----|----------------------|
| 2D Canvas | http://localhost:3000 | Chrome, Firefox, Safari |
| 3D First-Person | http://localhost:3001 | Chrome, Firefox (WebGL 2.0) |

---

## 🎮 Управление

### 2D версия

| Действие | Desktop | Mobile |
|----------|---------|--------|
| Движение | `WASD` / `↑↓←→` | D-pad на экране |
| Heat Hand (таяние) | `Space` / `E` | Кнопка ⚡ |

### 3D версия (First-Person)

| Действие | Клавиша |
|----------|---------|
| Движение | `WASD` / `↑↓←→` |
| Обзор | Мышь (pointer lock) |
| Таяние куба | `Space` / `E` |
| Пауза | `Esc` (снимает pointer lock) |
| Продолжить | Клик мышью |

---

## 🏆 Как победить

1. **Найди Heat Hand** 🔥 — жёлто-оранжевый пульсирующий предмет
2. **Найди 3 ледяных куба** ❄️ — светящиеся голубые кубы
3. **Подойди к кубу → зажми Space** → 2 секунды → куб тает
4. **Растопи все 3** → Ледовина отступает → **VICTORY!**

### ⚠️ Осторожно с Ледовиной

- Патрулирует комнату по 3 точкам
- **Подойдёшь слишком близко** → бросает ледяной снаряд
- **3 попадания** → заморозка → **GAME OVER**
- Прячься за столбами, двигайся непредсказуемо

---

## 🔊 Звук (3D версия)

Процедурный аудио через Web Audio API — **ноль звуковых файлов**.

| Звук | Описание |
|------|----------|
| 🎵 Фоновая музыка | Тёмный дрон A1 (55 Hz) + квинта + призрачный пэд |
| 👣 Шаги | Bandpass-нойз при ходьбе |
| ❄️ Выстрел босса | Свип 900→170 Hz + кристальный shimmer |
| 💥 Попадание | Удар (110→32 Hz) + ледяной хруст |
| ⚠️ Обнаружение | Диссонантная малая секунда (220/233 Hz) |
| 🔥 Таяние | Нарастающий гул + фильтрованный шум |
| ✨ Подбор Heat Hand | Восходящая триада A-C#-E |
| 🧊 Куб растаял | Мажорный арпеджио C-E-G |
| 🏆 Победа | C-мажор аккорд |
| 💀 Проигрыш | Doom sweep + crackle |

---

## 🛠 Стек

| | 2D | 3D |
|--|----|----|
| Рендер | HTML5 Canvas 2D | Three.js r163 (WebGL) |
| Модули | ES6 modules | ES6 modules + importmap |
| Звук | — | Web Audio API |
| Шрифты | Google Fonts (Creepster + Nunito) | Google Fonts (Creepster + Nunito) |
| Размер | ~30 KB (код) | ~38 KB (код) + Three.js из CDN |

---

## 📁 Структура файлов

### 2D (`ledovina-game/`)
```
index.html              — точка входа
style.css               — стили + мобильный D-pad
game.js                 — game loop, state machine, HUD
entities/player.js      — игрок, движение, HP
entities/ledovina.js    — босс, патруль, атака, рисовка
entities/icecube.js     — кубы, таяние, прогресс-бар
systems/collision.js    — AABB коллизии
systems/freeze.js       — freeze flash эффект
systems/input.js        — клавиатура + тач
levels/factory_room.js  — карта комнаты
```

### 3D (`ledovina-3d/`)
```
index.html    — точка входа + importmap для Three.js
style.css     — HUD, оверлеи, виньетка, frost flash
main.js       — сцена, game loop, state machine
player.js     — FPS контроллер, pointer lock, фонарик
boss.js       — 3D модель Ледовины, AI, снаряды
world.js      — фабричная комната, освещение, туман, пыль
objects.js    — ледяные кубы, Heat Hand
sound.js      — процедурный аудио движок
```

---

*Character concept by Vladimir, age 9 · Built with Warp + Oz*
