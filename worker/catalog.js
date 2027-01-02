export const ITEMS = [
  { id:'flower-seeds', name:'Flower seeds', category:'seed', description:'Seeds for a colorful garden.', rarity:'common', price:12, sellPrice:4, stackable:true, icon:'seed' },
  { id:'garden-vegetable', name:'Garden vegetable', category:'material', description:'Fresh crop from the Bayanihan garden.', rarity:'common', price:0, sellPrice:0, stackable:true, icon:'food' },
  { id:'fishing-bait', name:'Fishing bait', category:'tool', description:'Bait for your next fishing trip.', rarity:'common', price:15, sellPrice:5, stackable:true, icon:'bait' },
  { id:'training-shield', name:'Training shield', category:'armor', description:'A sturdy practice shield.', rarity:'uncommon', price:45, sellPrice:15, stackable:false, icon:'shield', equipSlot:'armor' },
  { id:'bamboo-lantern', name:'Bamboo lantern', category:'furniture', description:'A cozy decoration for home.', rarity:'common', price:20, sellPrice:7, stackable:true, icon:'lantern' },
  { id:'bibingka', name:'Bibingka', category:'food', description:'Freshly baked rice cake.', rarity:'common', price:10, sellPrice:3, stackable:true, icon:'food', heal:25 },
  { id:'pet-bowl', name:'Pet bowl', category:'pet', description:'A bowl for a future companion.', rarity:'common', price:18, sellPrice:6, stackable:true, icon:'bowl' },
  { id:'herbal-tea', name:'Herbal tea', category:'medicine', description:'A soothing herbal drink.', rarity:'common', price:14, sellPrice:5, stackable:true, icon:'tea', heal:15 },
  { id:'festival-scarf', name:'Festival scarf', category:'accessory', description:'A colorful woven scarf.', rarity:'uncommon', price:25, sellPrice:9, stackable:false, icon:'scarf', equipSlot:'accessory' },
  { id:'wooden-figurine', name:'Wooden figurine', category:'collectible', description:'A handmade souvenir.', rarity:'uncommon', price:30, sellPrice:12, stackable:true, icon:'figurine' },
  { id:'travel-map', name:'Travel map', category:'collectible', description:'A keepsake island map.', rarity:'uncommon', price:16, sellPrice:6, stackable:true, icon:'map' },
  { id:'wooden-sword', name:'Wooden sword', category:'weapon', description:'A light training blade.', rarity:'common', price:30, sellPrice:10, stackable:false, icon:'sword', equipSlot:'weapon' },
  { id:'explorer-hat', name:'Explorer hat', category:'accessory', description:'A wide-brimmed sun hat.', rarity:'uncommon', price:35, sellPrice:12, stackable:false, icon:'hat', equipSlot:'accessory' },
  { id:'garden-rug', name:'Garden rug', category:'furniture', description:'A woven rug for a home.', rarity:'common', price:22, sellPrice:8, stackable:true, icon:'rug' },
  { id:'house-plant', name:'House plant', category:'furniture', description:'A potted green plant.', rarity:'common', price:15, sellPrice:5, stackable:true, icon:'plant' },
  { id:'wall-art', name:'Wall art', category:'furniture', description:'A framed island scene.', rarity:'uncommon', price:28, sellPrice:10, stackable:true, icon:'art' },
  { id:'storage-chest', name:'Storage chest', category:'furniture', description:'A sturdy wooden chest.', rarity:'uncommon', price:40, sellPrice:14, stackable:true, icon:'chest' },
  { id:'flower-pot', name:'Flower pot', category:'furniture', description:'A clay pot for flowers.', rarity:'common', price:12, sellPrice:4, stackable:true, icon:'pot' },
  { id:'wooden-table', name:'Wooden table', category:'furniture', description:'A small table for a home.', rarity:'common', price:35, sellPrice:12, stackable:true, icon:'table' },
  { id:'wooden-chair', name:'Wooden chair', category:'furniture', description:'A simple chair for a home.', rarity:'common', price:20, sellPrice:7, stackable:true, icon:'chair' },
  { id:'oil-lamp', name:'Oil lamp', category:'furniture', description:'A warm lamp for a home.', rarity:'uncommon', price:28, sellPrice:10, stackable:true, icon:'lamp' },
  { id:'wooden-fence', name:'Wooden fence', category:'furniture', description:'A short fence for a garden.', rarity:'common', price:18, sellPrice:6, stackable:true, icon:'fence' },
  { id:'family-photo', name:'Family photo', category:'collectible', description:'A framed family photo.', rarity:'rare', price:60, sellPrice:20, stackable:true, icon:'photo' },
  { id:'quest-letter', name:'Errand letter', category:'quest', description:'A letter to deliver.', rarity:'common', price:0, sellPrice:0, stackable:true, icon:'letter' },
  { id:'pearl-necklace', name:'Pearl necklace', category:'accessory', description:'A necklace of island pearls.', rarity:'rare', price:0, sellPrice:0, stackable:false, icon:'pearl', equipSlot:'accessory', pearlPrice:10 },
  { id:'pearl-shard', name:'Pearl shard', category:'material', description:'A shard of island pearl.', rarity:'epic', price:0, sellPrice:0, stackable:true, icon:'pearl' }
];
export const ITEM_BY_ID = Object.fromEntries(ITEMS.map(i => [i.id, i]));
export const HOUSE_DESIGNS = [
  { id:'regular', name:'Regular House', description:'Affordable modern comfort.', price:150, theme:'modern', accent:'#f4e1ba', roof:'#a94e39', wall:'#f4e1ba' },
  { id:'bahay-kubo', name:'Bahay Kubo', description:'Traditional Filipino tropical architecture.', price:180, theme:'tropical', accent:'#f5dc9d', roof:'#8a5a3b', wall:'#f5dc9d' },
  { id:'enchanted', name:'Enchanted House', description:'Glowing windows, magical greenery and fantasy details.', price:480, theme:'magic', accent:'#b9a6e6', roof:'#6b4fb8', wall:'#cbbde3' },
  { id:'tree-house', name:'Tree House', description:'Raised woodland home with stairs and foliage.', price:300, theme:'woodland', accent:'#b2d6bc', roof:'#5a8f62', wall:'#d8e9d0' },
  { id:'fairy', name:'Fairy House', description:'Floral curves and magical lighting.', price:420, theme:'fairy', accent:'#f7b5b7', roof:'#ff9ecf', wall:'#ffe0f0' },
  { id:'royal-castle', name:'Royal Castle', description:'Small towers and royal decorations.', price:900, theme:'royal', accent:'#dfae5d', roof:'#8f2f3a', wall:'#e8d8b0' },
  { id:'modern-villa', name:'Modern Villa', description:'Contemporary glass and landscaping.', price:600, theme:'villa', accent:'#b3d7e5', roof:'#607c8a', wall:'#f0f6fa' },
  { id:'mushroom', name:'Mushroom House', description:'Whimsical fantasy cottage.', price:320, theme:'mushroom', accent:'#e8b5c6', roof:'#b74b6a', wall:'#f3d7e0' },
  { id:'japanese', name:'Japanese House', description:'Timber craftsmanship and a peaceful garden.', price:700, theme:'japanese', accent:'#d8c8aa', roof:'#5a3624', wall:'#f0e5d0' },
  { id:'arabian-palace', name:'Arabian Palace', description:'Dubai-inspired arches, domes and luxurious finishes.', price:1100, theme:'arabian', accent:'#ffe39a', roof:'#b77d58', wall:'#f9edda' }
];
export const HOUSE_BY_ID = Object.fromEntries(HOUSE_DESIGNS.map(h => [h.id, h]));
export const ENABLED_CURRENCIES = ['coins', 'pearls'];
export const FUTURE_CURRENCIES = [];
export const EARNINGS = {
  'errand-vendor': { coins: 12, cooldownMs: 60000, once: false },
  'garden-harvest': { coins: 8, cooldownMs: 30000, once: false },
  'garden-first-harvest': { coins: 10, cooldownMs: 0, once: true },
  'jeepney-discovery': { coins: 10, cooldownMs: 0, once: true, perKey: true },
  'arnis-practice': { coins: 5, cooldownMs: 45000, once: false },
  'fishing-catch': { coins: 15, cooldownMs: 45000, once: false },
  'delivery-complete': { coins: 20, cooldownMs: 120000, once: false },
  'reef-dive': { coins: 0, pearls: 1, cooldownMs: 60000, once: false }
};

export function validateExplorerName(value) {
  const name = String(value || '').trim();
  if (name.length < 2) return 'Use at least 2 characters.';
  if (name.length > 16) return 'Use no more than 16 characters.';
  if (!/^[\p{L}][\p{L}' -]*$/u.test(name)) return 'Use letters, spaces, apostrophe or hyphen only.';
  if (!/\p{L}/u.test(name)) return 'The name needs at least one letter.';
  return null;
}
export function validatePassword(value) {
  if (typeof value !== 'string') return 'Password is required.';
  if (value.length < 6) return 'Use at least 6 characters.';
  if (value.length > 64) return 'Use no more than 64 characters.';
  return null;
}
export function nameKey(name) { return String(name).trim().toLowerCase(); }
export function normalizeQuantity(value, max = 20) {
  if (typeof value !== 'number' || !Number.isInteger(value)) return 1;
  return Math.max(1, Math.min(max, value));
}
export function hashPassword(password, salt) {
  // Fallback hashing marker; real hashing happens in worker via Web Crypto.
  return password + ':' + salt;
}
export function canClaimLot(player, plotId, lot) {
  if (!player || typeof player.id !== 'string') return { ok: false, error: 'Sign in required.' };
  if (!Number.isInteger(plotId) || plotId < 1 || plotId > 30) return { ok: false, error: 'Unknown plot.' };
  if (lot && lot.ownerId && lot.ownerId !== player.id) return { ok: false, error: 'Plot already claimed.' };
  if (player.lot && player.lot !== plotId) return { ok: false, error: 'You already have a primary lot.' };
  return { ok: true };
}
export function canBuyHouse(player, houseId, wallet) {
  const house = HOUSE_BY_ID[houseId];
  if (!house) return { ok: false, error: 'Unknown house design.' };
  if (!wallet || wallet.coins < house.price) return { ok: false, error: 'Not enough coins.' };
  return { ok: true };
}
export function canPlaceHouse(plot, owner, rotation, offsetX, offsetZ) {
  if (!plot || plot.ownerId !== owner) return { ok: false, error: 'You do not own this lot.' };
  if (typeof rotation !== 'number' || !Number.isFinite(rotation)) return { ok: false, error: 'Invalid rotation.' };
  const snapped = Math.round(rotation / 15) * 15;
  if (Math.abs(snapped - rotation) > 0.001) return { ok: false, error: 'Rotate in 15 degree steps.' };
  if (snapped < -180 || snapped > 180) return { ok: false, error: 'Rotation out of range.' };
  if (typeof offsetX !== 'number' || !Number.isFinite(offsetX) || Math.abs(offsetX) > 1.5) return { ok: false, error: 'Placement offset too far sideways.' };
  if (typeof offsetZ !== 'number' || !Number.isFinite(offsetZ) || Math.abs(offsetZ) > 2) return { ok: false, error: 'Placement offset too far forward.' };
  return { ok: true, rotation: snapped };
}
export function canTrade(player, offer) {
  if (!offer || !Array.isArray(offer.items)) return { ok: false, error: 'Invalid offer.' };
  for (const line of offer.items) {
    if (!line || typeof line.id !== 'string' || !ITEM_BY_ID[line.id]) return { ok: false, error: 'Unknown item.' };
    if (typeof line.qty !== 'number' || !Number.isInteger(line.qty) || line.qty <= 0) return { ok: false, error: 'Invalid quantity.' };
  }
  if (typeof offer.coins !== 'number' || !Number.isInteger(offer.coins) || offer.coins < 0) return { ok: false, error: 'Invalid coin offer.' };
  return { ok: true };
}
export function exchangeTrade(a, b, aOffer, bOffer) {
  // Returns new inventory/coin deltas if both sides have enough.
  const aHas = (id) => (a.inventory[id] || 0);
  const bHas = (id) => (b.inventory[id] || 0);
  for (const line of aOffer.items) if (aHas(line.id) < line.qty) return { ok: false, error: a.name + ' lacks ' + line.id };
  for (const line of bOffer.items) if (bHas(line.id) < line.qty) return { ok: false, error: b.name + ' lacks ' + line.id };
  if ((a.coins || 0) < aOffer.coins) return { ok: false, error: a.name + ' lacks coins' };
  if ((b.coins || 0) < bOffer.coins) return { ok: false, error: b.name + ' lacks coins' };
  const nextA = { coins: (a.coins || 0) - aOffer.coins + bOffer.coins, inventory: { ...a.inventory } };
  const nextB = { coins: (b.coins || 0) - bOffer.coins + aOffer.coins, inventory: { ...b.inventory } };
  for (const line of aOffer.items) { nextA.inventory[line.id] -= line.qty; if (nextA.inventory[line.id] <= 0) delete nextA.inventory[line.id]; nextB.inventory[line.id] = (nextB.inventory[line.id] || 0) + line.qty; }
  for (const line of bOffer.items) { nextB.inventory[line.id] -= line.qty; if (nextB.inventory[line.id] <= 0) delete nextB.inventory[line.id]; nextA.inventory[line.id] = (nextA.inventory[line.id] || 0) + line.qty; }
  return { ok: true, nextA, nextB };
}
