/**
 * Tusk Auto Save
 * Script by 花曇り hanagumori
 */
/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/*!*******************************!*\
  !*** ./src/tusk_auto_save.ts ***!
  \*******************************/

/**
 * Tusk Auto Save — Melonity V2
 * Versus saves: Snowball on enemy, then pick up ally while rolling.
 * by 花曇り hanagumori
 */
let TuskAutoSave = {};
var tuskAutoSave;
(function (tuskAutoSave) {
    const PATH = ['Heroes', 'Strength', 'Tusk', 'Auto Save'];
    const CFG = 'tusk_auto_save';
    const HERO = 'npc_dota_hero_tusk';
    const SNOWBALL = 'tusk_snowball';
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
        Menu.SetPathLocale(PATH, 'ru', ['Герои', 'Сила', 'Tusk', 'Auto Save']);
        Menu.SetPathLocale(PATH, 'cn', ['英雄', '力量', 'Tusk', 'Auto Save']);
        Menu.SetPathLocale(PATH, 'es', ['Héroes', 'Fuerza', 'Tusk', 'Auto Save']);
    }
    const ALLY_SCAN_DT = 0.25;
    const ALLY_SYNC_DT = 1.25;
    const SAVE_TICK_DT = 0.12;
    const LOCAL_REFRESH_DT = 0.5;
    const PENDING_SEEK_DT = 0.05;
    const DEBUG_DT = 1.0;
    const DEFAULT_RANGE = 1250;
    const GATHER_DEFAULT = 325;
    const BLINK_DELAY = 0.45;
    const BLINK_DELAY_PREEMPT = 0.2;
    const AFTER_BLINK_WINDOW = 2.2;
    const SAVE_SILENCE = 1.5;
    const SB_EXPIRE = 4.0;
    const SB_CAST_TIMEOUT = 0.9;
    const PICKUP_DT = 0.08;
    const PICKUP_MAX = 16;
    const CHRONO_R = 500;
    const CHRONO_MARGIN = 75;
    const PREEMPT_SCORE = -500;
    const HERO_BIAS = -500;
    const CREEP_BIAS = 250;
    const BLINKS = ['item_blink', 'item_overwhelming_blink', 'item_swift_blink', 'item_arcane_blink'];
    const IN_BALL = ['modifier_tusk_snowball_movement', 'modifier_tusk_snowball', 'modifier_tusk_snowball_visible'];
    const EXCLUDE = { npc_dota_warlock_golem: true };
    const VERSUS_THREATS = [
        { id: 'tidehunter_ravage', mods: ['modifier_tidehunter_ravage'], default: true },
        { id: 'enigma_black_hole', mods: ['modifier_enigma_black_hole_pull'], default: true },
        { id: 'faceless_void_chronosphere', mods: ['modifier_faceless_void_chronosphere_freeze'], default: true },
        { id: 'magnataur_reverse_polarity', mods: ['modifier_magnataur_reverse_polarity'], default: true },
        { id: 'axe_berserkers_call', mods: ['modifier_axe_berserkers_call'], default: true },
        { id: 'legion_commander_duel', mods: ['modifier_legion_commander_duel'], default: true },
        { id: 'winter_wyvern_winters_curse', mods: ['modifier_winter_wyvern_winters_curse'], default: true },
        { id: 'earthshaker_echo_slam', mods: ['modifier_earthshaker_fissure_stun'], default: true },
        { id: 'earthshaker_fissure', mods: ['modifier_earthshaker_fissure_stun'], default: false },
        { id: 'nevermore_requiem', mods: ['modifier_nevermore_requiem_fear', 'modifier_nevermore_requiem_slow'], default: true },
        { id: 'warlock_rain_of_chaos', mods: [], default: true },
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
        { id: 'kunkka_ghostship', mods: ['modifier_kunkka_ghostship_knockout'], default: true },
        { id: 'kunkka_torrent', mods: ['modifier_kunkka_torrent'], default: false },
        { id: 'spirit_breaker_charge_of_darkness', mods: ['modifier_spirit_breaker_charge_of_darkness'], default: true },
        { id: 'spirit_breaker_nether_strike', mods: ['modifier_spirit_breaker_nether_strike_stun'], default: false },
        { id: 'tusk_snowball', mods: ['modifier_tusk_snowball_movement'], default: true },
        { id: 'windrunner_shackleshot', mods: ['modifier_windrunner_shackleshot_stun'], default: true },
        { id: 'brewmaster_storm_cyclone', mods: ['modifier_brewmaster_storm_cyclone'], default: true },
        { id: 'invoker_cold_snap', mods: ['modifier_invoker_cold_snap'], default: true },
        { id: 'marci_grapple', mods: ['modifier_marci_grapple_stun'], default: false },
        { id: 'snapfire_firesnap_cookie', mods: ['modifier_snapfire_firesnap_cookie_stun'], default: false },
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
        { id: 'chaos_knight_chaos_bolt', mods: ['modifier_chaos_knight_chaos_bolt', 'modifier_chaos_knight_chaos_bolt_stun'], default: true },
        { id: 'centaur_hoof_stomp', mods: ['modifier_centaur_hoof_stomp_stun'], default: true },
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
        warlock_rain_of_chaos: {
            ability: 'warlock_rain_of_chaos',
            defaultCastPoint: 0.5,
            impactDelaySpecial: 'stun_delay',
            defaultImpactDelay: 0.5,
            radiusSpecial: 'aoe',
            defaultRadius: 600,
            castRangeFallback: 900,
            leadTime: 0.2,
            thinkerMod: 'modifier_warlock_rain_of_chaos_thinker',
        },
    };
    function VersusIcon(id) {
        if (id.startsWith('item_'))
            return `panorama/images/items/${id.slice(5)}_png.vtex_c`;
        return `panorama/images/spellicons/${id}_png.vtex_c`;
    }
    function HeroIcon(unitName) {
        return `panorama/images/heroes/${unitName}_png.vtex_c`;
    }
    // --- Menu ---
    Menu.SetImage(PATH, VersusIcon(SNOWBALL));
    applyNameLocales(Menu.AddLabel(PATH, 'Tusk Auto Save').MergeWithNext(), { en: 'Tusk Auto Save', ru: 'Tusk Auto Save', cn: 'Tusk Auto Save', es: 'Tusk Auto Save', id: 'Tusk Auto Save', pt: 'Tusk Auto Save' });
    let enabled = applyTipLocales(applyNameLocales(Menu.AddToggle(PATH, 'Enable', false)
        .SetGeneral(true)
        .MergeWithNext()
        .OnChange(s => { enabled = s.newValue; }), {
        en: 'Enable', ru: 'Включить', cn: '启用', es: 'Activar',
        id: 'Aktifkan', pt: 'Ativar',
    }), {
        en: 'Auto-save allies: Snowball enemy, then pick up ally.',
        ru: 'Автосейв: Snowball во врага, затем подбор союзника.',
        cn: '自动救援：对敌人释放雪球，再接起队友。',
        es: 'Autoguardado: Snowball al enemigo y recoges al aliado.',
        id: 'Auto-save: Snowball ke musuh, lalu ambil ally.',
        pt: 'Auto-save: Snowball no inimigo e pegue o aliado.',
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
    versusOpt.OnChange(s => {
        versusOn = s.newValue;
        RebuildEnabledThreats();
    });
    let manaMin = applyNameLocales(Menu.AddSlider(PATH, 'Min Mana %', 0, 100, 15, 1)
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
        en: 'Blink / HUD panel / debug log.',
        ru: 'Blink / панель HUD / debug-лог.',
        cn: 'Blink / HUD 面板 / 调试日志。',
        es: 'Blink / panel HUD / log de debug.',
        id: 'Blink / panel HUD / log debug.',
        pt: 'Blink / painel HUD / log de debug.',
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
    const [sw0, sh0] = Renderer.GetScreenSize();
    const panelXOpt = Menu.AddSlider(PATH, 'HUD X', 0, Math.max(800, sw0), 220, 1).SetHidden(true);
    const panelYOpt = Menu.AddSlider(PATH, 'HUD Y', 0, Math.max(600, sh0), 180, 1).SetHidden(true);
    let panelX = panelXOpt.GetValue();
    let panelY = panelYOpt.GetValue();
    panelXOpt.OnChange(s => { panelX = s.newValue; });
    panelYOpt.OnChange(s => { panelY = s.newValue; });
    let me = null;
    let player = null;
    let ratio = 1;
    let fontTitle;
    let lastScan = -1e9;
    let lastSync = -1e9;
    let lastSaveTick = -1e9;
    let lastLocalRefresh = -1e9;
    let lastPendingSeek = -1e9;
    let lastDebug = -1e9;
    let quietUntil = -1e9;
    let cachedAllies = [];
    const allyNames = [];
    const allyNameSet = {};
    const allyUnit = {};
    const allyToggle = {};
    const imgCache = {};
    let pendingBlink = null;
    let activeSave = null;
    let mouseWasDown = false;
    const drag = { on: false, ox: 0, oy: 0 };
    let screenW = sw0;
    let screenH = sh0;
    let titleW = 0;
    let titleH = 0;
    let lastPanelTitle = '';
    let amTusk = false;
    let enabledThreatIdx = [];
    let enabledPreempt = [];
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
        console.log('[TuskAutoSave] ' + msg);
    }
    function DbgPulse(now, msg) {
        if (!debugOn || now - lastDebug < DEBUG_DT)
            return;
        lastDebug = now;
        console.log('[TuskAutoSave] ' + msg);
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
    function IsTusk(h) {
        return !!h && h.GetUnitName() === HERO;
    }
    function IsAlly(h, ally) {
        return AliveHero(ally) && ally !== h && ally.IsSameTeam(h);
    }
    function Rolling(h) {
        return h.HasModifier('modifier_tusk_snowball') || h.HasModifier('modifier_tusk_snowball_visible');
    }
    function CanAct(h) {
        if (!AliveHero(h))
            return false;
        if (h.HasState(Enum.ModifierState.MODIFIER_STATE_STUNNED))
            return false;
        if (h.HasState(Enum.ModifierState.MODIFIER_STATE_SILENCED))
            return false;
        if (h.IsChannellingAbility())
            return false;
        if (Rolling(h))
            return false;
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
    function GetSnowball(h) { return h.GetAbility(SNOWBALL); }
    function GetBlink(h) {
        for (const n of BLINKS) {
            const it = h.GetItem(n, true);
            if (it)
                return it;
        }
        return null;
    }
    function SnowballRange(h, ab) {
        if (!ab)
            return DEFAULT_RANGE;
        const special = ab.GetLevelSpecialValueFor('snowball_cast_range');
        const base = special > 0 ? special : (ab.GetCastRange() || DEFAULT_RANGE);
        return base + (h.GetCastRangeBonus() || 0);
    }
    function GatherRadius(ab) {
        if (!ab)
            return GATHER_DEFAULT;
        for (const k of ['snowball_gather_radius', 'gather_radius', 'radius']) {
            const r = ab.GetLevelSpecialValueFor(k);
            if (r > 0)
                return r;
        }
        return GATHER_DEFAULT;
    }
    function BlinkRange(h, blink) {
        if (!blink)
            return 1200;
        return (blink.GetCastRange() || 1200) + (h.GetCastRangeBonus() || 0);
    }
    function CanCastSnowball(h, ab, afterBlink = false) {
        if (!ab || ab.GetLevel() <= 0)
            return false;
        if (ab.IsInAbilityPhase())
            return false;
        if (!ab.CanCast())
            return false;
        if (h.HasState(Enum.ModifierState.MODIFIER_STATE_SILENCED))
            return false;
        if (h.HasState(Enum.ModifierState.MODIFIER_STATE_STUNNED))
            return false;
        if (!afterBlink) {
            if (h.IsChannellingAbility())
                return false;
            if (Rolling(h))
                return false;
        }
        return true;
    }
    // --- Threat detection ---
    function AllyHasThreat(ally, threat) {
        for (let i = 0; i < threat.mods.length; i++) {
            if (ally.HasModifier(threat.mods[i]))
                return true;
        }
        if (threat.id === 'beastmaster_primal_roar') {
            return ally.HasModifier('modifier_beastmaster_primal_roar_push')
                || ally.HasModifier('modifier_beastmaster_primal_roar_slow');
        }
        return false;
    }
    function ThreatSource(ally, threat) {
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
    function FindThreat(ally) {
        for (let k = 0; k < enabledThreatIdx.length; k++) {
            const i = enabledThreatIdx[k];
            const t = VERSUS_THREATS[i];
            if (t.mods.length === 0)
                continue;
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
            if (!inPhase || elapsed < triggerAt || elapsed > castPoint + 0.1)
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
        let bestScore = Infinity;
        const apos = ally.GetAbsOrigin();
        const enemies = ctx.me.GetHeroesInRadius(Math.min(ctx.scanRange, 1400), Enum.TeamType.TEAM_ENEMY);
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
                    bestEnemy = enemy;
                }
            }
        }
        return [bestId, bestScore, bestEnemy];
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
    function AllyHazard(ally) {
        const mod = ally.GetModifier('modifier_faceless_void_chronosphere_freeze');
        if (!mod)
            return null;
        let center = null;
        const caster = ModCaster(mod);
        if (caster)
            center = caster.GetAbsOrigin();
        if (!center)
            center = ally.GetAbsOrigin();
        let r = mod.GetAuraRadius();
        if (!(r > 0))
            r = CHRONO_R;
        return { center, radius: r + CHRONO_MARGIN };
    }
    function InHazard(pos, hz) {
        return !!(hz && Dist2(pos, hz.center) < hz.radius);
    }
    /** Landing inside gather; prefer snowball range to threat caster. */
    function IsValidLand(pos, allyPos, gather, hz, preferred, sbRange, needSnowball) {
        if (InHazard(pos, hz))
            return false;
        if (Dist2(pos, allyPos) > gather - 20)
            return false;
        if (needSnowball && preferred && Dist2(pos, preferred.GetAbsOrigin()) > sbRange - 40)
            return false;
        return true;
    }
    /** Tight point near ally, biased toward preferred enemy. */
    function IdealLandPos(allyPos, preferred, origin, landDist) {
        let dx;
        let dy;
        if (preferred) {
            const ep = preferred.GetAbsOrigin();
            dx = ep.x - allyPos.x;
            dy = ep.y - allyPos.y;
        }
        else {
            dx = origin.x - allyPos.x;
            dy = origin.y - allyPos.y;
        }
        const len = Math.sqrt(dx * dx + dy * dy) || 1;
        return new Vector(allyPos.x + (dx / len) * landDist, allyPos.y + (dy / len) * landDist, allyPos.z);
    }
    function ScanBlinkLine(origin, target, blinkR, allyPos, gather, hz, preferred, sbRange, needSnowball) {
        const dx = target.x - origin.x;
        const dy = target.y - origin.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const maxD = Math.min(blinkR, dist);
        for (let step = maxD; step >= 60; step -= 35) {
            const cand = new Vector(origin.x + (dx / dist) * step, origin.y + (dy / dist) * step, origin.z);
            if (IsValidLand(cand, allyPos, gather, hz, preferred, sbRange, needSnowball))
                return cand;
        }
        return null;
    }
    function BlinkToward(origin, allyPos, gather, blinkR, ally, preferred, sbRange) {
        if (blinkR <= 0 || gather <= 0)
            return null;
        const hz = AllyHazard(ally);
        const landDist = Math.min(95, Math.max(55, gather * 0.28));
        if (IsValidLand(origin, allyPos, gather, hz, preferred, sbRange, !!preferred)
            && Dist2(origin, allyPos) <= landDist + 50)
            return null;
        let ideal = IdealLandPos(allyPos, preferred, origin, landDist);
        if (hz && InHazard(ideal, hz)) {
            const cx = hz.center.x;
            const cy = hz.center.y;
            let bestRim = null;
            let bestScore = Infinity;
            for (let a = 0; a < 28; a++) {
                const ang = (a / 28) * Math.PI * 2;
                const rim = new Vector(cx + Math.cos(ang) * (hz.radius + 35), cy + Math.sin(ang) * (hz.radius + 35), allyPos.z);
                if (!IsValidLand(rim, allyPos, gather, hz, preferred, sbRange, false))
                    continue;
                const score = Dist2(rim, preferred ? preferred.GetAbsOrigin() : origin)
                    + Dist2(rim, allyPos) * 0.25;
                if (score < bestScore) {
                    bestScore = score;
                    bestRim = rim;
                }
            }
            if (bestRim)
                ideal = bestRim;
        }
        if (IsValidLand(origin, allyPos, gather, hz, preferred, sbRange, !!preferred)
            && Dist2(origin, ideal) < 70)
            return null;
        if (Dist2(origin, ideal) <= blinkR
            && IsValidLand(ideal, allyPos, gather, hz, preferred, sbRange, !!preferred))
            return ideal;
        let hit = ScanBlinkLine(origin, ideal, blinkR, allyPos, gather, hz, preferred, sbRange, !!preferred);
        if (hit)
            return hit;
        const toAlly = Dist2(origin, allyPos);
        const need = Math.max(0, toAlly - landDist);
        if (need > 0) {
            const dx = allyPos.x - origin.x;
            const dy = allyPos.y - origin.y;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            const step = Math.min(blinkR, need);
            const cand = new Vector(origin.x + (dx / len) * step, origin.y + (dy / len) * step, origin.z);
            if (IsValidLand(cand, allyPos, gather, hz, preferred, sbRange, !!preferred))
                return cand;
            hit = ScanBlinkLine(origin, allyPos, blinkR, allyPos, gather, hz, preferred, sbRange, !!preferred);
            if (hit)
                return hit;
        }
        hit = ScanBlinkLine(origin, ideal, blinkR, allyPos, gather, hz, preferred, sbRange, false);
        return hit ?? ScanBlinkLine(origin, allyPos, blinkR, allyPos, gather, hz, preferred, sbRange, false);
    }
    // --- Orders ---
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
        const isTree = target.IsTree && target.IsTree();
        p.PrepareUnitOrdersStructed({
            orderType: isTree
                ? Enum.UnitOrder.DOTA_UNIT_ORDER_CAST_TARGET_TREE
                : Enum.UnitOrder.DOTA_UNIT_ORDER_CAST_TARGET,
            target,
            ability: ab,
            entity: h,
            orderIssuer: Enum.PlayerOrderIssuer.DOTA_ORDER_ISSUER_PASSED_UNIT_ONLY,
            queue: false,
            showEffects: true,
            queuePriority: Enum.QueuePriority.High,
        });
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
        return true;
    }
    function PickupAlly(h, ally) {
        const p = EnsurePlayer();
        if (!p)
            return false;
        p.PrepareUnitOrdersStructed({
            orderType: Enum.UnitOrder.DOTA_UNIT_ORDER_ATTACK_TARGET,
            target: ally,
            position: ally.GetAbsOrigin(),
            entity: h,
            orderIssuer: Enum.PlayerOrderIssuer.DOTA_ORDER_ISSUER_PASSED_UNIT_ONLY,
            queue: false,
            showEffects: true,
            queuePriority: Enum.QueuePriority.High,
        });
        // Fallback
        p.AttackTarget(h, ally, false);
        return true;
    }
    function Excluded(unit) {
        const n = unit.GetUnitName() || '';
        return !!EXCLUDE[n] || n.includes('warlock_golem');
    }
    function BlockedSnowball(h, unit, range) {
        if (Dist2(h.GetAbsOrigin(), unit.GetAbsOrigin()) > range + 50)
            return true;
        if (unit.IsDormant())
            return true;
        if (unit.HasState(Enum.ModifierState.MODIFIER_STATE_INVULNERABLE))
            return true;
        if (unit.HasState(Enum.ModifierState.MODIFIER_STATE_OUT_OF_GAME))
            return true;
        // Magic immune often blocks snowball — skip unless we have no other target later
        if (unit.HasState(Enum.ModifierState.MODIFIER_STATE_MAGIC_IMMUNE))
            return true;
        return false;
    }
    function ValidEnemy(h, unit) {
        if (!unit || unit === h || !unit.IsAlive())
            return false;
        if (unit.IsSameTeam(h))
            return false;
        if (unit.IsIllusion() && unit.IsHero())
            return false;
        if (Excluded(unit))
            return false;
        return true;
    }
    function TreeNear(ctx, ally) {
        const apos = ally.GetAbsOrigin();
        const nearR = Math.min(380, GatherRadius(ctx.snowball) + 120);
        const trees = ally.GetTreesInRadius(nearR, true);
        let best = null;
        let bestD = Infinity;
        const lim = Math.min(trees.length, 24);
        for (let i = 0; i < lim; i++) {
            const t = trees[i];
            if (!ctx.me.IsEntityInRange(t, ctx.sbRange))
                continue;
            const d = Dist2(t.GetAbsOrigin(), apos);
            if (d < bestD) {
                bestD = d;
                best = t;
            }
        }
        return best;
    }
    function FindBallTarget(ctx, ally, preferred) {
        const range = ctx.sbRange;
        if (range <= 0)
            return null;
        const origin = ctx.origin;
        if (preferred && ValidEnemy(ctx.me, preferred) && !BlockedSnowball(ctx.me, preferred, range))
            return preferred;
        const apos = ally.GetAbsOrigin();
        let best = null;
        let bestScore = Infinity;
        const consider = (unit, bias) => {
            if (!ValidEnemy(ctx.me, unit) || BlockedSnowball(ctx.me, unit, range))
                return;
            const d = Dist2(unit.GetAbsOrigin(), apos) + bias;
            if (d < bestScore) {
                bestScore = d;
                best = unit;
            }
        };
        const heroes = ctx.me.GetHeroesInRadius(range + 80, Enum.TeamType.TEAM_ENEMY);
        const hLim = Math.min(heroes.length, 16);
        for (let i = 0; i < hLim; i++)
            consider(heroes[i], HERO_BIAS);
        if (!best) {
            const creeps = ctx.me.GetUnitsInRadius(range + 80, Enum.TeamType.TEAM_ENEMY);
            const cLim = Math.min(creeps.length, 24);
            for (let i = 0; i < cLim; i++) {
                const u = creeps[i];
                if (!u.IsHero())
                    consider(u, CREEP_BIAS);
            }
        }
        if (best)
            return best;
        if (preferred && ValidEnemy(ctx.me, preferred) && Dist2(origin, preferred.GetAbsOrigin()) <= range + 80)
            return preferred;
        const tree = TreeNear(ctx, ally);
        if (tree && Dist2(origin, tree.GetAbsOrigin()) <= range + 80)
            return tree;
        return null;
    }
    function InGather(ctx, ally) {
        return ctx.me.IsEntityInRange(ally, GatherRadius(ctx.snowball));
    }
    function StartSave(ctx, ally, reason, preferred, afterBlink = false) {
        if (!ctx.snowball) {
            console.warn('[TuskAutoSave] no snowball ability');
            return false;
        }
        if (!CanCastSnowball(ctx.me, ctx.snowball, afterBlink)) {
            Dbg('skip: snowball not castable');
            return false;
        }
        const enemy = FindBallTarget(ctx, ally, preferred);
        if (!enemy) {
            console.warn('[TuskAutoSave] no snowball target in range ' + ctx.sbRange);
            return false;
        }
        const preCd = ctx.snowball.GetCooldown();
        OrderCastTarget(ctx.me, ctx.snowball, enemy);
        try {
            ctx.snowball.CastTarget(enemy, false);
        }
        catch { /* ignore */ }
        activeSave = {
            ally, enemy, preferred, reason,
            phase: 'cast',
            expire: ctx.now + SB_EXPIRE,
            castExpire: ctx.now + SB_CAST_TIMEOUT,
            preCd,
            lastPickup: -1e9,
            tries: 0,
            recastAt: ctx.now + 0.15,
        };
        const label = enemy.IsNPC() ? enemy.GetUnitName() : 'tree';
        console.log(`[TuskAutoSave] snowball -> ${label} for ${Clean(ally.GetUnitName())} [${reason}]`);
        return true;
    }
    function PickupWindow(ctx) {
        if (Rolling(ctx.me))
            return true;
        if (ctx.snowball && ctx.snowball.IsInAbilityPhase())
            return true;
        return false;
    }
    function CastAccepted(ctx, active) {
        if (PickupWindow(ctx))
            return true;
        return ctx.snowball.GetCooldown() > (active.preCd || 0) + 0.05;
    }
    function AllyInBall(ally, h) {
        for (const n of IN_BALL) {
            if (!ally.HasModifier(n))
                continue;
            const mod = ally.GetModifier(n);
            const caster = mod ? ModCaster(mod) : null;
            if (caster && caster !== h)
                return false;
            return true;
        }
        return false;
    }
    function ProcessActive(ctx) {
        const a = activeSave;
        if (!a)
            return false;
        if (ctx.now >= a.expire) {
            Dbg('expire pickup');
            activeSave = null;
            return false;
        }
        if (!AliveHero(a.ally)) {
            activeSave = null;
            return false;
        }
        if (AllyInBall(a.ally, ctx.me)) {
            quietUntil = ctx.now + SAVE_SILENCE;
            console.log('[TuskAutoSave] picked up ' + Clean(a.ally.GetUnitName()));
            activeSave = null;
            return true;
        }
        if (a.phase === 'cast') {
            if (a.recastAt && ctx.now >= a.recastAt && ctx.snowball && a.enemy) {
                a.recastAt = 0;
                if (CanCastSnowball(ctx.me, ctx.snowball, true)) {
                    OrderCastTarget(ctx.me, ctx.snowball, a.enemy);
                    Dbg('re-issue snowball cast');
                }
            }
            if (CastAccepted(ctx, a)) {
                a.phase = 'pickup';
                a.lastPickup = ctx.now - PICKUP_DT;
                a.tries = 0;
                Dbg('phase pickup');
                if (InGather(ctx, a.ally) || Rolling(ctx.me)) {
                    a.tries = 1;
                    a.lastPickup = ctx.now;
                    PickupAlly(ctx.me, a.ally);
                }
            }
            else if (ctx.now >= a.castExpire) {
                console.warn('[TuskAutoSave] snowball cast did not start');
                quietUntil = ctx.now + SAVE_SILENCE;
                activeSave = null;
                return false;
            }
            else
                return true;
        }
        if (a.phase === 'pickup') {
            if (!PickupWindow(ctx) && !Rolling(ctx.me) && ctx.snowball && ctx.snowball.GetCooldown() > 0.15) {
                if (a.tries > 0) {
                    console.warn('[TuskAutoSave] snowball ended before pickup');
                    quietUntil = ctx.now + SAVE_SILENCE;
                    activeSave = null;
                    return false;
                }
            }
            if (!InGather(ctx, a.ally) && (Rolling(ctx.me) || PickupWindow(ctx)))
                try {
                    ctx.me.MoveTo(a.ally.GetAbsOrigin(), false, false);
                }
                catch { /* ignore */ }
            if (ctx.now - a.lastPickup >= PICKUP_DT && a.tries < PICKUP_MAX) {
                if (InGather(ctx, a.ally) || Rolling(ctx.me)) {
                    a.tries++;
                    a.lastPickup = ctx.now;
                    PickupAlly(ctx.me, a.ally);
                    Dbg(`pickup try ${a.tries}`);
                }
                else {
                    DbgPulse(ctx.now, 'ally outside gather for pickup');
                }
            }
            return true;
        }
        return true;
    }
    function BlinkReady(ctx, p) {
        if (ctx.now < p.ready)
            return false;
        // Wait until blink cast finished
        if (ctx.blink && ctx.blink.IsInAbilityPhase())
            return false;
        if (p.pos) {
            const d = Dist2(ctx.me.GetAbsOrigin(), p.pos);
            if (d > 350 && ctx.now < p.ready + 0.35)
                return false;
        }
        return true;
    }
    function ProcessPending(ctx) {
        const p = pendingBlink;
        if (!p)
            return false;
        if (ctx.now >= p.expire) {
            console.warn('[TuskAutoSave] blink→snowball window expired');
            pendingBlink = null;
            return false;
        }
        if (!BlinkReady(ctx, p))
            return true;
        if (!AliveHero(p.ally)) {
            pendingBlink = null;
            return false;
        }
        if (!CanCastSnowball(ctx.me, ctx.snowball, true)) {
            DbgPulse(ctx.now, `post-blink wait: canCast=${!!ctx.snowball?.CanCast()} silenced=${ctx.me.HasState(Enum.ModifierState.MODIFIER_STATE_SILENCED)}`);
            return true;
        }
        if (ctx.now - lastPendingSeek < PENDING_SEEK_DT)
            return true;
        lastPendingSeek = ctx.now;
        const target = FindBallTarget(ctx, p.ally, p.preferred);
        if (!target) {
            DbgPulse(ctx.now, `post-blink wait: no target range=${ctx.sbRange}`);
            return true;
        }
        if (StartSave(ctx, p.ally, p.reason, p.preferred, true)) {
            pendingBlink = null;
        }
        return true;
    }
    function GetSaveBlinkPos(ctx, ally, preferred) {
        const gather = GatherRadius(ctx.snowball);
        return BlinkToward(ctx.origin, ally.GetAbsOrigin(), gather, ctx.blinkRange, ally, preferred, ctx.sbRange);
    }
    function CanBlinkSave(ctx, ally, reason, preferred) {
        if (!reason.startsWith('versus:'))
            return false;
        if (!useBlink || !ctx.blink)
            return false;
        if (!CanCastSnowball(ctx.me, ctx.snowball, false))
            return false;
        if (!ctx.blink.CanCast())
            return false;
        return !!GetSaveBlinkPos(ctx, ally, preferred);
    }
    function CanDirectSave(ctx, ally, reason, preferred) {
        if (!reason.startsWith('versus:'))
            return false;
        if (CanBlinkSave(ctx, ally, reason, preferred))
            return false;
        return InGather(ctx, ally);
    }
    function TrySave(ctx, ally, reason, preferred) {
        if (pendingBlink || activeSave)
            return false;
        if (CanBlinkSave(ctx, ally, reason, preferred)) {
            const pos = GetSaveBlinkPos(ctx, ally, preferred);
            if (!pos || !ctx.blink)
                return false;
            OrderCastPosition(ctx.me, ctx.blink, pos);
            try {
                ctx.blink.CastPosition(pos, false);
            }
            catch { /* ignore */ }
            const preempt = reason.endsWith(':cast');
            pendingBlink = {
                ally, reason, preferred,
                pos: pos.Clone ? pos.Clone() : new Vector(pos.x, pos.y, pos.z),
                ready: ctx.now + (preempt ? BLINK_DELAY_PREEMPT : BLINK_DELAY),
                expire: ctx.now + AFTER_BLINK_WINDOW,
            };
            console.log('[TuskAutoSave] blink toward ' + Clean(ally.GetUnitName()));
            return true;
        }
        if (CanDirectSave(ctx, ally, reason, preferred) && CanCastSnowball(ctx.me, ctx.snowball, false)) {
            if (!FindBallTarget(ctx, ally, preferred)) {
                console.warn('[TuskAutoSave] in gather but no snowball target');
                return false;
            }
            return StartSave(ctx, ally, reason, preferred, false);
        }
        DbgPulse(ctx.now, `blocked save ${Clean(ally.GetUnitName())} reason=${reason} gather=${InGather(ctx, ally)} blink=${!!ctx.blink}`);
        return false;
    }
    function BuildCtx(h, now) {
        const origin = h.GetAbsOrigin();
        const snowball = GetSnowball(h);
        const blink = GetBlink(h);
        const sbRange = SnowballRange(h, snowball);
        const bRange = BlinkRange(h, blink);
        return {
            me: h,
            now,
            origin,
            snowball,
            blink,
            sbRange,
            blinkRange: bRange,
            scanRange: Math.max(sbRange, DEFAULT_RANGE, bRange + sbRange),
            manaPct: h.GetMaxMana() > 0 ? h.GetMana() / h.GetMaxMana() : 1,
        };
    }
    function SyncAllies(h, now) {
        if (now - lastSync < ALLY_SYNC_DT)
            return;
        lastSync = now;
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
            if (allyToggle[clean] === undefined)
                IsAllyOn(clean);
        }
    }
    function Scan(ctx) {
        if (ctx.now - lastScan < ALLY_SCAN_DT)
            return cachedAllies;
        lastScan = ctx.now;
        cachedAllies = [];
        const friends = ctx.me.GetHeroesInRadius(ctx.scanRange, Enum.TeamType.TEAM_FRIEND);
        for (let i = 0; i < friends.length; i++) {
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
            const [reason, score, enemy] = SaveReason(ctx, ally);
            if (!reason)
                continue;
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
        if (activeSave || pendingBlink)
            return;
        if (ctx.now - lastSaveTick < SAVE_TICK_DT)
            return;
        lastSaveTick = ctx.now;
        if (ctx.manaPct * 100 < manaMin)
            return;
        const allies = Scan(ctx);
        if (allies.length === 0)
            return;
        const [ally, reason, enemy] = Pick(ctx, allies);
        if (!ally || !reason)
            return;
        Dbg(`target ${Clean(ally.GetUnitName())} ${reason}`);
        TrySave(ctx, ally, reason, enemy);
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
    function DrawPanel() {
        if (!drawPanel || !amTusk || allyNames.length === 0 || !fontTitle)
            return;
        const s = ratio;
        const padX = Math.floor(18 * s);
        const headerH = Math.floor(40 * s);
        const cell = Math.floor(36 * s);
        const gap = Math.floor(8 * s);
        const iconR = Math.floor(6 * s);
        const bodyGap = Math.floor(10 * s);
        const border = Math.max(2, Math.floor(2 * s));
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
            if (img) {
                Renderer.SetDrawColor(255, 255, 255, on ? 255 : 110);
                Renderer.DrawImage(img, cx, rowY, cell, cell, iconR, Enum.RoundCorners.All);
            }
            else {
                Renderer.SetDrawColor(22, 24, 30, on ? 220 : 120);
                Renderer.DrawFilledRect(cx, rowY, cell, cell, iconR, Enum.RoundCorners.All);
            }
            if (on) {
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
        amTusk = IsTusk(me);
    }
    TuskAutoSave.OnScriptLoad = () => {
        LoadPanelPos();
        const [w, h] = Renderer.GetScreenSize();
        screenW = w;
        screenH = h;
        RefreshFonts(h);
        if (Engine.IsInGame())
            RefreshLocal();
        console.log('[TuskAutoSave] loaded');
    };
    TuskAutoSave.OnGameStart = () => {
        RefreshLocal();
        pendingBlink = null;
        activeSave = null;
        quietUntil = -1e9;
        lastSaveTick = -1e9;
    };
    TuskAutoSave.OnGameEnd = () => {
        pendingBlink = null;
        activeSave = null;
        allyNames.length = 0;
        for (const k of Object.keys(allyNameSet))
            delete allyNameSet[k];
        me = null;
        player = null;
        amTusk = false;
    };
    TuskAutoSave.OnScreenSizeChange = (w, h) => {
        screenW = w;
        screenH = h;
        RefreshFonts(h);
        InvalidateBlur();
    };
    TuskAutoSave.OnUpdate = () => {
        if (!Engine.IsInGame())
            return;
        const now = GameRules.GetGameTime();
        if (!me || !amTusk) {
            if (now - lastLocalRefresh < LOCAL_REFRESH_DT)
                return;
            lastLocalRefresh = now;
            RefreshLocal();
            if (!amTusk)
                return;
        }
        if (!enabled)
            return;
        SyncAllies(me, now);
        if (Input.IsInputCaptured())
            return;
        const ctx = BuildCtx(me, now);
        if (ProcessActive(ctx))
            return;
        if (ProcessPending(ctx))
            return;
        if (!CanAct(me))
            return;
        AutoSave(ctx);
    };
    TuskAutoSave.OnDraw = () => {
        if (!Engine.IsInGame() || !enabled || !amTusk)
            return;
        DrawPanel();
    };
    RegisterScript(TuskAutoSave, 'Tusk Auto Save');
})(tuskAutoSave || (tuskAutoSave = {}));

/******/ })()
;