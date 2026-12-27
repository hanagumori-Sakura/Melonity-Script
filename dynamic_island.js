/******/ (() => { // webpackBootstrap
/*
 * ~ Dynamic Island
 * ~ iOS-style music island with media controls, covers, accent color and synced lyrics
 * ~ author: Hanagumori
 */
const dynamicIslandScript = {};
var dynamic_island;
(function (dynamic_island) {
    const CONFIG_NAME = 'dynamic_island';
    const TAG = '[Dynamic Island]';
    const DEFAULT_ASSETS_DIR = 'C:\\Melonity\\launcher_files\\melonity_dota2\\images';
    const ICON_DIR = '~/images/dynamic_island';
    const PATH_ROOT = ['General', 'Dynamic Island'];
    const PATH_BRIDGE = ['General', 'Dynamic Island', 'Bridge'];
    const PATH_DISPLAY = ['General', 'Dynamic Island', 'Display'];
    const PATH_LYRICS = ['General', 'Dynamic Island', 'Lyrics'];
    const PATH_WAVE = ['General', 'Dynamic Island', 'Visualizer'];
    const K = {
        ROUND_ALL: Enum.RoundCorners.All,
        SNAP_PX: 8,
        LYRICS_CACHE_MAX: 40,
        DEFAULT_PORT: 47321,
        WIDTH_TIME: 0.22,
        HEIGHT_TIME: 0.22,
        COVER_FADE_TIME: 0.38,
        LYRIC_SLIDE_TIME: 0.24,
        TOAST_DURATION: 2.2,
        VOLUME_HUD_DURATION: 2.0,
        VOLUME_STEP: 4,
        COLOR_SPEED: 8,
        ALPHA_SPEED: 14,
        FOCUS_SPEED: 10,
        EQ_SPEED: 14,
        MARQUEE_SPEED: 32,
        MARQUEE_PAUSE: 1.6,
        COMPACT_H: 44,
        COMPACT_COVER: 28,
        COMPACT_PAD_L: 8,
        COMPACT_PAD_R: 14,
        COMPACT_GAP: 10,
        COMPACT_MIN_W: 168,
        EXPANDED_MIN_W: 380,
        EXPANDED_MAX_W: 480,
        EXPANDED_PAD: 14,
        EXPANDED_COVER: 50,
        EXPANDED_COVER_R: 10,
        EXPANDED_RADIUS: 24,
        EXPANDED_GAP_BAR: 14,
        EXPANDED_BAR_ROW: 14,
        EXPANDED_GAP_CTRL: 12,
        EXPANDED_HDR_GAP: 10,
        EXPANDED_LYR_BTN: 24,
        LYRICS_PANEL_RADIUS: 18,
        LYRICS_PANEL_GAP: 10,
        LYRICS_PANEL_PAD_X: 12,
        LYRICS_PANEL_PAD_Y: 10,
        LYRICS_ACTIVE_GAP: 6,
        LYRICS_PILL_PAD_X: 10,
        PROGRESS_H: 4,
        CONTROL_BTN: 28,
        PLAY_BTN: 34,
        FONT_TITLE: 14,
        FONT_SUB: 12,
        FONT_TIME: 11,
        FONT_CLOCK: 12,
        FONT_LYRIC_COMPACT: 13,
        BASE_BG_R: 12,
        BASE_BG_G: 12,
        BASE_BG_B: 16,
        BLUR_INTERVAL_S: 0.12,
    };
    const DICT = {
        en: {
            stOff: 'Disabled',
            stConnecting: 'Connecting...',
            stOk: 'Connected',
            stOkSrc: (src) => `Connected (${src})`,
            stIdle: 'No active playback',
            stOffline: 'Bridge offline',
            statusPrefix: (val) => `Status: ${val}`,
            lyricsLoading: 'Searching lyrics...',
            lyricsNone: 'No synced lyrics',
            waitingTrack: 'Nothing playing',
            offlineHint: 'Run DynamicIslandBridge.exe',
        },
        ru: {
            stOff: 'Выключен',
            stConnecting: 'Подключение...',
            stOk: 'Подключено',
            stOkSrc: (src) => `Подключено (${src})`,
            stIdle: 'Ничего не играет',
            stOffline: 'Мост не запущен',
            statusPrefix: (val) => `Статус: ${val}`,
            lyricsLoading: 'Поиск текста...',
            lyricsNone: 'Текст не найден',
            waitingTrack: 'Ничего не играет',
            offlineHint: 'Запусти DynamicIslandBridge.exe',
        },
    };
    function L() {
        return Menu.GetLocale() === 'ru' ? DICT.ru : DICT.en;
    }
    function readNullableNumber(key) {
        const raw = Config.Read(CONFIG_NAME, key, null);
        return typeof raw === 'number' && Number.isFinite(raw) ? raw : null;
    }
    const storage = {
        islandXPct: readNullableNumber('islandXPct'),
        islandYPx: readNullableNumber('islandYPx'),
        lyricsXPct: readNullableNumber('lyricsXPct'),
        lyricsYPx: readNullableNumber('lyricsYPx'),
        lyricsCustom: Config.Read(CONFIG_NAME, 'lyricsCustom', false) === true,
        showRemaining: Config.Read(CONFIG_NAME, 'showRemaining', true) !== false,
    };
    function saveStorageKey(key, value) {
        Config.Write(CONFIG_NAME, key, value);
        Config.SaveConfig(CONFIG_NAME);
    }
    const state = {
        screenSize: Renderer.GetScreenSize(),
        connState: 'connecting',
        sourceName: '',
        pollBusy: false,
        lyricsBusy: false,
        controlBusy: false,
        nextPollAt: 0,
        nextLyricsTry: 0,
        nextConfigAt: 0,
        backoffUntil: 0,
        syncAt: 0,
        firstTrackSeen: false,
        toastUntil: 0,
        volume: -1,
        muted: false,
        volumeHudUntil: 0,
        manualExpanded: false,
        lyricsOpen: true,
        hoverIsland: false,
        hoverLyrics: false,
        hoverKind: null,
        hoverLyricIdx: null,
        hoverLyricTime: null,
        lyricHits: [],
        seekRect: null,
        seeking: false,
        dragTarget: null,
        dragOffX: 0,
        dragOffY: 0,
        dragX: null,
        dragY: null,
        islandRect: { x: 0, y: 0, w: 0, h: 0 },
        lyricsRect: { x: 0, y: 0, w: 0, h: 0 },
        track: null,
        coverMem: new Map(),
        coverMode: null,
        coverImage: null,
        prevCoverImage: null,
        coverFadeT: 1,
        coverTag: null,
        coverRetryAt: 0,
        accentRgb: null,
        lyricsCache: new Map(),
        lyricsOrder: [],
        lyricsKey: null,
        lyricsData: null,
        activeLyricIdx: 0,
        prevLyricIdx: 0,
        lyricAnimT: 1,
        lastStatusText: '',
        lastErrLogged: null,
        clockSec: -1,
        clockText: '00:00',
        eqPhase: 0,
        audioOk: false,
        audioBusy: false,
        nextAudioAt: 0,
        audioBass: 0,
        audioEnergy: 0,
        audioBands: [0, 0, 0, 0, 0, 0, 0, 0],
        wavePhase: 0,
        prevBass: 0,
        lastKickAt: 0,
        waveRings: [],
        lastFrameMs: Date.now(),
        lastTickAt: 0,
        marqueeTitle: { text: '', offset: 0, timer: 0, dir: 1 },
        marqueeArtist: { text: '', offset: 0, timer: 0, dir: 1 },
        marqueeCompact: { text: '', offset: 0, timer: 0, dir: 1 },
        marqueeToastTitle: { text: '', offset: 0, timer: 0, dir: 1 },
        marqueeToastArtist: { text: '', offset: 0, timer: 0, dir: 1 },
    };
    const anim = {
        w: undefined,
        wFrom: 0,
        wTo: 0,
        wT: 1,
        h: undefined,
        hFrom: 0,
        hTo: 0,
        hT: 1,
        lyrH: undefined,
        lyrHFrom: 0,
        lyrHTo: 0,
        lyrHT: 1,
        lyrW: undefined,
        lyrWFrom: 0,
        lyrWTo: 0,
        lyrWT: 1,
        bass: 0,
        energy: 0,
        bands: [0, 0, 0, 0, 0, 0, 0, 0],
        alpha: 0,
        lyrAlpha: 0,
        focus: 1,
        volAlpha: 0,
        volFill: 0,
        expand: 0,
        accentR: 29,
        accentG: 185,
        accentB: 84,
        targetR: 29,
        targetG: 185,
        targetB: 84,
        eq: [0.25, 0.25, 0.25, 0.25],
        dt: 0.016,
    };
    const assets = {
        loaded: false,
        fonts: new Map(),
        svg: {},
        islandBlur: { tex: null, img: null, key: '', lastAt: 0 },
        lyricsBlur: { tex: null, img: null, key: '', lastAt: 0 },
    };
    function nowSec() {
        return Date.now() / 1000;
    }
    function clamp(v, lo, hi) {
        if (v < lo)
            return lo;
        if (v > hi)
            return hi;
        return v;
    }
    function smooth(cur, target, speed, dt) {
        return cur + (target - cur) * (1 - Math.exp(-dt * speed));
    }
    function easeOutCubic(t) {
        const k = 1 - t;
        return 1 - k * k * k;
    }
    function formatTime(ms) {
        const sec = Math.max(0, Math.floor((ms || 0) / 1000));
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    }
    function clockString() {
        const sec = Math.floor(Date.now() / 1000);
        if (sec !== state.clockSec) {
            state.clockSec = sec;
            const d = new Date(sec * 1000);
            const hh = d.getHours();
            const mm = d.getMinutes();
            state.clockText = `${hh < 10 ? '0' : ''}${hh}:${mm < 10 ? '0' : ''}${mm}`;
        }
        return state.clockText;
    }
    function colorToRgb(c) {
        if (!c)
            return [29, 185, 84];
        if (Array.isArray(c)) {
            return [
                clamp(Math.round(c[0] ?? 29), 0, 255),
                clamp(Math.round(c[1] ?? 185), 0, 255),
                clamp(Math.round(c[2] ?? 84), 0, 255),
            ];
        }
        return [
            clamp(Math.round(c.r ?? 29), 0, 255),
            clamp(Math.round(c.g ?? 185), 0, 255),
            clamp(Math.round(c.b ?? 84), 0, 255),
        ];
    }
    function hsvToRgb(h, s, v) {
        const hue = (((h % 1) + 1) % 1) * 6;
        const i = Math.floor(hue);
        const f = hue - i;
        const p = v * (1 - s);
        const q = v * (1 - s * f);
        const t = v * (1 - s * (1 - f));
        let r = v;
        let g = t;
        let b = p;
        if (i === 1) {
            r = q;
            g = v;
            b = p;
        }
        else if (i === 2) {
            r = p;
            g = v;
            b = t;
        }
        else if (i === 3) {
            r = p;
            g = q;
            b = v;
        }
        else if (i === 4) {
            r = t;
            g = p;
            b = v;
        }
        else if (i >= 5) {
            r = v;
            g = p;
            b = q;
        }
        return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
    }
    function isAltDown() {
        return Input.IsKeyDown(Enum.ButtonCode.KEY_LALT) || Input.IsKeyDown(Enum.ButtonCode.KEY_RALT);
    }
    function ensureAssets() {
        if (assets.loaded)
            return;
        assets.loaded = true;
        const names = ['play', 'pause', 'prev', 'next', 'note', 'lyrics', 'vol', 'mute'];
        for (const name of names) {
            assets.svg[name] = Renderer.LoadImage(`${ICON_DIR}/${name}.svg`, 48, 48);
        }
    }
    function getFont(size, bold) {
        const px = Math.max(9, Math.round(size));
        const key = `${px}:${bold ? 1 : 0}`;
        const cached = assets.fonts.get(key);
        if (cached)
            return cached;
        const font = new Font('Segoe UI', {
            Size: px,
            Weight: bold ? 650 : 500,
            OpticalSize: Math.min(144, Math.max(14, px)),
            Width: 100,
            spacingEM: bold ? 0.02 : 0.03,
        });
        assets.fonts.set(key, font);
        return font;
    }
    function textSize(font, text) {
        if (!text)
            return [0, 0];
        return font.GetTextSize(text);
    }
    function utf8Truncate(font, text, maxW) {
        if (!text)
            return '';
        if (textSize(font, text)[0] <= maxW)
            return text;
        const ell = '…';
        const limit = Math.max(0, maxW - textSize(font, ell)[0]);
        let cur = '';
        let lastOk = '';
        for (const ch of text) {
            const next = cur + ch;
            if (textSize(font, next)[0] > limit)
                break;
            cur = next;
            lastOk = next;
        }
        return lastOk.trimEnd() + ell;
    }
    function splitLyricPair(text) {
        if (!text)
            return ['', null];
        const nl = text.indexOf('\n');
        if (nl < 0)
            return [text, null];
        const mainT = text.slice(0, nl);
        const subT = text.slice(nl + 1);
        return [mainT, subT.length > 0 ? subT : null];
    }
    function wrapText(font, text, maxW, maxLines) {
        if (!text)
            return [];
        if (textSize(font, text)[0] <= maxW)
            return [text];
        const lines = [];
        const words = text.split(/\s+/).filter(Boolean);
        let cur = '';
        for (let i = 0; i < words.length; i++) {
            const word = words[i];
            const cand = cur === '' ? word : `${cur} ${word}`;
            if (textSize(font, cand)[0] <= maxW) {
                cur = cand;
            }
            else if (cur !== '') {
                lines.push(cur);
                if (lines.length >= maxLines - 1) {
                    const tail = words.slice(i).join(' ');
                    lines.push(utf8Truncate(font, tail, maxW));
                    return lines;
                }
                cur = word;
            }
            else {
                lines.push(utf8Truncate(font, word, maxW));
                if (lines.length >= maxLines)
                    return lines;
                cur = '';
            }
        }
        if (cur !== '' && lines.length < maxLines)
            lines.push(cur);
        return lines;
    }
    function parseJsonObject(raw) {
        if (!raw || raw[0] !== '{' && raw[0] !== '[') {
            const trimmed = raw ? raw.trim() : '';
            if (!trimmed)
                return null;
            raw = trimmed;
        }
        if (raw[0] !== '{')
            return null;
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : null;
    }
    function log(text) {
        if (ui.debug.GetValue()) {
            Log.Write(`${TAG} ${text}`);
        }
    }
    Menu.SetPathLocale(PATH_ROOT, 'ru', ['General', 'Dynamic Island']);
    Menu.SetPathLocale(PATH_BRIDGE, 'ru', ['General', 'Dynamic Island', 'Мост и управление']);
    Menu.SetPathLocale(PATH_DISPLAY, 'ru', ['General', 'Dynamic Island', 'Отображение']);
    Menu.SetPathLocale(PATH_LYRICS, 'ru', ['General', 'Dynamic Island', 'Текст песни']);
    Menu.SetPathLocale(PATH_WAVE, 'ru', ['General', 'Dynamic Island', 'Визуалайзер']);
    Menu.SetImage(PATH_ROOT, `${ICON_DIR}/note.svg`);
    const ui = {
        enable: Menu.AddToggle(PATH_BRIDGE, 'Enable', true)
            .SetGeneral(true)
            .SetNameLocale('ru', 'Включить')
            .MergeWithNext(),
        statusLabel: Menu.AddLabel(PATH_BRIDGE, 'Status: Connecting...')
            .SetNameLocale('ru', 'Статус: Подключение...')
            .MergeWithNext(),
        port: Menu.AddInputBox(PATH_BRIDGE, 'Local port', String(K.DEFAULT_PORT))
            .SetNameLocale('ru', 'Локальный порт')
            .SetTip('Default: 47321', 'en')
            .SetTip('По умолчанию: 47321', 'ru')
            .MergeWithNext(),
        assetsDir: Menu.AddInputBox(PATH_BRIDGE, 'Assets folder', DEFAULT_ASSETS_DIR)
            .SetNameLocale('ru', 'Папка обложек')
            .SetTip('Melonity images folder', 'en')
            .SetTip('Папка images Melonity', 'ru')
            .MergeWithNext(),
        reconnectBtn: Menu.AddButton(PATH_BRIDGE, 'Reconnect', () => reconnectNow())
            .SetNameLocale('ru', 'Переподключить')
            .MergeWithNext(),
        bindToggle: Menu.AddKeyBind(PATH_BRIDGE, 'Play / Pause', Enum.ButtonCode.KEY_NONE)
            .SetNameLocale('ru', 'Пауза / Плей')
            .MergeWithNext(),
        bindNext: Menu.AddKeyBind(PATH_BRIDGE, 'Next track', Enum.ButtonCode.KEY_NONE)
            .SetNameLocale('ru', 'Следующий трек')
            .MergeWithNext(),
        bindPrev: Menu.AddKeyBind(PATH_BRIDGE, 'Previous track', Enum.ButtonCode.KEY_NONE)
            .SetNameLocale('ru', 'Предыдущий трек')
            .MergeWithNext(),
        bindExpand: Menu.AddKeyBind(PATH_BRIDGE, 'Expand / Collapse', Enum.ButtonCode.KEY_NONE)
            .SetNameLocale('ru', 'Раскрыть / Свернуть')
            .MergeWithNext(),
        debug: Menu.AddToggle(PATH_BRIDGE, 'Debug log', false)
            .SetNameLocale('ru', 'Отладочный лог')
            .SetColumn(0),
        displayMode: Menu.AddComboBox(PATH_DISPLAY, 'Island mode', ['Auto (hover)', 'Always compact', 'Always expanded'], 0)
            .SetNameLocale('ru', 'Режим острова')
            .SetComboBoxLocale('ru', ['Авто (наведение)', 'Всегда компактный', 'Всегда раскрытый'])
            .MergeWithNext(),
        displayToggles: Menu.AddToggleBlock(PATH_DISPLAY, ['Cover', 'Accent', 'Clock', 'Hide idle', 'Blur'], [true, true, true, true, true], false)
            .SetToggleBlockLocale('ru', ['Обложка', 'Акцент', 'Часы', 'Скрывать', 'Размытие'])
            .SetToggleBlockTipsTranslated('ru', [
            'Показывать обложку альбома',
            'Брать доминантный цвет из обложки',
            'Показывать текущее время',
            'Скрывать остров, когда ничего не играет',
            'Размытие фона под карточками',
        ])
            .MergeWithNext(),
        accentColor: Menu.AddColorPicker(PATH_DISPLAY, 'Fallback accent', new Color(29, 185, 84, 255))
            .SetNameLocale('ru', 'Запасной цвет')
            .MergeWithNext(),
        scale: Menu.AddSlider(PATH_DISPLAY, 'Scale (%)', 120, 180, 120, 1)
            .SetNameLocale('ru', 'Масштаб (%)')
            .MergeWithNext(),
        posX: Menu.AddSlider(PATH_DISPLAY, 'Position X (%)', 0, 100, storage.islandXPct !== null ? Math.round(storage.islandXPct) : 50, 1)
            .SetNameLocale('ru', 'Позиция X (%)')
            .MergeWithNext(),
        posY: Menu.AddSlider(PATH_DISPLAY, 'Top offset (px)', 0, 600, storage.islandYPx !== null ? Math.round(storage.islandYPx) : 12, 1)
            .SetNameLocale('ru', 'Отступ сверху (px)')
            .MergeWithNext(),
        opacity: Menu.AddSlider(PATH_DISPLAY, 'Hover opacity (%)', 40, 100, 94, 1)
            .SetNameLocale('ru', 'Непрозрачность (%)')
            .MergeWithNext(),
        idleOpacity: Menu.AddSlider(PATH_DISPLAY, 'Idle opacity (%)', 25, 100, 72, 1)
            .SetNameLocale('ru', 'Прозрачность в покое (%)')
            .SetTip('Hold Alt + LMB to drag cards.', 'en')
            .SetTip('Alt + ЛКМ перетаскивает карточки.', 'ru')
            .MergeWithNext(),
        pollInterval: Menu.AddSlider(PATH_DISPLAY, 'Poll interval (s)', 0.2, 2.0, 0.4, 0.1)
            .SetNameLocale('ru', 'Интервал опроса (с)')
            .MergeWithNext(),
        resetPosBtn: Menu.AddButton(PATH_DISPLAY, 'Reset positions', () => resetPositions())
            .SetNameLocale('ru', 'Сбросить позиции')
            .SetColumn(1),
        lyricsToggles: Menu.AddToggleBlock(PATH_LYRICS, ['Synced', 'Separate', 'Auto width', 'Karaoke', 'In pill'], [true, true, true, true, true], false)
            .SetToggleBlockLocale('ru', ['Текст', 'Карточка', 'Автоширина', 'Караоке', 'В плашке'])
            .SetToggleBlockTipsTranslated('ru', [
            'Синхронизированный текст трека',
            'Отдельная карточка текста',
            'Плавно подгонять ширину под строку',
            'Караоке-подсветка текущей строки',
            'Показывать строку в плашке, если карточка скрыта',
        ])
            .MergeWithNext(),
        lyricsMode: Menu.AddComboBox(PATH_LYRICS, 'Lyrics layout', ['Full card', 'Subtitles (1 line)'], 0)
            .SetNameLocale('ru', 'Вид текста')
            .SetComboBoxLocale('ru', ['Полная карточка', 'Субтитры (1 строка)'])
            .MergeWithNext(),
        lyricsAlign: Menu.AddComboBox(PATH_LYRICS, 'Text align', ['Center', 'Left'], 0)
            .SetNameLocale('ru', 'Выравнивание')
            .SetComboBoxLocale('ru', ['По центру', 'Слева'])
            .MergeWithNext(),
        lyricsPlace: Menu.AddComboBox(PATH_LYRICS, 'Card position', ['Below island', 'Above island', 'Custom position'], storage.lyricsCustom ? 2 : 0)
            .SetNameLocale('ru', 'Позиция карточки')
            .SetComboBoxLocale('ru', ['Под островом', 'Над островом', 'Своя позиция'])
            .MergeWithNext(),
        lyricsX: Menu.AddSlider(PATH_LYRICS, 'Lyrics X (%)', 0, 100, storage.lyricsXPct !== null ? Math.round(storage.lyricsXPct) : 50, 1)
            .SetNameLocale('ru', 'Текст X (%)')
            .MergeWithNext(),
        lyricsY: Menu.AddSlider(PATH_LYRICS, 'Lyrics Y (px)', 0, 1000, storage.lyricsYPx !== null ? Math.round(storage.lyricsYPx) : 150, 1)
            .SetNameLocale('ru', 'Текст Y (px)')
            .MergeWithNext(),
        lyricsFontSize: Menu.AddSlider(PATH_LYRICS, 'Font size (px)', 10, 20, 13, 1)
            .SetNameLocale('ru', 'Размер шрифта (px)')
            .MergeWithNext(),
        lyricsLines: Menu.AddSlider(PATH_LYRICS, 'Visible lines', 1, 5, 3, 1)
            .SetNameLocale('ru', 'Видимых строк')
            .MergeWithNext(),
        lyricsWidth: Menu.AddSlider(PATH_LYRICS, 'Card width (px)', 260, 640, 440, 1)
            .SetNameLocale('ru', 'Ширина карточки (px)')
            .MergeWithNext(),
        lyricsOffset: Menu.AddSlider(PATH_LYRICS, 'Sync offset (ms)', -2000, 2000, 0, 50)
            .SetNameLocale('ru', 'Смещение текста (мс)')
            .SetTip('Positive shows lines earlier, negative delays them.', 'en')
            .SetTip('Плюс показывает строки раньше, минус задерживает.', 'ru')
            .MergeWithNext(),
        lyricWidth: Menu.AddSlider(PATH_LYRICS, 'Max pill width (px)', 180, 540, 380, 1)
            .SetNameLocale('ru', 'Макс. ширина плашки (px)')
            .MergeWithNext(),
        lyricsReloadBtn: Menu.AddButton(PATH_LYRICS, 'Reload lyrics', () => {
            if (state.track && state.track.key !== '') {
                requestLyrics(state.track.key, true);
            }
        })
            .SetNameLocale('ru', 'Перезагрузить текст')
            .SetColumn(0),
        waveToggles: Menu.AddToggleBlock(PATH_WAVE, ['Bass lines', 'Shockwave', 'On lyrics'], [true, true, false], false)
            .SetToggleBlockLocale('ru', ['Линии', 'Кик-волна', 'На тексте'])
            .SetToggleBlockTipsTranslated('ru', [
            'Линии вокруг острова, пульсирующие под басс',
            'Расходящийся контур на сильных ударах басса',
            'Дублировать визуалайзер на карточке текста',
        ])
            .MergeWithNext(),
        waveStyle: Menu.AddComboBox(PATH_WAVE, 'Style', ['Orbit lines', 'Side bars', 'Orbit + bars', 'Perimeter wave', 'Sound halo', 'Full combo'], 0)
            .SetNameLocale('ru', 'Стиль')
            .SetComboBoxLocale('ru', [
            'Орбитальные линии',
            'Боковые полосы',
            'Орбита + полосы',
            'Волна по контуру',
            'Звуковой контур',
            'Полное комбо',
        ])
            .MergeWithNext(),
        waveColorMode: Menu.AddComboBox(PATH_WAVE, 'Color mode', ['Album accent', 'Custom color', 'Dual tone', 'Rainbow', 'Bass heat'], 0)
            .SetNameLocale('ru', 'Цвет линий')
            .SetComboBoxLocale('ru', ['Цвет обложки', 'Свой цвет', 'Двухцветный', 'Радуга', 'Жар от басса'])
            .MergeWithNext(),
        waveCustomColor: Menu.AddColorPicker(PATH_WAVE, 'Custom color', new Color(120, 195, 255, 255))
            .SetNameLocale('ru', 'Свой цвет линий')
            .MergeWithNext(),
        waveIntensity: Menu.AddSlider(PATH_WAVE, 'Bass punch (%)', 30, 200, 100, 1)
            .SetNameLocale('ru', 'Сила басса (%)')
            .MergeWithNext(),
        waveOpacity: Menu.AddSlider(PATH_WAVE, 'Line opacity (%)', 20, 100, 80, 1)
            .SetNameLocale('ru', 'Яркость линий (%)')
            .MergeWithNext(),
        waveSpeed: Menu.AddSlider(PATH_WAVE, 'Motion speed (%)', 0, 300, 100, 1)
            .SetNameLocale('ru', 'Скорость движения (%)')
            .MergeWithNext(),
        waveCount: Menu.AddSlider(PATH_WAVE, 'Lines / bars', 2, 8, 4, 1)
            .SetNameLocale('ru', 'Кол-во линий / полос')
            .MergeWithNext(),
        waveThickness: Menu.AddSlider(PATH_WAVE, 'Thickness (px)', 1.0, 4.0, 1.8, 0.1)
            .SetNameLocale('ru', 'Толщина (px)')
            .MergeWithNext(),
        waveOffset: Menu.AddSlider(PATH_WAVE, 'Edge gap (px)', 2, 20, 5, 1)
            .SetNameLocale('ru', 'Отступ от края (px)')
            .MergeWithNext(),
        waveLength: Menu.AddSlider(PATH_WAVE, 'Ribbon length (%)', 40, 180, 100, 1)
            .SetNameLocale('ru', 'Длина линий (%)')
            .SetColumn(1),
    };
    const folderBridge = Menu.GetFolder(PATH_BRIDGE);
    const folderDisplay = Menu.GetFolder(PATH_DISPLAY);
    const folderLyrics = Menu.GetFolder(PATH_LYRICS);
    const folderWave = Menu.GetFolder(PATH_WAVE);
    if (folderBridge)
        folderBridge.SetFolderTitleTranslated('ru', 'Мост и управление').SetColumn(0).SetOrdering(0);
    if (folderDisplay)
        folderDisplay.SetFolderTitleTranslated('ru', 'Отображение').SetColumn(1).SetOrdering(1);
    if (folderLyrics)
        folderLyrics.SetFolderTitleTranslated('ru', 'Текст песни').SetColumn(0).SetOrdering(2);
    if (folderWave)
        folderWave.SetFolderTitleTranslated('ru', 'Визуалайзер').SetColumn(1).SetOrdering(3);
    const flagCover = () => ui.displayToggles.GetSlotValueByIndex(0);
    const flagCoverAccent = () => ui.displayToggles.GetSlotValueByIndex(1);
    const flagShowClock = () => ui.displayToggles.GetSlotValueByIndex(2);
    const flagHideIdle = () => ui.displayToggles.GetSlotValueByIndex(3);
    const flagBlur = () => ui.displayToggles.GetSlotValueByIndex(4);
    const flagLyrics = () => ui.lyricsToggles.GetSlotValueByIndex(0);
    const flagLyricsSeparate = () => ui.lyricsToggles.GetSlotValueByIndex(1);
    const flagLyricsAutoWidth = () => ui.lyricsToggles.GetSlotValueByIndex(2);
    const flagLyricsKaraoke = () => ui.lyricsToggles.GetSlotValueByIndex(3);
    const flagLyricsCompact = () => ui.lyricsToggles.GetSlotValueByIndex(4);
    const flagWave = () => ui.waveToggles.GetSlotValueByIndex(0);
    const flagWavePulse = () => ui.waveToggles.GetSlotValueByIndex(1);
    const flagWaveOnLyrics = () => ui.waveToggles.GetSlotValueByIndex(2);
    function getPort() {
        const p = Number(ui.port.GetValue());
        if (!Number.isFinite(p) || p < 1024 || p > 65535)
            return K.DEFAULT_PORT;
        return Math.floor(p);
    }
    function getAssetsDir() {
        const raw = (ui.assetsDir.GetValue() || '').trim();
        return raw.length > 0 ? raw : DEFAULT_ASSETS_DIR;
    }
    function updateStatusLabel() {
        const dict = L();
        let val = '';
        if (state.connState === 'ok' && state.sourceName !== '')
            val = dict.stOkSrc(state.sourceName);
        else if (state.connState === 'ok')
            val = dict.stOk;
        else if (state.connState === 'off')
            val = dict.stOff;
        else if (state.connState === 'connecting')
            val = dict.stConnecting;
        else if (state.connState === 'idle')
            val = dict.stIdle;
        else
            val = dict.stOffline;
        const text = dict.statusPrefix(val);
        if (text !== state.lastStatusText) {
            state.lastStatusText = text;
            ui.statusLabel.SetNameLocale('en', text);
            ui.statusLabel.SetNameLocale('ru', text);
        }
    }
    function applyAccent(rgb) {
        if (flagCoverAccent() && rgb) {
            anim.targetR = clamp(Math.round(rgb[0]), 0, 255);
            anim.targetG = clamp(Math.round(rgb[1]), 0, 255);
            anim.targetB = clamp(Math.round(rgb[2]), 0, 255);
        }
        else {
            const [r, g, b] = colorToRgb(ui.accentColor.GetValue());
            anim.targetR = r;
            anim.targetG = g;
            anim.targetB = b;
        }
    }
    function setCoverImage(img) {
        if (img === state.coverImage)
            return;
        state.prevCoverImage = state.coverImage;
        state.coverImage = img;
        state.coverFadeT = 0;
    }
    function buildCoverCandidates(tr) {
        const list = [];
        if (tr.coverFile)
            list.push({ mode: 'tilde_file', path: `~/${tr.coverFile}` });
        if (tr.coverTilde)
            list.push({ mode: 'tilde_images', path: tr.coverTilde });
        if (tr.coverRel)
            list.push({ mode: 'rel_images', path: tr.coverRel });
        if (tr.coverPath)
            list.push({ mode: 'fwd_abs', path: tr.coverPath.split('\\').join('/') });
        const seen = new Set();
        return list.filter(item => {
            if (seen.has(item.path))
                return false;
            seen.add(item.path);
            return true;
        });
    }
    function tryLoadImage(path) {
        const img = Renderer.LoadImage(path);
        if (img && img.IsValid())
            return img;
        return null;
    }
    function updateCover(tr) {
        if (!flagCover() || !tr || (tr.coverPath === '' && tr.coverFile === '')) {
            setCoverImage(null);
            state.coverTag = null;
            return;
        }
        const tag = `${tr.coverFile !== '' ? tr.coverFile : tr.coverPath}#${tr.coverVersion}`;
        const now = nowSec();
        if (tag === state.coverTag) {
            if (state.coverImage === null && state.coverRetryAt > 0 && now >= state.coverRetryAt) {
                state.coverRetryAt = 0;
            }
            else {
                return;
            }
        }
        state.coverTag = tag;
        const cached = state.coverMem.get(tag);
        if (cached && cached !== 'retry') {
            setCoverImage(cached);
            return;
        }
        const candidates = buildCoverCandidates(tr);
        if (state.coverMode) {
            const preferred = candidates.find(c => c.mode === state.coverMode);
            if (preferred) {
                const img = tryLoadImage(preferred.path);
                if (img) {
                    state.coverMem.set(tag, img);
                    setCoverImage(img);
                    state.coverRetryAt = 0;
                    return;
                }
            }
        }
        for (const c of candidates) {
            const img = tryLoadImage(c.path);
            if (img) {
                state.coverMode = c.mode;
                state.coverMem.set(tag, img);
                setCoverImage(img);
                state.coverRetryAt = 0;
                log(`cover loaded [${c.mode}]: ${c.path}`);
                return;
            }
        }
        if (cached === undefined) {
            state.coverMem.set(tag, 'retry');
            state.coverRetryAt = now + 0.6;
        }
        else {
            state.coverMem.set(tag, false);
            state.coverRetryAt = 0;
            log(`cover load failed: ${tr.coverFile !== '' ? tr.coverFile : tr.coverPath}`);
        }
        setCoverImage(null);
    }
    function storeLyrics(key, status, rawLines) {
        const lines = [];
        if (Array.isArray(rawLines)) {
            for (const it of rawLines) {
                if (it && it.t !== undefined && typeof it.s === 'string') {
                    lines.push({ time: Number(it.t) || 0, text: it.s });
                }
            }
        }
        const rec = { status: status || 'none', lines };
        if (status !== 'loading') {
            if (!state.lyricsCache.has(key)) {
                state.lyricsOrder.push(key);
                if (state.lyricsOrder.length > K.LYRICS_CACHE_MAX) {
                    const oldest = state.lyricsOrder.shift();
                    if (oldest)
                        state.lyricsCache.delete(oldest);
                }
            }
            state.lyricsCache.set(key, rec);
        }
        if (state.lyricsKey === key) {
            state.lyricsData = rec;
            state.activeLyricIdx = 0;
            state.prevLyricIdx = 0;
            state.lyricAnimT = 1;
        }
    }
    function httpRequest(path, method, timeoutS, onDone) {
        const info = {
            port: getPort(),
            ssl: false,
            readTimeout: timeoutS,
            writeTimeout: timeoutS,
            onResolve: (conn) => {
                onDone(conn.GetStatusCode(), conn.GetBody() || '');
            },
        };
        if (method === 'POST') {
            info.headers = { 'Content-Length': '0' };
            info.data = '';
        }
        HTTP.Request('127.0.0.1', path, method, info);
    }
    function requestLyrics(key, forceRefresh = false) {
        if (!flagLyrics() || !key)
            return;
        state.lyricsKey = key;
        if (forceRefresh) {
            state.lyricsCache.delete(key);
            state.lyricsData = { status: 'loading', lines: [] };
        }
        else {
            const cached = state.lyricsCache.get(key);
            if (cached) {
                state.lyricsData = cached;
                return;
            }
        }
        if (state.lyricsBusy)
            return;
        state.lyricsBusy = true;
        let path = `/lyrics?key=${encodeURIComponent(key)}`;
        if (forceRefresh)
            path += '&refresh=1';
        httpRequest(path, 'GET', 4, (code, body) => {
            state.lyricsBusy = false;
            if (code !== 200)
                return;
            const data = parseJsonObject(body);
            if (!data || data.ok !== true)
                return;
            const st = typeof data.status === 'string' ? data.status : 'none';
            if (st === 'loading') {
                state.nextLyricsTry = nowSec() + 0.6;
                if (state.lyricsKey === key)
                    state.lyricsData = { status: 'loading', lines: [] };
                return;
            }
            storeLyrics(key, st, data.lines);
            const count = Array.isArray(data.lines) ? data.lines.length : 0;
            log(`lyrics loaded: ${st} (${count})`);
        });
    }
    function findLyricIndex(lines, posMs) {
        const n = lines.length;
        if (n === 0 || posMs < lines[0].time)
            return 0;
        let lo = 0;
        let hi = n - 1;
        let best = 0;
        while (lo <= hi) {
            const mid = (lo + hi) >> 1;
            if (lines[mid].time <= posMs) {
                best = mid;
                lo = mid + 1;
            }
            else {
                hi = mid - 1;
            }
        }
        return best + 1;
    }
    function currentProgressMs() {
        const tr = state.track;
        if (!tr)
            return 0;
        const dur = Math.max(1, tr.durationMs);
        if (!tr.isPlaying)
            return clamp(tr.progressMs, 0, dur);
        const elapsed = (nowSec() - state.syncAt) * 1000;
        return clamp(tr.progressMs + elapsed, 0, dur);
    }
    function normalizeDir(dir) {
        let s = (dir || '').split('/').join('\\');
        while (s.endsWith('\\'))
            s = s.slice(0, -1);
        return s.toLowerCase();
    }
    function syncAssetsDir(remoteDir, now) {
        const target = getAssetsDir();
        if (!target)
            return;
        const normR = normalizeDir(remoteDir);
        const normT = normalizeDir(target);
        if (normR === normT || now < state.nextConfigAt)
            return;
        state.nextConfigAt = now + 2.0;
        httpRequest(`/config?assets=${encodeURIComponent(target)}`, 'POST', 2, (code) => {
            if (code === 200) {
                state.coverTag = null;
                state.nextPollAt = nowSec() + 0.15;
                log(`assets dir synced: ${target}`);
            }
        });
    }
    function resetMarquee(m) {
        m.offset = 0;
        m.timer = 0;
        m.dir = 1;
    }
    function pollBridge(force) {
        const now = nowSec();
        if (state.pollBusy)
            return;
        if (!force && now < state.backoffUntil)
            return;
        state.pollBusy = true;
        httpRequest('/status', 'GET', 2, (code, body) => {
            state.pollBusy = false;
            const respNow = nowSec();
            if (code !== 200) {
                state.connState = 'offline';
                state.sourceName = '';
                if (state.track)
                    state.track.isPlaying = false;
                state.backoffUntil = respNow + 3.0;
                if (state.lastErrLogged !== code) {
                    state.lastErrLogged = code;
                    log(`bridge offline: ${code}`);
                }
                return;
            }
            const data = parseJsonObject(body);
            if (!data || data.ok !== true) {
                state.connState = 'offline';
                state.backoffUntil = respNow + 2.0;
                return;
            }
            state.lastErrLogged = null;
            state.backoffUntil = 0;
            syncAssetsDir(String(data.assets_dir || ''), respNow);
            if (respNow >= state.volumeHudUntil) {
                const vol = Number(data.volume);
                if (Number.isFinite(vol) && vol >= 0) {
                    state.volume = clamp(vol, 0, 100);
                    state.muted = data.muted === true;
                }
            }
            if (data.has_track !== true) {
                state.connState = 'idle';
                state.sourceName = '';
                state.track = null;
                setCoverImage(null);
                state.coverTag = null;
                state.lyricsKey = null;
                state.lyricsData = null;
                state.accentRgb = null;
                applyAccent(null);
                return;
            }
            state.connState = 'ok';
            state.sourceName = typeof data.source === 'string' ? data.source : '';
            const trackKey = typeof data.track_key === 'string' ? data.track_key : '';
            const prevKey = state.track ? state.track.key : null;
            const dur = Math.max(1000, Number(data.duration_ms) || 1000);
            const prog = clamp(Number(data.progress_ms) || 0, 0, dur);
            state.track = {
                key: trackKey,
                title: typeof data.title === 'string' ? data.title : '',
                artist: typeof data.artist === 'string' ? data.artist : '',
                album: typeof data.album === 'string' ? data.album : '',
                durationMs: dur,
                progressMs: prog,
                isPlaying: data.is_playing === true,
                coverPath: typeof data.cover_path === 'string' ? data.cover_path : '',
                coverFile: typeof data.cover_file === 'string' ? data.cover_file : '',
                coverRel: typeof data.cover_rel === 'string' ? data.cover_rel : '',
                coverTilde: typeof data.cover_tilde === 'string' ? data.cover_tilde : '',
                coverVersion: Number(data.cover_version) || 0,
                lyricsStatus: typeof data.lyrics_status === 'string' ? data.lyrics_status : 'none',
            };
            state.syncAt = respNow;
            if (Array.isArray(data.accent) && data.accent.length === 3) {
                state.accentRgb = [Number(data.accent[0]) || 29, Number(data.accent[1]) || 185, Number(data.accent[2]) || 84];
            }
            applyAccent(state.accentRgb);
            updateCover(state.track);
            if (trackKey !== prevKey) {
                log(`track: ${state.track.artist} - ${state.track.title} [${state.sourceName}]`);
                resetMarquee(state.marqueeTitle);
                resetMarquee(state.marqueeArtist);
                resetMarquee(state.marqueeCompact);
                resetMarquee(state.marqueeToastTitle);
                resetMarquee(state.marqueeToastArtist);
                state.activeLyricIdx = 0;
                state.prevLyricIdx = 0;
                state.lyricAnimT = 1;
                state.lyricsData = null;
                state.nextLyricsTry = 0;
                if (state.firstTrackSeen)
                    state.toastUntil = respNow + K.TOAST_DURATION;
                state.firstTrackSeen = true;
                if (flagLyrics())
                    requestLyrics(trackKey);
            }
            else if (flagLyrics() && trackKey !== '') {
                if (!state.lyricsCache.has(trackKey) && !state.lyricsBusy && respNow >= state.nextLyricsTry) {
                    requestLyrics(trackKey);
                }
            }
        });
    }
    function pollAudio() {
        if (state.audioBusy || state.connState !== 'ok')
            return;
        if (!state.track || !state.track.isPlaying) {
            state.audioBass = 0;
            state.audioEnergy = 0;
            for (let i = 0; i < 8; i++)
                state.audioBands[i] = 0;
            return;
        }
        state.audioBusy = true;
        httpRequest('/audio', 'GET', 1, (code, body) => {
            state.audioBusy = false;
            if (code !== 200) {
                state.audioOk = false;
                return;
            }
            const data = parseJsonObject(body);
            if (!data || data.ok !== true) {
                state.audioOk = false;
                return;
            }
            state.audioOk = true;
            state.audioBass = clamp(Number(data.b) || 0, 0, 1);
            state.audioEnergy = clamp(Number(data.e) || 0, 0, 1);
            if (Array.isArray(data.v)) {
                for (let i = 0; i < 8; i++) {
                    state.audioBands[i] = clamp(Number(data.v[i]) || 0, 0, 1);
                }
            }
        });
    }
    function adjustVolume(delta) {
        const cur = state.volume >= 0 ? state.volume : 50;
        state.volume = clamp(cur + delta, 0, 100);
        if (delta > 0)
            state.muted = false;
        state.volumeHudUntil = nowSec() + K.VOLUME_HUD_DURATION;
        httpRequest(`/control?action=volume&delta=${delta}`, 'POST', 2, (code, body) => {
            if (code === 200) {
                const data = parseJsonObject(body);
                if (data && Number.isFinite(Number(data.volume))) {
                    state.volume = clamp(Number(data.volume), 0, 100);
                    state.muted = data.muted === true;
                }
            }
            log(`volume ${delta} -> ${code} (${state.volume}%)`);
        });
    }
    function sendControl(action, positionMs) {
        if (state.controlBusy)
            return;
        let path = `/control?action=${encodeURIComponent(action)}`;
        if (action === 'seek' && positionMs !== undefined) {
            const pos = Math.max(0, Math.floor(positionMs));
            path += `&position_ms=${pos}`;
            if (state.track) {
                state.track.progressMs = clamp(pos, 0, state.track.durationMs);
                state.syncAt = nowSec();
            }
        }
        else if (action === 'toggle' && state.track) {
            state.track.progressMs = currentProgressMs();
            state.track.isPlaying = !state.track.isPlaying;
            state.syncAt = nowSec();
        }
        state.controlBusy = true;
        httpRequest(path, 'POST', 3, (code) => {
            state.controlBusy = false;
            log(`control ${action} -> ${code}`);
            state.nextPollAt = nowSec() + 0.12;
        });
    }
    function reconnectNow() {
        state.backoffUntil = 0;
        state.nextPollAt = 0;
        state.lastErrLogged = null;
        state.coverTag = null;
        pollBridge(true);
    }
    function resetPositions() {
        storage.islandXPct = null;
        storage.islandYPx = null;
        storage.lyricsXPct = null;
        storage.lyricsYPx = null;
        storage.lyricsCustom = false;
        saveStorageKey('islandXPct', null);
        saveStorageKey('islandYPx', null);
        saveStorageKey('lyricsXPct', null);
        saveStorageKey('lyricsYPx', null);
        saveStorageKey('lyricsCustom', false);
        ui.posX.SetValue(50);
        ui.posY.SetValue(12);
        ui.lyricsPlace.SetValue(0);
        ui.lyricsX.SetValue(50);
        ui.lyricsY.SetValue(150);
        refreshDisabled();
    }
    function refreshDisabled() {
        const on = ui.enable.GetValue();
        const lyr = on && flagLyrics();
        const sep = lyr && flagLyricsSeparate();
        const subMode = ui.lyricsMode.GetValue() === 1;
        const customPos = sep && ui.lyricsPlace.GetValue() === 2;
        const waveOn = on && flagWave();
        const waveColMode = ui.waveColorMode.GetValue();
        const waveStyle = ui.waveStyle.GetValue();
        const showWaveColor = waveColMode === 1 || waveColMode === 2;
        const showWaveLength = waveStyle === 0 || waveStyle === 2 || waveStyle === 5;
        const showPillWidth = lyr && flagLyricsCompact();
        ui.port.SetDisabled(!on);
        ui.assetsDir.SetDisabled(!on);
        ui.reconnectBtn.SetDisabled(!on);
        ui.bindToggle.SetDisabled(!on);
        ui.bindNext.SetDisabled(!on);
        ui.bindPrev.SetDisabled(!on);
        ui.bindExpand.SetDisabled(!on);
        ui.debug.SetDisabled(!on);
        ui.displayMode.SetDisabled(!on);
        ui.displayToggles.SetDisabled(!on);
        ui.accentColor.SetDisabled(!on);
        ui.scale.SetDisabled(!on);
        ui.posX.SetDisabled(!on);
        ui.posY.SetDisabled(!on);
        ui.opacity.SetDisabled(!on);
        ui.idleOpacity.SetDisabled(!on);
        ui.pollInterval.SetDisabled(!on);
        ui.resetPosBtn.SetDisabled(!on);
        ui.lyricsToggles.SetDisabled(!on);
        ui.lyricsMode.SetDisabled(!sep);
        ui.lyricsAlign.SetDisabled(!sep);
        ui.lyricsPlace.SetDisabled(!sep);
        ui.lyricsX.SetHidden(!customPos);
        ui.lyricsY.SetHidden(!customPos);
        ui.lyricsX.SetDisabled(!customPos);
        ui.lyricsY.SetDisabled(!customPos);
        ui.lyricsFontSize.SetDisabled(!sep);
        ui.lyricsLines.SetHidden(subMode);
        ui.lyricsLines.SetDisabled(!sep || subMode);
        ui.lyricsWidth.SetDisabled(!sep);
        ui.lyricsOffset.SetDisabled(!lyr);
        ui.lyricWidth.SetHidden(!showPillWidth);
        ui.lyricWidth.SetDisabled(!showPillWidth);
        ui.lyricsReloadBtn.SetDisabled(!lyr);
        ui.waveToggles.SetDisabled(!on);
        ui.waveStyle.SetDisabled(!waveOn);
        ui.waveColorMode.SetDisabled(!waveOn);
        ui.waveCustomColor.SetHidden(!showWaveColor);
        ui.waveCustomColor.SetDisabled(!waveOn || !showWaveColor);
        ui.waveIntensity.SetDisabled(!waveOn);
        ui.waveOpacity.SetDisabled(!waveOn);
        ui.waveSpeed.SetDisabled(!waveOn);
        ui.waveCount.SetDisabled(!waveOn);
        ui.waveThickness.SetDisabled(!waveOn);
        ui.waveOffset.SetDisabled(!waveOn);
        ui.waveLength.SetHidden(!showWaveLength);
        ui.waveLength.SetDisabled(!waveOn || !showWaveLength);
        if (!on) {
            state.connState = 'off';
            updateStatusLabel();
        }
    }
    ui.enable.OnChange(refreshDisabled, true);
    ui.displayToggles.OnChange(() => {
        applyAccent(state.accentRgb);
        if (flagCover() && state.track) {
            state.coverTag = null;
            state.coverRetryAt = 0;
            updateCover(state.track);
        }
        else if (!flagCover()) {
            setCoverImage(null);
            state.coverTag = null;
        }
    });
    ui.accentColor.OnChange(() => {
        if (!flagCoverAccent())
            applyAccent(null);
    });
    ui.lyricsToggles.OnChange(() => {
        refreshDisabled();
        if (flagLyrics() && state.track && state.track.key !== '') {
            requestLyrics(state.track.key);
        }
    });
    ui.lyricsMode.OnChange(refreshDisabled);
    ui.waveToggles.OnChange(refreshDisabled);
    ui.waveStyle.OnChange(refreshDisabled);
    ui.waveColorMode.OnChange(refreshDisabled);
    ui.lyricsPlace.OnChange((st) => {
        storage.lyricsCustom = st.newValue === 2;
        saveStorageKey('lyricsCustom', storage.lyricsCustom);
        refreshDisabled();
    });
    ui.posX.OnChange((st) => {
        storage.islandXPct = st.newValue;
        saveStorageKey('islandXPct', st.newValue);
    });
    ui.posY.OnChange((st) => {
        storage.islandYPx = st.newValue;
        saveStorageKey('islandYPx', st.newValue);
    });
    ui.lyricsX.OnChange((st) => {
        storage.lyricsXPct = st.newValue;
        saveStorageKey('lyricsXPct', st.newValue);
    });
    ui.lyricsY.OnChange((st) => {
        storage.lyricsYPx = st.newValue;
        saveStorageKey('lyricsYPx', st.newValue);
    });
    function alphaByte(base, mul) {
        return clamp(Math.round(base * mul), 0, 255);
    }
    function tweenDim(curKey, fromKey, toKey, tKey, target, dur) {
        if (anim[curKey] === undefined) {
            anim[curKey] = target;
            anim[fromKey] = target;
            anim[toKey] = target;
            anim[tKey] = 1;
        }
        else if (anim[toKey] !== target) {
            anim[fromKey] = anim[curKey];
            anim[toKey] = target;
            anim[tKey] = 0;
        }
        if (anim[tKey] < 1) {
            anim[tKey] = Math.min(1, anim[tKey] + anim.dt / dur);
            anim[curKey] = anim[fromKey] + (anim[toKey] - anim[fromKey]) * easeOutCubic(anim[tKey]);
        }
        else {
            anim[curKey] = anim[toKey];
        }
        return anim[curKey];
    }
    function pushClip(x, y, w, h) {
        if (w <= 0 || h <= 0)
            return false;
        Renderer.PushDrawOptions({
            clipRect: {
                min: new Vector(x, y, 0),
                max: new Vector(x + w, y + h, 0),
                intersect: true,
            },
        });
        return true;
    }
    function drawMarqueeText(m, font, text, x, y, maxW, color, dt) {
        if (m.text !== text) {
            m.text = text;
            m.offset = 0;
            m.timer = 0;
            m.dir = 1;
        }
        const tw = textSize(font, text)[0];
        const overflow = tw - maxW;
        Renderer.SetDrawColor(color);
        if (overflow <= 2) {
            m.offset = 0;
            Renderer.DrawText(font, x, y, text);
            return;
        }
        m.timer += dt;
        if (m.timer >= K.MARQUEE_PAUSE) {
            m.offset += m.dir * K.MARQUEE_SPEED * dt;
            if (m.offset >= overflow) {
                m.offset = overflow;
                m.dir = -1;
                m.timer = 0;
            }
            else if (m.offset <= 0) {
                m.offset = 0;
                m.dir = 1;
                m.timer = 0;
            }
        }
        Renderer.DrawText(font, x - m.offset, y, text);
    }
    function drawSvgFallback(name, cx, cy, size, color) {
        Renderer.SetDrawColor(color);
        const r = size * 0.34;
        if (name === 'play') {
            const verts = new Vertexes([
                { position: new Vector(cx - r * 0.7, cy - r, 0), texCoord: new Vector(0, 0, 0) },
                { position: new Vector(cx + r * 0.9, cy, 0), texCoord: new Vector(1, 0.5, 0) },
                { position: new Vector(cx - r * 0.7, cy + r, 0), texCoord: new Vector(0, 1, 0) },
            ]);
            Renderer.DrawPolygon(verts);
        }
        else if (name === 'pause') {
            const bw = Math.max(2, size * 0.18);
            const bh = size * 0.62;
            const gap = size * 0.12;
            Renderer.DrawFilledRect(cx - gap / 2 - bw, cy - bh / 2, bw, bh, bw / 2, K.ROUND_ALL);
            Renderer.DrawFilledRect(cx + gap / 2, cy - bh / 2, bw, bh, bw / 2, K.ROUND_ALL);
        }
        else if (name === 'prev') {
            const bw = Math.max(2, size * 0.1);
            const bh = size * 0.54;
            Renderer.DrawFilledRect(cx - r * 0.85, cy - bh / 2, bw, bh, 1, K.ROUND_ALL);
            const verts = new Vertexes([
                { position: new Vector(cx + r * 0.85, cy - r * 0.75, 0), texCoord: new Vector(1, 0, 0) },
                { position: new Vector(cx - r * 0.55, cy, 0), texCoord: new Vector(0, 0.5, 0) },
                { position: new Vector(cx + r * 0.85, cy + r * 0.75, 0), texCoord: new Vector(1, 1, 0) },
            ]);
            Renderer.DrawPolygon(verts);
        }
        else if (name === 'next') {
            const bw = Math.max(2, size * 0.1);
            const bh = size * 0.54;
            Renderer.DrawFilledRect(cx + r * 0.85 - bw, cy - bh / 2, bw, bh, 1, K.ROUND_ALL);
            const verts = new Vertexes([
                { position: new Vector(cx - r * 0.85, cy - r * 0.75, 0), texCoord: new Vector(0, 0, 0) },
                { position: new Vector(cx + r * 0.55, cy, 0), texCoord: new Vector(1, 0.5, 0) },
                { position: new Vector(cx - r * 0.85, cy + r * 0.75, 0), texCoord: new Vector(0, 1, 0) },
            ]);
            Renderer.DrawPolygon(verts);
        }
        else if (name === 'lyrics') {
            const h = Math.max(1.5, size * 0.1);
            Renderer.DrawFilledRect(cx - r, cy - size * 0.25, r * 2, h, h / 2, K.ROUND_ALL);
            Renderer.DrawFilledRect(cx - r, cy - h / 2, r * 1.5, h, h / 2, K.ROUND_ALL);
            Renderer.DrawFilledRect(cx - r, cy + size * 0.25 - h, r * 1.1, h, h / 2, K.ROUND_ALL);
        }
        else {
            Renderer.DrawFilledCircle(cx, cy, Math.max(2, size * 0.2));
        }
    }
    function drawIcon(name, x, y, side, color) {
        const img = assets.svg[name];
        if (img && img.IsValid()) {
            Renderer.SetDrawColor(color);
            img.DrawImage(x, y, side, side);
            return;
        }
        drawSvgFallback(name, x + side / 2, y + side / 2, side, color);
    }
    function drawCover(x, y, side, rounding, alphaMul, ar, ag, ab) {
        const fadeE = easeOutCubic(state.coverFadeT);
        const curImg = flagCover() ? state.coverImage : null;
        const prevImg = flagCover() ? state.prevCoverImage : null;
        if (prevImg && fadeE < 1 && prevImg.IsValid()) {
            Renderer.SetDrawColor(255, 255, 255, alphaByte(255 * (1 - fadeE), alphaMul));
            prevImg.DrawImage(x, y, side, side, rounding, K.ROUND_ALL);
        }
        if (curImg && curImg.IsValid()) {
            const coverA = prevImg && fadeE < 1 ? 255 * fadeE : 255;
            Renderer.SetDrawColor(255, 255, 255, alphaByte(coverA, alphaMul));
            curImg.DrawImage(x, y, side, side, rounding, K.ROUND_ALL);
        }
        else {
            Renderer.SetDrawColor(clamp(Math.floor(ar / 3), 20, 90), clamp(Math.floor(ag / 3), 20, 90), clamp(Math.floor(ab / 3), 20, 90), alphaByte(255, alphaMul));
            Renderer.DrawFilledRect(x, y, side, side, rounding, K.ROUND_ALL);
            const iconS = side * 0.56;
            const off = (side - iconS) / 2;
            drawIcon('note', x + off, y + off, iconS, new Color(ar, ag, ab, alphaByte(230, alphaMul)));
        }
        Renderer.SetDrawColor(255, 255, 255, alphaByte(34, alphaMul));
        Renderer.DrawOutlineRect(x, y, side, side, rounding, K.ROUND_ALL, 1);
    }
    function getEqWidth(scale) {
        const barW = Math.max(2, Math.round(2.4 * scale));
        const gap = Math.max(2, Math.round(2.2 * scale));
        return 4 * barW + 3 * gap;
    }
    function drawEq(x, cy, totalH, scale, playing, alphaMul, ar, ag, ab) {
        const barW = Math.max(2, Math.round(2.4 * scale));
        const gap = Math.max(2, Math.round(2.2 * scale));
        const speeds = [5.2, 7.1, 6.0, 8.3];
        const offsets = [0.0, 1.8, 3.3, 0.9];
        const bandMap = [0, 2, 4, 6];
        const useAudio = playing && state.audioOk && flagWave();
        Renderer.SetDrawColor(ar, ag, ab, alphaByte(245, alphaMul));
        for (let i = 0; i < 4; i++) {
            let target = 0.16;
            if (useAudio)
                target = 0.16 + 0.84 * anim.bands[bandMap[i]];
            else if (playing)
                target = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(state.eqPhase * speeds[i] + offsets[i]));
            anim.eq[i] = smooth(anim.eq[i], target, useAudio ? 22 : K.EQ_SPEED, anim.dt);
            const bh = Math.max(barW, totalH * anim.eq[i]);
            const bx = x + i * (barW + gap);
            Renderer.DrawFilledRect(bx, cy - bh / 2, barW, bh, barW / 2, K.ROUND_ALL);
        }
    }
    const perimCache = new Map();
    function getPerimShape(w, h, r) {
        const rw = Math.round(w * 2) / 2;
        const rh = Math.round(h * 2) / 2;
        const rc = clamp(Math.round(r * 2) / 2, 0, Math.min(rw, rh) / 2);
        const key = `${rw}:${rh}:${rc}`;
        const cached = perimCache.get(key);
        if (cached)
            return cached;
        if (perimCache.size > 24)
            perimCache.clear();
        const straightH = Math.max(0, rw - 2 * rc);
        const straightV = Math.max(0, rh - 2 * rc);
        const arcLen = Math.PI * rc * 0.5;
        const totalPerim = 2 * straightH + 2 * straightV + 4 * arcLen;
        const pts = [];
        const invP = totalPerim > 0 ? 1 / totalPerim : 0;
        const hSteps = Math.max(2, Math.min(20, Math.round(straightH / 18)));
        const vSteps = Math.max(1, Math.min(8, Math.round(straightV / 18)));
        const arcSteps = rc > 1 ? 14 : 1;
        let acc = 0;
        for (let i = 0; i < hSteps; i++) {
            const f = i / hSteps;
            pts.push({ bx: rc + straightH * f, by: 0, nx: 0, ny: -1, t: (acc + straightH * f) * invP });
        }
        acc += straightH;
        for (let i = 0; i < arcSteps; i++) {
            const f = i / arcSteps;
            const ang = -Math.PI * 0.5 + f * (Math.PI * 0.5);
            const ca = Math.cos(ang);
            const sa = Math.sin(ang);
            pts.push({ bx: rw - rc + ca * rc, by: rc + sa * rc, nx: ca, ny: sa, t: (acc + arcLen * f) * invP });
        }
        acc += arcLen;
        for (let i = 0; i < vSteps; i++) {
            const f = i / vSteps;
            pts.push({ bx: rw, by: rc + straightV * f, nx: 1, ny: 0, t: (acc + straightV * f) * invP });
        }
        acc += straightV;
        for (let i = 0; i < arcSteps; i++) {
            const f = i / arcSteps;
            const ang = f * (Math.PI * 0.5);
            const ca = Math.cos(ang);
            const sa = Math.sin(ang);
            pts.push({ bx: rw - rc + ca * rc, by: rh - rc + sa * rc, nx: ca, ny: sa, t: (acc + arcLen * f) * invP });
        }
        acc += arcLen;
        for (let i = 0; i < hSteps; i++) {
            const f = i / hSteps;
            pts.push({ bx: rw - rc - straightH * f, by: rh, nx: 0, ny: 1, t: (acc + straightH * f) * invP });
        }
        acc += straightH;
        for (let i = 0; i < arcSteps; i++) {
            const f = i / arcSteps;
            const ang = Math.PI * 0.5 + f * (Math.PI * 0.5);
            const ca = Math.cos(ang);
            const sa = Math.sin(ang);
            pts.push({ bx: rc + ca * rc, by: rh - rc + sa * rc, nx: ca, ny: sa, t: (acc + arcLen * f) * invP });
        }
        acc += arcLen;
        for (let i = 0; i < vSteps; i++) {
            const f = i / vSteps;
            pts.push({ bx: 0, by: rh - rc - straightV * f, nx: -1, ny: 0, t: (acc + straightV * f) * invP });
        }
        acc += straightV;
        for (let i = 0; i < arcSteps; i++) {
            const f = i / arcSteps;
            const ang = Math.PI + f * (Math.PI * 0.5);
            const ca = Math.cos(ang);
            const sa = Math.sin(ang);
            pts.push({ bx: rc + ca * rc, by: rc + sa * rc, nx: ca, ny: sa, t: (acc + arcLen * f) * invP });
        }
        perimCache.set(key, pts);
        return pts;
    }
    function smoothBandValue(t, shift) {
        const pos = (((t * 8 + shift) % 8) + 8) % 8;
        const i0 = Math.floor(pos);
        const i1 = (i0 + 1) % 8;
        const f = pos - i0;
        const u = (1 - Math.cos(f * Math.PI)) * 0.5;
        return (anim.bands[i0] ?? 0) * (1 - u) + (anim.bands[i1] ?? 0) * u;
    }
    function drawRibbonStrip(xs, ys, nxs, nys, halfW, closed) {
        const n = xs.length;
        if (n < 2)
            return;
        const limit = closed ? n : n - 1;
        for (let i = 0; i < limit; i++) {
            const j = (i + 1) % n;
            const nx0 = nxs[i] * halfW;
            const ny0 = nys[i] * halfW;
            const nx1 = nxs[j] * halfW;
            const ny1 = nys[j] * halfW;
            Renderer.DrawFilledQuad(xs[i] - nx0, ys[i] - ny0, xs[i] + nx0, ys[i] + ny0, xs[j] + nx1, ys[j] + ny1, xs[j] - nx1, ys[j] - ny1);
        }
    }
    function drawColoredRibbon(xs, ys, nxs, nys, halfW, closed, colors) {
        const n = xs.length;
        if (n < 2)
            return;
        const limit = closed ? n : n - 1;
        for (let i = 0; i < limit; i++) {
            const j = (i + 1) % n;
            const col = colors[i];
            if (col[3] <= 2)
                continue;
            const nx0 = nxs[i] * halfW;
            const ny0 = nys[i] * halfW;
            const nx1 = nxs[j] * halfW;
            const ny1 = nys[j] * halfW;
            Renderer.SetDrawColor(col[0], col[1], col[2], col[3]);
            Renderer.DrawFilledQuad(xs[i] - nx0, ys[i] - ny0, xs[i] + nx0, ys[i] + ny0, xs[j] + nx1, ys[j] + ny1, xs[j] - nx1, ys[j] - ny1);
        }
    }
    function roundedRectPoint(x, y, w, h, r, s) {
        const rc = clamp(r, 0, Math.min(w, h) / 2);
        const straightH = Math.max(0, w - 2 * rc);
        const straightV = Math.max(0, h - 2 * rc);
        const arc = Math.PI * rc * 0.5;
        const perim = 2 * straightH + 2 * straightV + 4 * arc;
        if (perim <= 0)
            return [x, y, 0, -1];
        let d = ((s % perim) + perim) % perim;
        if (d < straightH)
            return [x + rc + d, y, 0, -1];
        d -= straightH;
        if (d < arc) {
            const ang = -Math.PI * 0.5 + (d / arc) * (Math.PI * 0.5);
            const ca = Math.cos(ang);
            const sa = Math.sin(ang);
            return [x + w - rc + ca * rc, y + rc + sa * rc, ca, sa];
        }
        d -= arc;
        if (d < straightV)
            return [x + w, y + rc + d, 1, 0];
        d -= straightV;
        if (d < arc) {
            const ang = (d / arc) * (Math.PI * 0.5);
            const ca = Math.cos(ang);
            const sa = Math.sin(ang);
            return [x + w - rc + ca * rc, y + h - rc + sa * rc, ca, sa];
        }
        d -= arc;
        if (d < straightH)
            return [x + w - rc - d, y + h, 0, 1];
        d -= straightH;
        if (d < arc) {
            const ang = Math.PI * 0.5 + (d / arc) * (Math.PI * 0.5);
            const ca = Math.cos(ang);
            const sa = Math.sin(ang);
            return [x + rc + ca * rc, y + h - rc + sa * rc, ca, sa];
        }
        d -= arc;
        if (d < straightV)
            return [x, y + h - rc - d, -1, 0];
        d -= straightV;
        const ang = Math.PI + (arc > 0 ? (d / arc) * (Math.PI * 0.5) : 0);
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        return [x + rc + ca * rc, y + rc + sa * rc, ca, sa];
    }
    function waveColor(mode, ar, ag, ab, idx, total, phase, bass) {
        if (mode === 1)
            return colorToRgb(ui.waveCustomColor.GetValue());
        if (mode === 2)
            return idx % 2 === 0 ? colorToRgb(ui.waveCustomColor.GetValue()) : [ar, ag, ab];
        if (mode === 3)
            return hsvToRgb(phase * 0.14 + (idx - 1) / Math.max(1, total), 0.78, 1.0);
        if (mode === 4) {
            const t = clamp((bass - 0.15) * 1.15, 0, 1);
            return [
                Math.round(ar + (255 - ar) * t),
                Math.round(ag + (255 - ag) * t),
                Math.round(ab + (255 - ab) * t),
            ];
        }
        return [ar, ag, ab];
    }
    function drawKickRings(px, py, pw, ph, radius, scale, alphaMul, ar, ag, ab, colMode) {
        if (state.waveRings.length === 0)
            return;
        const op = ui.waveOpacity.GetValue() / 100;
        const baseGap = ui.waveOffset.GetValue() * scale;
        const thick = ui.waveThickness.GetValue() * scale;
        for (let i = 0; i < state.waveRings.length; i++) {
            const ring = state.waveRings[i];
            const p = easeOutCubic(ring.t);
            const exp = baseGap + p * (24 * scale * ring.pow);
            const fade = (1 - ring.t) * (1 - ring.t);
            const a = alphaByte(180 * fade * ring.pow, alphaMul * op);
            if (a > 3) {
                const [rr, rg, rb] = waveColor(colMode, ar, ag, ab, i + 1, 3, state.wavePhase, ring.pow);
                const rExp = radius + exp;
                const glowA = Math.round(a * 0.22);
                if (glowA > 2) {
                    Renderer.SetDrawColor(rr, rg, rb, glowA);
                    Renderer.DrawOutlineRect(px - exp, py - exp, pw + exp * 2, ph + exp * 2, rExp, K.ROUND_ALL, Math.max(2, thick * 2.4 * (1 - 0.3 * p)));
                }
                Renderer.SetDrawColor(rr, rg, rb, a);
                Renderer.DrawOutlineRect(px - exp, py - exp, pw + exp * 2, ph + exp * 2, rExp, K.ROUND_ALL, Math.max(1, thick * (0.95 - 0.4 * p)));
            }
        }
    }
    function drawAudioWaves(px, py, pw, ph, radius, scale, alphaMul, ar, ag, ab, isLyrics) {
        if (!flagWave() || !state.track || !state.track.isPlaying)
            return;
        if (isLyrics && !flagWaveOnLyrics())
            return;
        const intensity = ui.waveIntensity.GetValue() / 100;
        let op = ui.waveOpacity.GetValue() / 100;
        if (isLyrics)
            op *= 0.68;
        const bass = clamp(anim.bass * intensity, 0, 1.5);
        const energy = clamp(anim.energy * intensity, 0, 1.3);
        const style = ui.waveStyle.GetValue();
        const colMode = ui.waveColorMode.GetValue();
        const baseThick = ui.waveThickness.GetValue() * scale;
        const gapOut = ui.waveOffset.GetValue() * scale;
        const lenMul = ui.waveLength.GetValue() / 100;
        const count = clamp(ui.waveCount.GetValue(), 2, 8);
        const baseVis = alphaMul * op * (0.3 + 0.7 * clamp(energy + bass * 0.55, 0, 1));
        if (baseVis < 0.03)
            return;
        if (flagWavePulse() || style === 4 || style === 5) {
            drawKickRings(px, py, pw, ph, radius, scale, alphaMul * (isLyrics ? 0.6 : 1), ar, ag, ab, colMode);
        }
        const drawOrbit = style === 0 || style === 2 || style === 5;
        const drawBars = (style === 1 || style === 2 || style === 5) && !isLyrics;
        const drawPerim = style === 3;
        const drawHalo = style === 4;
        if (drawHalo) {
            const pulse = Math.min(1, bass);
            const rings = [
                { exp: gapOut + pulse * 3.5 * scale, thick: baseThick * (0.95 + pulse * 0.35), a: 175 + pulse * 70, idx: 1 },
                { exp: gapOut + (4.5 + pulse * 5.5) * scale, thick: Math.max(1.2, baseThick * 1.45), a: 58 + pulse * 55, idx: 2 },
                { exp: gapOut + (9.5 + pulse * 9.0) * scale, thick: Math.max(1, baseThick * 2.2), a: 26 + pulse * 30, idx: 3 },
            ];
            for (const rgInfo of rings) {
                const a = alphaByte(rgInfo.a, baseVis);
                if (a <= 2)
                    continue;
                const [rr, rg, rb] = waveColor(colMode, ar, ag, ab, rgInfo.idx, 3, state.wavePhase, bass);
                const exp = rgInfo.exp;
                Renderer.SetDrawColor(rr, rg, rb, a);
                Renderer.DrawOutlineRect(px - exp, py - exp, pw + exp * 2, ph + exp * 2, radius + exp, K.ROUND_ALL, rgInfo.thick);
            }
        }
        if (drawPerim) {
            const shape = getPerimShape(pw, ph, radius);
            const n = shape.length;
            if (n >= 8) {
                const layers = isLyrics ? Math.min(count, 2) : clamp(count, 2, 4);
                const dynamicColor = colMode === 3 || colMode === 4;
                const dispRaw = new Array(n);
                const disp = new Array(n);
                const xs = new Array(n);
                const ys = new Array(n);
                const nxs = new Array(n);
                const nys = new Array(n);
                for (let l = 1; l <= layers; l++) {
                    const dir = l % 2 === 0 ? -1 : 1;
                    const freq = 4 + (l - 1) * 2;
                    const phase = state.wavePhase * (2.6 + l * 0.45) * dir + l * 1.2;
                    const bandShift = (l - 1) * 1.75;
                    const layerGap = gapOut + (l - 1) * (5.2 + bass * 2.2) * scale;
                    const layerA = Math.max(0.28, 1.0 - (l - 1) * 0.22);
                    const layerT = Math.max(0.58, 1.0 - (l - 1) * 0.12);
                    const layerAmp = (4.2 - (l - 1) * 0.55) * intensity * scale;
                    const layerVis = baseVis * layerA;
                    const [ru, gu, bu] = waveColor(colMode, ar, ag, ab, l, layers, state.wavePhase, bass);
                    const coreA = alphaByte(170 + Math.min(1, bass) * 75, layerVis);
                    if (coreA <= 3)
                        continue;
                    const halfCore = Math.max(0.55, baseThick * layerT * 0.48 * (0.85 + Math.min(1, bass) * 0.28));
                    const halfGlow = halfCore * 2.5;
                    const glowA = Math.round(coreA * 0.16);
                    const bandVals = dynamicColor ? new Array(n) : null;
                    for (let i = 0; i < n; i++) {
                        const pt = shape[i];
                        const bv = smoothBandValue(pt.t, bandShift);
                        if (bandVals)
                            bandVals[i] = bv;
                        const ripple = Math.sin(pt.t * Math.PI * 2 * freq + phase) * 0.48 + 0.52;
                        dispRaw[i] = layerGap + bv * layerAmp * ripple + bass * (1.8 - (l - 1) * 0.2) * intensity * scale;
                    }
                    for (let i = 0; i < n; i++) {
                        const prev = dispRaw[(i - 1 + n) % n];
                        const curr = dispRaw[i];
                        const next = dispRaw[(i + 1) % n];
                        disp[i] = prev * 0.25 + curr * 0.5 + next * 0.25;
                    }
                    for (let i = 0; i < n; i++) {
                        const pt = shape[i];
                        xs[i] = px + pt.bx + pt.nx * disp[i];
                        ys[i] = py + pt.by + pt.ny * disp[i];
                        nxs[i] = pt.nx;
                        nys[i] = pt.ny;
                    }
                    if (!dynamicColor) {
                        if (glowA > 2) {
                            Renderer.SetDrawColor(ru, gu, bu, glowA);
                            drawRibbonStrip(xs, ys, nxs, nys, halfGlow, true);
                        }
                        Renderer.SetDrawColor(ru, gu, bu, coreA);
                        drawRibbonStrip(xs, ys, nxs, nys, halfCore, true);
                    }
                    else if (bandVals) {
                        const cols = new Array(n);
                        const gCols = new Array(n);
                        for (let i = 0; i < n; i++) {
                            const bv = bandVals[i];
                            const [rr, rg, rb] = waveColor(colMode, ar, ag, ab, i + l * 10, n, state.wavePhase * dir, bv);
                            const a = alphaByte(150 + Math.min(1, bv) * 95, layerVis);
                            cols[i] = [rr, rg, rb, a];
                            gCols[i] = [rr, rg, rb, Math.round(a * 0.16)];
                        }
                        drawColoredRibbon(xs, ys, nxs, nys, halfGlow, true, gCols);
                        drawColoredRibbon(xs, ys, nxs, nys, halfCore, true, cols);
                    }
                }
            }
        }
        if (drawOrbit) {
            const straightH = Math.max(0, pw - 2 * radius);
            const straightV = Math.max(0, ph - 2 * radius);
            const perim = 2 * straightH + 2 * straightV + 2 * Math.PI * radius;
            if (perim > 20) {
                const segCount = isLyrics ? Math.min(count, 4) : count;
                const ribbonLen = Math.min(perim / Math.max(1.35, segCount * 0.85), (52 + bass * 42) * lenMul * scale);
                const steps = 16;
                const stepDs = ribbonLen / steps;
                const halfCoreBase = Math.max(0.6, baseThick * 0.5 * (0.85 + Math.min(1.0, bass * 0.5)));
                for (let ri = 1; ri <= segCount; ri++) {
                    const bandV = anim.bands[((ri - 1) * 2) % 8] ?? bass;
                    const startS = state.wavePhase * (42 + (ri % 2) * 14) + ((ri - 1) / segCount) * perim;
                    const outD = gapOut + (bass * 5.0 + bandV * 2.5 * intensity) * scale;
                    const [rr, rg, rb] = waveColor(colMode, ar, ag, ab, ri, segCount, state.wavePhase, bandV);
                    const xs = new Array(steps + 1);
                    const ys = new Array(steps + 1);
                    const nxs = new Array(steps + 1);
                    const nys = new Array(steps + 1);
                    const envs = new Array(steps + 1);
                    for (let st = 0; st <= steps; st++) {
                        const t = st / steps;
                        const env = Math.sin(t * Math.PI);
                        const swell = outD * (0.72 + 0.28 * env);
                        const [bx, by, nx, ny] = roundedRectPoint(px, py, pw, ph, radius, startS + st * stepDs);
                        xs[st] = bx + nx * swell;
                        ys[st] = by + ny * swell;
                        nxs[st] = nx;
                        nys[st] = ny;
                        envs[st] = env;
                    }
                    for (let st = 0; st < steps; st++) {
                        const env = (envs[st] + envs[st + 1]) * 0.5;
                        const aSeg = alphaByte(225 * env * (0.55 + 0.45 * Math.min(1, bass)), baseVis);
                        if (aSeg <= 3)
                            continue;
                        const hw0 = halfCoreBase * (0.2 + 0.8 * envs[st]);
                        const hw1 = halfCoreBase * (0.2 + 0.8 * envs[st + 1]);
                        const gw0 = hw0 * 2.6;
                        const gw1 = hw1 * 2.6;
                        const glowA = Math.round(aSeg * 0.18);
                        if (glowA > 2) {
                            Renderer.SetDrawColor(rr, rg, rb, glowA);
                            Renderer.DrawFilledQuad(xs[st] - nxs[st] * gw0, ys[st] - nys[st] * gw0, xs[st] + nxs[st] * gw0, ys[st] + nys[st] * gw0, xs[st + 1] + nxs[st + 1] * gw1, ys[st + 1] + nys[st + 1] * gw1, xs[st + 1] - nxs[st + 1] * gw1, ys[st + 1] - nys[st + 1] * gw1);
                        }
                        Renderer.SetDrawColor(rr, rg, rb, aSeg);
                        Renderer.DrawFilledQuad(xs[st] - nxs[st] * hw0, ys[st] - nys[st] * hw0, xs[st] + nxs[st] * hw0, ys[st] + nys[st] * hw0, xs[st + 1] + nxs[st + 1] * hw1, ys[st + 1] + nys[st + 1] * hw1, xs[st + 1] - nxs[st + 1] * hw1, ys[st + 1] - nys[st + 1] * hw1);
                    }
                }
            }
        }
        if (drawBars) {
            const barCount = clamp(count, 3, 8);
            const barW = Math.max(2, Math.round(baseThick * 1.3));
            const gap = Math.max(2, Math.round(3.2 * scale));
            const totalW = barCount * barW + (barCount - 1) * gap;
            const cy = py + ph / 2;
            const maxH = Math.max(12 * scale, ph * 0.62);
            const outX = gapOut + (3 + bass * 3.5) * scale;
            for (const side of [-1, 1]) {
                for (let i = 1; i <= barCount; i++) {
                    const bIdx = side === -1 ? barCount - i + 1 : i;
                    const bv = clamp(smoothBandValue((bIdx - 1) / Math.max(1, barCount), 0) * intensity, 0, 1.2);
                    const bh = Math.max(barW, 4 * scale + bv * (maxH - 4 * scale));
                    const bx = side === -1
                        ? px - outX - totalW + (i - 1) * (barW + gap)
                        : px + pw + outX + (i - 1) * (barW + gap);
                    const by = cy - bh / 2;
                    const [rr, rg, rb] = waveColor(colMode, ar, ag, ab, bIdx, barCount, state.wavePhase, bv);
                    const aBar = alphaByte(225 * (0.35 + 0.65 * Math.min(1, bv)), baseVis);
                    if (aBar > 4) {
                        const glowPad = Math.max(1.5, barW * 0.7);
                        const glowA = Math.round(aBar * 0.18);
                        if (glowA > 2) {
                            Renderer.SetDrawColor(rr, rg, rb, glowA);
                            Renderer.DrawFilledRect(bx - glowPad, by - glowPad, barW + glowPad * 2, bh + glowPad * 2, (barW + glowPad * 2) / 2, K.ROUND_ALL);
                        }
                        Renderer.SetDrawColor(rr, rg, rb, aBar);
                        Renderer.DrawFilledRect(bx, by, barW, bh, barW / 2, K.ROUND_ALL);
                    }
                }
            }
        }
    }
    function updateBlur(cache, rect, isAnimating, visible) {
        if (!flagBlur() || !visible || rect.w < 4 || rect.h < 4)
            return;
        if (cache.img && (state.dragTarget !== null || isAnimating))
            return;
        const ix = Math.floor(rect.x);
        const iy = Math.floor(rect.y);
        const iw = Math.max(2, Math.ceil(rect.w));
        const ih = Math.max(2, Math.ceil(rect.h));
        const cw = Math.max(2, Math.ceil(iw / 2));
        const ch = Math.max(2, Math.ceil(ih / 2));
        const key = `${ix}:${iy}:${iw}:${ih}`;
        const now = nowSec();
        if (cache.img && key === cache.key && now - cache.lastAt < K.BLUR_INTERVAL_S)
            return;
        if (cache.img && now - cache.lastAt < K.BLUR_INTERVAL_S * 0.5)
            return;
        if (!cache.tex) {
            cache.tex = new Texture(cw, ch);
            log(`blur texture created ${cw}x${ch}`);
        }
        else {
            const [tw, th] = cache.tex.GetSize();
            if (tw !== cw || th !== ch)
                cache.tex.SetSize(cw, ch);
        }
        Renderer.PushRenderTarget(cache.tex);
        cache.tex.Clear();
        Renderer.DrawScreenRegion(ix, iy, iw, ih, 0, 0, cw, ch);
        Renderer.PopRenderTarget();
        cache.tex.ApplyBlur(10, 1);
        cache.img = cache.tex.GetImage();
        cache.key = key;
        cache.lastAt = now;
    }
    function drawGlassCard(x, y, w, h, radius, alphaMul, ar, ag, ab, highlightRim, blurCache) {
        const focusOp = ui.idleOpacity.GetValue() + (ui.opacity.GetValue() - ui.idleOpacity.GetValue()) * anim.focus;
        const blurred = flagBlur() ? blurCache.img : null;
        const hasBlur = Boolean(blurred && blurred.IsValid());
        if (hasBlur && blurred) {
            Renderer.SetDrawColor(255, 255, 255, alphaByte(245, alphaMul));
            Renderer.DrawImage(blurred, x, y, w, h, radius, K.ROUND_ALL);
        }
        const opScale = hasBlur ? 0.56 : 0.96;
        const bgAlpha = clamp(Math.round((focusOp / 100) * 255 * opScale * alphaMul), 0, 255);
        const tint = hasBlur ? 0.08 : 0.05;
        const bgR = Math.round(K.BASE_BG_R + (ar - K.BASE_BG_R) * tint);
        const bgG = Math.round(K.BASE_BG_G + (ag - K.BASE_BG_G) * tint);
        const bgB = Math.round(K.BASE_BG_B + (ab - K.BASE_BG_B) * tint);
        Renderer.SetDrawColor(bgR, bgG, bgB, bgAlpha);
        Renderer.DrawFilledRect(x, y, w, h, radius, K.ROUND_ALL);
        if (highlightRim)
            Renderer.SetDrawColor(ar, ag, ab, alphaByte(170, alphaMul));
        else
            Renderer.SetDrawColor(255, 255, 255, alphaByte(hasBlur ? 42 : 28, alphaMul));
        Renderer.DrawOutlineRect(x, y, w, h, radius, K.ROUND_ALL, 1);
    }
    function registerHit(kind, x, y, w, h, mx, my) {
        if (mx >= x && mx <= x + w && my >= y && my <= y + h) {
            state.hoverKind = kind;
            return true;
        }
        return false;
    }
    function shouldExpand() {
        const mode = ui.displayMode.GetValue();
        if (mode === 1)
            return false;
        if (mode === 2)
            return true;
        return state.manualExpanded || state.hoverIsland || state.seeking || state.dragTarget === 'island';
    }
    function getIslandOrigin(pw, screen) {
        const xPct = storage.islandXPct !== null ? storage.islandXPct : ui.posX.GetValue();
        const yPx = storage.islandYPx !== null ? storage.islandYPx : ui.posY.GetValue();
        const cx = Math.round(screen[0] * (xPct / 100));
        const px = Math.round(clamp(cx - pw / 2, 6, Math.max(6, screen[0] - pw - 6)));
        const py = Math.round(clamp(yPx, 6, Math.max(6, screen[1] - 30)));
        return [px, py];
    }
    function drawVolumeStrip(x, cy, w, scale, alphaMul, ar, ag, ab) {
        const iconS = 14 * scale;
        const iconName = state.muted || state.volume === 0 ? 'mute' : 'vol';
        drawIcon(iconName, x, cy - iconS / 2, iconS, new Color(ar, ag, ab, alphaByte(245, alphaMul)));
        const pctText = `${Math.round(clamp(state.muted ? 0 : state.volume, 0, 100))}%`;
        const fontB = getFont(K.FONT_CLOCK * scale, true);
        const [maxW, maxH] = textSize(fontB, '100%');
        const curW = textSize(fontB, pctText)[0];
        Renderer.SetDrawColor(244, 244, 248, alphaByte(245, alphaMul));
        Renderer.DrawText(fontB, x + w - curW, cy - maxH / 2, pctText);
        const gap = 9 * scale;
        const barX = x + iconS + gap;
        const barW = Math.max(36, w - iconS - maxW - gap * 2);
        const barH = 4 * scale;
        Renderer.SetDrawColor(255, 255, 255, alphaByte(44, alphaMul));
        Renderer.DrawFilledRect(barX, cy - barH / 2, barW, barH, barH / 2, K.ROUND_ALL);
        const fill = clamp(anim.volFill / 100, 0, 1);
        if (fill > 0.01) {
            const fw = Math.max(barH, barW * fill);
            Renderer.SetDrawColor(ar, ag, ab, alphaByte(250, alphaMul));
            Renderer.DrawFilledRect(barX, cy - barH / 2, fw, barH, barH / 2, K.ROUND_ALL);
        }
    }
    function drawCompact(px, py, pw, ph, scale, alphaMul, ar, ag, ab, topText, subText, isHint) {
        const cy = py + ph / 2;
        if (anim.volAlpha > 0.02) {
            const padV = 12 * scale;
            drawVolumeStrip(px + padV, cy, pw - padV * 2, scale, alphaMul * anim.volAlpha, ar, ag, ab);
        }
        const contentA = alphaMul * (1 - anim.volAlpha);
        if (contentA < 0.02)
            return;
        const padL = K.COMPACT_PAD_L * scale;
        const padR = K.COMPACT_PAD_R * scale;
        const gap = K.COMPACT_GAP * scale;
        const coverS = K.COMPACT_COVER * scale;
        drawCover(px + padL, cy - coverS / 2, coverS, 7 * scale, contentA, ar, ag, ab);
        const eqW = getEqWidth(scale);
        const eqX = px + pw - padR - eqW;
        drawEq(eqX, cy, 16 * scale, scale, Boolean(state.track && state.track.isPlaying), contentA, ar, ag, ab);
        let rightEdge = eqX - gap;
        if (flagShowClock()) {
            const clk = clockString();
            const fontC = getFont(K.FONT_CLOCK * scale, false);
            const szC = textSize(fontC, clk)[0];
            const szH = textSize(fontC, '00:00')[1];
            const clkX = rightEdge - szC;
            Renderer.SetDrawColor(168, 174, 184, alphaByte(230, contentA));
            Renderer.DrawText(fontC, clkX, cy - szH / 2, clk);
            const divX = clkX - gap;
            Renderer.SetDrawColor(255, 255, 255, alphaByte(46, contentA));
            Renderer.DrawFilledRect(divX, cy - 7 * scale, 1, 14 * scale);
            rightEdge = divX - gap;
        }
        const textX = px + padL + coverS + gap;
        const maxTw = rightEdge - textX;
        if (maxTw > 14 && pushClip(textX, py, maxTw, ph)) {
            if (subText && !isHint) {
                const fontT = getFont(K.FONT_LYRIC_COMPACT * scale, true);
                const fontA = getFont(K.FONT_TIME * scale, false);
                const hT = textSize(fontT, 'Ag')[1];
                const hA = textSize(fontA, 'Ag')[1];
                const topY = cy - (hT + 2 * scale + hA) / 2;
                drawMarqueeText(state.marqueeToastTitle, fontT, topText, textX, topY, maxTw, new Color(250, 250, 255, alphaByte(255, contentA)), anim.dt);
                drawMarqueeText(state.marqueeToastArtist, fontA, subText, textX, topY + hT + 2 * scale, maxTw, new Color(168, 174, 184, alphaByte(235, contentA)), anim.dt);
            }
            else {
                const font = getFont(K.FONT_LYRIC_COMPACT * scale, true);
                const th = textSize(font, 'Ag')[1];
                const col = isHint
                    ? new Color(165, 170, 178, alphaByte(235, contentA))
                    : new Color(244, 244, 248, alphaByte(250, contentA));
                drawMarqueeText(state.marqueeCompact, font, topText, textX, cy - th / 2, maxTw, col, anim.dt);
            }
            Renderer.PopDrawOptions();
        }
    }
    function drawExpanded(px, py, pw, ph, scale, alphaMul, ar, ag, ab, mx, my) {
        const dict = L();
        const pad = K.EXPANDED_PAD * scale;
        const coverS = K.EXPANDED_COVER * scale;
        const hdrCy = py + pad + coverS / 2;
        const tr = state.track;
        drawCover(px + pad, py + pad, coverS, K.EXPANDED_COVER_R * scale, alphaMul, ar, ag, ab);
        const eqW = getEqWidth(scale);
        const eqX = px + pw - pad - eqW;
        const lyrBtnS = K.EXPANDED_LYR_BTN * scale;
        const lyrBtnX = eqX - K.EXPANDED_HDR_GAP * scale - lyrBtnS;
        const lyrBtnY = hdrCy - lyrBtnS / 2;
        const hasLyricToggle = flagLyrics() && flagLyricsSeparate();
        drawEq(eqX, hdrCy, 16 * scale, scale, Boolean(tr && tr.isPlaying), alphaMul, ar, ag, ab);
        if (hasLyricToggle) {
            const hovLyr = registerHit('lyrics', lyrBtnX, lyrBtnY, lyrBtnS, lyrBtnS, mx, my);
            if (hovLyr || state.lyricsOpen) {
                Renderer.SetDrawColor(ar, ag, ab, alphaByte(hovLyr ? 54 : 28, alphaMul));
                Renderer.DrawFilledRect(lyrBtnX, lyrBtnY, lyrBtnS, lyrBtnS, 7 * scale, K.ROUND_ALL);
            }
            const iconS = 13 * scale;
            const off = (lyrBtnS - iconS) / 2;
            const tint = state.lyricsOpen
                ? new Color(ar, ag, ab, alphaByte(255, alphaMul))
                : new Color(190, 195, 202, alphaByte(210, alphaMul));
            drawIcon('lyrics', lyrBtnX + off, lyrBtnY + off, iconS, tint);
        }
        const infoX = px + pad + coverS + 12 * scale;
        const infoRight = (hasLyricToggle ? lyrBtnX : eqX) - K.EXPANDED_HDR_GAP * scale;
        const infoW = Math.max(30, infoRight - infoX);
        const title = tr ? tr.title : (state.connState === 'offline' ? dict.offlineHint : dict.waitingTrack);
        const fallbackSub = state.connState === 'offline' ? dict.stOffline : (state.connState === 'connecting' ? dict.stConnecting : (state.connState === 'off' ? dict.stOff : dict.stIdle));
        const artist = tr ? tr.artist : fallbackSub;
        const subText = flagShowClock() ? `${artist ? `${artist}  ·  ` : ''}${clockString()}` : artist;
        const fontTitle = getFont(K.FONT_TITLE * scale, true);
        const fontSub = getFont(K.FONT_SUB * scale, false);
        const hTitle = textSize(fontTitle, 'Ag')[1];
        const hSub = textSize(fontSub, 'Ag')[1];
        const stackGap = 3 * scale;
        const infoY = hdrCy - (hTitle + stackGap + hSub) / 2;
        if (pushClip(infoX, py + pad, infoW, coverS)) {
            drawMarqueeText(state.marqueeTitle, fontTitle, title, infoX, infoY, infoW, new Color(248, 248, 252, alphaByte(255, alphaMul)), anim.dt);
            drawMarqueeText(state.marqueeArtist, fontSub, subText, infoX, infoY + hTitle + stackGap, infoW, new Color(160, 165, 174, alphaByte(235, alphaMul)), anim.dt);
            Renderer.PopDrawOptions();
        }
        const barRowY = py + pad + coverS + K.EXPANDED_GAP_BAR * scale;
        const barCy = barRowY + (K.EXPANDED_BAR_ROW * scale) / 2;
        const progressMs = currentProgressMs();
        const durationMs = tr ? tr.durationMs : 1;
        const frac = tr ? clamp(progressMs / durationMs, 0, 1) : 0;
        const fontTime = getFont(K.FONT_TIME * scale, false);
        const tLeft = formatTime(progressMs);
        const tRight = !tr ? '0:00' : (storage.showRemaining ? `-${formatTime(Math.max(0, durationMs - progressMs))}` : formatTime(durationMs));
        const szL = textSize(fontTime, '0:00');
        const szR = textSize(fontTime, storage.showRemaining ? '-0:00' : '0:00');
        const barGap = 9 * scale;
        const barX = px + pad + szL[0] + barGap;
        const barW = Math.max(40, pw - pad * 2 - szL[0] - szR[0] - barGap * 2);
        const barH = K.PROGRESS_H * scale;
        Renderer.SetDrawColor(160, 165, 174, alphaByte(225, alphaMul));
        Renderer.DrawText(fontTime, px + pad, barCy - szL[1] / 2, tLeft);
        const rTx = px + pw - pad - szR[0];
        const hovTime = tr ? registerHit('time_mode', rTx - 3 * scale, barCy - 8 * scale, szR[0] + 6 * scale, 16 * scale, mx, my) : false;
        if (hovTime)
            Renderer.SetDrawColor(240, 242, 248, alphaByte(255, alphaMul));
        else
            Renderer.SetDrawColor(160, 165, 174, alphaByte(225, alphaMul));
        Renderer.DrawText(fontTime, rTx, barCy - szR[1] / 2, tRight);
        state.seekRect = tr ? { x: barX, w: barW } : null;
        const hovSeek = tr ? registerHit('seek', barX - 4 * scale, barCy - 8 * scale, barW + 8 * scale, 16 * scale, mx, my) : false;
        const drawBarH = hovSeek || state.seeking ? barH + 2 * scale : barH;
        Renderer.SetDrawColor(255, 255, 255, alphaByte(44, alphaMul));
        Renderer.DrawFilledRect(barX, barCy - drawBarH / 2, barW, drawBarH, drawBarH / 2, K.ROUND_ALL);
        if (frac > 0.005) {
            const fillW = Math.max(drawBarH, barW * frac);
            Renderer.SetDrawColor(ar, ag, ab, alphaByte(245, alphaMul));
            Renderer.DrawFilledRect(barX, barCy - drawBarH / 2, fillW, drawBarH, drawBarH / 2, K.ROUND_ALL);
            if (hovSeek || state.seeking) {
                Renderer.SetDrawColor(255, 255, 255, alphaByte(255, alphaMul));
                Renderer.DrawFilledCircle(barX + barW * frac, barCy, 5 * scale);
            }
        }
        const btnCy = barRowY + K.EXPANDED_BAR_ROW * scale + K.EXPANDED_GAP_CTRL * scale + (K.PLAY_BTN * scale) / 2;
        const centerX = px + pw / 2;
        const gapBtn = 18 * scale;
        const sideS = K.CONTROL_BTN * scale;
        const playS = K.PLAY_BTN * scale;
        const btnA = alphaMul * (1 - anim.volAlpha);
        if (btnA > 0.02) {
            const canHit = anim.volAlpha < 0.5;
            const btns = [
                { kind: 'prev', svg: 'prev', cx: centerX - playS / 2 - gapBtn - sideS / 2, s: sideS, icon: 18 * scale },
                { kind: 'toggle', svg: tr && tr.isPlaying ? 'pause' : 'play', cx: centerX, s: playS, icon: 20 * scale },
                { kind: 'next', svg: 'next', cx: centerX + playS / 2 + gapBtn + sideS / 2, s: sideS, icon: 18 * scale },
            ];
            for (const b of btns) {
                const hov = canHit && registerHit(b.kind, b.cx - b.s / 2, btnCy - b.s / 2, b.s, b.s, mx, my);
                if (hov) {
                    Renderer.SetDrawColor(255, 255, 255, alphaByte(34, btnA));
                    Renderer.DrawFilledCircle(b.cx, btnCy, b.s / 2);
                }
                else if (b.kind === 'toggle') {
                    Renderer.SetDrawColor(255, 255, 255, alphaByte(18, btnA));
                    Renderer.DrawFilledCircle(b.cx, btnCy, b.s / 2);
                }
                drawIcon(b.svg, b.cx - b.icon / 2, btnCy - b.icon / 2, b.icon, new Color(255, 255, 255, alphaByte(hov ? 255 : 232, btnA)));
            }
        }
        if (anim.volAlpha > 0.02) {
            drawVolumeStrip(px + pad, btnCy, pw - pad * 2, scale, alphaMul * anim.volAlpha, ar, ag, ab);
        }
    }
    function drawKaraokeLines(wrapped, panelX, panelW, textTop, lineH, font, alphaMul, progress, slidePx, alignLeft, leftX) {
        const widths = [];
        let totalW = 0;
        for (const wl of wrapped) {
            const w = textSize(font, wl)[0];
            widths.push(w);
            totalW += w;
        }
        const filledW = totalW * clamp(progress, 0, 1);
        const szH = textSize(font, 'Ag')[1];
        let acc = 0;
        for (let i = 0; i < wrapped.length; i++) {
            const wl = wrapped[i];
            const w = widths[i];
            const lx = alignLeft ? leftX : panelX + (panelW - w) / 2;
            const ly = textTop + i * lineH + (lineH - szH) / 2 + slidePx;
            Renderer.SetDrawColor(235, 238, 246, alphaByte(116, alphaMul));
            Renderer.DrawText(font, lx, ly, wl);
            const localFill = clamp(filledW - acc, 0, w);
            if (localFill > 1 && pushClip(lx, ly - 2, localFill, szH + 4)) {
                Renderer.SetDrawColor(255, 255, 255, alphaByte(255, alphaMul));
                Renderer.DrawText(font, lx, ly, wl);
                Renderer.PopDrawOptions();
            }
            acc += w;
        }
    }
    function drawBreakDots(cx, cy, scale, alphaMul, ar, ag, ab) {
        const t = state.eqPhase * 2.4;
        const rBase = 3.2 * scale;
        const gap = 11 * scale;
        for (let i = -1; i <= 1; i++) {
            const phase = (((t - (i + 1) * 0.45) % 3.0) + 3.0) % 3.0;
            const pulse = 0.35 + 0.65 * Math.max(0, Math.sin(clamp(phase / 1.4, 0, 1) * Math.PI));
            const dx = cx + i * gap;
            const r = rBase * (0.78 + 0.34 * pulse);
            Renderer.SetDrawColor(ar, ag, ab, alphaByte(95 + 160 * pulse, alphaMul));
            Renderer.DrawFilledCircle(dx, cy, r);
        }
    }
    function snapDrag(rawX, rawY, w, h, screen, target) {
        let x = rawX;
        let y = rawY;
        let snapX = null;
        let snapY = null;
        const cx = rawX + w / 2;
        const screenCx = Math.round(screen[0] / 2);
        let bestDx = K.SNAP_PX + 1;
        if (Math.abs(cx - screenCx) < bestDx) {
            bestDx = Math.abs(cx - screenCx);
            x = screenCx - w / 2;
            snapX = screenCx;
        }
        if (target === 'lyrics' && state.islandRect.w > 0) {
            const sibCx = Math.round(state.islandRect.x + state.islandRect.w / 2);
            if (Math.abs(cx - sibCx) < bestDx) {
                bestDx = Math.abs(cx - sibCx);
                x = sibCx - w / 2;
                snapX = sibCx;
            }
        }
        else if (target === 'island' && flagLyrics() && flagLyricsSeparate() && state.lyricsOpen && anim.lyrAlpha > 0.1 && state.lyricsRect.w > 0) {
            const sibCx = Math.round(state.lyricsRect.x + state.lyricsRect.w / 2);
            if (Math.abs(cx - sibCx) < bestDx) {
                bestDx = Math.abs(cx - sibCx);
                x = sibCx - w / 2;
                snapX = sibCx;
            }
        }
        const cy = rawY + h / 2;
        const screenCy = Math.round(screen[1] / 2);
        if (Math.abs(cy - screenCy) <= K.SNAP_PX) {
            y = screenCy - h / 2;
            snapY = screenCy;
        }
        x = Math.round(clamp(x, 6, Math.max(6, screen[0] - w - 6)));
        y = Math.round(clamp(y, 6, Math.max(6, screen[1] - h - 6)));
        return [x, y, snapX, snapY];
    }
    function drawDragGuides(screen, ar, ag, ab, snapX, snapY) {
        const midX = Math.round(screen[0] / 2);
        const midY = Math.round(screen[1] / 2);
        if (snapX === midX)
            Renderer.SetDrawColor(ar, ag, ab, 195);
        else
            Renderer.SetDrawColor(255, 255, 255, 44);
        Renderer.DrawLine(midX, 0, midX, screen[1], 1);
        if (snapY === midY)
            Renderer.SetDrawColor(ar, ag, ab, 195);
        else
            Renderer.SetDrawColor(255, 255, 255, 44);
        Renderer.DrawLine(0, midY, screen[0], midY, 1);
        if (snapX !== null && snapX !== midX) {
            Renderer.SetDrawColor(ar, ag, ab, 185);
            Renderer.DrawLine(snapX, 0, snapX, screen[1], 1);
        }
    }
    function drawLyricsPanel(islandPx, islandPy, islandPw, islandPh, screen, scale, ar, ag, ab, lines, activeIdx, mx, my, posMs) {
        state.lyricHits = [];
        state.hoverLyrics = false;
        state.hoverLyricIdx = null;
        state.hoverLyricTime = null;
        const ldata = state.lyricsData;
        const hasTrack = Boolean(state.track && state.track.isPlaying);
        const loading = Boolean(state.track && (!ldata || ldata.status === 'loading'));
        const hasLines = lines.length > 0;
        const masterShow = ui.enable.GetValue() && flagLyrics() && flagLyricsSeparate() && state.lyricsOpen;
        const wantShow = masterShow && (hasLines || loading) && (!flagHideIdle() || hasTrack || Menu.IsVisible() || state.dragTarget === 'lyrics');
        anim.lyrAlpha = smooth(anim.lyrAlpha, wantShow ? 1 : 0, K.ALPHA_SPEED, anim.dt);
        if (anim.lyrAlpha < 0.02)
            return;
        const alphaMul = anim.lyrAlpha;
        const subMode = ui.lyricsMode.GetValue() === 1;
        const alignLeft = ui.lyricsAlign.GetValue() === 1;
        const padX = (subMode ? 16 : K.LYRICS_PANEL_PAD_X) * scale;
        const padY = (subMode ? 9 : K.LYRICS_PANEL_PAD_Y) * scale;
        const activeGap = K.LYRICS_ACTIVE_GAP * scale;
        const pillPadX = K.LYRICS_PILL_PAD_X * scale;
        const maxPanelW = Math.round(clamp(Math.max(ui.lyricsWidth.GetValue() * scale, subMode ? 200 * scale : islandPw), 220 * scale, screen[0] - 16));
        const baseFs = ui.lyricsFontSize.GetValue() + 1;
        const fontActive = getFont(baseFs * scale, true);
        const fontPair = getFont(Math.max(10, baseFs - 2.5) * scale, false);
        const fontDim = getFont(Math.max(10, baseFs - 2) * scale, false);
        const fontFar = getFont(Math.max(9.5, baseFs - 3) * scale, false);
        const activeLineH = textSize(fontActive, 'Ag')[1] + 4 * scale;
        const pairLineH = textSize(fontPair, 'Ag')[1] + 2 * scale;
        const dimSzH = textSize(fontDim, 'Ag')[1];
        const dimRowH = dimSzH + 6 * scale;
        let isBreak = false;
        if (hasLines && ldata && ldata.status === 'synced') {
            if (activeIdx === 0 && lines[0].time > 2500) {
                isBreak = true;
            }
            else if (activeIdx >= 1) {
                const curEntry = lines[activeIdx - 1];
                const [mainC] = splitLyricPair(curEntry.text);
                if (mainC === '') {
                    isBreak = true;
                }
                else if (activeIdx < lines.length) {
                    const gap = lines[activeIdx].time - curEntry.time;
                    if (gap > 6000 && posMs - curEntry.time > Math.min(5000, gap * 0.55) && lines[activeIdx].time - posMs > 1500) {
                        isBreak = true;
                    }
                }
            }
        }
        let targetW = maxPanelW;
        if (flagLyricsAutoWidth() && hasLines) {
            let widest = 0;
            if (isBreak) {
                widest = 80 * scale;
            }
            else if (activeIdx >= 1 && lines[activeIdx - 1]) {
                const [mTxt, sTxt] = splitLyricPair(lines[activeIdx - 1].text);
                if (mTxt !== '')
                    widest = Math.max(widest, textSize(fontActive, mTxt)[0]);
                if (sTxt)
                    widest = Math.max(widest, textSize(fontPair, sTxt)[0]);
            }
            if (!subMode && activeIdx >= 1) {
                for (const off of [-1, 1]) {
                    const ne = lines[activeIdx - 1 + off];
                    if (ne && ne.text !== '') {
                        const [nm] = splitLyricPair(ne.text);
                        widest = Math.max(widest, textSize(fontDim, nm)[0]);
                    }
                }
            }
            const fitW = widest + padX * 2 + pillPadX * 2 + 6 * scale;
            const minW = subMode ? 120 * scale : Math.min(maxPanelW, Math.max(240 * scale, islandPw * 0.9));
            targetW = Math.round(clamp(fitW, minW, maxPanelW));
        }
        targetW = 2 * Math.round(targetW / 2);
        const panelW = Math.round(tweenDim('lyrW', 'lyrWFrom', 'lyrWTo', 'lyrWT', targetW, K.WIDTH_TIME));
        const innerW = Math.max(60, panelW - padX * 2 - pillPadX * 2);
        const vis = subMode ? 1 : clamp(ui.lyricsLines.GetValue(), 1, 5);
        const centerSlot = Math.floor((vis - 1) / 2);
        const rows = [];
        if (hasLines) {
            for (let slot = 0; slot < vis; slot++) {
                const rel = slot - centerSlot;
                const li = activeIdx + rel;
                const entry = li >= 1 && li <= lines.length ? lines[li - 1] : null;
                const isCur = rel === 0 && (activeIdx >= 1 || isBreak);
                if (isCur && isBreak) {
                    rows.push({ isCur: true, isBreak: true, rel: 0, li, time: entry ? entry.time : null, h: activeLineH + (subMode ? 6 : 12) * scale });
                }
                else if (entry) {
                    const [mTxt, sTxt] = splitLyricPair(entry.text);
                    if (isCur && mTxt !== '') {
                        const wrapped = wrapText(fontActive, mTxt, innerW, 2);
                        const subClamped = sTxt ? utf8Truncate(fontPair, sTxt, innerW) : null;
                        const blockH = wrapped.length * activeLineH + (subClamped ? pairLineH + 2 * scale : 0) + (subMode ? 4 : 12) * scale;
                        rows.push({ isCur: true, rel, li, time: entry.time, wrapped, subText: subClamped, h: blockH });
                    }
                    else if (!subMode && mTxt !== '') {
                        const rowFont = Math.abs(rel) >= 2 ? fontFar : fontDim;
                        const clampedTxt = utf8Truncate(rowFont, mTxt, innerW + pillPadX);
                        rows.push({ isCur: false, rel, li, time: entry.time, text: clampedTxt, font: rowFont, h: dimRowH });
                    }
                }
            }
        }
        let totalH = padY * 2;
        if (!hasLines || rows.length === 0) {
            totalH += activeLineH + (subMode ? 4 : 8) * scale;
        }
        else {
            for (let i = 0; i < rows.length; i++) {
                const r = rows[i];
                if (r.isCur && i > 0)
                    totalH += activeGap;
                totalH += r.h;
                if (r.isCur && i < rows.length - 1)
                    totalH += activeGap;
            }
        }
        totalH = 2 * Math.round(totalH / 2);
        const ph = tweenDim('lyrH', 'lyrHFrom', 'lyrHTo', 'lyrHT', totalH, K.HEIGHT_TIME);
        const place = ui.lyricsPlace.GetValue();
        let px = 0;
        let py = 0;
        if (state.dragTarget === 'lyrics' && state.dragX !== null && state.dragY !== null) {
            const [nx, ny, sx, sy] = snapDrag(state.dragX, state.dragY, panelW, ph, screen, 'lyrics');
            px = nx;
            py = ny;
            drawDragGuides(screen, ar, ag, ab, sx, sy);
        }
        else if (place === 2) {
            const xPct = storage.lyricsXPct !== null ? storage.lyricsXPct : ui.lyricsX.GetValue();
            const yPx = storage.lyricsYPx !== null ? storage.lyricsYPx : ui.lyricsY.GetValue();
            const cx = Math.round(screen[0] * (xPct / 100));
            px = Math.round(clamp(cx - panelW / 2, 6, Math.max(6, screen[0] - panelW - 6)));
            py = Math.round(clamp(yPx, 6, Math.max(6, screen[1] - ph - 6)));
        }
        else if (place === 1) {
            const cx = islandPx + islandPw / 2;
            px = Math.round(clamp(cx - panelW / 2, 6, Math.max(6, screen[0] - panelW - 6)));
            py = Math.round(clamp(islandPy - K.LYRICS_PANEL_GAP * scale - ph, 6, Math.max(6, screen[1] - ph - 6)));
        }
        else {
            const cx = islandPx + islandPw / 2;
            px = Math.round(clamp(cx - panelW / 2, 6, Math.max(6, screen[0] - panelW - 6)));
            py = Math.round(clamp(islandPy + islandPh + K.LYRICS_PANEL_GAP * scale, 6, Math.max(6, screen[1] - ph - 6)));
        }
        state.lyricsRect = { x: px, y: py, w: panelW, h: ph };
        state.hoverLyrics = !Input.IsInputCaptured() && mx >= px && mx <= px + panelW && my >= py && my <= py + ph;
        const radius = Math.min(ph / 2, K.LYRICS_PANEL_RADIUS * scale);
        drawAudioWaves(px, py, panelW, ph, radius, scale, alphaMul, ar, ag, ab, true);
        drawGlassCard(px, py, panelW, ph, radius, alphaMul, ar, ag, ab, state.dragTarget === 'lyrics', assets.lyricsBlur);
        if (!pushClip(px + 4 * scale, py + 4 * scale, panelW - 8 * scale, ph - 8 * scale))
            return;
        if (!hasLines || rows.length === 0) {
            const msg = loading ? L().lyricsLoading : L().lyricsNone;
            const sz = textSize(fontDim, msg)[0];
            Renderer.SetDrawColor(165, 170, 180, alphaByte(220, alphaMul));
            Renderer.DrawText(fontDim, px + (panelW - sz) / 2, py + (ph - dimSzH) / 2, msg);
            Renderer.PopDrawOptions();
            return;
        }
        const slideE = easeOutCubic(state.lyricAnimT);
        const deltaIdx = state.activeLyricIdx - state.prevLyricIdx;
        const slidePx = Math.abs(deltaIdx) <= 2 ? (1 - slideE) * deltaIdx * dimRowH * 0.55 : 0;
        let karaokeProg = 1;
        if (flagLyricsKaraoke() && activeIdx >= 1 && lines[activeIdx - 1]) {
            const curT = lines[activeIdx - 1].time;
            const nextT = activeIdx < lines.length ? lines[activeIdx].time : (state.track ? state.track.durationMs : curT + 4000);
            const span = Math.max(500, nextT - curT);
            karaokeProg = clamp((posMs - curT) / span, 0, 1);
        }
        let cy = py + padY;
        for (let i = 0; i < rows.length; i++) {
            const r = rows[i];
            if (r.isCur && i > 0)
                cy += activeGap;
            const rowX = px + padX;
            const rowW = panelW - padX * 2;
            let isHov = false;
            if (r.time !== null && !isAltDown() && !Input.IsInputCaptured()) {
                isHov = mx >= rowX && mx <= rowX + rowW && my >= cy && my <= cy + r.h;
                if (isHov) {
                    state.hoverLyricIdx = r.li;
                    state.hoverLyricTime = r.time;
                }
                state.lyricHits.push({ x: rowX, y: cy, w: rowW, h: r.h, time: r.time, idx: r.li });
            }
            if (r.isCur) {
                const hlY = cy + slidePx * 0.4;
                const barAlpha = 235 * (0.45 + 0.55 * slideE);
                if (!subMode) {
                    Renderer.SetDrawColor(ar, ag, ab, alphaByte(isHov ? 42 : 26, alphaMul));
                    Renderer.DrawFilledRect(rowX, hlY, rowW, r.h, 9 * scale, K.ROUND_ALL);
                    Renderer.SetDrawColor(ar, ag, ab, alphaByte(isHov ? 64 : 38, alphaMul));
                    Renderer.DrawOutlineRect(rowX, hlY, rowW, r.h, 9 * scale, K.ROUND_ALL, 1);
                    const barW = Math.max(2, Math.round(3 * scale));
                    Renderer.SetDrawColor(ar, ag, ab, alphaByte(barAlpha, alphaMul));
                    Renderer.DrawFilledRect(rowX + 5 * scale, hlY + 7 * scale, barW, Math.max(2, r.h - 14 * scale), barW / 2, K.ROUND_ALL);
                }
                const textLeftX = rowX + pillPadX;
                if (r.isBreak) {
                    const dotCx = alignLeft ? textLeftX + 18 * scale : px + panelW / 2;
                    drawBreakDots(dotCx, hlY + r.h / 2, scale, alphaMul, ar, ag, ab);
                }
                else if (r.wrapped) {
                    const textTop = hlY + (subMode ? 2 : 6) * scale;
                    if (flagLyricsKaraoke() && ldata && ldata.status === 'synced') {
                        drawKaraokeLines(r.wrapped, px, panelW, textTop, activeLineH, fontActive, alphaMul, karaokeProg, 0, alignLeft, textLeftX);
                    }
                    else {
                        const szH = textSize(fontActive, 'Ag')[1];
                        Renderer.SetDrawColor(252, 252, 255, alphaByte(255, alphaMul));
                        for (let wi = 0; wi < r.wrapped.length; wi++) {
                            const wl = r.wrapped[wi];
                            const w = textSize(fontActive, wl)[0];
                            const lx = alignLeft ? textLeftX : px + (panelW - w) / 2;
                            const ly = textTop + wi * activeLineH + (activeLineH - szH) / 2;
                            Renderer.DrawText(fontActive, lx, ly, wl);
                        }
                    }
                    if (r.subText) {
                        const sw = textSize(fontPair, r.subText)[0];
                        const sh = textSize(fontPair, 'Ag')[1];
                        const sx = alignLeft ? textLeftX : px + (panelW - sw) / 2;
                        const sy = textTop + r.wrapped.length * activeLineH + 1 * scale + (pairLineH - sh) / 2;
                        Renderer.SetDrawColor(190, 195, 206, alphaByte(205, alphaMul));
                        Renderer.DrawText(fontPair, sx, sy, r.subText);
                    }
                }
                cy += r.h;
                if (i < rows.length - 1)
                    cy += activeGap;
            }
            else {
                const ry = cy + slidePx * 0.4;
                if (isHov) {
                    Renderer.SetDrawColor(255, 255, 255, alphaByte(18, alphaMul));
                    Renderer.DrawFilledRect(rowX, ry, rowW, r.h, 7 * scale, K.ROUND_ALL);
                }
                const dist = Math.abs(r.rel);
                const lineA = isHov ? 245 : Math.max(72, 178 - dist * 48);
                if (isHov)
                    Renderer.SetDrawColor(244, 246, 252, alphaByte(lineA, alphaMul));
                else
                    Renderer.SetDrawColor(178, 182, 192, alphaByte(lineA, alphaMul));
                const rf = r.font ?? fontDim;
                const txt = r.text ?? '';
                const rhText = textSize(rf, 'Ag')[1];
                const w = textSize(rf, txt)[0];
                const rx = alignLeft ? rowX + pillPadX : px + (panelW - w) / 2;
                Renderer.DrawText(rf, rx, ry + (r.h - rhText) / 2, txt);
                cy += r.h;
            }
        }
        Renderer.PopDrawOptions();
    }
    function tickBridge() {
        const now = nowSec();
        if (now - state.lastTickAt < 0.015)
            return;
        state.lastTickAt = now;
        updateStatusLabel();
        if (!ui.enable.GetValue())
            return;
        if (!Input.IsInputCaptured()) {
            if (ui.bindToggle.IsKeyDownOnce(true))
                sendControl('toggle');
            if (ui.bindNext.IsKeyDownOnce(true))
                sendControl('next');
            if (ui.bindPrev.IsKeyDownOnce(true))
                sendControl('prev');
            if (ui.bindExpand.IsKeyDownOnce(true))
                state.manualExpanded = !state.manualExpanded;
        }
        if (now >= state.nextPollAt) {
            state.nextPollAt = now + Math.max(0.2, ui.pollInterval.GetValue());
            pollBridge(false);
        }
        if (flagWave() && now >= state.nextAudioAt) {
            state.nextAudioAt = now + 0.032;
            pollAudio();
        }
    }
    function renderFrame() {
        if (!ui.enable.GetValue())
            return;
        ensureAssets();
        const nowMs = Date.now();
        const dt = Math.min(0.1, Math.max(0.001, (nowMs - state.lastFrameMs) / 1000));
        state.lastFrameMs = nowMs;
        anim.dt = dt;
        const now = nowMs / 1000;
        if (state.track && state.track.isPlaying) {
            state.eqPhase += dt;
            const speedMul = ui.waveSpeed.GetValue() / 100;
            state.wavePhase += dt * speedMul * (0.85 + anim.bass * 1.45);
        }
        const bTgt = state.track && state.track.isPlaying && state.audioOk ? state.audioBass : 0;
        const eTgt = state.track && state.track.isPlaying && state.audioOk ? state.audioEnergy : 0;
        anim.bass = smooth(anim.bass, bTgt, bTgt > anim.bass ? 26 : 10, dt);
        anim.energy = smooth(anim.energy, eTgt, eTgt > anim.energy ? 22 : 9, dt);
        for (let i = 0; i < 8; i++) {
            const bt = state.track && state.track.isPlaying && state.audioOk ? state.audioBands[i] : 0;
            anim.bands[i] = smooth(anim.bands[i], bt, bt > anim.bands[i] ? 24 : 10, dt);
        }
        if (flagWave() && state.track && state.track.isPlaying && state.audioOk) {
            const style = ui.waveStyle.GetValue();
            if (flagWavePulse() || style === 4 || style === 5) {
                const delta = anim.bass - state.prevBass;
                if (delta > 0.14 && anim.bass > 0.42 && now - state.lastKickAt >= 0.18) {
                    state.lastKickAt = now;
                    if (state.waveRings.length >= 3)
                        state.waveRings.shift();
                    state.waveRings.push({ t: 0, pow: clamp(anim.bass, 0.5, 1.0) });
                }
            }
        }
        state.prevBass = anim.bass;
        for (let i = state.waveRings.length - 1; i >= 0; i--) {
            state.waveRings[i].t += dt / 0.46;
            if (state.waveRings[i].t >= 1)
                state.waveRings.splice(i, 1);
        }
        if (state.coverFadeT < 1) {
            state.coverFadeT = Math.min(1, state.coverFadeT + dt / K.COVER_FADE_TIME);
        }
        const volActive = now < state.volumeHudUntil;
        anim.volAlpha = smooth(anim.volAlpha, volActive ? 1 : 0, 14, dt);
        anim.volFill = smooth(anim.volFill, state.muted ? 0 : Math.max(0, state.volume), 18, dt);
        const hasActive = Boolean(state.track && state.track.isPlaying);
        const toastActive = now < state.toastUntil && state.track !== null;
        const shouldShow = !flagHideIdle() || hasActive || Menu.IsVisible() || state.manualExpanded || state.hoverIsland || state.dragTarget !== null || toastActive;
        anim.alpha = smooth(anim.alpha, shouldShow ? 1 : 0, K.ALPHA_SPEED, dt);
        if (anim.alpha < 0.02) {
            state.hoverIsland = false;
            state.hoverLyrics = false;
            state.hoverKind = null;
            anim.lyrAlpha = smooth(anim.lyrAlpha, 0, K.ALPHA_SPEED, dt);
            return;
        }
        const focused = state.hoverIsland || state.hoverLyrics || state.manualExpanded || state.seeking || state.dragTarget !== null || toastActive || volActive || Menu.IsVisible();
        anim.focus = smooth(anim.focus, focused ? 1 : 0, K.FOCUS_SPEED, dt);
        anim.accentR = smooth(anim.accentR, anim.targetR, K.COLOR_SPEED, dt);
        anim.accentG = smooth(anim.accentG, anim.targetG, K.COLOR_SPEED, dt);
        anim.accentB = smooth(anim.accentB, anim.targetB, K.COLOR_SPEED, dt);
        const ar = Math.round(anim.accentR);
        const ag = Math.round(anim.accentG);
        const ab = Math.round(anim.accentB);
        const lines = state.lyricsData ? state.lyricsData.lines : [];
        let activeIdx = 0;
        let curLyricText = null;
        const posMs = currentProgressMs() + ui.lyricsOffset.GetValue();
        if (flagLyrics() && state.track && lines.length > 0) {
            activeIdx = findLyricIndex(lines, posMs);
            if (activeIdx !== state.activeLyricIdx) {
                state.prevLyricIdx = state.activeLyricIdx;
                state.activeLyricIdx = activeIdx;
                state.lyricAnimT = 0;
            }
            if (activeIdx >= 1 && lines[activeIdx - 1])
                curLyricText = lines[activeIdx - 1].text;
        }
        if (state.lyricAnimT < 1) {
            state.lyricAnimT = Math.min(1, state.lyricAnimT + dt / K.LYRIC_SLIDE_TIME);
        }
        const scale = Math.max(1.2, ui.scale.GetValue() / 100);
        const separateVisible = flagLyrics() && flagLyricsSeparate() && state.lyricsOpen && lines.length > 0;
        const wantExpand = shouldExpand();
        anim.expand = smooth(anim.expand, wantExpand ? 1 : 0, 12, dt);
        const clockExtra = flagShowClock()
            ? textSize(getFont(K.FONT_CLOCK * scale, false), '00:00')[0] + K.COMPACT_GAP * 2 * scale + 1
            : 0;
        const eqW = getEqWidth(scale);
        let compactTop = '';
        let compactSub = '';
        let compactIsHint = false;
        if (state.track && state.track.title !== '') {
            compactTop = state.track.title;
            if (flagLyrics() && flagLyricsCompact() && !separateVisible && curLyricText && curLyricText !== '') {
                compactSub = splitLyricPair(curLyricText)[0];
            }
            else {
                compactSub = state.track.artist || '';
            }
        }
        else if (state.connState === 'offline') {
            compactTop = L().offlineHint;
            compactIsHint = true;
        }
        else {
            compactTop = L().waitingTrack;
            compactIsHint = true;
        }
        let targetW = 0;
        let targetH = 0;
        if (wantExpand) {
            const title = state.track ? state.track.title : L().waitingTrack;
            const artist = state.track ? state.track.artist : '';
            const subText = flagShowClock() ? `${artist ? `${artist}  ·  ` : ''}00:00` : artist;
            const needTitleW = textSize(getFont(K.FONT_TITLE * scale, true), title)[0];
            const needSubW = textSize(getFont(K.FONT_SUB * scale, false), subText)[0];
            const hasLyrBtn = flagLyrics() && flagLyricsSeparate();
            const hdrGap = K.EXPANDED_HDR_GAP * scale;
            const rightChrome = eqW + (hasLyrBtn ? K.EXPANDED_LYR_BTN * scale + hdrGap : 0) + hdrGap;
            const autoW = K.EXPANDED_PAD * 2 * scale + K.EXPANDED_COVER * scale + 12 * scale + Math.max(needTitleW, needSubW) + rightChrome + 2 * scale;
            targetW = clamp(autoW, K.EXPANDED_MIN_W * scale, K.EXPANDED_MAX_W * scale);
            targetH = (K.EXPANDED_PAD * 2 + K.EXPANDED_COVER + K.EXPANDED_GAP_BAR + K.EXPANDED_BAR_ROW + K.EXPANDED_GAP_CTRL + K.PLAY_BTN) * scale;
        }
        else if (anim.volAlpha > 0.65) {
            targetH = 2 * Math.round((K.COMPACT_H * scale) / 2);
            targetW = 224 * scale;
        }
        else {
            const twTop = compactTop !== '' ? textSize(getFont(K.FONT_LYRIC_COMPACT * scale, true), compactTop)[0] : 0;
            const twSub = compactSub !== '' && !compactIsHint ? textSize(getFont(K.FONT_TIME * scale, false), compactSub)[0] : 0;
            const textW = Math.min(Math.max(twTop, twSub) + 2 * scale, ui.lyricWidth.GetValue() * scale);
            targetH = 2 * Math.round((K.COMPACT_H * scale) / 2);
            targetW = Math.max(K.COMPACT_MIN_W * scale, (K.COMPACT_PAD_L + K.COMPACT_COVER + K.COMPACT_GAP * 2 + K.COMPACT_PAD_R) * scale + textW + clockExtra + eqW);
        }
        targetW = 2 * Math.round(targetW / 2);
        targetH = 2 * Math.round(targetH / 2);
        const pw = tweenDim('w', 'wFrom', 'wTo', 'wT', targetW, K.WIDTH_TIME);
        const ph = tweenDim('h', 'hFrom', 'hTo', 'hT', targetH, K.HEIGHT_TIME);
        const screen = state.screenSize;
        const [mx, my] = Input.GetCursorPos();
        if (state.dragTarget !== null) {
            state.dragX = mx - state.dragOffX;
            state.dragY = my - state.dragOffY;
        }
        let px = 0;
        let py = 0;
        if (state.dragTarget === 'island' && state.dragX !== null && state.dragY !== null) {
            const [nx, ny, sx, sy] = snapDrag(state.dragX, state.dragY, pw, ph, screen, 'island');
            px = nx;
            py = ny;
            drawDragGuides(screen, ar, ag, ab, sx, sy);
        }
        else {
            [px, py] = getIslandOrigin(pw, screen);
        }
        state.islandRect = { x: px, y: py, w: pw, h: ph };
        const padHov = state.hoverIsland ? 6 * scale : 0;
        state.hoverIsland = !Input.IsInputCaptured()
            && mx >= px - padHov && mx <= px + pw + padHov
            && my >= py - padHov && my <= py + ph + padHov;
        state.hoverKind = null;
        const radius = Math.min(ph / 2, K.EXPANDED_RADIUS * scale);
        drawAudioWaves(px, py, pw, ph, radius, scale, anim.alpha, ar, ag, ab, false);
        drawGlassCard(px, py, pw, ph, radius, anim.alpha, ar, ag, ab, state.dragTarget === 'island' || toastActive, assets.islandBlur);
        if (pushClip(px, py, pw, ph)) {
            if (anim.expand > 0.5) {
                const contentA = anim.alpha * clamp((anim.expand - 0.5) * 2, 0, 1);
                drawExpanded(px, py, pw, ph, scale, contentA, ar, ag, ab, mx, my);
            }
            else {
                const contentA = anim.alpha * clamp((0.5 - anim.expand) * 2, 0, 1);
                drawCompact(px, py, pw, ph, scale, contentA, ar, ag, ab, compactTop, compactSub, compactIsHint);
            }
            Renderer.PopDrawOptions();
        }
        drawLyricsPanel(px, py, pw, ph, screen, scale, ar, ag, ab, lines, activeIdx, mx, my, posMs);
        if (state.seeking && state.seekRect && state.track) {
            const r = state.seekRect;
            const f = clamp((mx - r.x) / Math.max(1, r.w), 0, 1);
            state.track.progressMs = f * state.track.durationMs;
            state.syncAt = nowSec();
        }
    }
    function clearTransientState() {
        state.hoverIsland = false;
        state.hoverLyrics = false;
        state.hoverKind = null;
        state.hoverLyricIdx = null;
        state.hoverLyricTime = null;
        state.seekRect = null;
        state.dragTarget = null;
        state.dragX = null;
        state.dragY = null;
        state.seeking = false;
        state.lyricHits = [];
    }
    dynamicIslandScript.OnScriptLoad = () => {
        state.screenSize = Renderer.GetScreenSize();
        state.lastFrameMs = Date.now();
        if (ui.scale.GetValue() < 120)
            ui.scale.SetValue(120);
        refreshDisabled();
    };
    dynamicIslandScript.OnScriptUnload = () => {
        clearTransientState();
        assets.islandBlur.tex = null;
        assets.islandBlur.img = null;
        assets.lyricsBlur.tex = null;
        assets.lyricsBlur.img = null;
    };
    dynamicIslandScript.OnScreenSizeChange = (width, height) => {
        state.screenSize = [width, height];
        assets.islandBlur.key = '';
        assets.lyricsBlur.key = '';
    };
    dynamicIslandScript.OnUpdate = () => {
        tickBridge();
    };
    dynamicIslandScript.OnDraw = () => {
        tickBridge();
        if (!ui.enable.GetValue())
            return;
        updateBlur(assets.islandBlur, state.islandRect, anim.wT < 1 || anim.hT < 1, anim.alpha >= 0.02);
        updateBlur(assets.lyricsBlur, state.lyricsRect, anim.lyrWT < 1 || anim.lyrHT < 1, anim.lyrAlpha >= 0.02);
        Renderer.PushDrawOptions({ drawOverUI: true, priority: 100 });
        renderFrame();
        Renderer.PopDrawOptions();
    };
    dynamicIslandScript.OnKeyEvent = (event) => {
        if (!ui.enable.GetValue())
            return;
        let scrollDir = 0;
        if (event.event === Enum.KeyEvent.SCROLL_UP)
            scrollDir = 1;
        else if (event.event === Enum.KeyEvent.SCROLL_DOWN)
            scrollDir = -1;
        else if (event.key === Enum.ButtonCode.MOUSE_WHEEL_UP && event.event !== Enum.KeyEvent.KEY_UP)
            scrollDir = 1;
        else if (event.key === Enum.ButtonCode.MOUSE_WHEEL_DOWN && event.event !== Enum.KeyEvent.KEY_UP)
            scrollDir = -1;
        if (scrollDir !== 0) {
            if ((state.hoverIsland || state.hoverLyrics) && !Input.IsInputCaptured()) {
                adjustVolume(scrollDir * K.VOLUME_STEP);
            }
            return;
        }
        if (event.key !== Enum.ButtonCode.MOUSE_LEFT)
            return;
        if (event.event === Enum.KeyEvent.KEY_DOWN) {
            if (Input.IsInputCaptured())
                return;
            const [mx, my] = Input.GetCursorPos();
            if (isAltDown()) {
                if (state.hoverIsland) {
                    state.dragTarget = 'island';
                    state.dragOffX = mx - state.islandRect.x;
                    state.dragOffY = my - state.islandRect.y;
                    state.dragX = state.islandRect.x;
                    state.dragY = state.islandRect.y;
                    return;
                }
                if (state.hoverLyrics) {
                    state.dragTarget = 'lyrics';
                    state.dragOffX = mx - state.lyricsRect.x;
                    state.dragOffY = my - state.lyricsRect.y;
                    state.dragX = state.lyricsRect.x;
                    state.dragY = state.lyricsRect.y;
                    return;
                }
            }
            if (state.hoverLyricTime !== null && state.track) {
                sendControl('seek', state.hoverLyricTime);
                return;
            }
            if (state.hoverIsland) {
                const kind = state.hoverKind;
                if (kind === 'prev' || kind === 'next' || kind === 'toggle') {
                    sendControl(kind);
                }
                else if (kind === 'lyrics') {
                    state.lyricsOpen = !state.lyricsOpen;
                }
                else if (kind === 'time_mode') {
                    storage.showRemaining = !storage.showRemaining;
                    saveStorageKey('showRemaining', storage.showRemaining);
                }
                else if (kind === 'seek' && state.track && state.seekRect) {
                    const r = state.seekRect;
                    const f = clamp((mx - r.x) / Math.max(1, r.w), 0, 1);
                    state.seeking = true;
                    state.track.progressMs = f * state.track.durationMs;
                    state.syncAt = nowSec();
                }
                else if (ui.displayMode.GetValue() === 0) {
                    state.manualExpanded = !state.manualExpanded;
                }
            }
        }
        else if (event.event === Enum.KeyEvent.KEY_UP) {
            if (state.dragTarget !== null) {
                const screen = state.screenSize;
                if (state.dragTarget === 'island') {
                    const xPct = clamp(Math.round(((state.islandRect.x + state.islandRect.w / 2) / Math.max(1, screen[0])) * 100), 0, 100);
                    const yPx = clamp(Math.round(state.islandRect.y), 0, 600);
                    storage.islandXPct = xPct;
                    storage.islandYPx = yPx;
                    saveStorageKey('islandXPct', xPct);
                    saveStorageKey('islandYPx', yPx);
                    ui.posX.SetValue(xPct);
                    ui.posY.SetValue(yPx);
                }
                else if (state.dragTarget === 'lyrics') {
                    const xPct = clamp(Math.round(((state.lyricsRect.x + state.lyricsRect.w / 2) / Math.max(1, screen[0])) * 100), 0, 100);
                    const yPx = clamp(Math.round(state.lyricsRect.y), 0, 1000);
                    storage.lyricsCustom = true;
                    storage.lyricsXPct = xPct;
                    storage.lyricsYPx = yPx;
                    saveStorageKey('lyricsCustom', true);
                    saveStorageKey('lyricsXPct', xPct);
                    saveStorageKey('lyricsYPx', yPx);
                    ui.lyricsPlace.SetValue(2);
                    ui.lyricsX.SetValue(xPct);
                    ui.lyricsY.SetValue(yPx);
                    refreshDisabled();
                }
                state.dragTarget = null;
                state.dragX = null;
                state.dragY = null;
            }
            if (state.seeking) {
                state.seeking = false;
                if (state.track)
                    sendControl('seek', state.track.progressMs);
            }
        }
    };
    dynamicIslandScript.OnGameEnd = () => {
        clearTransientState();
    };
    RegisterScript(dynamicIslandScript, 'Dynamic Island');
})(dynamic_island || (dynamic_island = {}));

/******/ })()
;