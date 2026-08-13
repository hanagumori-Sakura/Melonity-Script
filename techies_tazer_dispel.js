/**
 * Techies Tazer Dispel
 * Script by 花曇り hanagumori
 */
/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/*!*************************************!*\
  !*** ./src/techies_tazer_dispel.ts ***!
  \*************************************/

/**
 * Techies Tazer Dispel — Melonity V2
 * Auto-detonate Reactive Tazer when an enemy in explosion radius has a selected dispellable buff.
 * Script by 花曇り hanagumori
 */
let TechiesTazerDispel = {};
var techiesTazerDispel;
(function (techiesTazerDispel) {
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
                opt.SetTip(map[loc], asLoc(loc));
        }
        return opt;
    }
    const PATH = ['Heroes', 'Intelligence', 'Techies', 'Tazer Dispel'];
    const HERO = 'npc_dota_hero_techies';
    const ABILITY_TAZER = 'techies_reactive_tazer';
    const ABILITY_DETONATE = 'techies_reactive_tazer_stop';
    const MOD_TAZER = 'modifier_techies_reactive_tazer';
    const UPDATE_KEY = 'techies.tazer_dispel.update';
    const UPDATE_INTERVAL = 0.03;
    const ORDER_SETTLE = 0.15;
    const RADIUS_FALLBACK = 400;
    const ModState = (Enum['modifierState']
        ?? Enum['ModifierState']
        ?? {
            MODIFIER_STATE_STUNNED: 5,
            MODIFIER_STATE_HEXED: 6,
            MODIFIER_STATE_MUTED: 4,
            MODIFIER_STATE_COMMAND_RESTRICTED: 20,
            MODIFIER_STATE_DEBUFF_IMMUNE: 56,
            MODIFIER_STATE_OUT_OF_GAME: 33,
        });
    // Active-only mods. Tazer applies basic dispel on enemies (explosion + attack proc).
    const DISPEL_TARGETS = [
        {
            id: 'force_pike',
            icon: 'panorama/images/items/force_staff_png.vtex_c',
            mods: [
                'modifier_item_forcestaff_active',
                'modifier_item_hurricane_pike_active',
                'modifier_item_hurricane_pike_active_alternate',
            ],
            defaultOn: true,
        },
        {
            id: 'ghost',
            icon: 'panorama/images/items/ghost_png.vtex_c',
            mods: ['modifier_ghost_state'],
            defaultOn: false,
        },
        {
            id: 'eblade',
            icon: 'panorama/images/items/ethereal_blade_png.vtex_c',
            mods: ['modifier_item_ethereal_blade_ethereal'],
            defaultOn: false,
        },
    ];
    applyNameLocales(Menu.AddLabel(PATH, 'Tazer Dispel').MergeWithNext(), { en: 'Tazer Dispel', ru: 'Tazer Dispel', cn: '电击驱散', es: 'Tazer Dispel' });
    Menu.SetImage(PATH, 'panorama/images/spellicons/techies_reactive_tazer_png.vtex_c');
    Menu.SetPathLocale(PATH, 'ru', ['Герои', 'Интеллект', 'Techies', 'Tazer Dispel']);
    Menu.SetPathLocale(PATH, 'cn', ['英雄', '智力', 'Techies', 'Tazer Dispel']);
    Menu.SetPathLocale(PATH, 'es', ['Héroes', 'Inteligencia', 'Techies', 'Tazer Dispel']);
    let enabled = applyTipLocales(applyNameLocales(Menu.AddToggle(PATH, 'Enable', true)
        .SetGeneral(true)
        .MergeWithNext()
        .OnChange(s => {
        enabled = s.newValue;
        targetsOpt.SetDisabled(!enabled);
        if (!enabled)
            lastDetonateAt = -1e9;
    }), { en: 'Enable', ru: 'Включить', cn: '启用', es: 'Activar' }), {
        en: 'Needs an already active Reactive Tazer; the script only detonates.',
        ru: 'Нужен уже активный Reactive Tazer; скрипт только детонирует.',
        cn: '需要已激活的 Reactive Tazer；脚本仅引爆。',
        es: 'Necesita Reactive Tazer ya activo; el script solo detona.',
    }).GetValue();
    const targetsOpt = applyTipLocales(applyNameLocales(Menu.AddMultiSelect(PATH, 'Dispel targets', DISPEL_TARGETS.map(d => d.icon), DISPEL_TARGETS.map(d => d.defaultOn), DISPEL_TARGETS.length).OnChange(s => {
        targetsOn = s.newValue;
        RebuildEnabledMods();
    }), { en: 'Dispel targets', ru: 'Цели развеивания', cn: '驱散目标', es: 'Objetivos de dispel' }), {
        en: 'Enemy buffs that trigger Detonate Tazer in explosion radius.',
        ru: 'Баффы врага, при которых детонирует Tazer в радиусе взрыва.',
        cn: '敌人带这些增益且在爆炸范围内时引爆电击。',
        es: 'Buffs enemigos que disparan Detonate Tazer en el radio.',
    });
    let targetsOn = targetsOpt.GetValue();
    targetsOpt.SetDisabled(!enabled);
    const enabledModSet = new Set();
    function RebuildEnabledMods() {
        enabledModSet.clear();
        for (let i = 0; i < DISPEL_TARGETS.length; i++) {
            if (!targetsOn[i])
                continue;
            const mods = DISPEL_TARGETS[i].mods;
            for (let j = 0; j < mods.length; j++)
                enabledModSet.add(mods[j]);
        }
    }
    RebuildEnabledMods();
    let me = null;
    let player = null;
    let lastDetonateAt = -1e9;
    function RefreshLocal() {
        me = EntitySystem.GetLocalHero();
        player = EntitySystem.GetLocalPlayer();
    }
    function EnsureLocal() {
        if (me && me.IsExist() && me.GetUnitName() === HERO)
            return me;
        RefreshLocal();
        if (me && me.IsExist() && me.GetUnitName() === HERO)
            return me;
        return null;
    }
    function CanAct(h) {
        if (!h.IsExist() || !h.IsAlive())
            return false;
        if (h.IsSilenced())
            return false;
        if (h.HasState(ModState.MODIFIER_STATE_MUTED))
            return false;
        if (h.HasState(ModState.MODIFIER_STATE_STUNNED))
            return false;
        if (h.HasState(ModState.MODIFIER_STATE_HEXED))
            return false;
        if (h.HasState(ModState.MODIFIER_STATE_COMMAND_RESTRICTED))
            return false;
        return true;
    }
    function IsValidEnemy(h, local) {
        if (!h.IsExist() || !h.IsAlive() || h.IsIllusion())
            return false;
        if (h.IsSameTeam(local))
            return false;
        if (h.HasState(ModState.MODIFIER_STATE_DEBUFF_IMMUNE))
            return false;
        if (h.HasState(ModState.MODIFIER_STATE_OUT_OF_GAME))
            return false;
        return true;
    }
    function EnemyHasEnabledBuff(enemy) {
        for (const modName of enabledModSet) {
            if (enemy.HasModifier(modName))
                return true;
        }
        return false;
    }
    function ModNameMatches(mod) {
        const cls = mod.GetClass();
        if (cls && enabledModSet.has(cls))
            return true;
        const name = mod.GetName();
        return !!name && enabledModSet.has(name);
    }
    function FindTazerCarrier(local) {
        if (local.HasModifier(MOD_TAZER))
            return local;
        const heroes = EntitySystem.GetHeroesList();
        for (let i = 0; i < heroes.length; i++) {
            const ally = heroes[i];
            if (!ally || !ally.IsExist() || !ally.IsAlive())
                continue;
            if (!ally.IsSameTeam(local) || ally.IsIllusion())
                continue;
            const mod = ally.GetModifier(MOD_TAZER);
            if (!mod)
                continue;
            const ab = mod.GetAbility();
            if (!ab)
                continue;
            const owner = ab.GetOwner();
            if (owner && owner === local)
                return ally;
        }
        return null;
    }
    function FindAbilityByName(local, name) {
        const direct = local.GetAbility(name);
        if (direct)
            return direct;
        const abs = local.GetAbilities();
        for (let i = 0; i < abs.length; i++) {
            const ab = abs[i];
            if (ab && ab.GetName() === name)
                return ab;
        }
        return null;
    }
    function ExplosionRadius(local) {
        const abs = [
            FindAbilityByName(local, ABILITY_TAZER),
            FindAbilityByName(local, ABILITY_DETONATE),
        ];
        for (let i = 0; i < abs.length; i++) {
            const ab = abs[i];
            if (!ab)
                continue;
            const keys = ['explosion_radius', 'radius', 'detonate_radius'];
            for (let k = 0; k < keys.length; k++) {
                const v = ab.GetLevelSpecialValueFor(keys[k]);
                if (v > 0)
                    return v;
                try {
                    const f = ab.GetLevelSpecialValueForFloat(keys[k]);
                    if (f > 0)
                        return f;
                }
                catch { /* ignore */ }
            }
            const aoe = ab.GetAOERadius();
            if (aoe >= 200)
                return aoe;
        }
        return RADIUS_FALLBACK;
    }
    /** Sub-ability often fails CanCast() (level 0 / replace slot). */
    function GetDetonate(local) {
        const stop = FindAbilityByName(local, ABILITY_DETONATE);
        if (!stop)
            return null;
        if (stop.CanCast() || stop.CanBeExecuted())
            return stop;
        try {
            if (stop.IsCastable(local.GetMana(), true))
                return stop;
        }
        catch { /* ignore */ }
        if (stop.GetCooldown() <= 0.05)
            return stop;
        return null;
    }
    function CastDetonate(local, ab, now) {
        if (now - lastDetonateAt < ORDER_SETTLE)
            return false;
        const p = player || EntitySystem.GetLocalPlayer();
        if (p) {
            p.PrepareUnitOrdersStructed({
                orderType: Enum.UnitOrder.DOTA_UNIT_ORDER_CAST_NO_TARGET,
                ability: ab,
                entity: local,
                orderIssuer: Enum.PlayerOrderIssuer.DOTA_ORDER_ISSUER_PASSED_UNIT_ONLY,
                queue: false,
                showEffects: false,
                queuePriority: Enum.QueuePriority.High,
            });
        }
        else {
            try {
                ab.CastNoTarget(false);
            }
            catch {
                return false;
            }
        }
        lastDetonateAt = now;
        return true;
    }
    function Dist2DSqr(a, b) {
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        return dx * dx + dy * dy;
    }
    function TryDispelNearCarrier(local, carrier, now) {
        const detonate = GetDetonate(local);
        if (!detonate)
            return false;
        const radius = ExplosionRadius(local);
        const radiusSqr = radius * radius;
        const origin = carrier.GetAbsOrigin();
        const enemies = carrier.GetHeroesInRadius(radius + 50, Enum.TeamType.TEAM_ENEMY);
        for (let i = 0; i < enemies.length; i++) {
            const enemy = enemies[i];
            if (!IsValidEnemy(enemy, local))
                continue;
            if (!EnemyHasEnabledBuff(enemy))
                continue;
            if (Dist2DSqr(enemy.GetAbsOrigin(), origin) > radiusSqr)
                continue;
            return CastDetonate(local, detonate, now);
        }
        return false;
    }
    function TryDispelEnemy(local, enemy, now) {
        if (!IsValidEnemy(enemy, local))
            return false;
        const carrier = FindTazerCarrier(local);
        if (!carrier)
            return false;
        const detonate = GetDetonate(local);
        if (!detonate)
            return false;
        const radius = ExplosionRadius(local);
        if (Dist2DSqr(enemy.GetAbsOrigin(), carrier.GetAbsOrigin()) > radius * radius)
            return false;
        return CastDetonate(local, detonate, now);
    }
    function OnModifierCreate(entity, mod) {
        if (!enabled || !Engine.IsInGame())
            return;
        const local = EnsureLocal();
        if (!local || !CanAct(local))
            return;
        if (!entity.IsHero() || !ModNameMatches(mod))
            return;
        TryDispelEnemy(local, entity, GameRules.GetGameTime());
    }
    function OnUpdate() {
        if (!enabled || !Engine.IsInGame())
            return;
        const local = EnsureLocal();
        if (!local || !CanAct(local))
            return;
        if (!Engine.OnceAtByKey(UPDATE_INTERVAL, UPDATE_KEY))
            return;
        if (enabledModSet.size === 0)
            return;
        const carrier = FindTazerCarrier(local);
        if (!carrier)
            return;
        TryDispelNearCarrier(local, carrier, GameRules.GetGameTime());
    }
    TechiesTazerDispel.OnScriptLoad = () => { RefreshLocal(); };
    TechiesTazerDispel.OnGameStart = () => {
        RefreshLocal();
        lastDetonateAt = -1e9;
    };
    TechiesTazerDispel.OnGameEnd = () => {
        me = null;
        player = null;
        lastDetonateAt = -1e9;
    };
    TechiesTazerDispel.OnModifierCreate = OnModifierCreate;
    TechiesTazerDispel.OnUpdate = OnUpdate;
    RegisterScript(TechiesTazerDispel, 'Techies Tazer Dispel');
})(techiesTazerDispel || (techiesTazerDispel = {}));

/******/ })()
;