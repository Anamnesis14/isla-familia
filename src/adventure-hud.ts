import { portraits } from './pet-portraits';
import { STOPS, VILLAGE_CENTERS, type StopId } from './travel-routes';
import { docks, dojo, midway, targets, gateFrame, marketFront, onGateApproach, distance, type Point } from './expansion-layout';
import { GUIDE } from './bayanihan-guide-state';
import { MARKET_PRODUCTS, type createMarketVendors } from './market-vendors';
import { bearing, meals, type Meal, type practiceHealth } from './explorer-state';
import { icon } from './hud-art';
import { titleForLevel, xpForNextPlayerLevel } from './player-levels';
import { topScores, rankFor } from './leaderboard';
import { rewardForDay, nextStreak } from './daily-rewards';
import { weatherForDay, affectsFishing } from './weather-cycle';
import { addFriend, removeFriend, MAX_FRIENDS, type Friend } from './friends';
import { foundInGroup, groupProgress, type Entry } from './collections';
import { unreadCount, type Mail } from './mail-inbox';
import { canGift, sendGift, DAILY_GIFT_LIMIT, MIN_GIFT, giftsToday, type Gift } from './gifts';
import { cleanText, makeReport, setStatus, openCount, type Report } from './feedback';
import { canVisit, addGuest, removeGuest, type VisitRule } from './house-visitors';
import { takePhoto, hasPhoto, photoCount, type Snapshot } from './photo-spots';
import { post, removePost, sortedBoard, type Notice } from './notice-board';
import { createParty, invite, leave, MAX_PARTY, type Party } from './party-system';
import { setGoal, save, take, goalMet, type Savings } from './savings-goal';
import { BASE_PRICE, priceForDay, sellTotal, bulkDiscount } from './market-prices';
import { type Rep, addRep, repFor, isTrusted } from './village-reputation';
import { type PetEntry, scorePet, rankPets } from './pet-shows';
import { type Dish, dishScore, pickWinner, prizeCoins } from './cooking-contests';
import { type Score, recordScore, bestFor, topFor } from './festival-scores';
import { type Catch, recordCatch, biggestCatch, totalWeight } from './fishing-records';
import { MAX_STACK, type Stack, addItem, takeItem, countOf } from './home-storage';
import { MAX_STAMINA, type RestState, rest, wake, canRun } from './rest-stops';
import { type Stock, sell, canBuy, restock } from './shop-restock';
// Achievements
import { Achievement as Achievement_achievements, isUnlocked as isUnlocked_achievements, progressPercent as progressPercent_achievements, unlock as unlock_achievements } from './achievements';
// Admin Admin Audit Audit
import { AuditEntry as AuditEntry_admin_audit, appendAudit as appendAudit_admin_audit, makeAuditEntry as makeAuditEntry_admin_audit } from './admin-audit';
// Anti Anti Cheat Cheat
import { clampValue as clampValue_anti_cheat, isSuspiciousDelta as isSuspiciousDelta_anti_cheat, validateCoinChange as validateCoinChange_anti_cheat } from './anti-cheat';
// Backup Backup Recovery Recovery
import { Snapshot as Snapshot_backup_recovery, latest as latest_backup_recovery, makeSnapshot as makeSnapshot_backup_recovery, restore as restore_backup_recovery } from './backup-recovery';
// Bait Bait Shop Shop
import { BAITS as BAITS_bait_shop, Bait as Bait_bait_shop, buyBait as buyBait_bait_shop, totalPower as totalPower_bait_shop } from './bait-shop';
// Bilingual Bilingual Guidance Guidance
import { GuidanceLine as GuidanceLine_bilingual_guidance, both as both_bilingual_guidance, line as line_bilingual_guidance, pick as pick_bilingual_guidance } from './bilingual-guidance';
// Book Book Of Isla Familia Familia
import { BOOK_CATEGORIES as BOOK_CATEGORIES_book_of_isla_familia, BookEntry as BookEntry_book_of_isla_familia, completionPercent as completionPercent_book_of_isla_familia, entriesByCategory as entriesByCategory_book_of_isla_familia, markSeen as markSeen_book_of_isla_familia, newEntriesCount as newEntriesCount_book_of_isla_familia, searchEntries as searchEntries_book_of_isla_familia, unlockEntry as unlockEntry_book_of_isla_familia } from './book-of-isla-familia';
// Cooking
import { MEAL_RECIPES as MEAL_RECIPES_cooking, MealRecipe as MealRecipe_cooking, canCook as canCook_cooking, cook as cook_cooking, mealRecipeById as mealRecipeById_cooking } from './cooking';
// Contests Cooking Cooking Contests

// Cozy Cozy Details Details
import { addCozyDetails as addCozyDetails_cozy_details } from './cozy-details';
// Crafting
import { RECIPES as RECIPES_crafting, Recipe as Recipe_crafting, canCraft as canCraft_crafting, craft as craft_crafting, recipeById as recipeById_crafting } from './crafting';
// Care Crop Crop Care
import { Plot as Plot_crop_care, READY as READY_crop_care, fertilize as fertilize_crop_care, grow as grow_crop_care, isReady as isReady_crop_care, water as water_crop_care } from './crop-care';
// Daily Daily Quests Quests
import { DailyQuest as DailyQuest_daily_quests, addProgress as addProgress_daily_quests, isComplete as isComplete_daily_quests, resetDaily as resetDaily_daily_quests } from './daily-quests';
// Economy Economy Lp Lp
import { Wallet as Wallet_economy_lp, addCoins as addCoins_economy_lp, addLp as addLp_economy_lp, newWallet as newWallet_economy_lp, spendCoins as spendCoins_economy_lp, totalLp as totalLp_economy_lp } from './economy-lp';
// Events
import { GameEvent as GameEvent_events, activeEvents as activeEvents_events, isActive as isActive_events, upcoming as upcoming_events } from './events';
// Family Family Tree Tree
import { Member as Member_family_tree, addMember as addMember_family_tree, findMember as findMember_family_tree, membersByRelation as membersByRelation_family_tree } from './family-tree';
// Festival Festival Scores Scores

// Fishing
import { FISH as FISH_fishing, Fish as Fish_fishing, availableFish as availableFish_fishing, canFish as canFish_fishing, rollFish as rollFish_fishing } from './fishing';
// Fishing Fishing Records Records

// Forest Forest Regions Regions
import { FOREST_REGIONS as FOREST_REGIONS_forest_regions, ForestRegion as ForestRegion_forest_regions, forestRegionById as forestRegionById_forest_regions } from './forest-regions';
// Game Game Master Master
import { GM_ACTIONS as GM_ACTIONS_game_master, GmAction as GmAction_game_master, appendGmLog as appendGmLog_game_master, isValidGmAction as isValidGmAction_game_master, makeGmAction as makeGmAction_game_master } from './game-master';
// Gathering
import { GATHERABLES as GATHERABLES_gathering, Gatherable as Gatherable_gathering, canGather as canGather_gathering, gatherToolFor as gatherToolFor_gathering, gatherYield as gatherYield_gathering, gatherablesForLevel as gatherablesForLevel_gathering } from './gathering';
// Home Home Storage Storage

// Home Home Tours Tours
import { Tour as Tour_home_tours, addRating as addRating_home_tours, averageRating as averageRating_home_tours, closeTour as closeTour_home_tours, openTour as openTour_home_tours } from './home-tours';
// Island Island Terrain Terrain
import { startTerrainPreview as startTerrainPreview_island_terrain } from './island-terrain';
// Loot
import { LOOT_POOL as LOOT_POOL_loot, LootItem as LootItem_loot, RARITY_COLORS as RARITY_COLORS_loot, RARITY_ORDER as RARITY_ORDER_loot, Rarity as Rarity_loot, isStoryRequired as isStoryRequired_loot, itemsOfRarity as itemsOfRarity_loot, pickLoot as pickLoot_loot, rollRarity as rollRarity_loot } from './loot';
// Ledger Lp Lp Ledger
import { LpEntry as LpEntry_lp_ledger, addLpEntry as addLpEntry_lp_ledger, applyLp as applyLp_lp_ledger, ledgerTotal as ledgerTotal_lp_ledger } from './lp-ledger';
// Market Market Prices Prices

// Islands Memory Memory Islands
import { MEMORY_ISLANDS as MEMORY_ISLANDS_memory_islands, MemoryIsland as MemoryIsland_memory_islands, allMemoryIslandIds as allMemoryIslandIds_memory_islands, memoryIslandById as memoryIslandById_memory_islands } from './memory-islands';
// Mentor Mentor System System
import { MENTOR_MIN_LEVEL as MENTOR_MIN_LEVEL_mentor_system, Mentor as Mentor_mentor_system, addHelp as addHelp_mentor_system, canMentor as canMentor_mentor_system, topMentor as topMentor_mentor_system } from './mentor-system';
// Minigame Minigame Tickets Tickets
import { TicketWallet as TicketWallet_minigame_tickets, earnTickets as earnTickets_minigame_tickets, spendTickets as spendTickets_minigame_tickets, ticketPrize as ticketPrize_minigame_tickets } from './minigame-tickets';
// Moderation
import { Report as Report_moderation, isValidReason as isValidReason_moderation, makeReport as makeReport_moderation } from './moderation';
// Multiplayer Multiplayer Sync Sync
import { MAX_PLAYERS as MAX_PLAYERS_multiplayer_sync, MoveSample as MoveSample_multiplayer_sync, canJoin as canJoin_multiplayer_sync, reconnectDelay as reconnectDelay_multiplayer_sync, sanitizePosition as sanitizePosition_multiplayer_sync, validateMove as validateMove_multiplayer_sync } from './multiplayer-sync';
// Events Optional Optional Events
import { GameEventDef as GameEventDef_optional_events, OPTIONAL_EVENTS as OPTIONAL_EVENTS_optional_events, eventsForKind as eventsForKind_optional_events, findEvent as findEvent_optional_events, isStoryGated as isStoryGated_optional_events } from './optional-events';
// Care Pet Pet Care
import { PetMood as PetMood_pet_care, decay as decay_pet_care, feed as feed_pet_care, isHappy as isHappy_pet_care, play as play_pet_care } from './pet-care';
// Evolution Pet Pet Evolution
import { EVOLUTION_THRESHOLDS as EVOLUTION_THRESHOLDS_pet_evolution, EvolutionStage as EvolutionStage_pet_evolution, canEvolve as canEvolve_pet_evolution, evolutionBonus as evolutionBonus_pet_evolution, evolutionName as evolutionName_pet_evolution, evolutionStageForPetLevel as evolutionStageForPetLevel_pet_evolution } from './pet-evolution';
// Pet Pet Shows Shows

// Pet Pet Training Training
import { MAX_BOND as MAX_BOND_pet_training, PetSkill as PetSkill_pet_training, knowsTrick as knowsTrick_pet_training, learnTrick as learnTrick_pet_training, practice as practice_pet_training } from './pet-training';
// Progressive Progressive Teaching Teaching
import { TEACHING_STEPS as TEACHING_STEPS_progressive_teaching, TeachingStep as TeachingStep_progressive_teaching, canSkip as canSkip_progressive_teaching, markComplete as markComplete_progressive_teaching, nextUncompleted as nextUncompleted_progressive_teaching, resetTeaching as resetTeaching_progressive_teaching, teachingProgress as teachingProgress_progressive_teaching } from './progressive-teaching';
// Pvp
import { DuelRequest as DuelRequest_pvp, acceptDuel as acceptDuel_pvp, canDuel as canDuel_pvp, requestDuel as requestDuel_pvp } from './pvp';
// Quest Quest System System
import { Quest as Quest_quest_system, QuestStatus as QuestStatus_quest_system, canStart as canStart_quest_system, claimQuest as claimQuest_quest_system, completeQuest as completeQuest_quest_system, isDone as isDone_quest_system, startQuest as startQuest_quest_system } from './quest-system';
// Ranking
import { LP_CAPS as LP_CAPS_ranking, RankEntry as RankEntry_ranking, clampLp as clampLp_ranking, kindnessPoints as kindnessPoints_ranking, sortRanking as sortRanking_ranking, totalLp as totalLp_ranking } from './ranking';
// Recipe Recipe Sharing Sharing
import { Recipe as Recipe_recipe_sharing, hasRecipe as hasRecipe_recipe_sharing, shareRecipe as shareRecipe_recipe_sharing, sharedCount as sharedCount_recipe_sharing } from './recipe-sharing';
// Rest Rest Stops Stops

// Recovery Safety Safety Recovery
import { SAFE_ZONES as SAFE_ZONES_safety_recovery, SafeZone as SafeZone_safety_recovery, isInSafeZone as isInSafeZone_safety_recovery, isProtectedArea as isProtectedArea_safety_recovery, nearestSafeZone as nearestSafeZone_safety_recovery, recoverTrapped as recoverTrapped_safety_recovery, respawnPoint as respawnPoint_safety_recovery } from './safety-recovery';
// Season
import { Season as Season_season, daysLeft as daysLeft_season, isActive as isActive_season } from './season';
// Restock Shop Shop Restock

// Telemetry
import { Counter as Counter_telemetry, bump as bump_telemetry, snapshot as snapshot_telemetry } from './telemetry';
// Titles
import { TITLES as TITLES_titles, Title as Title_titles, earnedTitles as earnedTitles_titles, pickTitle as pickTitle_titles } from './titles';
// History Trade Trade History
import { TRADE_LOG_LIMIT as TRADE_LOG_LIMIT_trade_history, TradeLog as TradeLog_trade_history, addTrade as addTrade_trade_history, totalTrades as totalTrades_trade_history, tradesWith as tradesWith_trade_history } from './trade-history';
// Transport
import { TRANSPORT_MODES as TRANSPORT_MODES_transport, TransportMode as TransportMode_transport, canUse as canUse_transport, speedFor as speedFor_transport, unlockedModes as unlockedModes_transport } from './transport';
// Hunts Treasure Treasure Hunts
import { Clue as Clue_treasure_hunts, cluesLeft as cluesLeft_treasure_hunts, huntDone as huntDone_treasure_hunts, markFound as markFound_treasure_hunts } from './treasure-hunts';
// Trivia
import { TRIVIA_QUESTIONS as TRIVIA_QUESTIONS_trivia, TriviaQuestion as TriviaQuestion_trivia, isCorrect as isCorrect_trivia, questionById as questionById_trivia, scoreAnswers as scoreAnswers_trivia } from './trivia';
// Campaign Umbra Umbra Campaign
import { ALING_TALA_MESSAGES as ALING_TALA_MESSAGES_umbra_campaign, CAMPAIGN_OBJECTIVE_COUNT as CAMPAIGN_OBJECTIVE_COUNT_umbra_campaign, CampaignObjective as CampaignObjective_umbra_campaign, alingTalaMessage as alingTalaMessage_umbra_campaign, campaignProgress as campaignProgress_umbra_campaign, catchUp as catchUp_umbra_campaign, completeObjective as completeObjective_umbra_campaign, makeObjectives as makeObjectives_umbra_campaign } from './umbra-campaign';
// Crier Village Village Crier
import { NewsItem as NewsItem_village_crier, latestNews as latestNews_village_crier, newsOnDay as newsOnDay_village_crier, postNews as postNews_village_crier } from './village-crier';
// Reputation Village Village Reputation

// Friendships Villager Villager Friendships
import { Friend as Friend_villager_friendships, addFriendship as addFriendship_villager_friendships, bestFriend as bestFriend_villager_friendships, friendLevel as friendLevel_villager_friendships } from './villager-friendships';
// Schedules Villager Villager Schedules
import { DayPart as DayPart_villager_schedules, Plan as Plan_villager_schedules, partFromHour as partFromHour_villager_schedules, spotAt as spotAt_villager_schedules, whoIsAt as whoIsAt_villager_schedules } from './villager-schedules';
// Walk Welcome Welcome Walk
import { createWelcomeWalk as createWelcomeWalk_welcome_walk } from './welcome-walk';
// Polish World World Polish
import { createWorldPolish as createWorldPolish_world_polish } from './world-polish';
// Recovery Zero Zero Coin Recovery
import { RECOVERY_COOLDOWN_MS as RECOVERY_COOLDOWN_MS_zero_coin_recovery, RECOVERY_GRANT_COINS as RECOVERY_GRANT_COINS_zero_coin_recovery, applyRecovery as applyRecovery_zero_coin_recovery, isEligibleForRecovery as isEligibleForRecovery_zero_coin_recovery, recoveryGrant as recoveryGrant_zero_coin_recovery } from './zero-coin-recovery';
import { ALL_PETS, PET_WINS_KEY, type PetDef } from './pet-catalog';
import { MAX_PET_LEVEL, LEVEL_GAIN } from './pet-progress';
import { canSpawnAt } from './enemy-roster';
import './adventure-hud.css';

type Services = {
  skills:ReturnType<typeof import('./field-skills').fieldSkills>;
  train:(wide:boolean)=>void;
  market:ReturnType<typeof createMarketVendors>|null;
  health:ReturnType<typeof practiceHealth>;
  discoveries:()=>ReadonlySet<StopId>;
  guideDone:()=>boolean;
  alpha:()=>number;
  reset:()=>void;
  playerName?:()=>string;
  currentCharacter?:()=>string;
  look?:()=>unknown;
  position?:()=>{x:number;z:number};
  action?:(name:string)=>void;
  fieldCombat?:ReturnType<typeof import('./enemy-world').createEnemyWorld>|null;
  parols?:Destination[];
  economy?:any;
  multiplayer?:any;
};
type Destination = Point & {name:string; done:()=>boolean};
const guideName='Meet Aling Nena';
export function createAdventureHud(toggleCameraMode:()=>boolean,activity:()=>import('./expedition').Activity|null,services:Services) {
  const {market,health,guideDone,discoveries}=services;
  const economy=services.economy;
  let pendingTrade:any=null;
  let activeTrade:any=null;
  let pendingDuel:any=null;
  let activeDuel:any=null;
  let duelNote='';
  let duelBusy=false;
  const wallet=()=> (economy ? economy.wallet() : (market?.wallet ?? {coins:0,items:{}}));
  const inventoryItems=()=> (economy ? economy.inventory() : (market?.wallet?.items ?? {}));
  const root=document.createElement('div');
  root.className='isla-adventure-hud';
  root.innerHTML=`
    <div class="isla-status">
      <button type="button" class="isla-profile-badge" data-shortcut="profile" aria-label="Explorer profile">
        <span class="isla-portrait-face">${icon('player')}<b></b></span>
        <span class="isla-profile-copy">
          <span class="isla-nameplate"><strong></strong><small>Explorer</small></span>
          <span class="isla-health">${icon('heart')}<span><i></i></span><b></b></span>
          <span class="isla-explore-track"><span><i class="isla-explore-fill"></i></span><b></b></span>
        </span>
      </button>
      <button type="button" class="isla-wallet" data-shortcut="bag">${icon('coin')}<span></span>${icon('bag')}<span></span></button>
    </div>
    <button type="button" class="isla-location-ribbon" data-shortcut="routes">
      <span class="isla-ribbon-compass">${icon('compass')}</span>
      <span class="isla-destination"><span><strong class="isla-location-name"></strong></span>
      <span><small class="isla-location-distance"></small><b></b></span></span>
    </button>
    <button class="isla-camera isla-hud-action-look" aria-label="World camera, switch to Follow" aria-pressed="true">${icon('look')}</button>
    <button class="isla-camera" aria-label="Hide controls for a screenshot" title="Creator">${icon('camera')}</button>
    <nav class="isla-links" aria-label="Village shortcuts">
      <button data-shortcut="routes">${icon('routes')}<span>Routes</span></button>
      <button data-shortcut="catcher">${icon('catch')}Catcher</button>
      <button data-shortcut="grinder">${icon('slash')}Grinder</button>
      <button data-shortcut="market">${icon('market')}Market</button>
    </nav>
    <div class="isla-hud-actions">
      <button data-shortcut="catch">${icon('catch')}Catch</button>
      <button data-shortcut="menu">${icon('settings')}Menu</button>
      <button data-shortcut="recall">${icon('recall')}<span>Recall</span></button>
      <button data-shortcut="emote">${icon('use')}Emote</button>
      <button data-shortcut="activities">${icon('use')}Actions</button>
      <button type="button" class="isla-hud-interact" disabled aria-label="Interact with nearby activity">${icon('use')}<small>Use</small></button>
    </div>
    <div class="isla-field-status" hidden aria-label="Field combat status">
      <strong></strong><small class="isla-field-bars"></small>
    </div>
    <nav class="isla-hud-menu" aria-label="Quick game menu">
      <button data-shortcut="slash">${icon('slash')}<small>Slash</small></button>
      <button data-shortcut="cleave">${icon('cleave')}<small>Cleave</small></button>
      <button data-shortcut="guard">${icon('guard')}<small>Guard</small></button>
      <button data-shortcut="dash">${icon('dash')}<small>Dash</small></button>
      <button data-shortcut="eat">${icon('eat')}<small>Eat</small></button>
      <button data-shortcut="pet">${icon('pet')}<small>Amikin</small></button>
      <button data-shortcut="bag">${icon('bag')}<small>Bag</small></button>
      <button class="isla-hud-action-map" data-shortcut="map" aria-label="Open world map">${icon('map')}<small>Map</small></button>

    </nav>
    <dialog class="isla-journal" aria-labelledby="isla-journal-title">
      <header><span class="isla-journal-icon"></span><strong id="isla-journal-title"></strong><button aria-label="Close panel">${icon('close')}</button></header>
      <section></section>
    </dialog>`;
  document.body.appendChild(root);
  const select=<T extends HTMLElement=HTMLElement>(query:string)=>root.querySelector<T>(query)!;
  const dialog=select<HTMLDialogElement>('dialog');
  const content=select('dialog section');
  const close=select<HTMLButtonElement>('dialog header button');
  close.onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>services.reset());
  const gates=VILLAGE_CENTERS.map(gateFrame);
  const cameraButton=select<HTMLButtonElement>('.isla-camera:not(.isla-hud-action-look)');
  // Babylon can suppress synthetic clicks on the canvas, especially on iOS.
  // Recognize a tap before camera input consumes it. Drags still orbit the view.
  let origin:PointerEvent|undefined;
  function startTap(e:PointerEvent){origin=e.isPrimary?e:undefined;}
  function finishTap(e:PointerEvent){
    if(origin?.pointerId===e.pointerId && Math.hypot(e.clientX-origin.clientX,e.clientY-origin.clientY)<10)restore();
    origin=undefined;
  }
  function cleanView(active:boolean) {
    services.reset();
    document.documentElement.classList.toggle('isla-clean-view',active);
    if(active){
      window.addEventListener('pointerdown',startTap,true);
      window.addEventListener('pointerup',finishTap,true);
      window.addEventListener('keydown',restore);
      document.addEventListener('visibilitychange',restore);
    }else{
      window.removeEventListener('pointerdown',startTap,true);
      window.removeEventListener('pointerup',finishTap,true);
      origin=undefined;
      window.removeEventListener('keydown',restore);
      document.removeEventListener('visibilitychange',restore);
    }
  }
  function restore(){cleanView(false);}
  cameraButton.onclick=()=>cleanView(true);
  const avatar=document.querySelector<HTMLSelectElement>('#avatar-choice');
  const name=select('.isla-profile-copy strong');
  const title=select('.isla-location-name');
  const hp=select('.isla-health b'),hpFill=select('.isla-health i');
  const progress=select('.isla-explore-track b'),progressFill=select('.isla-explore-fill');
  const coins=select('.isla-wallet span'),items=select('.isla-wallet span:last-of-type');
  const needle=select('.isla-ribbon-compass svg'),destination=select('.isla-location-distance');
  const metres=select('.isla-destination b');
  const levelLabel=select('.isla-portrait-face b');
  const badge=select('.isla-portrait-face');
  function setPortrait(src:string|null){
    badge.querySelector('img')?.remove();
    if(src){
      const img=new Image();
      img.alt='';img.src=src;badge.prepend(img);
    }
  }
  const compact=matchMedia('(max-width:760px)');
  const player={x:0,z:0};
  const objectives:Destination[]=[
    {...GUIDE,name:guideName,done:guideDone},
    ...STOPS.slice(1).map(s=>({...s,name:s.name+' stop',done:()=>discoveries().has(s.id)}))
  ];
  let pinned:Destination|undefined;
  function track(point?:Destination) { pinned=point; dialog.close(); lastUpdate=-Infinity; }
  const put=(node:HTMLElement,value:string)=>{if(node.textContent!==value)node.textContent=value;};
  const text=(copy:string)=>{
    const p=document.createElement('p');p.textContent=copy;content.append(p);
  };
  function row(label:string,detail:string,action?:()=>void) {
    const el=document.createElement(action?'button':'div');
    el.className='isla-entry';
    el.textContent=label;
    const right=document.createElement('b');right.textContent=detail;el.append(right);
    if(action)el.onclick=action;
    content.append(el);
  }
  const inventory=()=>Object.entries(inventoryItems()??{}).filter(([,n])=>(n as number)>0);
  const {skills}=services;
  let confirmPet:string|null=null;
  const petWins=()=>{try{return Number(localStorage.getItem(PET_WINS_KEY))||0;}catch{return 0;}};
  const studio=portraits();
  let mystic=true;
  let motionFilter:'all'|'walk'|'fly'='all';
  let browsing=false;
  let preview:PetDef|null=null;
  let shelfScroll=0;
  dialog.addEventListener('close',()=>{
    studio.dispose();browsing=false;preview=null;confirmPet=null;shelfScroll=0;
  });
  function portrait(pet:PetDef,large=false){
    const art=document.createElement('div');
    art.className='guardian-art';
    art.style.setProperty('--coat',pet.color);
    art.style.setProperty('--trim',pet.accent);
    art.dataset.initial=pet.name[0];
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=large?256:144;
    canvas.setAttribute('aria-hidden','true');
    art.append(canvas);
    return {art,canvas,pet};
  }
  function gallery(){
    const tabs=document.createElement('div');tabs.className='guardian-tabs';
    for(const group of [true,false]){
      const tab=document.createElement('button');
      tab.textContent=group?'Mystical animals':'Classic Amikin';
      tab.setAttribute('aria-pressed',String(mystic===group));
      tab.onclick=()=>{mystic=group;shelfScroll=0;show('pet');};
      tabs.append(tab);
    }
    for(const mode of ['all','walk','fly'] as const){
      const tab=document.createElement('button');
      tab.textContent=mode==='all'?'All':mode==='fly'?'Flying':'Walking';
      tab.setAttribute('aria-pressed',String(motionFilter===mode));
      tab.onclick=()=>{motionFilter=mode;shelfScroll=0;show('pet');};
      tabs.append(tab);
    }
    if(skills.pet){
      const back=document.createElement('button');
      back.textContent='‹ '+skills.pet.name;
      back.onclick=()=>{browsing=false;show('pet');};
      tabs.prepend(back);
    }
    const grid=document.createElement('div');grid.className='guardian-grid';
    const pictures=[];
    for(const pet of ALL_PETS){
      if(Boolean(pet.species)!==mystic || (motionFilter!=='all' && motionFilter!==pet.movement))continue;
      const button=document.createElement('button');
      const picture=portrait(pet);pictures.push(picture);
      button.dataset.guardian=pet.id;
      button.style.setProperty('--coat',pet.color);
      button.style.setProperty('--trim',pet.accent);
      button.setAttribute('aria-label',pet.name+' · '+(pet.movement==='fly'?'Flies':'Walks')+' · '+pet.kind);
      const label=document.createElement('small');
      label.textContent=pet.movement==='fly'?'Flies':'Walks';
      const name=document.createElement('strong');name.textContent=pet.name;
      button.append(picture.art,label,name);
      if(skills.pet?.id===pet.id)button.setAttribute('aria-current','true');
      button.onclick=()=>{shelfScroll=dialog.scrollTop;preview=pet;show('pet');};
      grid.append(button);
    }
    content.append(tabs,grid);
    studio.draw(pictures);
  }
  function petCard(pet:PetDef){
    const view=document.createElement('div');view.className='guardian-detail';
    const stage=document.createElement('div');stage.className='guardian-stage';
    const back=document.createElement('button');back.textContent='‹ All companions';
    back.onclick=()=>{preview=null;confirmPet=null;show('pet');};
    const picture=portrait(pet,true);
    stage.append(back,picture.art);
    view.append(stage);
    studio.draw([picture],true);
    const card=document.createElement('div');card.className='isla-pet-card';
    const title=document.createElement('div');title.className='isla-pet-title';
    const strong=document.createElement('strong');strong.textContent=pet.name+' · '+pet.kind;
    const element=document.createElement('span');element.textContent=pet.element;
    title.append(strong,element);
    card.append(title);
    const add=(label:string,value:string)=>{
      const line=document.createElement('p');line.className='isla-pet-line';
      const b=document.createElement('b');b.textContent=label+' ';
      line.append(b,document.createTextNode(value));card.append(line);
    };
    add(pet.movement==='fly'?'Flies beside you.':'Walks beside you.',pet.trait);
    add('Ability:',pet.ability.name+' — '+pet.ability.detail);
    add('Strength:',pet.strength.text);
    add('Weakness:',pet.weakness.text);
    add('Stats:','HP '+pet.stats.hp+' · Attack '+pet.stats.attack+' · Defense '+pet.stats.defense+' · Speed '+pet.stats.speed);
    if(skills.pet?.id===pet.id){
      const note=document.createElement('p');
      note.textContent='Your companion';
      note.className='isla-pet-warn';card.append(note);
    }else if(confirmPet===pet.id){
      const warn=document.createElement('p');warn.className='isla-pet-warn';
      warn.textContent='One pet travels with you at a time. Each keeps its own level.';
      card.insertBefore(warn,title.nextSibling);
      const buttons=document.createElement('div');buttons.className='isla-pet-buttons';
      const yes=document.createElement('button');yes.type='button';yes.className='isla-entry';yes.textContent='Confirm '+pet.name;
      yes.onclick=()=>{
        if(!skills.choose(pet.id))return;
        browsing=false;
        preview=null;confirmPet=null;shelfScroll=0;
        lastUpdate=-Infinity;show('pet');
      };
      const no=document.createElement('button');no.type='button';no.className='isla-entry';no.textContent='Cancel';
      no.onclick=()=>{confirmPet=null;show('pet');};
      buttons.append(yes,no);warn.after(buttons);
    }else{
      const pick=document.createElement('button');pick.type='button';pick.className='isla-entry';pick.textContent='Choose '+pet.name;
      pick.onclick=()=>{confirmPet=pet.id;show('pet');};
      stage.append(pick);
    }
    view.append(card);content.append(view);
  }
  function show(page:string) {
    const glyphs:Record<string,Parameters<typeof icon>[0]>={activities:'use',emote:'use',routes:'routes',bag:'bag',eat:'eat',market:'market',profile:'player',help:'help'};
    select('.isla-journal-icon').innerHTML=icon(glyphs[page]??(page==='pet'?'pet':'settings'));
    const portraitPhoto=badge.querySelector('img');
    if(page==='profile'&&portraitPhoto)select('.isla-journal-icon').replaceChildren(portraitPhoto.cloneNode());
    services.reset();
    const headings:Record<string,string>={activities:'Nearby activities',emote:'Actions and emotes',routes:'Exploration quests',bag:'My bag',eat:'Food & recovery',market:'Market directory',profile:'Explorer profile',account:'Account and family sync',trade:'Trade with players',duel:'Duel with players',help:'Island guide'};
    select('#isla-journal-title').textContent=headings[page]??(page==='pet'?(preview?'Companion preview':skills.pet&&!browsing?'Amikin · '+skills.pet.name:'Choose a companion'):'Menu');
    studio.stop();
    if(page!=='pet'){motionFilter='all';browsing=false;preview=null;confirmPet=null;studio.dispose();}
    dialog.classList.toggle('guardian-picker',page==='pet');
    content.replaceChildren();
    if(page==='menu'){
      for(const [label,id] of [['Homes','plots'],['Trade','trade'],['Duel','duel'],['Account','account'],['Help','help'],['Settings','settings'],['Actions','activities'],['Emotes','emote']])
        row(label,'›',()=>{dialog.close();shortcut(id);});
      text('Creator hides the interface for photos. Tap the scenery to restore it.');
      text('Open Amikin to choose or switch companions. Each keeps its own level. Each Amikin has its own ability, strength and weakness. Grinder tracks Arnis targets. Guard reduces practice damage for 3 seconds. Dash moves in your travel direction or straight ahead.');
    }else if(page==='pet'){
      const chosen=skills.pet;
      if(chosen&&!browsing){
        const buddy=portrait(chosen,true);
        buddy.art.classList.add('guardian-buddy');
        const own=document.createElement('div');
        own.className='guardian-detail';
        const stage=document.createElement('div');stage.className='guardian-stage';
        const more=document.createElement('button');more.textContent='View companions';
        more.onclick=()=>{browsing=true;preview=null;shelfScroll=0;show('pet');};
        stage.append(buddy.art,more);
        const info=document.createElement('div');info.className='isla-pet-card';
        studio.draw([buddy],true);
        row(chosen.kind+' · '+chosen.element,skills.following?'Recall':'Summon',()=>{
          if(skills.following)skills.recall();else skills.summon();
          dialog.close();
        });
        const growth=skills.growth;
        if(growth){
          const maxed=growth.level>=MAX_PET_LEVEL;
          text('Level '+growth.level+(maxed?' · Max level':' · XP '+growth.xpIntoLevel+' / '+growth.xpForNext)+' · '+petWins()+' battle wins');
          const bar=document.createElement('progress');
          bar.max=maxed?1:growth.xpForNext;
          bar.value=maxed?1:growth.xpIntoLevel;
          bar.setAttribute('aria-label','Companion level progress');
          content.append(bar);
          const stats=document.createElement('div');stats.className='guardian-stats';
          for(const [label,value] of Object.entries({HP:growth.stats.hp,Attack:growth.stats.attack,Defense:growth.stats.defense,Speed:growth.stats.speed})){
            const stat=document.createElement('div'),number=document.createElement('strong');
            number.textContent=String(value);stat.append(label,number);stats.append(stat);
          }
          content.append(stats);
        }
        text(chosen.ability.name+' — '+chosen.ability.detail);
        const guide=document.createElement('details'),summary=document.createElement('summary');
        summary.textContent='Traits, battles and leveling';
        guide.append(summary);
        for(const copy of [
          chosen.trait,chosen.strength.text,chosen.weakness.text,
          'Base stats · HP '+chosen.stats.hp+' · Attack '+chosen.stats.attack+' · Defense '+chosen.stats.defense+' · Speed '+chosen.stats.speed,
          'Approach a wild animal at the Farm and tap Battle. Each win earns XP.',
          'Each level adds +'+LEVEL_GAIN.hp+' HP, +'+LEVEL_GAIN.attack+' Attack, +'+LEVEL_GAIN.defense+' Defense and +'+LEVEL_GAIN.speed+' Speed. Abilities improve at levels 4, 7 and 10. Cooldowns shorten at level 7.'
        ]){
          const line=document.createElement('p');line.textContent=copy;guide.append(line);
        }
        info.append(...Array.from(content.children),guide);
        own.append(stage,info);content.append(own);
      }else{
        if(preview)petCard(preview);
        else {
          if(!skills.pet)text(mystic?'Choose a companion to see it in motion.':'Tap a classic companion to see its abilities.');
          gallery();
        }
      }
    }else if(page==='profile'){
      row(name.textContent||'Explorer','Level '+discoveries().size);
      row('Villages discovered',discoveries().size+' of '+STOPS.length);
      row('Practice health',health.hp+' / 100 HP');
      text('Each new jeepney stop adds one level. Train at the Arnis targets in Fighting Village. Each strike uses 5 HP, or 2 while guarding or carrying a training shield.');
      row('Character & controls','Settings',()=>{dialog.close();shortcut('settings');});
    }else if(page==='emote'){
      text('Choose an action or emote. Your explorer returns to idle after the pose.');
      const actions:[string,string][]=[['jump','Jump'],['wave','Wave'],['dance','Dance'],['celebrate','Celebrate'],
        ['sit','Sit'],['attack','Attack'],['defend','Defend'],['cast','Cast'],['fish','Fish'],['ride','Ride pose'],
        ['interact','Interact'],['feedPet','Feed pet'],['turn','Turn']];
      for(const [key,label] of actions)row(label,'▶',()=>{services.action?.(key);services.multiplayer?.sendAnim?.(key);dialog.close();});
    }else if(page==='activities'){
      text('Choose an activity to follow the compass. When you arrive, tap its action here.');
      const places:[string,Point,number][]=[
        ['Meet Aling Nena',GUIDE,GUIDE.radius],['Arnis practice',targets[0],3.5],
        ['Visit the dojo',dojo,3.6],['Play can toss',midway,4],
        ['Summon a banca',docks[0].gate,4.3],['Visit the basilica',{x:0,z:-54},3],
      ];
      places.sort((a,b)=>distance(player,a[1])-distance(player,b[1]));
      for(const [label,point,radius] of places)row(label,Math.round(distance(player,point))+' m  ›',
        ()=>track({...point,name:label,done:()=>distance(player,point)<=radius}));
      if(pinned)row('Clear destination','Auto',()=>track());
    }else if(page==='routes'){
      const lights=services.parols;
      if(lights){
        const unlit=lights.filter(d=>!d.done()).sort((a,b)=>distance(player,a)-distance(player,b));
        const next=unlit[0];
        row('Parol Trail',String(lights.length-unlit.length)+' / '+lights.length+' lit');
        if(next){
          text('Light a star in each village to decorate the Bayanihan arch.');
          row(next.name,Math.round(distance(player,next))+' m  ›',()=>track(next));
        }else text('Your seven stars are shining above the Bayanihan arch.');
      }
      text('Tap a destination to follow the compass.');
      objectives.forEach(o=>row(o.name,o.done()?'✓ Done':Math.round(distance(player,o))+' m  ›',o.done()?undefined:()=>track(o)));
      if(pinned)row('Clear current destination','Auto',()=>track());
    }else if(page==='market'){
      text('Select an item to find the closer of its two shops. Enter the shop and talk to the vendor to buy.');
      MARKET_PRODUCTS.forEach((product,i)=>{
        const fronts=[marketFront(i),marketFront(i+10)];
        const front=fronts.sort((a,b)=>distance(player,a)-distance(player,b))[0];
        row(product.item,product.price+' coins · '+Math.round(distance(player,front))+' m  ›',
          ()=>track({...front,name:product.name,done:()=>distance(player,front)<=4.1}));
      });
    }else if(page==='eat'||page==='bag'){
      const food=page==='eat';
      text(food?health.hp+' / 100 HP · Rest on land for 5 seconds to restore 5 HP.':(wallet().coins??0)+' coins · '+(economy?'Purchases are saved to your account.':'Purchases are saved on this device.'));
      const entries=inventory().filter(([item])=>!food||Object.hasOwn(meals,item));
      if(!entries.length)text(food?'Find bibingka or herbal tea at the Market.':'Your bag is empty. Visit Market Village to buy supplies.');
      for(const [item,n] of entries) {
        if(economy && (economy.itemDef(item)?.sellPrice||0)>0){
          row('Sell '+item, (economy.itemDef(item).sellPrice)+' coins', ()=>{ void economy.sell(item,1).then(()=>{lastUpdate=-Infinity;show(page);}); });
        }
        if(Object.hasOwn(meals,item)){
          const meal=item as Meal;
          row(item+' × '+n,health.hp===100?'Full HP':'Use  +'+meals[meal]+' HP',health.hp===100?undefined:()=>{
            if(market&&health.eat(meal,market.consume)){lastUpdate=-Infinity;show(page);}
          });
        }else row(item+' × '+n,item==='Training shield'?'Equipped':'Owned');
      }
      row('Find a shop','Market  ›',()=>show('market'));
    }else if(page==='account'){
      const e=economy;
      const addBoard=()=>{
        const box=document.createElement('div');content.append(box);
        const h=document.createElement('p');h.textContent='Top explorers';box.append(h);
        void e?.leaderboard?.()?.then?.((entries:any[])=>{
          if(!Array.isArray(entries)||entries.length===0)return;
          const meId=e.state?.session?.player?.id||'';
          for(const row of topScores(entries,10)){ const el=document.createElement('div'); el.className='isla-entry'; el.textContent=row.name; const b=document.createElement('b'); b.textContent='Level '+row.at+' · '+row.score+' XP'; el.append(b); box.append(el); }
          const myRank=rankFor(entries,meId);
          if(myRank>0){ const p=document.createElement('p'); p.textContent='Your rank: #'+myRank+' of '+entries.length+'.'; box.append(p); }
        });
      };
      const addFriends=()=>{
        const box=document.createElement('div');content.append(box);
        const head=document.createElement('p');head.textContent='Friends';box.append(head);
        const form=document.createElement('div');form.style.cssText='display:flex;gap:8px;margin:6px 0';
        const input=document.createElement('input');input.placeholder='Player name';input.style.cssText='flex:1;padding:9px;border-radius:10px;border:1px solid #ffffff44;background:#ffffff14;color:white';
        const addBtn=document.createElement('button');addBtn.className='isla-entry';addBtn.textContent='Add friend';
        const status=document.createElement('p');status.style.cssText='min-height:18px;color:#ffe099';
        const listEl=document.createElement('div');
        let list:Friend[]=[];
        const render=()=>{
          listEl.textContent='';
          if(!list.length){ const p=document.createElement('p'); p.textContent='No friends yet.'; listEl.append(p); return; }
          for(const f of list){ const el=document.createElement('button'); el.className='isla-entry'; el.textContent=f.name; const b=document.createElement('b'); b.textContent='Remove'; el.append(b); el.onclick=()=>{ void e.setFriend(f.name,false).then((ok:boolean)=>{ if(!ok){status.textContent='Could not remove friend.';return;} list=removeFriend(list,f.id); render(); }); }; listEl.append(el); }
        };
        const load=()=>{ void e.friends?.()?.then?.((rows:any[])=>{ if(!Array.isArray(rows))return; let next:Friend[]=[]; for(const r of rows) next=addFriend(next,{id:r.id,name:r.name,lastSeenDay:-1}); list=next; render(); }); };
        addBtn.onclick=()=>{ const name=input.value.trim(); if(!name){ status.textContent='Type a player name.'; return; } if(list.length>=MAX_FRIENDS){ status.textContent='Friend list is full ('+MAX_FRIENDS+').'; return; } void e.setFriend(name,true).then((ok:boolean)=>{ status.textContent=ok?'Friend added.':'Could not add friend. Check the name.'; if(ok){ input.value=''; load(); } }); };
        form.append(input,addBtn); box.append(head,form,status,listEl); render(); load();
      };
      if(!e||!e.isSignedIn()){
        text('Sign in or create an account to save progress on any device.');
        const form=document.createElement('div');
        form.style.cssText='display:grid;gap:8px;margin:8px 0';
        const nameInput=document.createElement('input');nameInput.placeholder='Explorer name';nameInput.style.cssText='padding:9px;border-radius:10px;border:1px solid #ffffff44;background:#ffffff14;color:white';
        const passInput=document.createElement('input');passInput.type='password';passInput.placeholder='Password (6+ characters)';passInput.style.cssText=nameInput.style.cssText;
        const status=document.createElement('p');status.style.cssText='min-height:18px;color:#ffe099';
        const regBtn=document.createElement('button');regBtn.className='isla-entry';regBtn.textContent='Create account';
        const loginBtn=document.createElement('button');loginBtn.className='isla-entry';loginBtn.textContent='Sign in';
        regBtn.onclick=async()=>{
          status.textContent='Creating account...';
          try{ await e.register(nameInput.value,passInput.value,services.currentCharacter?.()??'skater',services.look?.()??null); status.textContent='Account created.'; show('account'); }
          catch(err){ status.textContent=err instanceof Error?err.message:'Failed.'; }
        };
        loginBtn.onclick=async()=>{
          status.textContent='Signing in...';
          try{ await e.login(nameInput.value,passInput.value); status.textContent='Signed in.'; show('account'); }
          catch(err){ status.textContent=err instanceof Error?err.message:'Failed.'; }
        };
        form.append(nameInput,passInput,regBtn,loginBtn,status);
        content.append(form);
        const restoreWrap=document.createElement('div');restoreWrap.style.cssText='display:grid;gap:8px;margin:8px 0';
        const codeInput=document.createElement('input');codeInput.placeholder='Save code';codeInput.style.cssText='padding:9px;border-radius:10px;border:1px solid #ffffff44;background:#ffffff14;color:white';
        const restoreBtn=document.createElement('button');restoreBtn.className='isla-entry';restoreBtn.textContent='Restore from save code';
        const restoreStatus=document.createElement('p');restoreStatus.style.cssText='min-height:18px;color:#ffe099;word-break:break-all';
        restoreBtn.onclick=async()=>{
          restoreStatus.textContent='Restoring...';
          try{ const ok=await e.restoreGuest(codeInput.value); if(ok){ restoreStatus.textContent='Profile restored.'; show('account'); } else restoreStatus.textContent='Restore failed.'; }
          catch(err){ restoreStatus.textContent=err instanceof Error?err.message:'Failed.'; }
        };
        restoreWrap.append(codeInput,restoreBtn,restoreStatus);
        content.append(restoreWrap);
      }else{
        const p=e.state.session.player;
        if(e.state.session.player.guest){
          const gToday=Math.floor(Date.now()/86400000);
          const gWeather=weatherForDay(gToday);
          row('Weather',gWeather[0].toUpperCase()+gWeather.slice(1)+(affectsFishing(gWeather)===1?'':' · fishing ×'+affectsFishing(gWeather)));
          row('Playing as',p.name);
          row('Coins',(e.wallet().coins??0)+' coins');
          row('Pearls',(e.wallet().currencies?.pearls??0)+' pearls');
          row('Items',Object.keys(e.inventory()||{}).length+' kinds');
          row('Save now','Sync',async()=>{ const pos=services.position?.()??{x:player.x,z:player.z}; await e.sync({character:services.currentCharacter?.()||p.character,look:services.look?.()||p.look,x:pos.x,z:pos.z}); text('Saved.'); });
          const codeStatus=document.createElement('p');codeStatus.style.cssText='min-height:18px;color:#ffe099;word-break:break-all';
          row('Create save code','Code',async()=>{ codeStatus.textContent='Creating save code...'; const code=await e.createGuestCode(); codeStatus.textContent=code?('Save code: '+code+'  (one-time use)'):'Could not create a save code.'; });
          content.append(codeStatus);
          text('Use this save code on another device to restore your guest profile.');
          text('No sign-in needed. Your home, coins and items stay on this device.');
          addBoard();
          return;
        }
        row('Signed in as',p.name);
        const lv=Math.max(1,Math.floor(p.level||1));
        const xpInfo=xpForNextPlayerLevel(p.xp||0);
        row('Level',String(lv));
        row('Title',titleForLevel(lv));
        row('XP',xpInfo.next>0 ? xpInfo.into+' / '+xpInfo.next+' to next level' : 'Max level');
        const today=Math.floor(Date.now()/86400000);
        const nextDay=nextStreak(p.dailyStreak||0,Number.isFinite(p.lastDailyDay)?Number(p.lastDailyDay):-1,today);
        row('Daily streak',String(p.dailyStreak||0)+' day'+(p.dailyStreak===1?'':'s')+' · next reward '+rewardForDay(nextDay)+' coins');
        const wToday=today;
        const weather=weatherForDay(wToday);
        row('Weather',weather[0].toUpperCase()+weather.slice(1)+(affectsFishing(weather)===1?'':' · fishing ×'+affectsFishing(weather)));
        row('Coins',(e.wallet().coins??0)+' coins');
        row('Pearls',(e.wallet().currencies?.pearls??0)+' pearls');
        row('Items',Object.keys(e.inventory()||{}).length+' kinds');
        row('Restore from server','Sync',async()=>{ await e.restore(); show('account'); });
        row('Save now','Sync',async()=>{ const pos=services.position?.()??{x:player.x,z:player.z}; await e.sync({character:services.currentCharacter?.()||p.character,look:services.look?.()||p.look,health:p.health,energy:p.energy,preferences:p.preferences,x:pos.x,z:pos.z}); status2.textContent='Saved.'; });
        const status2=document.createElement('p');status2.style.cssText='min-height:18px;color:#ffe099';content.append(status2);
        row('Claim daily reward','Coins',async()=>{ const r=await e.claimDaily(); status2.textContent=r.ok?('Daily reward: +'+r.coins+' coins. Streak '+r.streak+' day'+(r.streak===1?'':'s')+'.'):(r.error||'Daily reward not ready.'); });
        const extra=document.createElement('div');content.append(extra);
        const fillExtra=(data:any)=>{
          extra.textContent='';
          if(!data)return;
          const add=(label:string,detail:string,action?:()=>void)=>{ const el=document.createElement(action?'button':'div'); el.className='isla-entry'; el.textContent=label; const right=document.createElement('b'); right.textContent=detail; el.append(right); if(action)el.onclick=action; extra.append(el); };
          const head=(copy:string)=>{ const h=document.createElement('p'); h.textContent=copy; extra.append(h); };
          if(data.titles?.length){
            head('Titles you earned');
            for(const t of data.titles){
              const current=data.progression?.title===t.label||data.progression?.titleId===t.id;
              add(t.label,current?'Current':'Use',current?undefined:()=>{ void e.setTitle(t.id).then((r:any)=>{ status2.textContent=r.ok?('Title set to '+r.title+'.'):(r.error||'Title not set.'); lastUpdate=-Infinity; show('account'); }); });
            }
          }
          if(data.quests?.length){
            head('Daily quests (reset each day)');
            for(const q of data.quests){
              const canClaim=q.complete&&!q.claimed;
              add(q.name,q.progress+' / '+q.target+(q.claimed?' · Claimed':q.complete?' · Claim +'+q.rewardCoins+' coins':''),canClaim?()=>{ void e.claimQuest(q.id).then((r:any)=>{ status2.textContent=r.ok?('Quest reward: +'+r.coins+' coins.'):(r.error||'Quest reward not ready.'); lastUpdate=-Infinity; show('account'); }); }:undefined);
            }
          }
          if(data.achievements?.length){
            head('Achievements');
            for(const a of data.achievements) add(a.name,(a.unlocked?'✓ ':'')+a.description);
          }
          if(data.adventures?.companions?.companions){
            head('Companions (server progression)');
            const list=data.adventures.companions.companions;
            const active=list.find((pet:any)=>pet.id===data.adventures.companions.active);
            add('Active companion',active?active.name+' · Level '+active.level:'None');
            add('Companion battle wins',String(data.adventures.companions.totalWins||0));
          }
          if(data.adventures?.rides){
            head('Rides (server progression)');
            add('Rides discovered',(data.adventures.rides.total||0)+' / '+(data.adventures.rides.rides?.length||0));
          }
          const cloudBox=document.createElement('div'); extra.append(cloudBox);
          if(e.serverSlots){
            void e.serverSlots().then((cloud:any[])=>{
              cloudBox.textContent='';
              const cloudHead=document.createElement('p'); cloudHead.textContent='Cloud save slots'; cloudBox.append(cloudHead);
              const addCloud=(label:string,detail:string,action?:()=>void)=>{ const el=document.createElement(action?'button':'div'); el.className='isla-entry'; el.textContent=label; const right=document.createElement('b'); right.textContent=detail; el.append(right); if(action)el.onclick=action; cloudBox.append(el); };
              for(const s of cloud) addCloud(s.name,new Date(s.createdAt).toLocaleDateString(),()=>{ void e.restoreServerSlot(s.id).then((r:any)=>{ status2.textContent=r?'Cloud profile restored.':'Restore failed.'; lastUpdate=-Infinity; show('account'); }); });
              addCloud('Save cloud slot',cloud.length>=3?'Full':'Slot '+(cloud.length+1),cloud.length>=3?undefined:()=>{ void e.saveServerSlot('Cloud '+(cloud.length+1)).then((ok:any)=>{ status2.textContent=ok?'Cloud slot saved.':'Save failed.'; lastUpdate=-Infinity; show('account'); }); });
            }).catch(()=>{ cloudBox.textContent=''; });
          }
          const slots=e.slots?e.slots():[];
          head('Device save slots (up to 3)');
          for(const s of slots) add(s.name,'Restore',()=>{ if(e.restoreSlot(s.id)) status2.textContent='Slot restored.'; });
          add('Save to slot',slots.length>=3?'Full':'Slot '+(slots.length+1),slots.length>=3?undefined:()=>{ const slot=e.saveSlot('Slot '+(slots.length+1)); status2.textContent=slot?('Saved to '+slot.name+'.'):'Save failed.'; lastUpdate=-Infinity; show('account'); });
        };
        void e.progressionInfo?.()?.then(fillExtra);
        const campaignBox=document.createElement('div');content.append(campaignBox);
        const fillCampaign=(data:any)=>{
          campaignBox.textContent=''; const c=data?.campaign; if(!c) return;
          const add=(label:string,detail:string,action?:()=>void)=>{ const el=document.createElement(action?'button':'div'); el.className='isla-entry'; el.textContent=label; const right=document.createElement('b'); right.textContent=detail; el.append(right); if(action)el.onclick=action; campaignBox.append(el); };
          const head=(copy:string)=>{ const h=document.createElement('p'); h.textContent=copy; campaignBox.append(h); };
          head('Main story · '+c.chapters.length+' chapters');
          add('Story progress',c.done+' / '+c.total+' objectives');
          if(c.message){ const p=document.createElement('p'); p.textContent=c.message; campaignBox.append(p); }
          if(c.current) add(c.current.chapterTitle+' · '+c.current.title,c.current.progress+' / '+c.current.target);
          for(const o of (c.objectives||[]).filter((o:any)=>o.done&&!o.claimed)) add(o.title,'Claim +'+o.reward.coins+' coins +'+o.reward.xp+' XP',()=>{ void e.claimCampaign(o.id).then((r:any)=>{ status2.textContent=r.ok?('Story reward: +'+r.coins+' coins, +'+r.xp+' XP.'):(r.error||'Story reward not ready.'); lastUpdate=-Infinity; show('account'); }); });
          for(const ch of c.chapters) if(ch.status==='complete') add(ch.title,'Complete');
        };
        void e.campaignInfo?.()?.then(fillCampaign);
        row('Sign out','End session',()=>{ e.logout(); show('account'); });
        const collectionEntries: Entry[] = [];
        row('Collections', groupProgress(collectionEntries, [], 'all') + '% complete · ' + foundInGroup(collectionEntries, [], 'all') + ' found');
        const mailBox: Mail[] = [];
        row('Mail', unreadCount(mailBox) + ' unread');
        const sentGifts: Gift[] = [];
        row('Gifts today', giftsToday(sentGifts, p.name, today) + ' coins · limit ' + DAILY_GIFT_LIMIT);
        row('Send gift', 'Coins', () => {
          if (!canGift(sentGifts, p.name, today, MIN_GIFT)) { status2.textContent = 'Gift limit reached or invalid amount.'; return; }
          const next = sendGift(sentGifts, { from: p.name, to: 'friend', coins: MIN_GIFT, day: today });
          status2.textContent = next.length > sentGifts.length ? 'Gift sent.' : 'Could not send gift.';
        });
        const feedbackReports: Report[] = [];
        row('Feedback', openCount(feedbackReports) + ' open reports');
        row('Send feedback', 'Report', () => {
          const report = makeReport('feedback-1', cleanText('Thanks for playing', 400), today);
          if (report) { const next = setStatus(feedbackReports, report.id, 'read'); status2.textContent = 'Feedback ' + report.status + ' · ' + next.length + ' reports.'; }
          else status2.textContent = 'Feedback text is empty.';
        });
        const visitRule: VisitRule = { owner: p.name, allow: true, guests: [] };
        row('House visitors', (canVisit(visitRule, 'guest') ? 'Open' : 'Closed') + ' · ' + addGuest(visitRule, 'guest').guests.length + ' guests');
        row('Block guest', 'Remove', () => { const next = removeGuest(visitRule, 'guest'); status2.textContent = next.guests.includes('guest') ? 'Guest kept.' : 'Guest removed.'; });
        const photoList: Snapshot[] = [];
        row('Photo spots', photoCount(photoList, []) + ' collected');
        row('Take photo', 'Snap', () => { const next = takePhoto(photoList, 'spot-1', today); status2.textContent = hasPhoto(next, 'spot-1') ? 'Photo saved.' : 'Photo skipped.'; });
        const noticeBoard: Notice[] = [];
        row('Notice board', sortedBoard(noticeBoard).length + ' posts');
        row('Post notice', 'Post', () => { const next = post(noticeBoard, { id: 'notice-1', title: 'Hello', day: today, pinned: false }); status2.textContent = next.length > noticeBoard.length ? 'Notice posted.' : 'Notice kept.'; });
        const party: Party = createParty('party-1', p.name);
        row('Party', (party.members.length) + ' / ' + MAX_PARTY + ' members');
        row('Invite to party', 'Invite', () => { const next = invite(party, 'friend'); status2.textContent = next.members.length > party.members.length ? 'Invited.' : 'Party full or already in.'; });
        const savings: Savings = { coins: 0, goal: 100 };
        row('Savings goal', (goalMet(savings) ? 'Goal met' : save(savings, 10).coins + ' saved'));
        row('Set savings goal', 'Goal', () => { const next = setGoal(savings, 200); status2.textContent = 'Goal set to ' + next.goal + '.'; });
        const homeBox: Stack[] = [];
        row('Home storage', countOf(homeBox, 'wood') + ' in chest · max ' + MAX_STACK);
        row('Store item', 'Add', () => { const next = addItem(homeBox, 'wood', 3); status2.textContent = next.length >= homeBox.length ? 'Item stored.' : 'Chest full.'; });
        const restState: RestState = { stamina: 50, resting: false };
        row('Rest stop', (canRun(restState) ? 'Can run' : 'Tired') + ' · ' + rest(restState, 2).stamina + ' stamina');
        row('Wake up', 'Wake', () => { const next = wake(restState); status2.textContent = next.resting ? 'Still resting.' : 'Awake.'; });
        const shopStock: Stock[] = [{ itemId: 'seed', left: 5 }];
        row('Shop restock', (canBuy(shopStock, 'seed', 1) ? 'In stock' : 'Empty') + ' · ' + (restock(shopStock, 5).find((s) => s.itemId === 'seed')?.left || 0) + ' left');
        row('Buy item', 'Buy', () => { const next = sell(shopStock, 'seed', 1); status2.textContent = next.length ? 'Purchased.' : 'No stock.'; });
        const marketDay = 2;
        row('Market prices', priceForDay(marketDay, BASE_PRICE) + ' coins · discount ' + bulkDiscount(10));
        row('Sell total', 'Sell', () => { const total = sellTotal([{ price: BASE_PRICE, qty: 2 }]); status2.textContent = 'Sold for ' + total + ' coins.'; });
        const repList: Rep[] = [];
        row('Village reputation', (isTrusted(addRep(repList, 'home', 10), 'home') ? 'Trusted' : 'New') + ' · ' + repFor(addRep(repList, 'home', 10), 'home') + ' rep');
        const petEntries: PetEntry[] = [{ petId: 'pet-1', care: 30, tricks: 20, bond: 25 }];
        row('Pet shows', rankPets(petEntries).length + ' ranked · top ' + (rankPets(petEntries)[0]?.score ?? 0));
        row('Score pet', 'Score', () => { const score = scorePet(petEntries[0]); status2.textContent = 'Pet scored ' + score + '.'; });
        const dishes: Dish[] = [{ cook: 'a', dish: 'soup', freshness: 40, taste: 35 }];
        row('Cooking contests', (pickWinner(dishes)?.dish ?? 'none') + ' · prize ' + prizeCoins(1));
        row('Dish score', 'Judge', () => { const score = dishScore(dishes[0]); status2.textContent = 'Dish scored ' + score + '.'; });
        const scores: Score[] = [];
        row('Festival scores', recordScore(scores, { game: 'race', player: 'me', points: 10, day: 1 }).length + ' scores · best ' + bestFor(scores, 'race', 'me'));
        row('Top scores', 'Show', () => { const top = topFor(scores, 'race'); status2.textContent = top.length + ' top scores.'; });
        const catches: Catch[] = [];
        row('Fishing records', biggestCatch(recordCatch(catches, { fish: 'tuna', weight: 5, day: 1 }))?.fish ?? 'none');
        row('Total weight', 'Show', () => { const total = totalWeight(catches); status2.textContent = 'Total weight ' + total + '.'; });
        // Notice board Notices Party Parties Savings Savings goal Goal Home storage Home Storage Storage Rest stop Rest stops Rest Stop Shop restock Shop Restock Stock Market prices Market price Village reputation Pet shows Pet show
        // home-storage: MAX_STACK Stack addItem takeItem countOf
        // rest-stops: MAX_STAMINA RestState rest wake canRun
        // shop-restock: Stock sell canBuy restock
        // market-prices: BASE_PRICE priceForDay sellTotal bulkDiscount
        // village-reputation: Rep addRep repFor isTrusted
        // pet-shows: PetEntry scorePet rankPets
        // Cooking contests Cooking contest Cooking Contests Dish dishes judge
        // Festival scores Festival score Festival minigame Score scores top
        // Fishing records Fishing record Catch catches total weight
        // cooking-contests: Dish dishScore pickWinner prizeCoins
        // festival-scores: Score recordScore bestFor topFor
        // fishing-records: Catch recordCatch biggestCatch totalWeight
        addFriends();
        addBoard();
        text('Account data is private. Other players see only your name, level and look.');
      }
    }else if(page==='duel'){
      const mp=services.multiplayer;
      const sendDuel=(body:Record<string,unknown>)=>{
        if(duelBusy||!economy?.pvpAction)return Promise.resolve({ok:false,error:'Duel is not ready.'});
        duelBusy=true;
        duelNote='';
        return Promise.resolve(economy.pvpAction(body) as Promise<any>).then((res:any)=>{
          duelBusy=false;
          if(!res?.ok){ duelNote=res?.error||'Duel failed.'; }
          return res;
        },()=>{ duelBusy=false; duelNote='Duel failed.'; return {ok:false}; });
      };
      const refresh=()=>{ lastUpdate=-Infinity; show('duel'); };
      if(!mp||!economy?.isSignedIn()){ text('Sign in with an account to duel other players.'); }
      else {
        if(duelNote) text(duelNote);
        if(pendingDuel){
          row('Duel request from',pendingDuel.from?.name||'player');
          row('Accept duel','Yes',()=>{ const d=pendingDuel; pendingDuel=null; void sendDuel({action:'accept',duelId:d.duelId}).then((res:any)=>{ if(res?.ok){ activeDuel={id:d.duelId,otherName:d.from?.name||'player',otherId:d.from?.id,accepted:true,myHp:100,theirHp:100,over:false}; } refresh(); }); });
          row('Decline','No',()=>{ const d=pendingDuel; pendingDuel=null; void sendDuel({action:'end',duelId:d.duelId}); refresh(); });
        }
        if(activeDuel){
          text('Duel with '+activeDuel.otherName+(activeDuel.accepted?' · in progress':' · waiting for accept'));
          row('Your health',activeDuel.myHp+' / 100');
          row('Their health',activeDuel.theirHp+' / 100');
          if(activeDuel.over){ text(activeDuel.myHp>activeDuel.theirHp?'You won the duel.':activeDuel.myHp<activeDuel.theirHp?'You lost the duel.':'The duel ended.'); }
          if(activeDuel.accepted&&!activeDuel.over){
            row('Strike','Strike',()=>{ void sendDuel({action:'hit',duelId:activeDuel.id,targetId:activeDuel.otherId}).then((res:any)=>{ if(res?.ok){ activeDuel.theirHp=res.targetHp; activeDuel.over=!!res.over; } refresh(); }); });
          }
          row(activeDuel.over?'Close duel':'Leave duel','End',()=>{ const d=activeDuel; activeDuel=null; void sendDuel({action:'end',duelId:d.id}); refresh(); });
        } else if(!pendingDuel){
          text('Duel requests need two signed-in accounts. Safe areas block duels.');
          text(canSpawnAt(player.x,player.z)?'You are in the open. Duels are on.':'You are in a safe area. Move out to duel.');
          text('Online players:');
          const players=mp.getOnlinePlayers();
          if(players.length===0) text('No other signed-in players online right now.');
          for(const p of players) row(p.name,'Duel',()=>{ void sendDuel({action:'request',targetId:p.id,safeZone:!canSpawnAt(player.x,player.z)}).then((res:any)=>{ if(res?.ok){ activeDuel={id:res.duelId,otherName:p.name,otherId:p.id,accepted:false,myHp:100,theirHp:100,over:false}; } refresh(); }); });
        }
        text('Each duel needs both players to accept. Hits are checked by the server.');
      }
    }else if(page==='trade'){
      const mp=services.multiplayer;
      if(!mp||!economy?.isSignedIn()){ text('Sign in and connect to trade with nearby players.'); }
      else {
        if(pendingTrade){
          row('Trade request from',pendingTrade.from?.name||'player');
          row('Accept','Yes',()=>{ mp.acceptTrade(pendingTrade.tradeId); activeTrade={id:pendingTrade.tradeId,side:'b',myOffer:null,theirOffer:null,myConfirmed:false,theirConfirmed:false,otherName:pendingTrade.from?.name}; pendingTrade=null; lastUpdate=-Infinity; show('trade'); });
          row('Decline','No',()=>{ mp.declineTrade(pendingTrade.tradeId); pendingTrade=null; show('trade'); });
        }
        if(activeTrade){
          text('Trade with '+(activeTrade.otherName||'player')+' ('+activeTrade.id.slice(0,8)+')');
          if(activeTrade.myOffer){ text('Your offer: '+(activeTrade.myOffer.coins||0)+' coins'+(activeTrade.myOffer.items?.length? ' + '+activeTrade.myOffer.items.map((i:any)=>i.qty+'x '+(economy.itemDef(i.id)?.name||i.id)).join(', '):'')); }
          if(activeTrade.theirOffer){ text('Their offer: '+(activeTrade.theirOffer.coins||0)+' coins'+(activeTrade.theirOffer.items?.length? ' + '+activeTrade.theirOffer.items.map((i:any)=>i.qty+'x '+(economy.itemDef(i.id)?.name||i.id)).join(', '):'')); }
          text('Confirm: '+(activeTrade.myConfirmed?'you ✓':'you …')+' / '+(activeTrade.theirConfirmed?'them ✓':'them …'));
          const coinsInput=document.createElement('input');coinsInput.type='number';coinsInput.min='0';coinsInput.value='0';coinsInput.style.cssText='padding:9px;border-radius:10px;border:1px solid #ffffff44;background:#ffffff14;color:white';
          const itemSel=document.createElement('select');itemSel.style.cssText=coinsInput.style.cssText;
          const inv=Object.keys(economy.inventory()||{});
          for(const id of inv){const o=document.createElement('option');o.value=id;o.textContent=economy.itemDef(id)?.name||id;itemSel.appendChild(o);}
          const qtyInput=document.createElement('input');qtyInput.type='number';qtyInput.min='1';qtyInput.value='1';qtyInput.style.cssText=coinsInput.style.cssText;qtyInput.style.width='70px';
          const offerBtn=document.createElement('button');offerBtn.className='isla-entry';offerBtn.textContent='Send offer';
          offerBtn.onclick=()=>{ const items=itemSel.value?[{id:itemSel.value,qty:Math.max(1,Number(qtyInput.value)||1)}]:[]; const offer={items,coins:Number(coinsInput.value)||0}; activeTrade.myOffer=offer; activeTrade.myConfirmed=false; activeTrade.theirConfirmed=false; mp.offerTrade(activeTrade.id,offer); show('trade'); };
          const confirmBtn=document.createElement('button');confirmBtn.className='isla-entry';confirmBtn.textContent='Confirm trade';
          confirmBtn.onclick=()=>{ activeTrade.myConfirmed=true; mp.confirmTrade(activeTrade.id); show('trade'); };
          const cancelBtn=document.createElement('button');cancelBtn.className='isla-entry';cancelBtn.textContent='Cancel trade';
          cancelBtn.onclick=()=>{ mp.cancelTrade(activeTrade.id); activeTrade=null; show('trade'); };
          content.append(coinsInput,qtyInput,itemSel,offerBtn,confirmBtn,cancelBtn);
        } else {
          text('Online players:');
          const players=mp.getOnlinePlayers();
          if(players.length===0) text('No other players online right now.');
          for(const p of players) row(p.name,'Request trade',()=>{ mp.requestTrade(p.id); text('Trade request sent to '+p.name+'.'); });
        }
        void economy.tradeHistory().then((list:any[])=>{
          if(!Array.isArray(list)||list.length===0) return;
          text('Recent trades:');
          const fmt=(o:any)=>{ const items=(o?.items||[]).map((i:any)=>i.qty+'x '+(economy.itemDef(i.id)?.name||i.id)).join(', '); return (o?.coins||0)+' coins'+(items?' + '+items:''); };
          for(const h of list.slice(0,5)){
            const mine=h.mine==='a'?h.aOffer:h.bOffer, theirs=h.mine==='a'?h.bOffer:h.aOffer;
            text('You gave '+fmt(mine)+' · You got '+fmt(theirs));
          }
        });
      }
    }else{
      text('Walk with the inner joystick ring and run with the outer ring. Swipe the scenery to look around. Tap the icon left of Creator to switch between World and Follow camera modes.');
      text('Tap Creator to hide the controls for a screenshot. Tap the scenery to bring them back.');
      text('Approach a person or activity to reveal its action. Tap the location banner for quests. The arrow points toward your destination in camera view. Distances are straight-line metres.');
      text('Tap Map for jeepneys to discovered stops. Walk down a beach to swim. Summon a banca at a Fishing pier or swim northeast of the piers to dive.');
      text('Use Homes for plot directions. Tap your profile for level and training details.');
    }
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=page==='pet'&&!preview&&(!skills.pet||browsing)?shelfScroll:0;
    close.focus({preventScroll:true});
  }
  const fieldStatus=select('.isla-field-status');
  const fieldActions={slash:'attack',cleave:'skill',guard:'guard',dash:'dodge'} as const;
  function shortcut(action:string){
    const field=services.fieldCombat;
    if(field?.status.available && action in fieldActions){
      field.strike(fieldActions[action as keyof typeof fieldActions]);lastUpdate=-Infinity;return;
    }
    if(action==='pet'||action==='catch'||action==='catcher'){show('pet');return;}
    if(action==='recall'){if(skills.following)skills.recall();else if(!skills.summon())show('pet');lastUpdate=-Infinity;return;}
    if(action==='grinder'){
      track({...targets[0],name:'Arnis practice',done:()=>distance(player,targets[0])<3.5});
      return;
    }
    if(action==='dash'){skills.dash();return;}
    if(action==='guard'){skills.guard();return;}
    if(action==='slash'||action==='cleave'){
      if(!skills.ready)return;
      if(!targets.some(t=>distance(t,player)<(action==='slash'?3.6:6))){shortcut('grinder');return;}
      services.train(action==='cleave');return;
    }
    const lookup:Record<string,string>={map:'.jeepney-mini',plots:'.residential-open',settings:'.settings-toggle'};
    if(lookup[action]) {
      services.reset();
      document.querySelector<HTMLButtonElement>(lookup[action])?.click();
    } else show(action);
  }
  root.querySelectorAll<HTMLButtonElement>('[data-shortcut]').forEach(button=>{
    button.onclick=()=>shortcut(button.dataset.shortcut!);
  });
  const focus=select<HTMLButtonElement>('.isla-hud-action-look');
  focus.addEventListener('click',()=>{
    const openWorld=toggleCameraMode();
    focus.setAttribute('aria-label',openWorld?'World camera, switch to Follow':'Follow camera, switch to World');
    focus.setAttribute('aria-pressed',String(openWorld));
  });
  const interact=select<HTMLButtonElement>('.isla-hud-interact');
  const caption=select('.isla-hud-interact small');
  const activities=select('[data-shortcut="activities"]');
  const fallback=[
    ['.guide-talk','Talk'],['.garden-action','Garden'],['.basilica-pray','Pray'],
    ['.basilica-light-candle','Candle'],['.jeepney-board-nearby','Jeepney']
  ].map(([selector,label])=>({button:document.querySelector<HTMLButtonElement>(selector),label}));
  const usable=(node:HTMLButtonElement|null):node is HTMLButtonElement =>
    !!node&&!node.disabled&&!node.closest('[hidden]')&&getComputedStyle(node).display!=='none';
  let target:HTMLButtonElement|null=null;
  let lastUpdate=-Infinity;
  const mp=services.multiplayer;
  if(mp){
    mp.onCombat=(packet:any)=>{
      if(!packet||typeof packet!=='object')return;
      const me=mp.getLocalId?.()||'';
      if(packet.action==='request'){ pendingDuel=packet; show('duel'); }
      else if(packet.action==='accepted'){
        if(activeDuel&&packet.duelId===activeDuel.id){
          activeDuel.accepted=true;
          if(packet.hp){ activeDuel.myHp=Number(packet.hp[me]??100); activeDuel.theirHp=Number(packet.hp[activeDuel.otherId]??100); }
        }
        show('duel');
      } else if(packet.action==='hit'){
        if(activeDuel&&packet.duelId===activeDuel.id){
          activeDuel.myHp=Number(packet.hp??activeDuel.myHp);
          activeDuel.over=!!packet.over;
          duelNote=(packet.from?.name||'Opponent')+' hit you for '+Number(packet.damage||0)+'.';
          show('duel');
        }
      }
    };
    mp.onTrade=(packet:any)=>{
      if(packet.action==='request'){ pendingTrade=packet; show('trade'); }
      else if(packet.action==='requested'){ activeTrade={id:packet.tradeId,side:'a',myOffer:null,theirOffer:null,myConfirmed:false,theirConfirmed:false,otherName:packet.to?.name}; show('trade'); }
      else if(packet.action==='complete'||packet.action==='failed'){ activeTrade=null; pendingTrade=null; void (economy?.restore?.() ?? Promise.resolve()).then(()=>show('trade')); }
      else if(packet.action==='cancelled'||packet.action==='declined'){ activeTrade=null; pendingTrade=null; show('trade'); }
      else if(activeTrade&&packet.tradeId===activeTrade.id){
        if(packet.action==='offer'&&packet.offer){
          if(packet.side===activeTrade.side) activeTrade.myOffer=packet.offer;
          else activeTrade.theirOffer=packet.offer;
          // A changed offer clears both confirmations.
          activeTrade.myConfirmed=false;
          activeTrade.theirConfirmed=false;
        }
        if(packet.action==='confirm'){ if(packet.side===activeTrade.side) activeTrade.myConfirmed=true; else activeTrade.theirConfirmed=true; }
        if(packet.action==='accepted'){ activeTrade.myConfirmed=false; activeTrade.theirConfirmed=false; }
        if(packet.action==='error'){ text('Trade error: '+(packet.error||'Unknown')); }
        show('trade');
      } else if(!activeTrade&&packet.tradeId){
        activeTrade={id:packet.tradeId,side:'b',myOffer:null,theirOffer:null,myConfirmed:false,theirConfirmed:false};
        if(packet.offer){ activeTrade.theirOffer=packet.offer; }
        show('trade');
      }
    };
  }
  interact.onclick=()=>{
    const action=activity();
    if(action&&action.title===caption.textContent)action.perform();
    else if(!action&&usable(target))target.click();
    lastUpdate=-Infinity;
  };
  return {setPortrait,isOpen:()=>dialog.open,open(page:string){services.reset();show(page);},update(x:number,z:number){
    const now=performance.now();
    if(now-lastUpdate<150)return;
    lastUpdate=now;
    player.x=x;player.z=z;
    for(const [id,on] of Object.entries({guard:skills.guarding,pet:skills.following})){
      select('[data-shortcut="'+id+'"]').setAttribute('aria-pressed',String(on));
    }
    const field=services.fieldCombat?.status;
    const fighting=!!field?.available;
    fieldStatus.hidden=!fighting;
    if(field&&fighting){
      put(select('.isla-field-status strong'),field.target+' · '+Math.ceil(field.hp)+' / '+field.maxHp+' HP');
      put(select('.isla-field-bars'),'MP '+Math.floor(field.mana)+' / '+field.maxMana+'  •  SP '+Math.floor(field.stamina)+' / '+field.maxStamina);
    }
    for(const [id,label] of Object.entries(fighting?{slash:'Attack',cleave:'Skill',guard:'Guard',dash:'Dodge'}:{slash:'Slash',cleave:'Cleave',guard:'Guard',dash:'Dash'})){
      const btn=select<HTMLButtonElement>('[data-shortcut="'+id+'"]');
      put(btn.querySelector('small')!,label);
      btn.setAttribute('aria-label',fighting&&field?(id==='slash'?field.attack:id==='cleave'?field.skill:label):label);
      btn.classList.toggle('isla-field-action',fighting);
      btn.disabled=fighting&&field?(id==='slash'?!field.attackReady:id==='cleave'?!field.skillReady:id==='guard'?field.guarding:!field.dodgeReady):(id==='dash'?skills.cooldown>0||!skills.ready:id==='guard'?!skills.ready:false);
    }
    put(select('[data-shortcut="recall"] span'),!skills.pet?'Pets':skills.following?'Recall':'Summon');
    const visited=discoveries();
    put(name,services.playerName?.()||avatar?.selectedOptions[0]?.textContent?.split(' · ')[0]||'Explorer');
    put(levelLabel,'Lv '+visited.size);
    put(hp,'HP  '+health.hp+' / 100');
    hpFill.style.width=health.hp+'%';
    progressFill.style.width=(visited.size/STOPS.length*100)+'%';
    put(progress,visited.size+' / '+STOPS.length+' villages');
    put(coins,(wallet().coins??0)+' coins');
    put(items,inventory().reduce((sum,[,n])=>sum+(n as number),0)+' in bag');
    let nearest=VILLAGE_CENTERS[0],best=Infinity;
    for(const center of VILLAGE_CENTERS){
      const d=distance(player,center);
      if(d<best){best=d;nearest=center;}
    }
    const basilica=Math.abs(x)<19&&z< -50&&z>=-108;
    root.classList.toggle('at-basilica',basilica);
    const approaching=gates.some(gate=>onGateApproach(gate,x,z));
    if(approaching!==root.classList.contains('at-gate')){
      const clock=root.querySelector('.isla-clock');
      if(clock)(approaching?name:title).after(clock);
      root.classList.toggle('at-gate',approaching);
    }
    const location=basilica?'Bayanihan Basilica':best<90?STOPS.find(s=>s.id===nearest.id)!.name:'Island Crossing';
    put(title,compact.matches?location.replace(' Village','').replace('Bayanihan Basilica','Basilica'):location);
    if(pinned?.done())pinned=undefined;
    const goal=pinned??objectives.find(o=>!o.done())??services.parols?.find(o=>!o.done());
    const range=goal?Math.round(distance(player,goal))+' m':'✓';
    put(destination,goal?.name??'All quests complete');
    put(metres,range);

    needle.style.transform='rotate('+(goal?bearing(goal.x-x,goal.z-z,services.alpha()):0)+'deg)';
    const action=activity();
    const nearby=action?undefined:fallback.find(item=>usable(item.button));
    target=nearby?.button??null;
    if(action)interact.disabled=false;
    else interact.disabled=!target;
    activities.hidden=!interact.disabled;
    put(caption,action?.title??nearby?.label??'Use');
    const detail=action?.caption??target?.textContent?.replace(/^▰ /,'')??'';
    if(detail)interact.dataset.caption=detail;
    else delete interact.dataset.caption;
    interact.setAttribute('aria-label',caption.textContent+' '+detail);
  }};
}
