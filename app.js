const STORAGE_KEY = "luxury-resale-tycoon-v1";
const TICK_MS = 1000;
const AUTO_SAVE_MS = 10000;
const WALK_IN_DEAL_MS = 12000;
const AMBIENT_EVENT_MS = 4000;

const brands = [
  { name: "Chanel", short: "C", base: 3200000, demand: 1.18 },
  { name: "Hermès", short: "H", base: 7200000, demand: 1.32 },
  { name: "Louis Vuitton", short: "LV", base: 2400000, demand: 1.08 },
  { name: "Rolex", short: "R", base: 9800000, demand: 1.25 },
  { name: "Dior", short: "D", base: 2600000, demand: 1.06 },
  { name: "Gucci", short: "G", base: 1800000, demand: 0.98 },
  { name: "Prada", short: "P", base: 2100000, demand: 1.02 },
];

const productTypes = ["토트백", "크로스백", "지갑", "시계", "스카프", "주얼리", "백팩"];
const conditions = [
  { label: "S급 미사용", multiplier: 1.22 },
  { label: "A급 최상", multiplier: 1.08 },
  { label: "B급 생활감", multiplier: 0.9 },
  { label: "C급 수선 필요", multiplier: 0.68 },
];
const rarities = [
  { label: "일반", multiplier: 0.95, weight: 46 },
  { label: "시즌 한정", multiplier: 1.18, weight: 30 },
  { label: "단종 인기", multiplier: 1.42, weight: 17 },
  { label: "희귀 컬렉터", multiplier: 1.9, weight: 7 },
];

const upgrades = [
  { id: "storage", name: "프리미엄 보관실", description: "재고 한도 +4", baseCost: 2200000, growth: 1.75, maxLevel: 8 },
  { id: "lens", name: "AI 감정 렌즈", description: "감정 정확도 +5%", baseCost: 3200000, growth: 1.9, maxLevel: 10 },
  { id: "marketing", name: "셀럽 위탁 마케팅", description: "판매가 +6%, 명성 획득 +1", baseCost: 4500000, growth: 2.05, maxLevel: 9 },
  { id: "showroom", name: "쇼룸 리뉴얼", description: "자동 판매 속도와 고가 상품 등장률 증가", baseCost: 8500000, growth: 2.25, maxLevel: 6 },
];

const staff = [
  { id: "buyer", name: "매입 바이어", description: "18초마다 자동 감정", baseCost: 3800000, growth: 1.85, maxLevel: 5 },
  { id: "seller", name: "라이브 커머스 셀러", description: "15초마다 재고 자동 판매", baseCost: 4200000, growth: 1.9, maxLevel: 5 },
  { id: "authenticator", name: "시니어 감정사", description: "감정 정확도 +7%, 위조 리스크 감소", baseCost: 5200000, growth: 2.0, maxLevel: 5 },
];

const ranks = [
  { name: "골목 매입점", reputation: 0, next: "명성 100을 달성하면 번화가 쇼룸으로 성장합니다." },
  { name: "번화가 쇼룸", reputation: 100, next: "명성 300을 달성하면 프리미엄 리셀 하우스가 됩니다." },
  { name: "프리미엄 리셀 하우스", reputation: 300, next: "명성 700을 달성하면 글로벌 리셀 그룹이 됩니다." },
  { name: "글로벌 리셀 그룹", reputation: 700, next: "이미 업계 최고 등급입니다. 순익 극대화에 도전하세요." },
];

const marketMoods = ["차분", "문의 증가", "경매 열기", "VIP 방문", "한정판 소문"];
const ambientEvents = [
  "쇼룸 앞 쇼윈도 조명이 켜지고 방문객이 머뭅니다.",
  "온라인 채팅으로 가격 문의가 들어왔습니다.",
  "라이브 커머스 대기열에 신규 시청자가 합류했습니다.",
  "감정 데스크에서 홀로그램 라벨을 스캔했습니다.",
  "SNS에서 오늘의 추천 재고가 공유되고 있습니다.",
];

const state = loadState();
let currentDeal = null;
let lastTick = Date.now();
let lastAutoSave = Date.now();
let toastTimer;

const $ = (id) => document.getElementById(id);
const money = (value) => `₩${Math.max(0, Math.floor(value)).toLocaleString("ko-KR")}`;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const createId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

const productIcons = {
  "토트백": { emoji: "👜", path: "M56 92h144l-12 104H68L56 92Zm38 0V73c0-23 16-39 34-39s34 16 34 39v19h-16V73c0-14-8-23-18-23s-18 9-18 23v19H94Z", accent: "M84 121h88v16H84zM94 154h68v13H94z" },
  "크로스백": { emoji: "💼", path: "M65 94h126c10 0 18 8 18 18v71c0 10-8 18-18 18H65c-10 0-18-8-18-18v-71c0-10 8-18 18-18Zm24 0c7-25 22-39 39-39s32 14 39 39h-18c-5-14-12-22-21-22s-16 8-21 22H89Z", accent: "M46 130h164v17H46zM118 138h20v19h-20z" },
  "지갑": { emoji: "👛", path: "M48 86h151c10 0 18 8 18 18v88c0 10-8 18-18 18H48c-10 0-18-8-18-18v-88c0-10 8-18 18-18Zm121 43h48v46h-48c-13 0-23-10-23-23s10-23 23-23Z", accent: "M169 146h18v13h-18zM47 111h84v12H47z" },
  "시계": { emoji: "⌚", path: "M103 26h50l-8 54c20 7 34 26 34 48s-14 41-34 48l8 54h-50l8-54c-20-7-34-26-34-48s14-41 34-48l-8-54Zm25 75a27 27 0 1 0 0 54 27 27 0 0 0 0-54Z", accent: "M124 111h10v22l20 13-7 10-23-16z" },
  "스카프": { emoji: "🧣", path: "M79 48c48 11 86 38 114 81 8 12 5 28-7 36-12 8-28 5-36-7-19-29-45-48-80-57L79 48Zm0 0-23 140c-2 14 7 26 21 28s26-7 28-21l11-69c-14-11-27-18-46-25l9-53Z", accent: "M77 69c36 10 66 31 90 62M68 116l39 20M62 151l39 20" },
  "주얼리": { emoji: "💎", path: "M128 42 210 96l-82 118L46 96l82-54Zm-48 58 48 69 48-69H80Zm12-26h72l-36-23-36 23Z", accent: "M80 100h96M94 75l34 94M162 75l-34 94" },
  "백팩": { emoji: "🎒", path: "M77 91c0-31 20-54 51-54s51 23 51 54v92c0 18-14 32-32 32H109c-18 0-32-14-32-32V91Zm30-1h42c0-15-8-25-21-25s-21 10-21 25Zm-46 29h16v66H61c-12 0-21-9-21-21v-24c0-12 9-21 21-21Zm118 0h16c12 0 21 9 21 21v24c0 12-9 21-21 21h-16v-66Z", accent: "M96 125h64v17H96zM105 166h46v13h-46z" },
};

function getProductType(item) {
  return item.productType ?? productTypes.find((type) => item.name?.includes(type)) ?? "토트백";
}

function productImage(type, label = "") {
  const icon = productIcons[type] ?? productIcons["토트백"];
  return `
    <svg viewBox="0 0 256 256" role="img" aria-label="${label || type} 이미지">
      <defs>
        <linearGradient id="luxuryFill" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stop-color="#3a2814" />
          <stop offset="0.58" stop-color="#8f5f20" />
          <stop offset="1" stop-color="#f8d477" />
        </linearGradient>
        <linearGradient id="shine" x1="0" x2="1">
          <stop offset="0" stop-color="#fff4c9" stop-opacity="0.92" />
          <stop offset="1" stop-color="#f3c969" stop-opacity="0.22" />
        </linearGradient>
      </defs>
      <circle cx="128" cy="128" r="112" fill="rgba(255,255,255,0.22)" />
      <path d="${icon.path}" fill="url(#luxuryFill)" stroke="#fff2bd" stroke-width="5" stroke-linejoin="round" />
      <path d="${icon.accent}" fill="none" stroke="url(#shine)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" />
      <text x="128" y="236" text-anchor="middle" fill="#4b320d" font-size="26" font-weight="900">${icon.emoji}</text>
    </svg>`;
}

function defaultState() {
  return {
    cash: 12000000,
    reputation: 0,
    inventory: [],
    upgrades: Object.fromEntries(upgrades.map((upgrade) => [upgrade.id, 0])),
    staff: Object.fromEntries(staff.map((member) => [member.id, 0])),
    logs: ["작은 중고명품 매입점을 오픈했습니다. 첫 진품을 찾아보세요."],
    lifetimeProfit: 0,
    soldCount: 0,
    visitorCount: 0,
    walkInProgress: 0,
    ambientProgress: 0,
    marketMood: "차분",
    lastUpdated: Date.now(),
  };
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved ? { ...defaultState(), ...saved } : defaultState();
  } catch {
    return defaultState();
  }
}

function saveState(showMessage = true) {
  state.lastUpdated = Date.now();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  if (showMessage) showToast("게임이 저장되었습니다.");
}

function weightedPick(list) {
  const total = list.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * total;
  for (const item of list) {
    roll -= item.weight;
    if (roll <= 0) return item;
  }
  return list.at(-1);
}

function getUpgradeLevel(id) { return state.upgrades[id] ?? 0; }
function getStaffLevel(id) { return state.staff[id] ?? 0; }
function getInventoryLimit() { return 8 + getUpgradeLevel("storage") * 4; }
function getAccuracy() {
  return clamp(66 + getUpgradeLevel("lens") * 5 + getStaffLevel("authenticator") * 7, 66, 98);
}
function getMarketingMultiplier() { return 1 + getUpgradeLevel("marketing") * 0.06; }
function getRank() {
  return ranks.reduce((best, rank) => (state.reputation >= rank.reputation ? rank : best), ranks[0]);
}

function createDeal(source = "manual") {
  if (state.inventory.length >= getInventoryLimit()) {
    showToast("보관실이 가득 찼습니다. 판매하거나 보관실을 업그레이드하세요.");
    return;
  }
  const rankBonus = ranks.indexOf(getRank()) * 0.08;
  const brand = brands[Math.floor(Math.random() * brands.length)];
  const condition = conditions[Math.floor(Math.random() * conditions.length)];
  const rarity = weightedPick(rarities);
  const productType = productTypes[Math.floor(Math.random() * productTypes.length)];
  const marketNoise = 0.86 + Math.random() * 0.32;
  const value = brand.base * brand.demand * condition.multiplier * rarity.multiplier * (1 + rankBonus) * marketNoise;
  const marginTarget = 0.52 + Math.random() * 0.2 - rarity.multiplier * 0.03;
  const cost = value * clamp(marginTarget, 0.42, 0.72);
  const fakeRisk = clamp(18 - getAccuracy() * 0.13 + rarity.multiplier * 2.5, 1, 22);
  currentDeal = {
    id: createId(),
    source,
    brand: brand.name,
    short: brand.short,
    name: `${brand.name} ${rarity.label} ${productType}`,
    productType,
    condition: condition.label,
    rarity: rarity.label,
    authenticity: Math.round(100 - fakeRisk),
    value: Math.round(value),
    cost: Math.round(cost),
    acquiredAt: Date.now(),
  };
  if (source === "walk-in") {
    addLog(`워크인 고객이 <b>${currentDeal.name}</b> 감정을 요청했습니다.`);
    showToast("새 워크인 상품이 감정 데스크에 도착했습니다.");
  } else if (source === "buyer") {
    addLog("매입 바이어가 새 상품을 감정 데스크에 올렸습니다.");
  }
  render();
}

function buyDeal() {
  if (!currentDeal) return;
  if (state.cash < currentDeal.cost) {
    showToast("현금이 부족합니다. 재고를 판매해 자금을 확보하세요.");
    return;
  }
  if (state.inventory.length >= getInventoryLimit()) {
    showToast("보관 한도가 부족합니다.");
    return;
  }
  const isAuthentic = Math.random() * 100 <= currentDeal.authenticity;
  state.cash -= currentDeal.cost;
  if (isAuthentic) {
    state.inventory.push(currentDeal);
    addLog(`<b>${currentDeal.name}</b> 매입 완료. 예상 마진 ${money(currentDeal.value - currentDeal.cost)}.`);
    showToast("진품 매입 성공! 재고에 추가되었습니다.");
  } else {
    const recovery = Math.round(currentDeal.cost * 0.18);
    state.cash += recovery;
    state.reputation = Math.max(0, state.reputation - 3);
    addLog(`<b>${currentDeal.name}</b> 위조품 판정. 청산 회수금 ${money(recovery)}만 확보했습니다.`);
    showToast("위조품이었습니다. 감정 정확도를 올려 리스크를 줄이세요.");
  }
  currentDeal = null;
  render();
}

function sellItem(id, automatic = false) {
  const index = state.inventory.findIndex((item) => item.id === id);
  if (index < 0) return false;
  const [item] = state.inventory.splice(index, 1);
  const saleNoise = 0.92 + Math.random() * 0.24;
  const salePrice = Math.round(item.value * getMarketingMultiplier() * saleNoise);
  const profit = salePrice - item.cost;
  state.cash += salePrice;
  state.lifetimeProfit += profit;
  state.soldCount += 1;
  state.reputation += Math.max(1, Math.round(profit / 1800000) + getUpgradeLevel("marketing"));
  addLog(`${automatic ? "자동 판매" : "판매"}: <b>${item.name}</b> ${money(salePrice)} 체결. 순익 ${money(profit)}.`);
  render();
  return true;
}

function sellBestItem(automatic = false) {
  if (!state.inventory.length) {
    showToast("판매할 재고가 없습니다.");
    return;
  }
  const best = [...state.inventory].sort((a, b) => (b.value - b.cost) - (a.value - a.cost))[0];
  sellItem(best.id, automatic);
}

function sellAll() {
  if (!state.inventory.length) {
    showToast("판매할 재고가 없습니다.");
    return;
  }
  [...state.inventory].forEach((item) => sellItem(item.id));
}

function getCost(definition, level) {
  return Math.round(definition.baseCost * definition.growth ** level);
}

function buyProgression(type, id) {
  const collection = type === "upgrade" ? upgrades : staff;
  const levels = type === "upgrade" ? state.upgrades : state.staff;
  const definition = collection.find((item) => item.id === id);
  const level = levels[id] ?? 0;
  if (!definition || level >= definition.maxLevel) return;
  const cost = getCost(definition, level);
  if (state.cash < cost) {
    showToast("업그레이드 비용이 부족합니다.");
    return;
  }
  state.cash -= cost;
  levels[id] = level + 1;
  addLog(`<b>${definition.name}</b> 레벨 ${levels[id]} 달성.`);
  render();
}

function tick() {
  const now = Date.now();
  const elapsed = now - lastTick;
  lastTick = now;

  updateAmbientStore(elapsed);

  const buyerLevel = getStaffLevel("buyer");
  if (!currentDeal && buyerLevel > 0 && state.inventory.length < getInventoryLimit()) {
    state.buyerProgress = (state.buyerProgress ?? 0) + elapsed;
    const buyerInterval = Math.max(7000, 18000 - buyerLevel * 2200);
    if (state.buyerProgress >= buyerInterval) {
      state.buyerProgress = 0;
      createDeal("buyer");
    }
  }

  const sellerLevel = getStaffLevel("seller");
  if (sellerLevel > 0 && state.inventory.length > 0) {
    state.sellerProgress = (state.sellerProgress ?? 0) + elapsed;
    const sellerInterval = Math.max(6000, 15000 - sellerLevel * 1800 - getUpgradeLevel("showroom") * 700);
    if (state.sellerProgress >= sellerInterval) {
      state.sellerProgress = 0;
      sellBestItem(true);
    }
  }

  if (now - lastAutoSave > AUTO_SAVE_MS) {
    lastAutoSave = now;
    saveState(false);
  }
  renderActivity();
  renderTimerLabels();
}

function updateAmbientStore(elapsed) {
  const showroomBoost = getUpgradeLevel("showroom") * 450;
  state.walkInProgress = (state.walkInProgress ?? 0) + elapsed + showroomBoost;
  state.ambientProgress = (state.ambientProgress ?? 0) + elapsed;

  if (state.ambientProgress >= AMBIENT_EVENT_MS) {
    state.ambientProgress = 0;
    state.visitorCount = (state.visitorCount ?? 0) + 1 + Math.floor(Math.random() * (2 + getUpgradeLevel("marketing")));
    state.marketMood = marketMoods[Math.floor(Math.random() * marketMoods.length)];
    addLog(ambientEvents[Math.floor(Math.random() * ambientEvents.length)]);
    renderLogs();
  }

  if (!currentDeal && state.inventory.length < getInventoryLimit() && state.walkInProgress >= getWalkInInterval()) {
    state.walkInProgress = 0;
    createDeal("walk-in");
  }
}

function getWalkInInterval() {
  return Math.max(5500, WALK_IN_DEAL_MS - getUpgradeLevel("showroom") * 900 - getStaffLevel("buyer") * 600);
}

function addLog(message) {
  state.logs.unshift(message);
  state.logs = state.logs.slice(0, 30);
}

function getCashPerMinute() {
  const base = getStaffLevel("seller") * 420000 + getUpgradeLevel("showroom") * 160000;
  const inventoryPotential = state.inventory.reduce((sum, item) => sum + Math.max(0, item.value - item.cost), 0) / 10;
  return Math.round(base + inventoryPotential);
}

function render() {
  $("cash").textContent = money(state.cash);
  $("cashPerMinute").textContent = `분당 예상 순익 ${money(getCashPerMinute())}`;
  $("reputation").textContent = state.reputation.toLocaleString("ko-KR");
  $("inventoryCount").textContent = state.inventory.length;
  $("inventoryLimit").textContent = getInventoryLimit();
  $("accuracy").textContent = `${getAccuracy()}%`;
  const rank = getRank();
  $("storeRank").textContent = rank.name;
  $("rankHint").textContent = rank.next;
  renderActivity();

  renderDeal();
  renderInventory();
  renderProgression("upgrade", upgrades, state.upgrades, $("upgradeList"));
  renderProgression("staff", staff, state.staff, $("staffList"));
  renderLogs();
  renderTimerLabels();
}

function renderDeal() {
  $("dealEmpty").classList.toggle("hidden", Boolean(currentDeal));
  $("dealCard").classList.toggle("hidden", !currentDeal);
  if (!currentDeal) return;
  $("productArt").innerHTML = productImage(getProductType(currentDeal), currentDeal.name);
  $("dealBrand").textContent = currentDeal.brand;
  $("dealName").textContent = currentDeal.name;
  $("dealCondition").textContent = currentDeal.condition;
  $("dealRarity").textContent = currentDeal.rarity;
  $("dealAuthenticity").textContent = `${currentDeal.authenticity}%`;
  $("dealValue").textContent = money(currentDeal.value);
  $("dealCost").textContent = money(currentDeal.cost);
  $("buyButton").disabled = state.cash < currentDeal.cost || state.inventory.length >= getInventoryLimit();
}

function renderInventory() {
  const list = $("inventoryList");
  if (!state.inventory.length) {
    list.innerHTML = `<div class="empty-state"><strong>재고가 비어 있습니다.</strong><p>감정 후 매입하면 판매 후보가 표시됩니다.</p></div>`;
    return;
  }
  list.innerHTML = state.inventory.map((item) => `
    <article class="inventory-item">
      <div class="inventory-main">
        <div class="item-thumb">${productImage(getProductType(item), item.name)}</div>
        <div>
          <h3>${item.name}</h3>
          <p>${item.condition} · ${item.rarity} · 매입가 ${money(item.cost)}</p>
          <div class="item-meta">
            <span>예상가 ${money(item.value)}</span>
            <span>예상마진 ${money(item.value - item.cost)}</span>
          </div>
        </div>
      </div>
      <div class="price-action">
        <strong>${money(item.value * getMarketingMultiplier())}</strong>
        <button class="secondary-button compact" data-sell="${item.id}" type="button">판매</button>
      </div>
    </article>
  `).join("");
  list.querySelectorAll("[data-sell]").forEach((button) => {
    button.addEventListener("click", () => sellItem(button.dataset.sell));
  });
}

function renderProgression(type, definitions, levels, root) {
  root.innerHTML = definitions.map((definition) => {
    const level = levels[definition.id] ?? 0;
    const complete = level >= definition.maxLevel;
    const cost = complete ? "최대" : money(getCost(definition, level));
    const disabled = complete || state.cash < getCost(definition, level);
    return `
      <article class="upgrade-item">
        <div>
          <h3>${definition.name} <span class="pill">Lv.${level}/${definition.maxLevel}</span></h3>
          <p>${definition.description}</p>
        </div>
        <div class="price-action">
          <strong>${cost}</strong>
          <button class="primary-button compact" data-${type}="${definition.id}" ${disabled ? "disabled" : ""} type="button">
            ${complete ? "완료" : "구매"}
          </button>
        </div>
      </article>
    `;
  }).join("");
  root.querySelectorAll(`[data-${type}]`).forEach((button) => {
    button.addEventListener("click", () => buyProgression(type, button.dataset[type]));
  });
}

function renderLogs() {
  $("logList").innerHTML = state.logs.map((log) => `<li>${log}</li>`).join("");
}

function selectTab(tabName) {
  document.querySelectorAll("[data-tab]").forEach((button) => {
    const active = button.dataset.tab === tabName;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });
  {
    const panels = {
      upgrade: $("upgradePanel"),
      staff: $("staffPanel"),
      log: $("logPanel"),
    };
    Object.entries(panels).forEach(([name, panel]) => {
      const active = name === tabName;
      panel.classList.toggle("active", active);
      panel.hidden = !active;
    });
  }
}

function renderActivity() {
  $("marketMood").textContent = state.marketMood ?? "차분";
  $("visitorCount").textContent = `${(state.visitorCount ?? 0).toLocaleString("ko-KR")}명`;
  if (currentDeal) {
    $("autoScoutTimer").textContent = "감정 대기";
    return;
  }
  const remaining = Math.ceil((getWalkInInterval() - (state.walkInProgress ?? 0)) / 1000);
  $("autoScoutTimer").textContent = `${Math.max(1, remaining)}초`;
}

function renderTimerLabels() {
  const buyerLevel = getStaffLevel("buyer");
  if (currentDeal) {
    $("dealTimer").textContent = "감정 완료";
  } else if (buyerLevel > 0) {
    const interval = Math.max(7000, 18000 - buyerLevel * 2200);
    const remaining = Math.ceil((interval - (state.buyerProgress ?? 0)) / 1000);
    $("dealTimer").textContent = `자동 감정 ${Math.max(1, remaining)}초`;
  } else {
    const remaining = Math.ceil((getWalkInInterval() - (state.walkInProgress ?? 0)) / 1000);
    $("dealTimer").textContent = `워크인 ${Math.max(1, remaining)}초`;
  }
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}

function resetGame() {
  if (!confirm("정말 새 게임으로 초기화할까요?")) return;
  Object.assign(state, defaultState());
  currentDeal = null;
  saveState(false);
  render();
  showToast("새 매장을 오픈했습니다.");
}

$("appraiseButton").addEventListener("click", () => { state.walkInProgress = 0; createDeal("manual"); });
$("buyButton").addEventListener("click", buyDeal);
$("skipButton").addEventListener("click", () => { currentDeal = null; render(); });
$("sellBestButton").addEventListener("click", sellBestItem);
$("sellAllButton").addEventListener("click", sellAll);
$("saveGame").addEventListener("click", () => saveState(true));
$("resetGame").addEventListener("click", resetGame);
document.querySelectorAll("[data-tab]").forEach((button) => {
  button.addEventListener("click", () => selectTab(button.dataset.tab));
});

render();
setInterval(tick, TICK_MS);
