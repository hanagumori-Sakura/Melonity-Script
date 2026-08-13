/**
 * Earth Spirit Auto Save
 * Script by 花曇り hanagumori
 */
/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/*!***************************************!*\
  !*** ./src/earth_spirit_auto_save.ts ***!
  \***************************************/

/**
 * Earth Spirit Auto Save — Melonity V2
 * Versus saves: Geomagnetic Grip (+ optional Blink) on threatened allies.
 * by 花曇り hanagumori
 */
let EarthSpiritAutoSave = {};
var earthSpiritAutoSave;
(function (earthSpiritAutoSave) {
    const PATH = ['Heroes', 'Strength', 'Earth Spirit', 'Auto Save'];
    const CFG = 'earth_spirit_auto_save';
    const HERO = 'npc_dota_hero_earth_spirit';
    const GRIP = 'earth_spirit_geomagnetic_grip';
    const MENU_LOCS = ['en', 'ru', 'cn', 'es'];
    function asLoc(code) {
        return code;
    }
    function T(map) {
        const loc = String(Menu.GetLocale() || 'en');
        return map[loc] || map.en;
    }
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
    function applyToggleBlockLocales(opt, map) {
        for (const loc of MENU_LOCS) {
            if (map[loc])
                opt.SetToggleBlockLocale(asLoc(loc), map[loc]);
        }
        return opt;
    }
    function applyPathLocales() {
        Menu.SetPathLocale(PATH, 'ru', ['Герои', 'Сила', 'Earth Spirit', 'Auto Save']);
        Menu.SetPathLocale(PATH, 'cn', ['英雄', '力量', 'Earth Spirit', 'Auto Save']);
        Menu.SetPathLocale(PATH, 'es', ['Héroes', 'Fuerza', 'Earth Spirit', 'Auto Save']);
    }
    const ALLY_SCAN_DT = 0.15;
    const ALLY_SYNC_DT = 0.5;
    const SAVE_TICK_DT = 0.12;
    const LOCAL_REFRESH_DT = 0.5;
    const DEBUG_DT = 1.0;
    const SAVE_SILENCE = 2.0;
    const DEFAULT_GRIP_RANGE = 700;
    const BLINK_SAVE_MARGIN = 50;
    const BLINK_AFTER_DELAY = 0.35;
    const BLINK_AFTER_DELAY_PREEMPT = 0.2;
    const AFTER_BLINK_WINDOW = 2.2;
    const PREEMPT_SCORE = -500;
    const BLINK_LANDING_STEP = 25;
    const BLINKS = ['item_blink', 'item_overwhelming_blink', 'item_swift_blink', 'item_arcane_blink'];
    const GRIP_BLOCKED = [
        'modifier_legion_commander_duel',
        'modifier_faceless_void_chronosphere_freeze',
        'modifier_winter_wyvern_winters_curse',
    ];
    const ALLY_PETRIFY = 'modifier_earthspirit_petrify';
    const ROLLING_BOULDER = 'modifier_earth_spirit_rolling_boulder_caster';
    const ALLY_SKIP_STATES = [
        Enum.ModifierState.MODIFIER_STATE_INVULNERABLE,
        Enum.ModifierState.MODIFIER_STATE_OUT_OF_GAME,
        Enum.ModifierState.MODIFIER_STATE_UNTARGETABLE,
    ];
    const BLOCKED_STATES = [
        Enum.ModifierState.MODIFIER_STATE_ROOTED,
        Enum.ModifierState.MODIFIER_STATE_HEXED,
        Enum.ModifierState.MODIFIER_STATE_MUTED,
        Enum.ModifierState.MODIFIER_STATE_DISARMED,
        Enum.ModifierState.MODIFIER_STATE_TAUNTED,
        Enum.ModifierState.MODIFIER_STATE_COMMAND_RESTRICTED,
        Enum.ModifierState.MODIFIER_STATE_FEARED,
    ];
    const VERSUS_THREATS = [
        { id: 'tidehunter_ravage', mods: ['modifier_tidehunter_ravage'], default: true },
        { id: 'enigma_black_hole', mods: ['modifier_enigma_black_hole_pull'], default: true },
        { id: 'faceless_void_chronosphere', mods: ['modifier_faceless_void_chronosphere_freeze'], default: true },
        { id: 'magnataur_reverse_polarity', mods: ['modifier_magnataur_reverse_polarity'], default: true },
        { id: 'axe_berserkers_call', mods: ['modifier_axe_berserkers_call'], default: true },
        { id: 'legion_commander_duel', mods: ['modifier_legion_commander_duel'], default: true },
        { id: 'winter_wyvern_winters_curse', mods: ['modifier_winter_wyvern_winters_curse'], default: true },
        { id: 'earthshaker_echo_slam', mods: [], default: true },
        { id: 'earthshaker_fissure', mods: ['modifier_earthshaker_fissure_stun'], default: false },
        { id: 'bane_fiends_grip', mods: ['modifier_bane_fiends_grip', 'modifier_bane_fiends_grip_cast_illusion'], default: true },
        { id: 'batrider_flaming_lasso', mods: ['modifier_batrider_flaming_lasso'], default: true },
        { id: 'pudge_dismember', mods: ['modifier_pudge_dismember'], default: true },
        { id: 'shadow_shaman_shackles', mods: ['modifier_shadow_shaman_shackles'], default: true },
        { id: 'rubick_telekinesis', mods: ['modifier_rubick_telekinesis', 'modifier_rubick_telekinesis_stun'], default: true },
        { id: 'beastmaster_primal_roar', mods: ['modifier_beastmaster_primal_roar_push', 'modifier_beastmaster_primal_roar_slow'], default: true },
        { id: 'elder_titan_echo_stomp', mods: ['modifier_elder_titan_echo_stomp'], default: true },
        { id: 'primal_beast_pulverize', mods: ['modifier_primal_beast_pulverize'], default: true },
        { id: 'necrolyte_reapers_scythe', mods: ['modifier_necrolyte_reapers_scythe'], default: true },
        { id: 'doom_bringer_doom', mods: ['modifier_doom_bringer_doom'], default: true },
        { id: 'obsidian_destroyer_astral_imprisonment', mods: ['modifier_obsidian_destroyer_astral_imprisonment'], default: true },
        { id: 'treant_overgrowth', mods: ['modifier_treant_overgrowth'], default: true },
        { id: 'medusa_stone_gaze', mods: ['modifier_medusa_stone_gaze_stone'], default: true },
        { id: 'puck_dream_coil', mods: ['modifier_puck_coiled_break_stun'], default: true },
        { id: 'storm_spirit_electric_vortex', mods: ['modifier_storm_spirit_electric_vortex_pull'], default: true },
        { id: 'slark_pounce', mods: ['modifier_slark_pounce'], default: true },
        { id: 'bloodseeker_rupture', mods: ['modifier_bloodseeker_rupture'], default: true },
        { id: 'morphling_adaptive_strike_agi', mods: ['modifier_morphling_adaptive_strike'], default: true },
        { id: 'mars_arena_of_blood', mods: ['modifier_mars_arena_of_blood_leash'], default: true },
        { id: 'mars_spear', mods: ['modifier_mars_spear_stun'], default: true },
        { id: 'pangolier_gyroshell', mods: ['modifier_pangolier_gyroshell_stunned'], default: true },
        { id: 'void_spirit_aether_remnant', mods: ['modifier_void_spirit_aether_remnant_pull'], default: true },
        { id: 'hoodwink_bushwhack', mods: ['modifier_hoodwink_bushwhack_trap'], default: true },
        { id: 'rattletrap_hookshot', mods: ['modifier_rattletrap_hookshot'], default: true },
        { id: 'rattletrap_power_cogs', mods: ['modifier_rattletrap_cog_push'], default: false },
        { id: 'juggernaut_omni_slash', mods: ['modifier_juggernaut_omnislash'], default: true },
        { id: 'huskar_life_break', mods: ['modifier_huskar_life_break_slow', 'modifier_huskar_life_break_charge'], default: true },
        { id: 'life_stealer_infest', mods: ['modifier_life_stealer_infest', 'modifier_life_stealer_infest_effect'], default: false },
        { id: 'dark_seer_vacuum', mods: ['modifier_dark_seer_vacuum'], default: true },
        { id: 'magnataur_skewer', mods: ['modifier_magnataur_skewer_movement', 'modifier_magnataur_skewer_impact', 'modifier_magnataur_skewer_slow'], default: true },
        { id: 'night_stalker_crippling_fear', mods: ['modifier_night_stalker_crippling_fear'], default: true },
        { id: 'kunkka_ghostship', mods: ['modifier_kunkka_ghostship_knockout'], default: true },
        { id: 'kunkka_torrent', mods: ['modifier_kunkka_torrent'], default: false },
        { id: 'spirit_breaker_charge_of_darkness', mods: ['modifier_spirit_breaker_charge_of_darkness'], default: true },
        { id: 'spirit_breaker_nether_strike', mods: ['modifier_spirit_breaker_nether_strike_stun'], default: false },
        { id: 'tusk_snowball', mods: ['modifier_tusk_snowball_movement'], default: true },
        { id: 'windrunner_shackleshot', mods: ['modifier_windrunner_shackleshot_stun'], default: true },
        { id: 'brewmaster_storm_cyclone', mods: ['modifier_brewmaster_storm_cyclone'], default: true },
        { id: 'invoker_cold_snap', mods: ['modifier_invoker_cold_snap'], default: true },
        { id: 'marci_grapple', mods: ['modifier_marci_grapple_stun'], default: false },
        { id: 'snapfire_firesnap_cookie', mods: ['modifier_snapfire_firesnap_cookie_stun'], default: true },
        { id: 'crystal_maiden_frostbite', mods: ['modifier_crystal_maiden_frostbite'], default: true },
        { id: 'naga_siren_ensnare', mods: ['modifier_naga_siren_ensnare'], default: true },
        { id: 'ember_spirit_searing_chains', mods: ['modifier_ember_spirit_searing_chains'], default: true },
        { id: 'bane_nightmare', mods: ['modifier_bane_nightmare'], default: true },
        { id: 'dark_willow_bramble_maze', mods: ['modifier_dark_willow_bramble_maze'], default: true },
        { id: 'dark_willow_cursed_crown', mods: ['modifier_dark_willow_cursed_crown'], default: false },
        { id: 'meepo_earthbind', mods: ['modifier_meepo_earthbind'], default: true },
        { id: 'abyssal_underlord_pit_of_malice', mods: ['modifier_abyssal_underlord_pit_of_malice_ensare'], default: true },
        { id: 'furion_sprout', mods: ['modifier_furion_sprout_entangle'], default: false },
        { id: 'keeper_of_the_light_radiant_bind', mods: ['modifier_keeper_of_the_light_radiant_bind'], default: false },
        { id: 'enigma_malefice', mods: ['modifier_enigma_malefice'], default: false },
        { id: 'silencer_global_silence', mods: ['modifier_silencer_global_silence'], default: true },
        { id: 'silencer_last_word', mods: ['modifier_silencer_last_word'], default: true },
        { id: 'death_prophet_silence', mods: ['modifier_death_prophet_silence'], default: true },
        { id: 'drow_ranger_wave_of_silence', mods: ['modifier_drowranger_wave_of_silence'], default: true },
        { id: 'skywrath_mage_ancient_seal', mods: ['modifier_skywrath_mage_ancient_seal'], default: true },
        { id: 'disruptor_static_storm', mods: ['modifier_disruptor_static_storm'], default: true },
        { id: 'muerta_the_calling', mods: ['modifier_muerta_the_calling_silence'], default: true },
        { id: 'puck_waning_rift', mods: ['modifier_puck_waning_rift_silence'], default: false },
        { id: 'item_abyssal_blade', mods: ['modifier_bashed'], default: true },
        { id: 'item_sheepstick', mods: ['modifier_sheepstick_debuff'], default: true },
        { id: 'item_gungir', mods: ['modifier_gungir_debuff'], default: true },
        { id: 'item_rod_of_atos', mods: ['modifier_rod_of_atos_debuff'], default: true },
        { id: 'item_bloodthorn', mods: ['modifier_bloodthorn_debuff'], default: true },
        { id: 'item_orchid', mods: ['modifier_orchid_malevolence_debuff'], default: true },
        { id: 'item_fallen_sky', mods: ['modifier_item_fallen_sky_burn'], default: true },
        { id: 'lion_voodoo', mods: ['modifier_lion_voodoo'], default: true },
        { id: 'shadow_shaman_voodoo', mods: ['modifier_shadow_shaman_voodoo'], default: true },
        { id: 'lion_impale', mods: ['modifier_lion_impale'], default: true },
        { id: 'sandking_burrowstrike', mods: ['modifier_sandking_impale'], default: true },
        { id: 'sven_storm_bolt', mods: ['modifier_sven_storm_bolt_hidden'], default: true },
        { id: 'monkey_king_boundless_strike', mods: ['modifier_monkey_king_boundless_strike_stun'], default: true },
        { id: 'nyx_assassin_impale', mods: ['modifier_nyx_assassin_impale'], default: false },
        { id: 'mirana_arrow', mods: ['modifier_mirana_arrow_stun'], default: false },
        { id: 'chaos_knight_chaos_bolt', mods: ['modifier_chaos_knight_chaos_bolt'], default: false },
        { id: 'centaur_hoof_stomp', mods: ['modifier_centaur_hoof_stomp'], default: true },
        { id: 'dragon_knight_dragon_tail', mods: ['modifier_dragon_knight_dragon_tail_stun'], default: false },
        { id: 'jakiro_ice_path', mods: ['modifier_jakiro_ice_path_stun'], default: false },
        { id: 'leshrac_split_earth', mods: ['modifier_leshrac_split_earth_stun'], default: false },
        { id: 'lich_sinister_gaze', mods: ['modifier_lich_sinister_gaze'], default: false },
        { id: 'lina_light_strike_array', mods: ['modifier_lina_light_strike_array_stun'], default: false },
        { id: 'pudge_meat_hook', mods: ['modifier_pudge_meat_hook'], default: false },
        { id: 'skeleton_king_hellfire_blast', mods: ['modifier_skeleton_king_hellfire_blast'], default: false },
        { id: 'slardar_slithereen_crush', mods: ['modifier_slithereen_crush'], default: false },
        { id: 'tiny_avalanche', mods: ['modifier_tiny_avalanche_stun'], default: false },
        { id: 'tiny_toss', mods: ['modifier_tiny_toss'], default: false },
        { id: 'tusk_walrus_punch', mods: ['modifier_tusk_walrus_punch_stun'], default: false },
        { id: 'vengefulspirit_magic_missile', mods: ['modifier_vengefulspirit_magic_missile_stun'], default: false },
        { id: 'witch_doctor_paralyzing_cask', mods: ['modifier_witch_doctor_paralyzing_cask_stun'], default: false },
        { id: 'ogre_magi_fireblast', mods: ['modifier_ogre_magi_fireblast_stun'], default: false },
        { id: 'gyrocopter_homing_missile', mods: ['modifier_gyrocopter_homing_missile_stun'], default: false },
        { id: 'techies_suicide', mods: ['modifier_techies_suicide_leap'], default: false },
        { id: 'antimage_mana_void', mods: ['modifier_antimage_mana_void'], default: false },
        { id: 'ancient_apparition_cold_feet', mods: ['modifier_ancientapparition_coldfeet_freeze'], default: false },
    ];
    const PREEMPT = {
        nevermore_requiem: {
            ability: 'nevermore_requiem',
            defaultCastPoint: 1.67,
            impactDelay: 0,
            radiusSpecial: 'requiem_radius',
            defaultRadius: 1000,
            leadFraction: 0.5,
            minElapsed: 0.15,
            useCasterOrigin: true,
        },
        enigma_black_hole: {
            ability: 'enigma_black_hole',
            defaultCastPoint: 0.5,
            impactDelaySpecial: 'stun_delay',
            defaultImpactDelay: 0.5,
            radiusSpecial: 'aoe',
            defaultRadius: 420,
            castRangeFallback: 900,
            leadTime: 0.2,
            thinkerMod: 'modifier_enigma_black_hole_thinker',
        },
        faceless_void_chronosphere: {
            ability: 'faceless_void_chronosphere',
            defaultCastPoint: 0.35,
            defaultRadius: 500,
            leadTime: 0.2,
            minElapsed: 0.1,
            useCasterOrigin: true,
        },
    };
    const modToThreatIdx = {};
    for (let i = 0; i < VERSUS_THREATS.length; i++) {
        for (let m = 0; m < VERSUS_THREATS[i].mods.length; m++) {
            const name = VERSUS_THREATS[i].mods[m];
            if (!modToThreatIdx[name])
                modToThreatIdx[name] = [];
            modToThreatIdx[name].push(i);
        }
    }
    function VersusIcon(id) {
        if (id.startsWith('item_'))
            return `panorama/images/items/${id.slice(5)}_png.vtex_c`;
        return `panorama/images/spellicons/${id}_png.vtex_c`;
    }
    function HeroIcon(unitName) {
        return `panorama/images/heroes/${unitName}_png.vtex_c`;
    }
    function VersusCfgKey(id) { return 'versus_' + id; }
    // --- Menu ---
    Menu.SetImage(PATH, VersusIcon(GRIP));
    applyNameLocales(Menu.AddLabel(PATH, 'Earth Spirit Auto Save').MergeWithNext(), { en: 'Earth Spirit Auto Save', ru: 'Earth Spirit Auto Save', cn: 'Earth Spirit Auto Save', es: 'Earth Spirit Auto Save' });
    let enabled = applyTipLocales(applyNameLocales(Menu.AddToggle(PATH, 'Enable', false)
        .SetGeneral(true)
        .MergeWithNext()
        .OnChange(s => { enabled = s.newValue; }), {
        en: 'Enable', ru: 'Включить', cn: '启用', es: 'Activar',
        id: 'Aktifkan', pt: 'Ativar',
    }), {
        en: 'Auto-save allies on Versus threats with Geomagnetic Grip.',
        ru: 'Автосейв союзников по Versus-угрозам: Geomagnetic Grip.',
        cn: '根据 Versus 威胁对队友自动释放地磁之握。',
        es: 'Autoguardado con Geomagnetic Grip ante amenazas Versus.',
        id: 'Auto-save ally saat Versus threat dengan Geomagnetic Grip.',
        pt: 'Auto-save em aliados com Geomagnetic Grip nas ameaças Versus.',
    }).GetValue();
    const versusOpt = applyTipLocales(Menu.AddMultiSelect(PATH, 'Versus', VERSUS_THREATS.map(t => VersusIcon(t.id)), VERSUS_THREATS.map(t => t.default), 12).MergeWithNext(), {
        en: 'Threat abilities / items that trigger a save.',
        ru: 'Угрозы, по которым срабатывает сейв.',
        cn: '触发救援的威胁技能/物品。',
        es: 'Amenazas que activan el guardado.',
        id: 'Ancaman yang memicu save.',
        pt: 'Ameaças que disparam o save.',
    });
    let versusOn = versusOpt.GetValue();
    function SaveVersusToConfig() {
        for (let i = 0; i < VERSUS_THREATS.length; i++) {
            const on = i < versusOn.length ? versusOn[i] : VERSUS_THREATS[i].default;
            Config.WriteInt(CFG, VersusCfgKey(VERSUS_THREATS[i].id), on ? 1 : 0);
        }
    }
    function LoadVersusFromConfig() {
        let changed = false;
        const vals = versusOn.slice();
        for (let i = 0; i < VERSUS_THREATS.length; i++) {
            const stored = Config.ReadInt(CFG, VersusCfgKey(VERSUS_THREATS[i].id), -1);
            if (stored >= 0) {
                vals[i] = stored === 1;
                changed = true;
            }
        }
        if (changed) {
            versusOpt.SetValue(vals);
            versusOn = vals;
        }
    }
    versusOpt.OnChange(s => {
        versusOn = s.newValue;
        RebuildEnabledThreats();
        SaveVersusToConfig();
    });
    let manaMin = applyNameLocales(Menu.AddSlider(PATH, 'Min Mana %', 0, 100, 20, 1)
        .MergeWithNext()
        .OnChange(s => { manaMin = s.newValue; }), {
        en: 'Min Mana %', ru: 'Мин. MP %', cn: '最低魔法 %', es: 'Maná mín. %',
        id: 'Mana min %', pt: 'Mana mín. %',
    }).GetValue();
    let useBlink = true;
    let drawPanel = true;
    let debugOn = false;
    const flagsOpt = applyTipLocales(applyToggleBlockLocales(Menu.AddToggleBlock(PATH, ['Use Blink', 'Ally Panel', 'Debug'], [true, true, false], true), {
        en: ['Use Blink', 'Ally Panel', 'Debug'],
        ru: ['Использовать Blink', 'Панель союзников', 'Debug'],
        cn: ['使用 Blink', '队友面板', 'Debug'],
        es: ['Usar Blink', 'Panel aliados', 'Debug'],
        id: ['Gunakan Blink', 'Panel Ally', 'Debug'],
        pt: ['Usar Blink', 'Painel de aliados', 'Debug'],
    }), {
        en: 'Blink toward ally for Grip / HUD panel / console debug log.',
        ru: 'Blink к союзнику для Grip / панель HUD / debug в консоль.',
        cn: 'Blink 靠近队友以 Grip / HUD 面板 / 控制台调试。',
        es: 'Blink hacia aliado para Grip / panel / log en consola.',
        id: 'Blink ke ally untuk Grip / panel / log konsol.',
        pt: 'Blink em direção ao aliado para Grip / painel / log no console.',
    }).OnChange(s => {
        useBlink = !!s.newValue[0];
        drawPanel = !!s.newValue[1];
        debugOn = !!s.newValue[2];
    }, true);
    {
        const v = flagsOpt.GetValue();
        useBlink = !!v[0];
        drawPanel = !!v[1];
        debugOn = !!v[2];
    }
    applyPathLocales();
    LoadVersusFromConfig();
    const [sw0, sh0] = Renderer.GetScreenSize();
    const panelXOpt = Menu.AddSlider(PATH, 'HUD X', 0, Math.max(800, sw0), 200, 1).SetHidden(true);
    const panelYOpt = Menu.AddSlider(PATH, 'HUD Y', 0, Math.max(600, sh0), 200, 1).SetHidden(true);
    let panelX = panelXOpt.GetValue();
    let panelY = panelYOpt.GetValue();
    panelXOpt.OnChange(s => { panelX = s.newValue; });
    panelYOpt.OnChange(s => { panelY = s.newValue; });
    let me = null;
    let player = null;
    let ratio = 1;
    let fontTitle;
    let lastDebug = -1e9;
    let quietUntil = -1e9;
    let cachedAllies = [];
    const allyNames = [];
    const allyNameSet = {};
    const allyUnit = {};
    const allyEntity = {};
    const allyToggle = {};
    const imgCache = {};
    let pendingBlink = null;
    let mouseWasDown = false;
    const drag = { on: false, ox: 0, oy: 0 };
    let screenW = sw0;
    let screenH = sh0;
    let titleW = 0;
    let titleH = 0;
    let lastPanelTitle = '';
    let amEarthSpirit = false;
    let enabledThreatIdx = [];
    let enabledPreempt = [];
    let lastCtx = null;
    let blurTex = null;
    let blurImg = null;
    let blurKey = '';
    let blurDirty = true;
    let wasDragging = false;
    function RebuildEnabledThreats() {
        enabledThreatIdx = [];
        enabledPreempt = [];
        for (let i = 0; i < VERSUS_THREATS.length; i++) {
            const on = i < versusOn.length ? versusOn[i] : VERSUS_THREATS[i].default;
            if (!on)
                continue;
            enabledThreatIdx.push(i);
            const id = VERSUS_THREATS[i].id;
            if (PREEMPT[id])
                enabledPreempt.push({ id, idx: i, cfg: PREEMPT[id] });
        }
    }
    RebuildEnabledThreats();
    function Dbg(msg) {
        if (!debugOn)
            return;
        console.log('[EarthSpiritAutoSave] ' + msg);
    }
    function DbgPulse(now, msg) {
        if (!debugOn || now - lastDebug < DEBUG_DT)
            return;
        lastDebug = now;
        console.log('[EarthSpiritAutoSave] ' + msg);
    }
    function Clean(name) {
        if (!name)
            return '';
        const c = name.replace(/^npc_dota_hero_/, '');
        return c ? c.charAt(0).toUpperCase() + c.slice(1) : '';
    }
    function Dist2(a, b) {
        return a.Distance2D(b);
    }
    function AliveHero(u) {
        return !!u && u.IsHero() && u.IsAlive() && !u.IsDormant() && !u.IsIllusion();
    }
    function IsEarthSpirit(h) {
        return !!h && h.GetUnitName() === HERO;
    }
    function IsAlly(h, ally) {
        return AliveHero(ally) && ally !== h && ally.IsSameTeam(h);
    }
    function IsValidSaveAlly(ally) {
        if (!AliveHero(ally))
            return false;
        for (let i = 0; i < ALLY_SKIP_STATES.length; i++) {
            if (ally.HasState(ALLY_SKIP_STATES[i]))
                return false;
        }
        return true;
    }
    function CanAct(h, afterBlink = false) {
        if (!AliveHero(h))
            return false;
        if (h.HasState(Enum.ModifierState.MODIFIER_STATE_STUNNED))
            return false;
        if (h.HasState(Enum.ModifierState.MODIFIER_STATE_SILENCED))
            return false;
        if (!afterBlink && h.IsChannellingAbility())
            return false;
        if (!afterBlink && h.HasModifier(ROLLING_BOULDER))
            return false;
        for (let i = 0; i < BLOCKED_STATES.length; i++) {
            if (h.HasState(BLOCKED_STATES[i]))
                return false;
        }
        return true;
    }
    function AllyKey(clean) { return 'ally_' + clean.toLowerCase(); }
    function IsAllyOn(clean) {
        if (!clean)
            return false;
        if (allyToggle[clean] !== undefined)
            return allyToggle[clean];
        const v = Config.ReadInt(CFG, AllyKey(clean), 1);
        allyToggle[clean] = v !== 0;
        return allyToggle[clean];
    }
    function SetAllyOn(clean, on) {
        allyToggle[clean] = on;
        Config.WriteInt(CFG, AllyKey(clean), on ? 1 : 0);
    }
    function AbilityCaster(ability) {
        if (!ability)
            return null;
        const owner = ability.GetOwner();
        return owner && owner.IsNPC() ? owner : null;
    }
    function ModCaster(mod) {
        return AbilityCaster(mod.GetAbility());
    }
    function AllyHasStunFromAbility(ally, abilityName) {
        const stunMod = ally.GetModifier('modifier_stunned');
        if (!stunMod)
            return false;
        const ab = stunMod.GetAbility();
        return !!ab && ab.GetName() === abilityName;
    }
    function StunThreatSource(ally, abilityName) {
        const stunMod = ally.GetModifier('modifier_stunned');
        if (!stunMod)
            return null;
        const ab = stunMod.GetAbility();
        if (!ab || ab.GetName() !== abilityName)
            return null;
        const caster = ModCaster(stunMod);
        if (caster && caster !== ally && !caster.IsSameTeam(ally))
            return caster;
        return null;
    }
    function AllyHasBeastmasterRoar(ally) {
        if (ally.HasModifier('modifier_beastmaster_primal_roar_push')
            || ally.HasModifier('modifier_beastmaster_primal_roar_slow'))
            return true;
        return AllyHasStunFromAbility(ally, 'beastmaster_primal_roar');
    }
    function AllyHasThreat(ally, threat) {
        if (threat.id === 'beastmaster_primal_roar')
            return AllyHasBeastmasterRoar(ally);
        if (threat.id === 'earthshaker_echo_slam')
            return AllyHasStunFromAbility(ally, 'earthshaker_echo_slam');
        if (threat.id === 'centaur_hoof_stomp') {
            if (ally.HasModifier('modifier_centaur_hoof_stomp'))
                return true;
            return AllyHasStunFromAbility(ally, 'centaur_hoof_stomp');
        }
        for (let i = 0; i < threat.mods.length; i++) {
            if (ally.HasModifier(threat.mods[i]))
                return true;
        }
        return false;
    }
    function ThreatSource(ally, threat) {
        if (threat.id === 'beastmaster_primal_roar') {
            for (const n of ['modifier_beastmaster_primal_roar_push', 'modifier_beastmaster_primal_roar_slow']) {
                const mod = ally.GetModifier(n);
                if (!mod)
                    continue;
                const caster = ModCaster(mod);
                if (caster && caster !== ally && !caster.IsSameTeam(ally))
                    return caster;
            }
            return StunThreatSource(ally, 'beastmaster_primal_roar');
        }
        if (threat.id === 'earthshaker_echo_slam')
            return StunThreatSource(ally, 'earthshaker_echo_slam');
        if (threat.id === 'centaur_hoof_stomp') {
            const mod = ally.GetModifier('modifier_centaur_hoof_stomp');
            if (mod) {
                const caster = ModCaster(mod);
                if (caster && caster !== ally && !caster.IsSameTeam(ally))
                    return caster;
            }
            return StunThreatSource(ally, 'centaur_hoof_stomp');
        }
        for (let i = 0; i < threat.mods.length; i++) {
            const mod = ally.GetModifier(threat.mods[i]);
            if (!mod)
                continue;
            const caster = ModCaster(mod);
            if (caster && caster !== ally && !caster.IsSameTeam(ally))
                return caster;
        }
        return null;
    }
    function ThreatRemaining(ally, threat) {
        let best = 999;
        for (let i = 0; i < threat.mods.length; i++) {
            const mod = ally.GetModifier(threat.mods[i]);
            if (mod)
                best = Math.min(best, mod.GetRemainingTime());
        }
        if (best < 999)
            return best;
        if (threat.id === 'earthshaker_echo_slam' || threat.id === 'centaur_hoof_stomp'
            || threat.id === 'beastmaster_primal_roar') {
            const stun = ally.GetModifier('modifier_stunned');
            if (stun)
                best = Math.min(best, stun.GetRemainingTime());
        }
        return best;
    }
    function FindThreat(ally) {
        for (let k = 0; k < enabledThreatIdx.length; k++) {
            const i = enabledThreatIdx[k];
            const t = VERSUS_THREATS[i];
            if (AllyHasThreat(ally, t))
                return [t.id, i, ThreatSource(ally, t)];
        }
        return [null, 0, null];
    }
    function PreemptZone(ctx, enemy, cfg, now) {
        const ab = enemy.GetAbility(cfg.ability);
        if (!ab)
            return null;
        const inPhase = ab.IsInAbilityPhase();
        let castStart = ab.GetCastStartTime() || 0;
        if (castStart <= 0) {
            if (!inPhase)
                return null;
            castStart = now;
        }
        let castPoint = ab.GetCastPoint();
        if (castPoint <= 0)
            castPoint = cfg.defaultCastPoint || 0;
        let impact = cfg.impactDelay ?? cfg.defaultImpactDelay ?? 0;
        if (cfg.impactDelaySpecial) {
            const d = ab.GetLevelSpecialValueFor(cfg.impactDelaySpecial);
            if (d >= 0)
                impact = d;
        }
        let radius = cfg.defaultRadius || 0;
        if (cfg.radiusSpecial) {
            const r = ab.GetLevelSpecialValueFor(cfg.radiusSpecial);
            if (r > 0)
                radius = r;
        }
        const elapsed = now - castStart;
        const lead = cfg.leadFraction ? castPoint * cfg.leadFraction : (cfg.leadTime || 0.25);
        const triggerAt = Math.max(cfg.minElapsed || 0, castPoint - lead);
        const epos = enemy.GetAbsOrigin();
        if (cfg.useCasterOrigin) {
            if (!inPhase || elapsed < triggerAt || elapsed > castPoint + 0.15)
                return null;
            return { center: epos, radius };
        }
        const impactAt = castPoint + impact;
        if (elapsed < triggerAt || elapsed > impactAt + 0.2)
            return null;
        if (cfg.thinkerMod && inPhase) {
            const npcs = EntitySystem.GetNPCsList();
            const lim = Math.min(npcs.length, 32);
            for (let i = 0; i < lim; i++) {
                if (npcs[i].HasModifier(cfg.thinkerMod))
                    return { center: npcs[i].GetAbsOrigin(), radius };
            }
        }
        const castRange = ab.GetCastRange() || cfg.castRangeFallback || 900;
        return { center: epos, radius: castRange + radius };
    }
    function FindPreempt(ctx, ally) {
        if (enabledPreempt.length === 0)
            return [null, 0, null];
        let bestId = null;
        let bestEnemy = null;
        let bestIdx = 0;
        let bestScore = Infinity;
        const apos = ally.GetAbsOrigin();
        const enemies = ctx.me.GetHeroesInRadius(Math.min(ctx.scanRange, 1600), Enum.TeamType.TEAM_ENEMY);
        for (let e = 0; e < enemies.length; e++) {
            const enemy = enemies[e];
            if (!AliveHero(enemy))
                continue;
            for (let p = 0; p < enabledPreempt.length; p++) {
                const pe = enabledPreempt[p];
                const zone = PreemptZone(ctx, enemy, pe.cfg, ctx.now);
                if (!zone)
                    continue;
                if (Dist2(apos, zone.center) > zone.radius)
                    continue;
                const score = PREEMPT_SCORE - pe.idx;
                if (score < bestScore) {
                    bestScore = score;
                    bestId = pe.id;
                    bestIdx = pe.idx;
                    bestEnemy = enemy;
                }
            }
        }
        return [bestId, bestIdx, bestEnemy];
    }
    function SaveReason(ctx, ally) {
        const [pid, pscore, penemy] = FindPreempt(ctx, ally);
        if (pid)
            return [`versus:${pid}:cast`, pscore, penemy];
        const [tid, tscore, tenemy] = FindThreat(ally);
        if (tid)
            return [`versus:${tid}`, tscore, tenemy];
        return [null, 0, null];
    }
    function PickScore(ally, threatIdx, reason) {
        const hpPct = ally.GetMaxHealth() > 0 ? ally.GetHealth() / ally.GetMaxHealth() : 1;
        const threat = VERSUS_THREATS[threatIdx];
        const remain = ThreatRemaining(ally, threat);
        let score = threatIdx * 1000 + hpPct * 100;
        if (reason.endsWith(':cast'))
            score += PREEMPT_SCORE;
        if (remain < 900)
            score -= Math.min(remain, 8) * 8;
        return score;
    }
    function IsGripBlockedOnAlly(ally) {
        for (let i = 0; i < GRIP_BLOCKED.length; i++) {
            if (ally.HasModifier(GRIP_BLOCKED[i]))
                return true;
        }
        return false;
    }
    function IsAllyUnderPetrify(ally) {
        return ally.HasModifier(ALLY_PETRIFY);
    }
    function GetGrip(h) { return h.GetAbility(GRIP); }
    function GetBlink(h) {
        for (const n of BLINKS) {
            const it = h.GetItem(n, true);
            if (it)
                return it;
        }
        return null;
    }
    function GripRange(h, grip) {
        if (!grip)
            return DEFAULT_GRIP_RANGE;
        const heroRange = grip.GetLevelSpecialValueFor('cast_range_heroes');
        const base = heroRange > 0 ? heroRange : (grip.GetCastRange() || DEFAULT_GRIP_RANGE);
        return base + (h.GetCastRangeBonus() || 0);
    }
    function BlinkRange(h, blink) {
        if (!blink)
            return 1200;
        return (blink.GetCastRange() || 1200) + (h.GetCastRangeBonus() || 0);
    }
    function HasEnoughMana(h, grip, manaPct) {
        if (manaPct * 100 < manaMin)
            return false;
        if (!grip)
            return false;
        const cost = grip.GetManaCost();
        if (cost > 0 && h.GetMana() < cost)
            return false;
        return true;
    }
    function CanCastGripAbility(h, grip, afterBlink = false) {
        if (!grip || grip.GetLevel() <= 0)
            return false;
        if (grip.IsInAbilityPhase())
            return false;
        if (!CanAct(h, afterBlink))
            return false;
        if (!grip.CanCast() && !grip.IsCastable(h.GetMana()))
            return false;
        return true;
    }
    function InGripRange(me, ally, gripRange) {
        return me.IsEntityInRange(ally, gripRange)
            || ally.IsPositionInRange(me.GetAbsOrigin(), gripRange);
    }
    function BlinkLandingValid(origin, pos) {
        return GridNav.IsTraversable(pos, false);
    }
    function ComputeBlinkTowardAlly(origin, allyPos, gripRange, blinkRange) {
        if (blinkRange <= 0 || gripRange <= 0)
            return null;
        const dist = Dist2(origin, allyPos);
        if (dist <= gripRange)
            return null;
        const needClose = dist - gripRange + BLINK_SAVE_MARGIN;
        if (needClose <= 0)
            return null;
        const blinkDist = Math.min(blinkRange, needClose);
        if (blinkDist <= 0)
            return null;
        const dx = allyPos.x - origin.x;
        const dy = allyPos.y - origin.y;
        const len = Math.sqrt(dx * dx + dy * dy) || 1;
        for (let step = blinkDist; step >= BLINK_SAVE_MARGIN; step -= BLINK_LANDING_STEP) {
            const landing = new Vector(origin.x + (dx / len) * step, origin.y + (dy / len) * step, origin.z);
            if (BlinkLandingValid(origin, landing))
                return landing;
        }
        return null;
    }
    function EnsurePlayer() {
        if (!player)
            player = EntitySystem.GetLocalPlayer();
        return player;
    }
    function OrderCastTarget(h, ab, target) {
        const p = EnsurePlayer();
        if (!p) {
            ab.CastTarget(target, false);
            return true;
        }
        p.PrepareUnitOrdersStructed({
            orderType: Enum.UnitOrder.DOTA_UNIT_ORDER_CAST_TARGET,
            target,
            position: target.GetAbsOrigin(),
            ability: ab,
            entity: h,
            orderIssuer: Enum.PlayerOrderIssuer.DOTA_ORDER_ISSUER_PASSED_UNIT_ONLY,
            queue: false,
            showEffects: true,
            queuePriority: Enum.QueuePriority.High,
        });
        try {
            ab.CastTarget(target, false);
        }
        catch { /* ignore */ }
        return true;
    }
    function OrderCastPosition(h, ab, pos) {
        const p = EnsurePlayer();
        if (!p) {
            ab.CastPosition(pos, false);
            return true;
        }
        p.PrepareUnitOrdersStructed({
            orderType: Enum.UnitOrder.DOTA_UNIT_ORDER_CAST_POSITION,
            position: pos,
            ability: ab,
            entity: h,
            orderIssuer: Enum.PlayerOrderIssuer.DOTA_ORDER_ISSUER_PASSED_UNIT_ONLY,
            queue: false,
            showEffects: true,
            queuePriority: Enum.QueuePriority.High,
        });
        try {
            ab.CastPosition(pos, false);
        }
        catch { /* ignore */ }
        return true;
    }
    function CanGripSave(ctx, ally, reason) {
        if (!reason.startsWith('versus:'))
            return false;
        if (!IsValidSaveAlly(ally))
            return false;
        if (IsGripBlockedOnAlly(ally))
            return false;
        if (IsAllyUnderPetrify(ally))
            return false;
        if (!HasEnoughMana(ctx.me, ctx.grip, ctx.manaPct))
            return false;
        if (!CanCastGripAbility(ctx.me, ctx.grip))
            return false;
        return InGripRange(ctx.me, ally, ctx.gripRange);
    }
    function CanBlinkGripSave(ctx, ally, reason) {
        if (!reason.startsWith('versus:'))
            return false;
        if (!useBlink || !ctx.blink)
            return false;
        if (!IsValidSaveAlly(ally))
            return false;
        if (IsGripBlockedOnAlly(ally))
            return false;
        if (IsAllyUnderPetrify(ally))
            return false;
        if (!HasEnoughMana(ctx.me, ctx.grip, ctx.manaPct))
            return false;
        if (!CanCastGripAbility(ctx.me, ctx.grip))
            return false;
        if (!ctx.blink.CanCast())
            return false;
        if (InGripRange(ctx.me, ally, ctx.gripRange))
            return false;
        return ComputeBlinkTowardAlly(ctx.origin, ally.GetAbsOrigin(), ctx.gripRange, ctx.blinkRange) !== null;
    }
    function TryGripSave(ctx, ally, reason, afterBlink = false) {
        if (!reason.startsWith('versus:'))
            return false;
        if (!IsValidSaveAlly(ally))
            return false;
        if (IsGripBlockedOnAlly(ally))
            return false;
        if (IsAllyUnderPetrify(ally))
            return false;
        if (!HasEnoughMana(ctx.me, ctx.grip, ctx.manaPct))
            return false;
        if (!CanCastGripAbility(ctx.me, ctx.grip, afterBlink))
            return false;
        if (!InGripRange(ctx.me, ally, ctx.gripRange))
            return false;
        if (!OrderCastTarget(ctx.me, ctx.grip, ally))
            return false;
        quietUntil = ctx.now + SAVE_SILENCE;
        console.log(`[EarthSpiritAutoSave] grip -> ${Clean(ally.GetUnitName())} [${reason}]`);
        return true;
    }
    function TryBlinkGripSave(ctx, ally, reason) {
        if (!CanBlinkGripSave(ctx, ally, reason) || !ctx.blink)
            return false;
        const pos = ComputeBlinkTowardAlly(ctx.origin, ally.GetAbsOrigin(), ctx.gripRange, ctx.blinkRange);
        if (!pos)
            return false;
        if (!OrderCastPosition(ctx.me, ctx.blink, pos))
            return false;
        const preempt = reason.endsWith(':cast');
        pendingBlink = {
            ally,
            reason,
            readyAfter: ctx.now + (preempt ? BLINK_AFTER_DELAY_PREEMPT : BLINK_AFTER_DELAY),
            expire: ctx.now + AFTER_BLINK_WINDOW,
        };
        console.log(`[EarthSpiritAutoSave] blink -> ${Clean(ally.GetUnitName())} [${reason}]`);
        return true;
    }
    function TrySave(ctx, ally, reason) {
        if (pendingBlink)
            return false;
        if (CanGripSave(ctx, ally, reason))
            return TryGripSave(ctx, ally, reason);
        if (CanBlinkGripSave(ctx, ally, reason))
            return TryBlinkGripSave(ctx, ally, reason);
        return false;
    }
    function ProcessPendingBlink(ctx) {
        const p = pendingBlink;
        if (!p)
            return false;
        if (ctx.now >= p.expire) {
            Dbg('blink->grip window expired');
            pendingBlink = null;
            return false;
        }
        if (ctx.now < p.readyAfter)
            return true;
        if (!AliveHero(p.ally) || !IsValidSaveAlly(p.ally)) {
            pendingBlink = null;
            return false;
        }
        if (TryGripSave(ctx, p.ally, p.reason, true)) {
            pendingBlink = null;
            return true;
        }
        return true;
    }
    function BuildCtx(h, now) {
        const grip = GetGrip(h);
        const blink = GetBlink(h);
        const gripRange = GripRange(h, grip);
        const blinkRange = BlinkRange(h, blink);
        return {
            me: h,
            now,
            origin: h.GetAbsOrigin(),
            grip,
            blink,
            gripRange,
            blinkRange,
            scanRange: Math.max(gripRange, DEFAULT_GRIP_RANGE, blinkRange + gripRange),
            manaPct: h.GetMaxMana() > 0 ? h.GetMana() / h.GetMaxMana() : 1,
        };
    }
    function SyncAllies(h) {
        if (!Engine.OnceAtByKey(ALLY_SYNC_DT, 'esas.sync'))
            return;
        const heroes = EntitySystem.GetHeroesList();
        for (let i = 0; i < heroes.length; i++) {
            const hero = heroes[i];
            if (!IsAlly(h, hero))
                continue;
            const unit = hero.GetUnitName();
            const clean = Clean(unit);
            if (!clean)
                continue;
            if (!allyNameSet[clean]) {
                allyNameSet[clean] = true;
                allyNames.push(clean);
                allyNames.sort();
            }
            allyUnit[clean] = unit;
            allyEntity[clean] = hero;
            if (allyToggle[clean] === undefined)
                IsAllyOn(clean);
        }
    }
    function Scan(ctx) {
        if (!Engine.OnceAtByKey(ALLY_SCAN_DT, 'esas.scan'))
            return cachedAllies;
        cachedAllies = [];
        const friends = ctx.me.GetHeroesInRadius(ctx.scanRange, Enum.TeamType.TEAM_FRIEND);
        const lim = Math.min(friends.length, 16);
        for (let i = 0; i < lim; i++) {
            const ally = friends[i];
            if (!IsAlly(ctx.me, ally))
                continue;
            const clean = Clean(ally.GetUnitName());
            if (!clean || !IsAllyOn(clean))
                continue;
            cachedAllies.push(ally);
        }
        return cachedAllies;
    }
    function Pick(ctx, allies) {
        let best = null;
        let bestScore = Infinity;
        let bestReason = null;
        let bestEnemy = null;
        for (let i = 0; i < allies.length; i++) {
            const ally = allies[i];
            if (!IsValidSaveAlly(ally) || IsAllyUnderPetrify(ally))
                continue;
            const [reason, threatIdx, enemy] = SaveReason(ctx, ally);
            if (!reason)
                continue;
            const score = PickScore(ally, threatIdx, reason);
            if (score < bestScore) {
                bestScore = score;
                best = ally;
                bestReason = reason;
                bestEnemy = enemy;
            }
        }
        return [best, bestReason, bestEnemy];
    }
    function AutoSave(ctx) {
        if (ctx.now < quietUntil)
            return;
        if (!Engine.OnceAtByKey(SAVE_TICK_DT, 'esas.save'))
            return;
        const allies = Scan(ctx);
        if (allies.length === 0)
            return;
        const [ally, reason, enemy] = Pick(ctx, allies);
        if (!ally || !reason)
            return;
        DbgPulse(ctx.now, `target ${Clean(ally.GetUnitName())} ${reason} caster=${enemy?.GetUnitName() || 'none'}`);
        if (!TrySave(ctx, ally, reason)) {
            DbgPulse(ctx.now, `blocked ${Clean(ally.GetUnitName())} range=${ctx.gripRange} blocked=${IsGripBlockedOnAlly(ally)}`);
        }
    }
    function ModifierMatchesThreat(modName, ally) {
        const hits = modToThreatIdx[modName];
        if (hits) {
            for (let i = 0; i < hits.length; i++) {
                const idx = hits[i];
                if (!enabledThreatIdx.includes(idx))
                    continue;
                return [idx, VERSUS_THREATS[idx].id];
            }
        }
        if (modName === 'modifier_stunned') {
            for (let k = 0; k < enabledThreatIdx.length; k++) {
                const idx = enabledThreatIdx[k];
                const t = VERSUS_THREATS[idx];
                if (t.id === 'earthshaker_echo_slam' && AllyHasStunFromAbility(ally, 'earthshaker_echo_slam'))
                    return [idx, t.id];
                if (t.id === 'centaur_hoof_stomp' && AllyHasStunFromAbility(ally, 'centaur_hoof_stomp'))
                    return [idx, t.id];
                if (t.id === 'beastmaster_primal_roar' && AllyHasStunFromAbility(ally, 'beastmaster_primal_roar'))
                    return [idx, t.id];
            }
        }
        return null;
    }
    function OnModifierThreat(entity, mod) {
        if (!enabled || !amEarthSpirit || !me)
            return;
        if (!entity.IsHero())
            return;
        const ally = entity;
        if (!IsAlly(me, ally))
            return;
        const clean = Clean(ally.GetUnitName());
        if (!clean || !IsAllyOn(clean))
            return;
        if (!IsValidSaveAlly(ally) || IsAllyUnderPetrify(ally))
            return;
        let hit = ModifierMatchesThreat(mod.GetClass(), ally);
        if (!hit) {
            for (let k = 0; k < enabledThreatIdx.length; k++) {
                const idx = enabledThreatIdx[k];
                if (AllyHasThreat(ally, VERSUS_THREATS[idx])) {
                    hit = [idx, VERSUS_THREATS[idx].id];
                    break;
                }
            }
            if (!hit)
                return;
        }
        if (GameRules.GetGameTime() < quietUntil)
            return;
        if (Input.IsInputCaptured())
            return;
        const ctx = BuildCtx(me, GameRules.GetGameTime());
        lastCtx = ctx;
        const reason = `versus:${hit[1]}`;
        Dbg(`modCreate ${hit[1]} on ${clean}`);
        TrySave(ctx, ally, reason);
    }
    // --- Panel ---
    function GetImg(unitName) {
        if (!unitName)
            return null;
        if (imgCache[unitName])
            return imgCache[unitName];
        const img = Renderer.LoadImage(HeroIcon(unitName));
        imgCache[unitName] = img;
        return img;
    }
    function InvalidateBlur() {
        blurDirty = true;
        blurKey = '';
    }
    function EnsureHeaderBlur(x, y, w, h) {
        const ix = Math.floor(x);
        const iy = Math.floor(y);
        const iw = Math.max(1, Math.ceil(w));
        const ih = Math.max(1, Math.ceil(h));
        const key = ix + ':' + iy + ':' + iw + ':' + ih;
        if (drag.on)
            return blurImg;
        if (!blurDirty && blurImg && key === blurKey)
            return blurImg;
        try {
            if (!blurTex)
                blurTex = new Texture(iw, ih);
            else {
                const [tw, th] = blurTex.GetSize();
                if (tw !== iw || th !== ih)
                    blurTex.SetSize(iw, ih);
            }
            Renderer.PushRenderTarget(blurTex);
            blurTex.Clear();
            Renderer.DrawScreenRegion(ix, iy, iw, ih, 0, 0, iw, ih);
            Renderer.PopRenderTarget();
            blurTex.ApplyBlur(14, 2);
            blurImg = blurTex.GetImage();
            blurKey = key;
            blurDirty = false;
            return blurImg;
        }
        catch {
            return null;
        }
    }
    function DrawTitle(x, y, w, h, title) {
        if (!fontTitle)
            return;
        if (titleW <= 0 || titleH <= 0) {
            const sz = fontTitle.GetTextSize(title);
            titleW = sz[0];
            titleH = sz[1];
        }
        const tx = Math.floor(x + (w - titleW) * 0.5);
        const ty = Math.floor(y + (h - titleH) * 0.5);
        Renderer.SetDrawColor(0, 0, 0, 90);
        fontTitle.DrawText(tx + 1, ty + 1, title);
        Renderer.SetDrawColor(248, 250, 253, 255);
        fontTitle.DrawText(tx, ty, title);
    }
    function DrawHeader(x, y, w, h) {
        const ix = Math.floor(x);
        const iy = Math.floor(y);
        const iw = Math.floor(w);
        const ih = Math.floor(h);
        const accentH = Math.max(2, Math.floor(2.5 * ratio));
        const bodyY = iy + accentH;
        const bodyH = Math.max(1, ih - accentH);
        const glass = EnsureHeaderBlur(ix, bodyY, iw, bodyH);
        if (glass) {
            Renderer.SetDrawColor(255, 255, 255, 160);
            Renderer.DrawImage(glass, ix, bodyY, iw, bodyH);
        }
        Renderer.SetDrawColor(16, 18, 24, 150);
        Renderer.DrawFilledRect(ix, bodyY, iw, bodyH);
        Renderer.SetDrawColor(255, 45, 120, 255);
        Renderer.DrawFilledRect(ix, iy, iw, accentH);
    }
    function AllyThreatened(ctx, ally) {
        const [reason] = SaveReason(ctx, ally);
        return !!reason;
    }
    function DrawPanel() {
        if (!drawPanel || !amEarthSpirit || allyNames.length === 0 || !fontTitle)
            return;
        const s = ratio;
        const padX = Math.floor(18 * s);
        const headerH = Math.floor(40 * s);
        const cell = Math.floor(36 * s);
        const gap = Math.floor(8 * s);
        const iconR = Math.floor(6 * s);
        const bodyGap = Math.floor(10 * s);
        const border = Math.max(2, Math.floor(2 * s));
        const threatBorder = Math.max(2, Math.floor(2.5 * s));
        const n = allyNames.length;
        const rowW = n * cell + Math.max(0, n - 1) * gap;
        const title = T({
            en: 'Auto Save',
            ru: 'Автосейв',
            cn: '自动救援',
            es: 'Autoguardado',
            id: 'Simpan Otomatis',
            fil: 'Auto Save',
            pt: 'Salvamento Auto',
        });
        if (titleW <= 0 || title !== lastPanelTitle) {
            const sz = fontTitle.GetTextSize(title);
            titleW = sz[0];
            titleH = sz[1];
            lastPanelTitle = title;
        }
        const width = Math.floor(Math.max(padX * 2 + titleW + 12 * s, padX * 2 + rowW, 168 * s));
        const totalH = headerH + bodyGap + cell;
        let x = Math.max(8, Math.min(screenW - width - 8, panelX));
        let y = Math.max(8, Math.min(screenH - totalH - 8, panelY));
        x = Math.floor(x);
        y = Math.floor(y);
        const [mx, my] = Input.GetCursorPos();
        const down = Input.IsKeyDown(Enum.ButtonCode.MOUSE_LEFT);
        const click = down && !mouseWasDown;
        const overHead = Input.IsCursorInRect(x, y, width, headerH);
        if (click && overHead && !Input.IsInputCaptured()) {
            drag.on = true;
            drag.ox = mx - x;
            drag.oy = my - y;
        }
        else if (!down) {
            if (drag.on) {
                panelXOpt.SetValue(Math.floor(panelX));
                panelYOpt.SetValue(Math.floor(panelY));
                Config.WriteInt(CFG, 'panel_x', Math.floor(panelX));
                Config.WriteInt(CFG, 'panel_y', Math.floor(panelY));
                InvalidateBlur();
            }
            drag.on = false;
        }
        if (drag.on) {
            panelX = Math.max(8, Math.min(screenW - width - 8, mx - drag.ox));
            panelY = Math.max(8, Math.min(screenH - totalH - 8, my - drag.oy));
            x = Math.floor(Math.max(8, Math.min(screenW - width - 8, panelX)));
            y = Math.floor(Math.max(8, Math.min(screenH - totalH - 8, panelY)));
        }
        if (wasDragging && !drag.on)
            InvalidateBlur();
        wasDragging = drag.on;
        const clicked = click && !Input.IsInputCaptured() && !drag.on;
        mouseWasDown = down;
        const panelCtx = lastCtx || (me ? BuildCtx(me, GameRules.GetGameTime()) : null);
        Renderer.PushDrawPriority(50);
        DrawHeader(x, y, width, headerH);
        DrawTitle(x, y, width, headerH, title);
        const startX = Math.floor(x + (width - rowW) * 0.5);
        const rowY = Math.floor(y + headerH + bodyGap);
        for (let i = 0; i < n; i++) {
            const clean = allyNames[i];
            const cx = startX + i * (cell + gap);
            const on = IsAllyOn(clean);
            const img = GetImg(allyUnit[clean] || '');
            const hover = Input.IsCursorInRect(cx, rowY, cell, cell);
            const ent = allyEntity[clean];
            const threatened = !!(panelCtx && ent && on && AllyThreatened(panelCtx, ent));
            if (img) {
                Renderer.SetDrawColor(255, 255, 255, on ? 255 : 110);
                Renderer.DrawImage(img, cx, rowY, cell, cell, iconR, Enum.RoundCorners.All);
            }
            else {
                Renderer.SetDrawColor(22, 24, 30, on ? 220 : 120);
                Renderer.DrawFilledRect(cx, rowY, cell, cell, iconR, Enum.RoundCorners.All);
            }
            if (threatened) {
                Renderer.SetDrawColor(255, 90, 60, 255);
                Renderer.DrawOutlineRect(cx, rowY, cell, cell, iconR, Enum.RoundCorners.All, threatBorder, Enum.OutlineType.Outside);
            }
            else if (on) {
                Renderer.SetDrawColor(255, 45, 120, 255);
                Renderer.DrawOutlineRect(cx, rowY, cell, cell, iconR, Enum.RoundCorners.All, border, Enum.OutlineType.Outside);
            }
            else if (hover) {
                Renderer.SetDrawColor(255, 255, 255, 90);
                Renderer.DrawOutlineRect(cx, rowY, cell, cell, iconR, Enum.RoundCorners.All, 1, Enum.OutlineType.Outside);
            }
            if (hover) {
                Renderer.SetDrawColor(255, 255, 255, 24);
                Renderer.DrawFilledRect(cx, rowY, cell, cell, iconR, Enum.RoundCorners.All);
            }
            if (hover && clicked)
                SetAllyOn(clean, !on);
        }
        Renderer.PopDrawOptions();
    }
    function LoadPanelPos() {
        const x = Config.ReadInt(CFG, 'panel_x', -1);
        const y = Config.ReadInt(CFG, 'panel_y', -1);
        if (x >= 0)
            panelX = x;
        if (y >= 0)
            panelY = y;
    }
    function RefreshFonts(h) {
        ratio = h / 1080;
        const size = Math.max(17, Math.floor(19 * ratio));
        fontTitle = new Font('Segoe UI', {
            Size: size,
            Weight: 600,
            OpticalSize: Math.min(144, Math.max(14, size)),
            Width: 100,
            spacingEM: 0.02,
        });
        titleW = 0;
        titleH = 0;
        lastPanelTitle = '';
        InvalidateBlur();
    }
    function RefreshLocal() {
        me = EntitySystem.GetLocalHero();
        player = EntitySystem.GetLocalPlayer();
        amEarthSpirit = IsEarthSpirit(me);
    }
    function TickUpdate() {
        if (!Engine.IsInGame())
            return;
        const now = GameRules.GetGameTime();
        if (!me || !amEarthSpirit) {
            if (!Engine.OnceAtByKey(LOCAL_REFRESH_DT, 'esas.local'))
                return;
            RefreshLocal();
            if (!amEarthSpirit)
                return;
        }
        if (!enabled)
            return;
        SyncAllies(me);
        if (Input.IsInputCaptured())
            return;
        const ctx = BuildCtx(me, now);
        lastCtx = ctx;
        if (ProcessPendingBlink(ctx))
            return;
        if (!CanAct(me))
            return;
        AutoSave(ctx);
    }
    EarthSpiritAutoSave.OnScriptLoad = () => {
        LoadPanelPos();
        const [w, h] = Renderer.GetScreenSize();
        screenW = w;
        screenH = h;
        RefreshFonts(h);
        if (Engine.IsInGame())
            RefreshLocal();
        console.log('[EarthSpiritAutoSave] loaded');
    };
    EarthSpiritAutoSave.OnGameStart = () => {
        RefreshLocal();
        quietUntil = -1e9;
        pendingBlink = null;
    };
    EarthSpiritAutoSave.OnGameEnd = () => {
        allyNames.length = 0;
        for (const k of Object.keys(allyNameSet))
            delete allyNameSet[k];
        for (const k of Object.keys(allyEntity))
            delete allyEntity[k];
        cachedAllies = [];
        pendingBlink = null;
        lastCtx = null;
        me = null;
        player = null;
        amEarthSpirit = false;
    };
    EarthSpiritAutoSave.OnScreenSizeChange = (w, h) => {
        screenW = w;
        screenH = h;
        RefreshFonts(h);
        InvalidateBlur();
    };
    EarthSpiritAutoSave.OnModifierCreate = OnModifierThreat;
    EarthSpiritAutoSave.OnUpdate = TickUpdate;
    EarthSpiritAutoSave.OnDraw = () => {
        if (!Engine.IsInGame() || !enabled || !amEarthSpirit)
            return;
        DrawPanel();
    };
    RegisterScript(EarthSpiritAutoSave, 'Earth Spirit Auto Save');
})(earthSpiritAutoSave || (earthSpiritAutoSave = {}));

/******/ })()
;