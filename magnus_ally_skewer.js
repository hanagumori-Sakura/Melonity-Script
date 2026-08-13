/**
 * Magnus Ally Skewer
 * Script by 花曇り hanagumori
 */
/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/*!***********************************!*\
  !*** ./src/magnus_ally_skewer.ts ***!
  \***********************************/

/**
 * Magnus Ally Skewer — Melonity V2
 * Hold bind: one catch by priority (locked until key up / CD), Skewer to set point / ally / ally pack / fountain.
 * Script by 花曇り hanagumori
 */
let MagnusAllySkewer = {};
var magnusAllySkewer;
(function (magnusAllySkewer) {
    const MENU_LOCS = ['en', 'ru', 'cn', 'es'];
    const asLoc = (l) => l;
    function applyNameLocales(opt, map) {
        for (const loc of MENU_LOCS) {
            if (map[loc])
                opt.SetNameLocale(asLoc(loc), map[loc]);
        }
        return opt;
    }
    function applyTipLocales(opt, map) {
        for (const loc of MENU_LOCS) {
            if (map[loc])
                opt.SetTip2(map[loc], asLoc(loc));
        }
        return opt;
    }
    const PATH = ['Heroes', 'Strength', 'Magnus', 'Ally Skewer'];
    const CFG = 'magnus_ally_skewer';
    const HERO = 'npc_dota_hero_magnataur';
    const AB_SHOCK = 'magnataur_shockwave';
    const AB_SKEWER = 'magnataur_skewer';
    const AB_HORN = 'magnataur_horn_toss';
    const ITEM_HARPOON = 'item_harpoon';
    const MOD_SKEWER = 'modifier_magnataur_skewer_movement';
    const UPDATE_KEY = 'magnus.ally_skewer.update';
    const ALLY_SYNC_KEY = 'magnus.ally_skewer.ally';
    const SKEWER_ICON = 'panorama/images/spellicons/magnataur_skewer_png.vtex_c';
    const BLINK_ITEMS = [
        'item_blink',
        'item_overwhelming_blink',
        'item_swift_blink',
        'item_arcane_blink',
    ];
    const CATCHES = [
        { id: ITEM_HARPOON, icon: 'panorama/images/items/harpoon_png.vtex_c' },
        { id: AB_HORN, icon: 'panorama/images/spellicons/magnataur_horn_toss_png.vtex_c' },
        { id: AB_SHOCK, icon: 'panorama/images/spellicons/magnataur_shockwave_png.vtex_c' },
    ];
    const UPDATE_INTERVAL = 0.03;
    const ALLY_SYNC_INTERVAL = 0.50;
    const ENEMY_SEARCH = 3000;
    const MOVE_INTERVAL = 0.30;
    const BLINK_FB = 1200;
    const HARPOON_FB = 700;
    const HORN_FB = 325;
    const SKEWER_RANGE_FB = 900;
    const SKEWER_RADIUS_FB = 145;
    const SHOCK_PULL_FB = 0.2;
    const SHOCK_SPEED_FB = 1200;
    const STAGE_TIMEOUT = 1.40;
    const SHOCK_PULL_WAIT_FB = 0.30;
    const MARKER_RADIUS_FB = 160;
    const ALLY_PACK_SEARCH = 2800;
    const ALLY_PACK_RADIUS = 700;
    const FLANK_OFFSET = 100;
    const ALLY_PRIORITY_MAX = 5;
    const MARGIN = 8;
    const SELECT_ANIM = 0.28;
    const REPEAT_CD = 0.55;
    const CAST_CONFIRM = 0.50;
    const CAST_ORDER_GAP = 0.14;
    const CAST_RECENT_BLOCK = 0.18;
    const FOUNTAIN_FALLBACK = {
        radiant: new Vector(-7000, -6500, 256),
        dire: new Vector(7000, 6500, 256),
    };
    const FOUNTAIN_PAD = 1000;
    const ModState = (Enum['modifierState']
        ?? Enum['ModifierState']
        ?? { MODIFIER_STATE_ROOTED: 0 });
    let Stage;
    (function (Stage) {
        Stage[Stage["Idle"] = 0] = "Idle";
        Stage[Stage["Approach"] = 1] = "Approach";
        Stage[Stage["Blink"] = 2] = "Blink";
        Stage[Stage["Harpoon"] = 3] = "Harpoon";
        Stage[Stage["Horn"] = 4] = "Horn";
        Stage[Stage["ShockWait"] = 5] = "ShockWait";
        Stage[Stage["Skewer"] = 6] = "Skewer";
        Stage[Stage["Flank"] = 7] = "Flank";
        Stage[Stage["Done"] = 8] = "Done";
    })(Stage || (Stage = {}));
    let Mode;
    (function (Mode) {
        Mode[Mode["None"] = 0] = "None";
        Mode[Mode["Harpoon"] = 1] = "Harpoon";
        Mode[Mode["Horn"] = 2] = "Horn";
        Mode[Mode["Shock"] = 3] = "Shock";
        Mode[Mode["Flank"] = 4] = "Flank";
    })(Mode || (Mode = {}));
    const COL = {
        bg: [30, 33, 43, 230],
        accent: [255, 45, 120, 255],
        title: [255, 255, 255, 255],
        titleShadow: [0, 0, 0, 180],
        iconOn: [255, 45, 120, 255],
        iconOff: [255, 255, 255, 50],
        iconHover: [255, 255, 255, 22],
        closeBg: [255, 45, 120, 255],
        closeX: [255, 255, 255, 255],
        prio: [255, 255, 255, 255],
        prioShadow: [0, 0, 0, 180],
    };
    applyNameLocales(Menu.AddLabel(PATH, 'Ally Skewer').MergeWithNext(), { en: 'Ally Skewer', ru: 'Ally Skewer', cn: '友军穿刺', es: 'Ally Skewer' });
    Menu.SetImage(PATH, SKEWER_ICON);
    Menu.SetPathLocale(PATH, 'ru', ['Герои', 'Сила', 'Magnus', 'Ally Skewer']);
    Menu.SetPathLocale(PATH, 'cn', ['英雄', '力量', 'Magnus', '友军穿刺']);
    Menu.SetPathLocale(PATH, 'es', ['Héroes', 'Fuerza', 'Magnus', 'Ally Skewer']);
    const enableOpt = applyTipLocales(applyNameLocales(Menu.AddToggle(PATH, 'Enable', false)
        .SetGeneral(true)
        .SetOverridenConfigKey('magnus_ally_skewer_enable')
        .MergeWithNext()
        .OnChange(s => {
        enabled = s.newValue;
        setOptsDisabled(!enabled);
        if (!enabled)
            resetAll();
    }), { en: 'Enable', ru: 'Включить', cn: '启用', es: 'Activar' }), {
        en: 'Custom Ally Skewer combo (separate from built-in Skewer Combo).',
        ru: 'Кастомное Ally Skewer комбо (отдельно от встроенного Skewer Combo).',
        cn: '自定义友军穿刺连招（独立于内置 Skewer Combo）。',
        es: 'Combo Ally Skewer custom (aparte del Skewer Combo integrado).',
    });
    let enabled = enableOpt.GetValue();
    const comboKeyOpt = applyTipLocales(applyNameLocales(Menu.AddKeyBind(PATH, 'Combo Bind', Enum.ButtonCode.KEY_NONE)
        .SetOverridenConfigKey('magnus_ally_skewer_bind')
        .MergeWithNext(), { en: 'Combo Bind', ru: 'Бинд комбо', cn: '连招热键', es: 'Tecla combo' }), {
        en: 'Hold: one catch (until its CD), then Skewer to set point / selected ally / nearby allies / fountain.',
        ru: 'Зажми: один catch (пока не уйдёт в КД), затем Skewer к точке / выбранному союзнику / толпе союзных героев / фонтану.',
        cn: '按住：只用一个抓取（直到CD），再 Skewer 到定点/友军/附近友军群/泉水。',
        es: 'Mantén: un solo catch (hasta CD), luego Skewer a punto / aliado / aliados cercanos / fuente.',
    });
    const catchesOpt = applyTipLocales(applyNameLocales(Menu.AddPrioritySelect(PATH, 'Catches', CATCHES.map(c => c.icon), CATCHES.map(() => true), CATCHES.length).SetOverridenConfigKey('magnus_ally_skewer_catches').MergeWithNext()
        .OnChange(s => { catchesRanks = s.newValue; }), { en: 'Catches', ru: 'Catches', cn: '抓取', es: 'Catches' }), {
        en: 'Drag to set catch priority. Only one catch is used per hold until it goes on cooldown.',
        ru: 'Перетаскивай приоритет. За одно удержание используется один catch, пока он не уйдёт в КД.',
        cn: '拖动设置优先级。按住期间只用一个抓取，直到进入冷却。',
        es: 'Arrastra prioridad. En una pulsación se usa un solo catch hasta que entre en CD.',
    });
    let catchesRanks = catchesOpt.GetValue();
    const setPosKeyOpt = applyTipLocales(applyNameLocales(Menu.AddKeyBind(PATH, 'Skewer Set Position', Enum.ButtonCode.KEY_NONE)
        .SetOverridenConfigKey('magnus_ally_skewer_setpos')
        .SetImage(SKEWER_ICON)
        .MergeWithNext(), { en: 'Skewer Set Position', ru: 'Точка Skewer', cn: '穿刺定点', es: 'Punto Skewer' }), {
        en: 'Place neon Skewer marker at cursor. Press again to clear.',
        ru: 'Неоновая точка Skewer под курсором. Ещё раз — убрать.',
        cn: '在光标处放置霓虹穿刺标记，再按清除。',
        es: 'Marcador neón de Skewer en el cursor. Otra vez para borrar.',
    });
    const setPosColorOpt = applyTipLocales(applyNameLocales(Menu.AddColorPicker(PATH, 'Marker Color', new Color(80, 220, 255, 255)).MergeWithNext()
        .OnChange(s => {
        markerColor = s.newValue;
    }), { en: 'Marker Color', ru: 'Цвет маркера', cn: '标记颜色', es: 'Color del marcador' }), {
        en: 'Neon marker color for the Skewer set position.',
        ru: 'Цвет неоновой точки Skewer.',
        cn: '穿刺定点霓虹颜色。',
        es: 'Color del marcador neón de Skewer.',
    });
    let markerColor = setPosColorOpt.GetValue();
    const showPanelOpt = applyTipLocales(applyNameLocales(Menu.AddToggle(PATH, 'Show Panel', true).MergeWithNext().OnChange(s => {
        showPanel = s.newValue;
        if (showPanel)
            panelVisible = true;
        Config.WriteInt(CFG, 'panel_vis', panelVisible ? 1 : 0);
        Config.SaveConfig(CFG);
    }), { en: 'Show Panel', ru: 'Показать панель', cn: '显示面板', es: 'Mostrar panel' }), {
        en: 'Ally HUD. LMB: Skewer targets. RMB: #1. Else: fountain if one Skewer can deliver (even with allies nearby), otherwise nearby allied heroes.',
        ru: 'Панель союзников. ЛКМ: цель Skewer. ПКМ: №1. Иначе: фонтан если хватает одного Skewer (даже если союзники рядом), иначе толпа союзных героев.',
        cn: '友军面板。左键目标，右键#1。否则：一发 Skewer 够到泉水则泉水（即使附近有友军），否则附近友军群。',
        es: 'HUD aliados. Clic: objetivo. RMB: #1. Si no: fuente si cabe en un Skewer (aunque haya aliados), si no grupo de héroes aliados.',
    });
    let showPanel = showPanelOpt.GetValue();
    const debugOpt = applyTipLocales(applyNameLocales(Menu.AddToggle(PATH, 'Debug logs', false)
        .OnChange(s => { debugOn = s.newValue; }), { en: 'Debug logs', ru: 'Debug логи', cn: '调试日志', es: 'Logs debug' }), {
        en: 'Write bind / stage / marker events to F10 console.',
        ru: 'Писать бинд / stage / маркер в консоль F10.',
        cn: '将绑定/阶段/标记写入 F10 控制台。',
        es: 'Escribe bind / stage / marcador en F10.',
    });
    let debugOn = debugOpt.GetValue();
    function dbg(msg) {
        if (!debugOn)
            return;
        console.log(`[MagnusAllySkewer] ${msg}`);
    }
    function setOptsDisabled(off) {
        comboKeyOpt.SetDisabled(off);
        catchesOpt.SetDisabled(off);
        setPosKeyOpt.SetDisabled(off);
        setPosColorOpt.SetDisabled(off);
        showPanelOpt.SetDisabled(off);
    }
    setOptsDisabled(!enabled);
    let myHero = null;
    let localPlayer = null;
    let stage = Stage.Idle;
    let stageAt = -1e9;
    let finishAt = -1e9;
    let mode = Mode.None;
    let blinkStandDist = 0;
    let lastMoveAt = -1e9;
    let shockWait = 0;
    let catchIssued = false;
    let skewerIssued = false;
    let blinkIssued = false;
    let lastCastOrderAt = -1e9;
    /** Locked catch for current key hold — do not chain other catches until key up. */
    let holdCatch = null;
    let skewerPoint = null;
    let comboDest = null;
    let enemy = null;
    let ally = null;
    let setPosWasDown = false;
    let comboWasDown = false;
    const ringTmp = new Vector();
    let allyPriority = [];
    let allyNames = [];
    let allyUnitNames = {};
    const [sw0, sh0] = Renderer.GetScreenSize();
    let screenW = sw0;
    let screenH = sh0;
    let ratio = sh0 / 1080;
    let fontTitle;
    let fontPrio;
    const M = {
        padX: 16, padTop: 10, padBot: 14, headerH: 34,
        cell: 36, gap: 7, closeR: 9, round: 11, accentH: 3, iconR: 5, border: 2,
    };
    let panelX = 220;
    let panelY = 240;
    let panelW = 0;
    let panelH = 0;
    let panelTitleW = 0;
    let panelTitleH = 0;
    let panelVisible = true;
    const imgCache = {};
    const selectAnim = {};
    const clipMin = new Vector(0, 0);
    const clipMax = new Vector(0, 0);
    const clipOpt = { clipRect: { min: clipMin, max: clipMax } };
    let mouseWasDown = false;
    let mouseWasRight = false;
    const drag = { on: false, ox: 0, oy: 0 };
    let overHud = false;
    const PANEL_TITLE = 'Skewer to Ally';
    function now() {
        return Engine.IsInGame() ? GameRules.GetGameTime() : Date.now() * 0.001;
    }
    function ensurePlayer() {
        if (!localPlayer)
            localPlayer = EntitySystem.GetLocalPlayer();
        return localPlayer;
    }
    function isReady(ab, mana) {
        if (!ab || ab.IsHidden() || ab.GetLevel() <= 0)
            return false;
        if (ab.IsInAbilityPhase())
            return false;
        if (ab.GetCooldown() > 0.02)
            return false;
        try {
            const since = ab.SecondsSinceLastUse();
            if (since >= 0 && since < CAST_RECENT_BLOCK)
                return false;
        }
        catch { /* ignore */ }
        return ab.CanCast() || ab.IsCastable(mana);
    }
    function canSendCast(t) {
        return t - lastCastOrderAt >= CAST_ORDER_GAP;
    }
    function order(h, orderType, ability, opts) {
        const t = now();
        if (!canSendCast(t))
            return;
        // Hard stop: never re-send while ability already casting / on CD.
        try {
            if (ability.IsInAbilityPhase())
                return;
            if (ability.GetCooldown() > 0.02)
                return;
        }
        catch { /* ignore */ }
        lastCastOrderAt = t;
        const p = ensurePlayer();
        const queue = !!opts.queue;
        if (p) {
            p.PrepareUnitOrdersStructed({
                orderType,
                target: opts.target,
                position: opts.position,
                ability,
                entity: h,
                orderIssuer: Enum.PlayerOrderIssuer.DOTA_ORDER_ISSUER_PASSED_UNIT_ONLY,
                queue,
                showEffects: false,
                queuePriority: Enum.QueuePriority.High,
            });
            return;
        }
        try {
            if (opts.target)
                ability.CastTarget(opts.target, queue);
            else if (opts.position)
                ability.CastPosition(opts.position, queue);
            else
                ability.CastNoTarget(queue);
        }
        catch { /* ignore */ }
    }
    function castTarget(h, ab, target, queue = false) {
        order(h, Enum.UnitOrder.DOTA_UNIT_ORDER_CAST_TARGET, ab, { target, queue });
    }
    function castPos(h, ab, pos, queue = false) {
        order(h, Enum.UnitOrder.DOTA_UNIT_ORDER_CAST_POSITION, ab, { position: pos, queue });
    }
    function castNoTarget(h, ab, queue = false) {
        order(h, Enum.UnitOrder.DOTA_UNIT_ORDER_CAST_NO_TARGET, ab, { queue });
    }
    function special(ab, key, fb) {
        if (!ab)
            return fb;
        const v = ab.GetLevelSpecialValueFor(key);
        return v > 0 ? v : fb;
    }
    function castRange(me, ab, fb) {
        const raw = ab ? ab.GetCastRange() : 0;
        return (raw > 50 ? raw : fb) + (me.GetCastRangeBonus() || 0);
    }
    /** Skewer travel: GetCastRange (level/talents) or specials + cast-range items. */
    function skewerTravelRange(me, skewer) {
        const bonus = me.GetCastRangeBonus() || 0;
        const cast = skewer ? skewer.GetCastRange() : 0;
        const fromSpecial = Math.max(special(skewer, 'range', 0), special(skewer, 'skewer_range', 0));
        const a = cast > 50 ? cast : 0;
        const b = fromSpecial > 0 ? fromSpecial + bonus : 0;
        const c = SKEWER_RANGE_FB + bonus;
        return Math.max(a, b, c);
    }
    function cloneVec(v) {
        return new Vector(v.x, v.y, v.z);
    }
    function extend2D(from, to, dist) {
        const d = to.sub(from);
        const len = d.Length2D();
        if (len < 1)
            return cloneVec(from);
        const n = d.Normalized2D();
        return new Vector(from.x + n.x * dist, from.y + n.y * dist, from.z);
    }
    function clearSkewerPoint() {
        skewerPoint = null;
    }
    function placeSkewerPoint(pos) {
        skewerPoint = cloneVec(pos);
        dbg(`setpos @ ${pos.x.toFixed(0)}, ${pos.y.toFixed(0)}`);
    }
    function markerRadius() {
        const me = myHero;
        if (me && me.IsExist()) {
            const sk = me.GetAbility(AB_SKEWER);
            const r = special(sk, 'skewer_radius', SKEWER_RADIUS_FB);
            if (r > 40)
                return r * 1.15;
        }
        return MARKER_RADIUS_FB;
    }
    function lerpByte(a, b, t) {
        return Math.floor(a + (b - a) * t);
    }
    function shimmerColor(base, t) {
        const wave = 0.5 + 0.5 * Math.sin(t * 2.6);
        const hi = 0.5 + 0.5 * Math.sin(t * 2.6 + 2.1);
        return new Color(lerpByte(base.r, 255, wave * 0.45), lerpByte(base.g, 255, hi * 0.35), lerpByte(base.b, 255, (1 - wave) * 0.25 + 0.15), 255);
    }
    function drawWorldRing(center, radius, segs, thickness, alpha, c) {
        let pvx = 0;
        let pvy = 0;
        let pok = false;
        Renderer.SetDrawColor(c.r, c.g, c.b, alpha);
        for (let i = 0; i <= segs; i++) {
            const a = (i / segs) * Math.PI * 2;
            ringTmp.x = center.x + Math.cos(a) * radius;
            ringTmp.y = center.y + Math.sin(a) * radius;
            ringTmp.z = center.z;
            const [sx, sy, on] = Renderer.WorldToScreen(ringTmp, true);
            if (on && pok)
                Renderer.DrawLine(pvx, pvy, sx, sy, thickness);
            pvx = sx;
            pvy = sy;
            pok = on;
        }
    }
    function DrawMarkerRing() {
        if (!skewerPoint)
            return;
        const base = markerColor || new Color(80, 220, 255, 255);
        const t = now();
        const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
        const c = shimmerColor(base, t);
        const r = markerRadius() * (0.985 + 0.02 * pulse);
        const segs = 72;
        // Soft glow halo
        drawWorldRing(skewerPoint, r + 8, segs, 3.4, Math.floor(32 + pulse * 20), c);
        // Bright iridescent rim (color shifts along the circle)
        let pvx = 0;
        let pvy = 0;
        let pok = false;
        for (let i = 0; i <= segs; i++) {
            const a = (i / segs) * Math.PI * 2;
            const shine = 0.5 + 0.5 * Math.sin(a * 2 + t * 3.1);
            Renderer.SetDrawColor(lerpByte(c.r, 255, shine * 0.55), lerpByte(c.g, 255, shine * 0.4), lerpByte(c.b, 255, (1 - shine) * 0.25), Math.floor(200 + pulse * 55));
            ringTmp.x = skewerPoint.x + Math.cos(a) * r;
            ringTmp.y = skewerPoint.y + Math.sin(a) * r;
            ringTmp.z = skewerPoint.z;
            const [sx, sy, on] = Renderer.WorldToScreen(ringTmp, true);
            if (on && pok)
                Renderer.DrawLine(pvx, pvy, sx, sy, 2.4);
            pvx = sx;
            pvy = sy;
            pok = on;
        }
        // Thin crisp inner edge
        drawWorldRing(skewerPoint, r - 2.5, segs, 1.15, Math.floor(140 + pulse * 40), c);
        const [cx, cy, ok] = Renderer.WorldToScreen(skewerPoint, true);
        if (!ok)
            return;
        Renderer.SetDrawColor(c.r, c.g, c.b, Math.floor(26 + pulse * 14));
        Renderer.DrawFilledCircle(cx, cy, 8 + pulse * 2, 18);
        Renderer.SetDrawColor(255, 255, 255, Math.floor(190 + pulse * 50));
        Renderer.DrawFilledCircle(cx, cy, 2.0, 10);
    }
    function bindDown(opt) {
        if (opt.IsKeyDown(false))
            return true;
        const code = opt.GetValue();
        if (!code || code === Enum.ButtonCode.KEY_NONE)
            return false;
        return Input.IsKeyDown(code, false);
    }
    function syncEnabled() {
        const v = enableOpt.GetValue();
        if (v !== enabled) {
            enabled = v;
            setOptsDisabled(!enabled);
            if (!enabled)
                resetAll();
        }
        return enabled;
    }
    function abortCombo() {
        stage = Stage.Idle;
        stageAt = -1e9;
        mode = Mode.None;
        blinkStandDist = 0;
        lastMoveAt = -1e9;
        shockWait = 0;
        catchIssued = false;
        skewerIssued = false;
        blinkIssued = false;
        enemy = null;
        ally = null;
        comboDest = null;
    }
    function clearHold() {
        holdCatch = null;
    }
    function finishCombo(t, reason) {
        dbg(`finish: ${reason}`);
        stage = Stage.Done;
        stageAt = t;
        finishAt = t;
        catchIssued = false;
        skewerIssued = false;
    }
    function castAccepted(ab, window = CAST_CONFIRM) {
        if (!ab)
            return false;
        if (ab.GetCooldown() > 0.05)
            return true;
        const since = ab.SecondsSinceLastUse();
        return since >= 0 && since < window;
    }
    function resetAll() {
        abortCombo();
        clearHold();
        clearSkewerPoint();
        allyNames.length = 0;
        allyUnitNames = {};
        drag.on = false;
        overHud = false;
        mouseWasDown = false;
        mouseWasRight = false;
        setPosWasDown = false;
        comboWasDown = false;
    }
    function isValidHero(u) {
        return !!u && u.IsAlive() && !u.IsDormant() && !u.IsIllusion();
    }
    function isEnemyTarget(u, me) {
        return isValidHero(u) && u !== me && !u.IsSameTeam(me);
    }
    function isBusy(me) {
        return me.IsSilenced() || me.IsStunned() || me.IsChannellingAbility() || me.HasModifier(MOD_SKEWER);
    }
    function findBlink(me) {
        for (let i = 0; i < BLINK_ITEMS.length; i++) {
            const item = me.GetItem(BLINK_ITEMS[i], true);
            if (item)
                return item;
        }
        return null;
    }
    function cleanName(unit) {
        return unit.replace(/^npc_dota_hero_/, '');
    }
    function resolveCatchId(key) {
        if (!key)
            return null;
        for (let i = 0; i < CATCHES.length; i++) {
            const c = CATCHES[i];
            if (c.id === key || c.icon === key)
                return c.id;
            if (key.indexOf(c.id) >= 0)
                return c.id;
        }
        const idx = Number(key);
        if (Number.isInteger(idx) && idx >= 0 && idx < CATCHES.length)
            return CATCHES[idx].id;
        return null;
    }
    function catchOrder() {
        try {
            const ordered = catchesOpt.GetPrioritySelectValue();
            if (ordered && ordered.length > 0) {
                const out = [];
                const seen = {};
                for (let i = 0; i < ordered.length; i++) {
                    const id = resolveCatchId(ordered[i]);
                    if (id && !seen[id]) {
                        seen[id] = true;
                        out.push(id);
                    }
                }
                if (out.length)
                    return out;
            }
        }
        catch { /* ignore */ }
        const ranks = catchesRanks && catchesRanks.length ? catchesRanks : catchesOpt.GetValue();
        if (!ranks || !ranks.length)
            return CATCHES.map(c => c.id);
        // Permutation of indices
        let perm = ranks.length >= CATCHES.length;
        const used = {};
        if (perm) {
            for (let i = 0; i < CATCHES.length; i++) {
                const v = ranks[i];
                if (v < 0 || v >= CATCHES.length || used[v]) {
                    perm = false;
                    break;
                }
                used[v] = true;
            }
        }
        if (perm) {
            const out = [];
            for (let i = 0; i < CATCHES.length; i++)
                out.push(CATCHES[ranks[i]].id);
            return out;
        }
        // Per-slot priority rank (0 / -1 = off)
        const items = [];
        for (let i = 0; i < CATCHES.length; i++) {
            const r = ranks[i] ?? 0;
            if (r === 0 || r === -1)
                continue;
            items.push({ id: CATCHES[i].id, rank: r });
        }
        items.sort((a, b) => a.rank - b.rank);
        return items.length ? items.map(x => x.id) : CATCHES.map(c => c.id);
    }
    function catchEnabled(id) {
        const order = catchOrder();
        for (let i = 0; i < order.length; i++)
            if (order[i] === id)
                return true;
        return false;
    }
    function hasHorn(horn) {
        return !!horn && !horn.IsHidden() && horn.GetLevel() > 0;
    }
    function meleeMode(m) {
        return m === Mode.Flank || m === Mode.Shock;
    }
    function standDistFor(m, harpoon, horn, skewer, me) {
        if (meleeMode(m)) {
            const r = special(skewer, 'skewer_radius', SKEWER_RADIUS_FB);
            return Math.max(85, r - 40);
        }
        if (m === Mode.Harpoon) {
            const range = castRange(me, harpoon, HARPOON_FB);
            return Math.max(300, Math.min(range - 220, range * 0.48));
        }
        const radius = special(horn, 'radius', HORN_FB);
        return Math.max(200, Math.min(radius - 40, radius * 0.72));
    }
    function pickMode(harpoon, horn, shock, mana, hasHarp, hasHornAb) {
        const orderIds = catchOrder();
        if (!orderIds.length)
            return null;
        const harpOk = hasHarp && catchEnabled(ITEM_HARPOON) && isReady(harpoon, mana);
        const hornOk = hasHornAb && catchEnabled(AB_HORN) && isReady(horn, mana);
        const shockOk = catchEnabled(AB_SHOCK) && isReady(shock, mana);
        // Locked catch for this hold: only that one until key up / CD.
        if (holdCatch != null) {
            if (holdCatch === Mode.Harpoon)
                return harpOk ? Mode.Harpoon : null;
            if (holdCatch === Mode.Horn)
                return hornOk ? Mode.Horn : null;
            if (holdCatch === Mode.Shock)
                return shockOk ? Mode.Shock : null;
            if (holdCatch === Mode.Flank)
                return Mode.Flank;
            return null;
        }
        for (let i = 0; i < orderIds.length; i++) {
            const id = orderIds[i];
            if (id === ITEM_HARPOON && harpOk)
                return Mode.Harpoon;
            if (id === AB_HORN && hornOk)
                return Mode.Horn;
            if (id === AB_SHOCK && shockOk)
                return Mode.Shock;
        }
        return null;
    }
    function modeName(m) {
        if (m === Mode.Harpoon)
            return 'harpoon';
        if (m === Mode.Horn)
            return 'horn';
        if (m === Mode.Shock)
            return 'shock';
        if (m === Mode.Flank)
            return 'flank';
        return 'none';
    }
    function resolveFountain(me) {
        try {
            const fromApi = me.GetFountainPosition();
            if (fromApi && (Math.abs(fromApi.x) > 1 || Math.abs(fromApi.y) > 1))
                return fromApi;
        }
        catch { /* ignore */ }
        return me.GetTeamNum() === 2 ? FOUNTAIN_FALLBACK.radiant : FOUNTAIN_FALLBACK.dire;
    }
    /** Aim at fountain center, or the near edge of the fountain pad if center is farther. */
    function fountainAimFrom(near, fountain) {
        const dist = near.Distance2D(fountain);
        if (dist <= FOUNTAIN_PAD + 1)
            return cloneVec(fountain);
        // Point FOUNTAIN_PAD from center toward the enemy (edge of fountain area).
        return extend2D(fountain, near, FOUNTAIN_PAD);
    }
    function canSkewerToFountain(near, fountain, range) {
        const aim = fountainAimFrom(near, fountain);
        return near.Distance2D(aim) <= range + 80;
    }
    function findAllyHeroPackPos(me, near) {
        const heroes = EntitySystem.GetHeroesList();
        let nearest = null;
        let nearestD = Infinity;
        for (let i = 0; i < heroes.length; i++) {
            const h = heroes[i];
            if (!isValidHero(h) || h === me || !h.IsSameTeam(me) || h.IsIllusion())
                continue;
            const pos = h.GetAbsOrigin();
            const d = near.Distance2D(pos);
            if (d > ALLY_PACK_SEARCH || d >= nearestD)
                continue;
            nearestD = d;
            nearest = h;
        }
        if (!nearest)
            return null;
        const anchor = nearest.GetAbsOrigin();
        let sx = 0;
        let sy = 0;
        let sz = 0;
        let count = 0;
        for (let i = 0; i < heroes.length; i++) {
            const h = heroes[i];
            if (!isValidHero(h) || h === me || !h.IsSameTeam(me) || h.IsIllusion())
                continue;
            const pos = h.GetAbsOrigin();
            if (anchor.Distance2D(pos) > ALLY_PACK_RADIUS)
                continue;
            sx += pos.x;
            sy += pos.y;
            sz += pos.z;
            count++;
        }
        if (count <= 0)
            return cloneVec(anchor);
        return new Vector(sx / count, sy / count, sz / count);
    }
    /** set point → panel ally → fountain (one Skewer to pad) → nearby ally heroes pack → fountain. */
    function resolveComboDest(me, enemyHero, allyHero, skewer) {
        if (skewerPoint)
            return { pos: cloneVec(skewerPoint), kind: 'point' };
        if (allyHero && allyHero.IsAlive())
            return { pos: allyHero.GetAbsOrigin(), kind: 'ally' };
        const near = enemyHero.GetAbsOrigin();
        const fountain = resolveFountain(me);
        const range = skewerTravelRange(me, skewer);
        const aim = fountainAimFrom(near, fountain);
        if (canSkewerToFountain(near, fountain, range)) {
            return { pos: aim, kind: 'fountain' };
        }
        const pack = findAllyHeroPackPos(me, near);
        if (pack)
            return { pos: pack, kind: 'allies' };
        return { pos: aim, kind: 'fountain' };
    }
    function enterStage(s, t) {
        stage = s;
        stageAt = t;
        if (s === Stage.Harpoon || s === Stage.Horn)
            catchIssued = false;
        if (s === Stage.Skewer || s === Stage.Flank)
            skewerIssued = false;
        if (s === Stage.Blink)
            blinkIssued = false;
        dbg(`stage -> ${s}`);
    }
    function enterCatch(m, t) {
        if (m === Mode.Harpoon)
            enterStage(Stage.Harpoon, t);
        else if (m === Mode.Horn)
            enterStage(Stage.Horn, t);
        else
            enterStage(Stage.Flank, t);
    }
    function blinkTravel(blink) {
        if (!blink)
            return 0;
        let range = special(blink, 'blink_range', BLINK_FB);
        const clamp = special(blink, 'blink_range_clamp', range);
        if (clamp > 0)
            range = Math.min(range, clamp);
        return range;
    }
    function catchReach(m, harpoon, horn, skewer, me) {
        if (m === Mode.Harpoon)
            return castRange(me, harpoon, HARPOON_FB);
        if (m === Mode.Horn)
            return special(horn, 'radius', HORN_FB);
        return special(skewer, 'skewer_radius', SKEWER_RADIUS_FB) + 30;
    }
    function distTo(me, target) {
        if (!me.IsAlive() || !target.IsAlive())
            return null;
        return me.GetDistance2DToEntity(target);
    }
    function skewerDest(me, enemyHero, allyHero, skewer) {
        if (skewerPoint)
            return skewerPoint;
        if (allyHero && allyHero.IsAlive())
            return allyHero.GetAbsOrigin();
        if (enemyHero && enemyHero.IsAlive()) {
            const info = resolveComboDest(me, enemyHero, null, skewer);
            comboDest = cloneVec(info.pos);
            return comboDest;
        }
        return comboDest;
    }
    function flankStand(enemyPos, destPos, offset) {
        const delta = enemyPos.sub(destPos);
        if (delta.Length2D() < 1)
            return cloneVec(enemyPos);
        const n = delta.Normalized2D();
        return new Vector(enemyPos.x + n.x * offset, enemyPos.y + n.y * offset, enemyPos.z);
    }
    function blinkLand(mePos, enemyPos, blinkRange, stand) {
        const dist = mePos.Distance2D(enemyPos);
        if (dist < 1)
            return cloneVec(mePos);
        const desired = dist - stand;
        if (desired >= 80) {
            const travel = Math.min(desired, Math.max(0, blinkRange - 8));
            return extend2D(mePos, enemyPos, travel);
        }
        let land = extend2D(enemyPos, mePos, stand);
        if (mePos.Distance2D(land) > blinkRange) {
            land = extend2D(mePos, land, Math.max(0, blinkRange - 8));
        }
        return land;
    }
    function skewerEnd(mePos, dest, range) {
        if (mePos.Distance2D(dest) <= range)
            return cloneVec(dest);
        return extend2D(mePos, dest, range);
    }
    function approachDest(mePos, enemyPos, stand) {
        const dist = mePos.Distance2D(enemyPos);
        if (dist <= stand + 10)
            return extend2D(enemyPos, mePos, stand);
        return extend2D(mePos, enemyPos, dist - stand);
    }
    function needsBlink(me, target, stand) {
        const d = distTo(me, target);
        if (d == null)
            return false;
        return d > stand + 60 || d < stand * 0.70;
    }
    function canBlinkInto(me, target, blink, stand) {
        const d = distTo(me, target);
        if (d == null)
            return false;
        const br = blinkTravel(blink);
        if (br <= 0)
            return false;
        if (meleeMode(mode))
            return d <= br + stand + 40;
        return d <= br + stand - 25;
    }
    function inCatchRange(me, target, m, harpoon, horn, skewer) {
        const d = distTo(me, target);
        if (d == null)
            return false;
        return d <= catchReach(m, harpoon, horn, skewer, me) + 20;
    }
    function canSkewerGrab(me, target, skewer) {
        const d = distTo(me, target);
        if (d == null)
            return false;
        return d <= special(skewer, 'skewer_radius', SKEWER_RADIUS_FB) + 30;
    }
    function shockPullWait(me, target, shock) {
        const d = distTo(me, target) ?? 150;
        const speed = special(shock, 'shock_speed', SHOCK_SPEED_FB);
        const pull = special(shock, 'pull_duration', SHOCK_PULL_FB);
        const travel = speed > 1 ? d / speed : 0.12;
        return travel + pull + 0.05;
    }
    function findEnemy(me) {
        const cursor = Input.GetNearestHeroToCursor(Enum.TeamType.TEAM_ENEMY);
        if (isEnemyTarget(cursor, me)) {
            const d = me.GetDistance2DToEntity(cursor);
            if (d <= ENEMY_SEARCH)
                return cursor;
        }
        const cursorPos = Input.GetWorldCursorPos();
        const mePos = me.GetAbsOrigin();
        let best = null;
        let bestDist = Infinity;
        const heroes = EntitySystem.GetHeroesList();
        for (let i = 0; i < heroes.length; i++) {
            const h = heroes[i];
            if (!isEnemyTarget(h, me))
                continue;
            const toMe = me.GetDistance2DToEntity(h);
            if (toMe > ENEMY_SEARCH)
                continue;
            const pos = h.GetAbsOrigin();
            const d = cursorPos ? cursorPos.Distance2D(pos) : toMe;
            if (d < bestDist) {
                bestDist = d;
                best = h;
            }
        }
        return best;
    }
    function findAllyByClean(me, clean) {
        if (!clean)
            return null;
        const heroes = EntitySystem.GetHeroesList();
        for (let i = 0; i < heroes.length; i++) {
            const h = heroes[i];
            if (!isValidHero(h) || h === me || !h.IsSameTeam(me))
                continue;
            if (cleanName(h.GetUnitName()) === clean)
                return h;
        }
        return null;
    }
    function findSelectedAlly(me) {
        for (let i = 0; i < allyPriority.length; i++) {
            const h = findAllyByClean(me, allyPriority[i]);
            if (h)
                return h;
        }
        return null;
    }
    function issueApproach(me, target, allyHero, stand, t) {
        if (t - lastMoveAt < MOVE_INTERVAL)
            return;
        lastMoveAt = t;
        const mePos = me.GetAbsOrigin();
        const enemyPos = target.GetAbsOrigin();
        let dest;
        if (meleeMode(mode)) {
            const skDest = skewerDest(me, target, allyHero, me.GetAbility(AB_SKEWER));
            dest = skDest
                ? flankStand(enemyPos, skDest, Math.max(stand, FLANK_OFFSET))
                : approachDest(mePos, enemyPos, Math.max(stand, 90));
        }
        else {
            dest = approachDest(mePos, enemyPos, Math.max(stand, 200));
        }
        me.MoveTo(dest, false, true);
    }
    function issueBlink(me, blink, target, allyHero, mana, stand) {
        if (blinkIssued)
            return false;
        if (!isReady(blink, mana) || me.HasState(ModState.MODIFIER_STATE_ROOTED))
            return false;
        const mePos = me.GetAbsOrigin();
        const enemyPos = target.GetAbsOrigin();
        const br = blinkTravel(blink);
        let land;
        if (meleeMode(mode)) {
            const skDest = skewerDest(me, target, allyHero, me.GetAbility(AB_SKEWER));
            land = skDest
                ? flankStand(enemyPos, skDest, stand)
                : blinkLand(mePos, enemyPos, br, stand);
            if (mePos.Distance2D(land) > br)
                land = extend2D(mePos, land, Math.max(0, br - 8));
        }
        else {
            land = blinkLand(mePos, enemyPos, br, stand);
        }
        const before = lastCastOrderAt;
        castPos(me, blink, land);
        if (lastCastOrderAt !== before) {
            blinkIssued = true;
            dbg('blink issued');
            return true;
        }
        return false;
    }
    function issueHarpoon(me, harpoon, target, mana) {
        if (!isReady(harpoon, mana))
            return false;
        const before = lastCastOrderAt;
        castTarget(me, harpoon, target);
        return lastCastOrderAt !== before;
    }
    function issueHorn(me, horn, mana) {
        if (!isReady(horn, mana))
            return false;
        const before = lastCastOrderAt;
        castNoTarget(me, horn);
        return lastCastOrderAt !== before;
    }
    function issueShock(me, shock, target, mana) {
        if (!isReady(shock, mana))
            return false;
        const range = castRange(me, shock, 1200);
        if (me.GetDistance2DToEntity(target) > range)
            return false;
        const before = lastCastOrderAt;
        castTarget(me, shock, target);
        return lastCastOrderAt !== before;
    }
    function issueSkewer(me, skewer, target, allyHero, mana) {
        if (!isReady(skewer, mana))
            return false;
        const mePos = me.GetAbsOrigin();
        const dest = skewerDest(me, target, allyHero, skewer);
        if (!dest)
            return false;
        const range = skewerTravelRange(me, skewer);
        const before = lastCastOrderAt;
        castPos(me, skewer, skewerEnd(mePos, dest, range));
        return lastCastOrderAt !== before;
    }
    function blinkAccepted(blink, t) {
        if (!blink)
            return true;
        if (blink.GetCooldown() > 0.05)
            return true;
        const since = blink.SecondsSinceLastUse();
        if (since >= 0 && since < 0.45)
            return true;
        return t - stageAt >= 0.55;
    }
    function startCombo(me, t, target, allyHero, blink, harpoon, horn, shock, skewer, mana) {
        if (!isReady(skewer, mana))
            return;
        const hasHarp = !!harpoon;
        const hasHornAb = hasHorn(horn);
        const m = pickMode(harpoon, horn, shock, mana, hasHarp, hasHornAb);
        if (m == null)
            return;
        if (holdCatch == null) {
            holdCatch = m;
            dbg(`catch lock -> ${modeName(m)}`);
        }
        const blinkOk = isReady(blink, mana) && !me.HasState(ModState.MODIFIER_STATE_ROOTED);
        const stand = standDistFor(m, harpoon, horn, skewer, me);
        const destInfo = resolveComboDest(me, target, allyHero, skewer);
        mode = m;
        blinkStandDist = stand;
        enemy = target;
        ally = allyHero;
        comboDest = cloneVec(destInfo.pos);
        dbg(`start mode=${modeName(m)} stand=${stand.toFixed(0)} enemy=${target.GetUnitName()} dest=${destInfo.kind}`);
        // Harpoon: blink to cast range, harpoon, skewer.
        // Horn: blink into radius, horn toss, skewer.
        // Shock/Flank: blink/approach to skewer radius, optional shock pull, skewer.
        if (meleeMode(m)) {
            if (canSkewerGrab(me, target, skewer)) {
                enterCatch(m, t);
                return;
            }
            if (blinkOk && canBlinkInto(me, target, blink, stand)) {
                enterStage(Stage.Blink, t);
                return;
            }
            enterStage(Stage.Approach, t);
            return;
        }
        if (blinkOk) {
            if (!canBlinkInto(me, target, blink, stand)) {
                enterStage(Stage.Approach, t);
                return;
            }
            if (needsBlink(me, target, stand)) {
                enterStage(Stage.Blink, t);
                return;
            }
            enterCatch(m, t);
            return;
        }
        if (inCatchRange(me, target, m, harpoon, horn, skewer))
            enterCatch(m, t);
        else
            enterStage(Stage.Approach, t);
    }
    function beginShockWait(me, target, shock, t) {
        shockWait = shockPullWait(me, target, shock);
        enterStage(Stage.ShockWait, t);
    }
    function updateCombo(me, t) {
        if (me.GetUnitName() !== HERO) {
            abortCombo();
            return;
        }
        if (!bindDown(comboKeyOpt)) {
            abortCombo();
            clearHold();
            return;
        }
        if (stage === Stage.Done) {
            // One combo per catch lock — wait for key release (no chain into next catch).
            return;
        }
        const skewerMoving = me.HasModifier(MOD_SKEWER);
        if (skewerMoving && (skewerIssued || stage === Stage.Skewer || stage === Stage.Flank)) {
            finishCombo(t, 'skewer movement');
            return;
        }
        if (isBusy(me))
            return;
        const mana = me.GetMana();
        const blink = findBlink(me);
        const harpoon = me.GetItem(ITEM_HARPOON, true);
        const horn = me.GetAbility(AB_HORN);
        const shock = me.GetAbility(AB_SHOCK);
        const skewer = me.GetAbility(AB_SKEWER);
        if (stage === Stage.Idle) {
            if (t - finishAt < REPEAT_CD)
                return;
            const e = findEnemy(me);
            const a = findSelectedAlly(me);
            if (!e || !skewer || !isReady(skewer, mana))
                return;
            startCombo(me, t, e, a, blink, harpoon, horn, shock, skewer, mana);
            return;
        }
        if (t - stageAt > STAGE_TIMEOUT
            && stage !== Stage.ShockWait
            && stage !== Stage.Approach
            && stage !== Stage.Flank) {
            finishCombo(t, 'stage timeout');
            return;
        }
        if (!isValidHero(enemy)) {
            finishCombo(t, 'enemy lost');
            return;
        }
        const target = enemy;
        const allyHero = isValidHero(ally) ? ally : null;
        if (!skewerPoint && !allyHero && !comboDest) {
            finishCombo(t, 'dest lost');
            return;
        }
        const blinkOk = isReady(blink, mana) && !me.HasState(ModState.MODIFIER_STATE_ROOTED);
        let stand = blinkStandDist;
        if (stand <= 0) {
            stand = standDistFor(mode, harpoon, horn, skewer, me);
            blinkStandDist = stand;
        }
        if (stage === Stage.Approach) {
            if (meleeMode(mode)) {
                if (canSkewerGrab(me, target, skewer)) {
                    enterCatch(mode, t);
                    return;
                }
                if (blinkOk && canBlinkInto(me, target, blink, stand)) {
                    enterStage(Stage.Blink, t);
                    return;
                }
                issueApproach(me, target, allyHero, stand, t);
                return;
            }
            if (blinkOk && canBlinkInto(me, target, blink, stand)) {
                if (needsBlink(me, target, stand))
                    enterStage(Stage.Blink, t);
                else
                    enterCatch(mode, t);
                return;
            }
            if (!blinkOk && inCatchRange(me, target, mode, harpoon, horn, skewer)) {
                enterCatch(mode, t);
                return;
            }
            issueApproach(me, target, allyHero, stand, t);
            return;
        }
        if (stage === Stage.Blink) {
            if (!canBlinkInto(me, target, blink, stand)) {
                enterStage(Stage.Approach, t);
                return;
            }
            if (!blinkIssued && blink && !me.HasState(ModState.MODIFIER_STATE_ROOTED)) {
                issueBlink(me, blink, target, allyHero, mana, stand);
            }
            if (blinkAccepted(blink, t)) {
                if (meleeMode(mode) && !canSkewerGrab(me, target, skewer))
                    enterStage(Stage.Approach, t);
                else
                    enterCatch(mode, t);
            }
            return;
        }
        if (stage === Stage.Flank) {
            if (!canSkewerGrab(me, target, skewer)) {
                if (blinkOk && canBlinkInto(me, target, blink, stand)) {
                    enterStage(Stage.Blink, t);
                    return;
                }
                issueApproach(me, target, allyHero, stand, t);
                return;
            }
            if (shock && isReady(shock, mana)) {
                if (issueShock(me, shock, target, mana)) {
                    beginShockWait(me, target, shock, t);
                    return;
                }
                if (t - stageAt < 0.55)
                    return;
            }
            if (!skewerIssued) {
                if (skewer && issueSkewer(me, skewer, target, allyHero, mana)) {
                    skewerIssued = true;
                    dbg('skewer issued');
                }
                else if (t - stageAt > 0.90) {
                    finishCombo(t, 'flank skewer timeout');
                }
                return;
            }
            if (castAccepted(skewer) || t - stageAt > 1.10) {
                finishCombo(t, castAccepted(skewer) ? 'flank skewer ok' : 'flank skewer unconfirmed');
            }
            return;
        }
        if (stage === Stage.Harpoon) {
            if (!inCatchRange(me, target, Mode.Harpoon, harpoon, horn, skewer)) {
                if (blinkOk && canBlinkInto(me, target, blink, stand) && needsBlink(me, target, stand)) {
                    enterStage(Stage.Blink, t);
                    return;
                }
                issueApproach(me, target, allyHero, stand, t);
                return;
            }
            if (!catchIssued) {
                if (harpoon && issueHarpoon(me, harpoon, target, mana)) {
                    catchIssued = true;
                    dbg('harpoon issued');
                }
                else if (t - stageAt > 0.55) {
                    catchIssued = true;
                }
                return;
            }
            if (castAccepted(harpoon) || t - stageAt > 0.85) {
                enterStage(Stage.Skewer, t);
            }
            return;
        }
        if (stage === Stage.Horn) {
            if (!inCatchRange(me, target, Mode.Horn, harpoon, horn, skewer)) {
                if (blinkOk && canBlinkInto(me, target, blink, stand)) {
                    enterStage(Stage.Blink, t);
                    return;
                }
                issueApproach(me, target, allyHero, stand, t);
                return;
            }
            if (!catchIssued) {
                if (horn && issueHorn(me, horn, mana)) {
                    catchIssued = true;
                    dbg('horn issued');
                }
                else if (t - stageAt > 0.70) {
                    catchIssued = true;
                }
                return;
            }
            if (castAccepted(horn) || t - stageAt > 1.00) {
                enterStage(Stage.Skewer, t);
            }
            return;
        }
        if (stage === Stage.ShockWait) {
            if (shock && shock.IsInAbilityPhase())
                return;
            const wait = shockWait > 0 ? shockWait : SHOCK_PULL_WAIT_FB;
            if (t - stageAt < wait)
                return;
            if (canSkewerGrab(me, target, skewer))
                enterStage(Stage.Skewer, t);
            else
                enterStage(Stage.Approach, t);
            return;
        }
        if (stage === Stage.Skewer) {
            if (!canSkewerGrab(me, target, skewer)) {
                issueApproach(me, target, allyHero, stand, t);
                if (t - stageAt > 1.10)
                    finishCombo(t, 'skewer out of range');
                return;
            }
            if (meleeMode(mode) && shock && isReady(shock, mana) && !skewerIssued) {
                if (issueShock(me, shock, target, mana)) {
                    beginShockWait(me, target, shock, t);
                    return;
                }
                if (t - stageAt < 0.40)
                    return;
            }
            if (!skewerIssued) {
                if (skewer && issueSkewer(me, skewer, target, allyHero, mana)) {
                    skewerIssued = true;
                    dbg('skewer issued');
                }
                else if (t - stageAt > 0.80) {
                    finishCombo(t, 'skewer issue timeout');
                }
                return;
            }
            if (castAccepted(skewer) || t - stageAt > 1.00) {
                finishCombo(t, castAccepted(skewer) ? 'skewer ok' : 'skewer unconfirmed');
            }
        }
    }
    function loadAllyPriority() {
        const raw = Config.ReadString(CFG, 'ally_priority', '');
        allyPriority = [];
        if (!raw)
            return;
        const parts = raw.split(',');
        for (let i = 0; i < parts.length && allyPriority.length < ALLY_PRIORITY_MAX; i++) {
            const n = parts[i].trim();
            if (n)
                allyPriority.push(n);
        }
    }
    function saveAllyPriority() {
        Config.WriteString(CFG, 'ally_priority', allyPriority.join(','));
        Config.WriteInt(CFG, 'panel_x', Math.floor(panelX));
        Config.WriteInt(CFG, 'panel_y', Math.floor(panelY));
        Config.SaveConfig(CFG);
    }
    function allyPrioIndex(clean) {
        for (let i = 0; i < allyPriority.length; i++) {
            if (allyPriority[i] === clean)
                return i + 1;
        }
        return 0;
    }
    function removeAllyPrio(clean) {
        for (let i = allyPriority.length - 1; i >= 0; i--) {
            if (allyPriority[i] === clean)
                allyPriority.splice(i, 1);
        }
    }
    function toggleAllyPrio(clean) {
        if (allyPrioIndex(clean))
            removeAllyPrio(clean);
        else if (allyPriority.length < ALLY_PRIORITY_MAX)
            allyPriority.push(clean);
        saveAllyPriority();
    }
    function promoteAllyPrio(clean) {
        removeAllyPrio(clean);
        allyPriority.unshift(clean);
        if (allyPriority.length > ALLY_PRIORITY_MAX)
            allyPriority.length = ALLY_PRIORITY_MAX;
        saveAllyPriority();
    }
    function syncAllyRoster(me) {
        if (!Engine.OnceAtByKey(ALLY_SYNC_INTERVAL, ALLY_SYNC_KEY))
            return;
        const names = [];
        const units = {};
        const heroes = EntitySystem.GetHeroesList();
        for (let i = 0; i < heroes.length; i++) {
            const h = heroes[i];
            if (!h || h === me || !h.IsSameTeam(me) || h.IsIllusion())
                continue;
            const unit = h.GetUnitName();
            const clean = cleanName(unit);
            if (!clean)
                continue;
            names.push(clean);
            units[clean] = unit;
        }
        names.sort();
        allyNames = names;
        allyUnitNames = units;
        const present = {};
        for (let i = 0; i < names.length; i++)
            present[names[i]] = true;
        const pruned = [];
        for (let i = 0; i < allyPriority.length; i++) {
            if (present[allyPriority[i]])
                pruned.push(allyPriority[i]);
        }
        if (pruned.length !== allyPriority.length) {
            allyPriority = pruned;
            saveAllyPriority();
        }
    }
    function SetColor(c, a = 1) {
        Renderer.SetDrawColor(c[0], c[1], c[2], Math.floor(c[3] * a));
    }
    function MakeFont(size, weight, spacing = 0) {
        return new Font('SF Pro Display', {
            Size: size,
            Weight: weight,
            OpticalSize: Math.min(144, Math.max(14, size)),
            Width: 100,
            spacingEM: spacing,
        });
    }
    function GetImagesPath(name) {
        if (name.startsWith('item_'))
            return `panorama/images/items/${name.slice(5)}_png.vtex_c`;
        if (name.startsWith('npc_dota_hero'))
            return `panorama/images/heroes/icons/${name}_png.vtex_c`;
        if (name.startsWith('panorama/') || name.startsWith('~/'))
            return name;
        return `panorama/images/spellicons/${name}_png.vtex_c`;
    }
    function GetImg(name) {
        if (!name)
            return null;
        if (imgCache[name])
            return imgCache[name];
        const img = Renderer.LoadImage(GetImagesPath(name));
        imgCache[name] = img;
        return img;
    }
    function Remeasure() {
        const s = ratio;
        M.padX = Math.floor(16 * s);
        M.padTop = Math.floor(10 * s);
        M.padBot = Math.floor(14 * s);
        M.headerH = Math.floor(36 * s);
        M.cell = Math.floor(36 * s);
        M.gap = Math.floor(7 * s);
        M.closeR = Math.max(8, Math.floor(9 * s));
        M.round = Math.floor(11 * s);
        M.accentH = Math.max(2, Math.floor(2.5 * s));
        M.iconR = Math.max(3, Math.floor(4.5 * s));
        M.border = Math.max(1, Math.floor(1.6 * s));
        if (fontTitle) {
            const t = fontTitle.GetTextSize(PANEL_TITLE);
            panelTitleW = t[0];
            panelTitleH = t[1];
        }
        const n = Math.max(1, allyNames.length);
        const row = n * M.cell + (n - 1) * M.gap;
        const closeSpace = M.closeR * 2 + Math.floor(18 * s);
        panelW = Math.floor(Math.max(M.padX * 2 + panelTitleW + closeSpace, M.padX * 2 + row, 170 * s));
        panelH = Math.floor(M.headerH + M.padTop + M.cell + M.padBot);
    }
    function RefreshFonts(h) {
        ratio = h / 1080;
        fontTitle = MakeFont(Math.max(17, Math.floor(19 * ratio)), 650, 0.01);
        fontPrio = MakeFont(Math.max(11, Math.floor(12 * ratio)), 700, 0);
        Remeasure();
    }
    function ClampXY() {
        const x = Math.floor(Math.max(MARGIN, Math.min(screenW - panelW - MARGIN, panelX)));
        const y = Math.floor(Math.max(MARGIN, Math.min(screenH - panelH - MARGIN, panelY)));
        return [x, y];
    }
    function LoadPanelPos() {
        const x = Config.ReadInt(CFG, 'panel_x', -1);
        const y = Config.ReadInt(CFG, 'panel_y', -1);
        if (x >= 0)
            panelX = x;
        if (y >= 0)
            panelY = y;
        panelVisible = Config.ReadInt(CFG, 'panel_vis', 1) !== 0;
    }
    function SavePanelPos() {
        Config.WriteInt(CFG, 'panel_x', Math.floor(panelX));
        Config.WriteInt(CFG, 'panel_y', Math.floor(panelY));
        Config.WriteInt(CFG, 'panel_vis', panelVisible ? 1 : 0);
        Config.SaveConfig(CFG);
    }
    function EndDrag() {
        if (!drag.on)
            return;
        const [x, y] = ClampXY();
        panelX = x;
        panelY = y;
        SavePanelPos();
        drag.on = false;
    }
    function TriggerSelect(key) {
        selectAnim[key] = now();
    }
    function SelectPulse(key) {
        const t0 = selectAnim[key];
        if (t0 === undefined)
            return 0;
        const u = (now() - t0) / SELECT_ANIM;
        if (u >= 1) {
            delete selectAnim[key];
            return 0;
        }
        return u < 0.4 ? u / 0.4 : 1 - (u - 0.4) / 0.6;
    }
    function DrawTextShadowed(font, x, y, text, fg, sh, a = 1) {
        SetColor(sh, a);
        font.DrawText(x + 1, y + 1, text);
        font.DrawText(x, y + 1, text);
        SetColor(fg, a);
        font.DrawText(x, y, text);
    }
    function DrawChrome(x, y, w, h, a = 1) {
        const ix = Math.floor(x);
        const iy = Math.floor(y);
        const iw = Math.floor(w);
        const ih = Math.floor(h);
        const r = M.round;
        SetColor(COL.bg, a);
        Renderer.DrawFilledRect(ix, iy, iw, ih, r, Enum.RoundCorners.All);
        clipMin.x = ix;
        clipMin.y = iy;
        clipMin.z = 0;
        clipMax.x = ix + iw;
        clipMax.y = iy + M.accentH;
        clipMax.z = 0;
        Renderer.PushDrawOptions(clipOpt);
        SetColor(COL.accent, a);
        Renderer.DrawFilledRect(ix, iy, iw, ih, r, Enum.RoundCorners.All);
        Renderer.PopDrawOptions();
    }
    function DrawCloseButton(cx, cy, hover, a = 1) {
        const r = M.closeR;
        SetColor(COL.closeBg, a);
        Renderer.DrawFilledCircle(cx, cy, r, 28);
        if (hover) {
            Renderer.SetDrawColor(255, 255, 255, Math.floor(40 * a));
            Renderer.DrawFilledCircle(cx, cy, r, 28);
        }
        const arm = r * 0.38;
        const thick = Math.max(2, r * 0.26);
        SetColor(COL.closeX, a);
        Renderer.DrawLine(cx - arm, cy - arm, cx + arm, cy + arm, thick);
        Renderer.DrawLine(cx + arm, cy - arm, cx - arm, cy + arm, thick);
    }
    function DrawIconCell(x, y, name, key, on, hover, prio) {
        const pulse = SelectPulse(key);
        const scale = 1 + pulse * 0.16;
        const cell = M.cell * scale;
        const dx = Math.floor(x + (M.cell - cell) * 0.5);
        const dy = Math.floor(y + (M.cell - cell) * 0.5);
        const iconR = Math.max(2, M.iconR * scale);
        const border = M.border + (pulse > 0 ? Math.floor(pulse * 2) : 0);
        const img = GetImg(name);
        if (img) {
            Renderer.SetDrawColor(255, 255, 255, on ? 255 : 95);
            Renderer.DrawImage(img, dx, dy, cell, cell, iconR, Enum.RoundCorners.All);
        }
        else {
            Renderer.SetDrawColor(20, 22, 28, on ? 230 : 120);
            Renderer.DrawFilledRect(dx, dy, cell, cell, iconR, Enum.RoundCorners.All);
        }
        if (on) {
            SetColor(COL.iconOn);
            Renderer.DrawOutlineRect(dx, dy, cell, cell, iconR, Enum.RoundCorners.All, border, Enum.OutlineType.Outside);
        }
        else if (hover) {
            SetColor(COL.iconOff);
            Renderer.DrawOutlineRect(dx, dy, cell, cell, iconR, Enum.RoundCorners.All, 1, Enum.OutlineType.Outside);
        }
        if (pulse > 0) {
            Renderer.SetDrawColor(255, 255, 255, Math.floor(70 * pulse));
            Renderer.DrawFilledRect(dx, dy, cell, cell, iconR, Enum.RoundCorners.All);
            SetColor(COL.iconOn, 0.5 + pulse * 0.5);
            Renderer.DrawOutlineRect(dx, dy, cell, cell, iconR, Enum.RoundCorners.All, border + 1, Enum.OutlineType.Outside);
        }
        else if (hover) {
            SetColor(COL.iconHover);
            Renderer.DrawFilledRect(dx, dy, cell, cell, iconR, Enum.RoundCorners.All);
        }
        if (prio > 0 && fontPrio) {
            const label = String(prio);
            const [tw] = fontPrio.GetTextSize(label);
            DrawTextShadowed(fontPrio, Math.floor(dx + cell - tw - 3 * ratio), Math.floor(dy + 1 * ratio), label, COL.prio, COL.prioShadow);
        }
    }
    function ShouldBlockHudOrders(order) {
        return order === Enum.UnitOrder.DOTA_UNIT_ORDER_MOVE_TO_POSITION
            || order === Enum.UnitOrder.DOTA_UNIT_ORDER_MOVE_TO_TARGET
            || order === Enum.UnitOrder.DOTA_UNIT_ORDER_ATTACK_MOVE
            || order === Enum.UnitOrder.DOTA_UNIT_ORDER_ATTACK_TARGET
            || order === Enum.UnitOrder.DOTA_UNIT_ORDER_MOVE_TO_DIRECTION
            || order === Enum.UnitOrder.DOTA_UNIT_ORDER_PATROL
            || order === Enum.UnitOrder.DOTA_UNIT_ORDER_RADAR
            || order === Enum.UnitOrder.DOTA_UNIT_ORDER_VECTOR_TARGET_POSITION;
    }
    function RefreshOverHud() {
        overHud = false;
        if (!enabled || !showPanel || !panelVisible || panelW <= 0)
            return;
        const [x, y] = ClampXY();
        if (Input.IsCursorInRect(x, y, panelW, panelH))
            overHud = true;
    }
    function DrawAllyPanel(lClick, rClick, mx, my, lDown) {
        if (!showPanel || !panelVisible || !fontTitle || allyNames.length === 0)
            return;
        Remeasure();
        let [x, y] = ClampXY();
        const headerH = M.headerH;
        const overHead = Input.IsCursorInRect(x, y, panelW, headerH);
        const closeCx = Math.floor(x + panelW - M.padX - M.closeR);
        const closeCy = Math.floor(y + headerH * 0.5);
        const overClose = Input.IsCursorInRect(closeCx - M.closeR, closeCy - M.closeR, M.closeR * 2, M.closeR * 2);
        if (lClick && overClose && !Input.IsInputCaptured()) {
            panelVisible = false;
            showPanel = false;
            showPanelOpt.SetValue(false);
            SavePanelPos();
            return;
        }
        if (lClick && overHead && !overClose && !Input.IsInputCaptured()) {
            drag.on = true;
            drag.ox = mx - x;
            drag.oy = my - y;
        }
        if (drag.on) {
            if (!lDown)
                EndDrag();
            else {
                panelX = Math.max(MARGIN, Math.min(screenW - panelW - MARGIN, mx - drag.ox));
                panelY = Math.max(MARGIN, Math.min(screenH - panelH - MARGIN, my - drag.oy));
                x = Math.floor(panelX);
                y = Math.floor(panelY);
            }
        }
        DrawChrome(x, y, panelW, panelH);
        DrawTextShadowed(fontTitle, Math.floor(x + M.padX), Math.floor(y + (headerH - panelTitleH) * 0.55), PANEL_TITLE, COL.title, COL.titleShadow);
        DrawCloseButton(closeCx, closeCy, overClose);
        const rowY = Math.floor(y + headerH + M.padTop);
        const n = allyNames.length;
        const cellsW = n * M.cell + (n - 1) * M.gap;
        const startX = Math.floor(x + (panelW - cellsW) * 0.5);
        for (let i = 0; i < n; i++) {
            const clean = allyNames[i];
            const unit = allyUnitNames[clean] || ('npc_dota_hero_' + clean);
            const key = 'ally:' + clean;
            const ix = startX + i * (M.cell + M.gap);
            const prio = allyPrioIndex(clean);
            const on = prio > 0;
            const hover = Input.IsCursorInRect(ix, rowY, M.cell, M.cell);
            DrawIconCell(ix, rowY, unit, key, on, hover, prio);
            if (hover && !drag.on && !Input.IsInputCaptured()) {
                if (rClick) {
                    promoteAllyPrio(clean);
                    TriggerSelect(key);
                }
                else if (lClick) {
                    toggleAllyPrio(clean);
                    TriggerSelect(key);
                }
            }
        }
    }
    function handleSetPosBind() {
        const down = bindDown(setPosKeyOpt);
        const pressed = down && !setPosWasDown;
        setPosWasDown = down;
        if (!pressed)
            return;
        if (skewerPoint) {
            clearSkewerPoint();
            return;
        }
        const pos = Input.GetWorldCursorPos();
        placeSkewerPoint(pos);
    }
    MagnusAllySkewer.OnScriptLoad = MagnusAllySkewer.OnGameStart = () => {
        myHero = EntitySystem.GetLocalHero();
        localPlayer = EntitySystem.GetLocalPlayer();
        LoadPanelPos();
        loadAllyPriority();
        const [w, h] = Renderer.GetScreenSize();
        screenW = w;
        screenH = h;
        RefreshFonts(h);
        const [cx, cy] = ClampXY();
        panelX = cx;
        panelY = cy;
        Engine.EnablePrepareUnitOrders(true);
        enabled = enableOpt.GetValue();
        setOptsDisabled(!enabled);
        dbg(`loaded enable=${enabled}`);
    };
    MagnusAllySkewer.OnScriptUnload = MagnusAllySkewer.OnGameEnd = () => {
        SavePanelPos();
        Config.WriteString(CFG, 'ally_priority', allyPriority.join(','));
        Config.SaveConfig(CFG);
        resetAll();
        myHero = null;
        localPlayer = null;
        dbg('unloaded');
    };
    MagnusAllySkewer.OnScreenSizeChange = (w, h) => {
        screenW = w;
        screenH = h;
        RefreshFonts(h);
        const [cx, cy] = ClampXY();
        panelX = cx;
        panelY = cy;
    };
    MagnusAllySkewer.OnCreateClickEffect = () => {
        if (enabled && overHud)
            return false;
        return;
    };
    MagnusAllySkewer.OnPrepareUnitOrders = (ord) => {
        if (!enabled || !overHud)
            return;
        if (ShouldBlockHudOrders(ord.order))
            return false;
        return;
    };
    MagnusAllySkewer.OnUpdate = () => {
        if (!Engine.IsInGame())
            return;
        if (!syncEnabled()) {
            overHud = false;
            return;
        }
        handleSetPosBind();
        const comboDown = bindDown(comboKeyOpt);
        const comboPressed = comboDown && !comboWasDown;
        if (comboPressed)
            dbg('combo down');
        if (!comboDown && comboWasDown) {
            dbg('combo up');
            clearHold();
        }
        if (!comboDown) {
            if (stage !== Stage.Idle)
                abortCombo();
        }
        const me = myHero ?? EntitySystem.GetLocalHero();
        myHero = me;
        if (!me || !me.IsExist() || !me.IsAlive()) {
            abortCombo();
            overHud = false;
            comboWasDown = comboDown;
            return;
        }
        if (me.GetUnitName() !== HERO) {
            abortCombo();
            overHud = false;
            comboWasDown = comboDown;
            return;
        }
        syncAllyRoster(me);
        RefreshOverHud();
        if (!comboDown) {
            comboWasDown = comboDown;
            return;
        }
        const due = comboPressed || Engine.OnceAtByKey(UPDATE_INTERVAL, UPDATE_KEY);
        if (!due) {
            comboWasDown = comboDown;
            return;
        }
        updateCombo(me, now());
        comboWasDown = comboDown;
    };
    MagnusAllySkewer.OnDraw = () => {
        if (!syncEnabled() || !fontTitle)
            return;
        if (!Engine.IsInGame())
            return;
        const me = myHero ?? EntitySystem.GetLocalHero();
        myHero = me;
        if (!me || !me.IsAlive() || me.GetUnitName() !== HERO)
            return;
        DrawMarkerRing();
        const [mx, my] = Input.GetCursorPos();
        const lDown = Input.IsKeyDown(Enum.ButtonCode.MOUSE_LEFT);
        const rDown = Input.IsKeyDown(Enum.ButtonCode.MOUSE_RIGHT);
        const lClick = lDown && !mouseWasDown;
        const rClick = rDown && !mouseWasRight;
        if (!lDown && drag.on)
            EndDrag();
        Renderer.PushDrawPriority(50);
        DrawAllyPanel(lClick, rClick, mx, my, lDown);
        Renderer.PopDrawOptions();
        mouseWasDown = lDown;
        mouseWasRight = rDown;
    };
    RegisterScript(MagnusAllySkewer, 'Magnus Ally Skewer');
})(magnusAllySkewer || (magnusAllySkewer = {}));

/******/ })()
;