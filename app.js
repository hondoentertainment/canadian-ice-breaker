import {
  CUSTOM_ID,
  DECKS,
  MAX_CUSTOM,
  STARTERS,
  advance,
  cleanQuestions,
  decodeShare,
  encodeShare,
  findDeck,
  goBack,
  isFinished,
  isValidRun,
  skip,
  startRun,
} from "./deck.js";

const STORAGE_KEY = "canadian-ice-breaker-v1";
const TURN_SECONDS = 60;
const byId = (id) => document.getElementById(id);

const saved = load();
let custom = cleanQuestions(saved.custom);
let deck = findDeck(saved.deckId, custom);
let run = isValidRun(saved.run, deck) ? saved.run : startRun(deck);
let timer = null;

// Questions from someone else's link. They are played, never saved over your own.
let guest = null;

const shared = decodeShare(location.hash);
if (shared?.deckId === CUSTOM_ID && shared.custom.join("\n") !== custom.join("\n")) {
  guest = shared.custom;
  deck = findDeck(CUSTOM_ID, guest);
  run = startRun(deck);
} else if (shared) {
  if (shared.deckId !== deck.id) {
    deck = findDeck(shared.deckId, custom);
    run = startRun(deck);
  }
  clearLink();
}

function playable() {
  return guest ?? custom;
}

function clearLink() {
  history.replaceState(null, "", location.pathname + location.search);
}

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    return {};
  }
}

function save() {
  const current = guest ? {} : { deckId: deck.id, run };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ custom, ...current }));
  } catch {
    // Private browsing or a blocked iframe: the deck still works, it just forgets.
  }
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function renderDecks() {
  const extra = playable();
  const decks = extra.length > 0 ? [...DECKS, findDeck(CUSTOM_ID, extra)] : DECKS;
  byId("deck-picker").replaceChildren(
    ...decks.map((option) => {
      const button = el("button", "deck-chip", option.name);
      button.type = "button";
      button.setAttribute("aria-pressed", String(option.id === deck.id));
      button.addEventListener("click", () => chooseDeck(option.id));
      return button;
    }),
  );
  byId("deck-blurb").textContent = deck.blurb;
}

function renderCard() {
  const total = run.order.length;
  const finished = isFinished(run);
  byId("card-count").textContent = finished ? "Deck finished" : `Card ${run.position + 1} of ${total}`;
  byId("card-text").textContent = finished
    ? "That's every question. Shuffle to go again, or pick another deck."
    : deck.questions[run.order[run.position]];
  byId("card-starter").textContent = finished ? "" : STARTERS[run.order[run.position] % STARTERS.length];
  byId("progress-bar").style.width = `${(run.position / total) * 100}%`;
  byId("next").textContent = finished ? "Shuffle and restart" : "Next question";
  byId("back").disabled = run.position === 0;
  byId("skip").disabled = finished || run.position >= total - 1;
  byId("timer").disabled = finished;
}

function renderList() {
  byId("list-heading").textContent = `All ${deck.questions.length} questions in ${deck.name}`;
  byId("question-grid").replaceChildren(
    ...deck.questions.map((question, index) => {
      const item = el("li", "question-card");
      const number = el("span", "question-card__number", String(index + 1));
      number.setAttribute("aria-hidden", "true");
      item.append(number, el("p", "question-card__text", question));
      return item;
    }),
  );
}

function renderCustom() {
  byId("custom-list").replaceChildren(
    ...custom.map((question) => {
      const item = el("li", "custom-item");
      const remove = el("button", "link-button", "Remove");
      remove.type = "button";
      remove.setAttribute("aria-label", `Remove: ${question}`);
      remove.addEventListener("click", () => setCustom(custom.filter((other) => other !== question)));
      item.append(el("span", "", question), remove);
      return item;
    }),
  );
  byId("custom-count").textContent = custom.length > 0 ? `${custom.length} of ${MAX_CUSTOM} saved on this device.` : "";
}

function render() {
  renderDecks();
  renderCard();
  renderList();
  renderCustom();
  save();
}

function setRun(next) {
  stopTimer();
  run = next;
  renderCard();
  save();
}

function chooseDeck(id) {
  stopTimer();
  if (guest && id !== CUSTOM_ID) {
    guest = null;
    clearLink();
  }
  deck = findDeck(id, playable());
  run = startRun(deck);
  render();
}

function setCustom(questions) {
  custom = cleanQuestions(questions);
  if (guest) {
    guest = null;
    clearLink();
  }
  if (deck.id === CUSTOM_ID) chooseDeck(custom.length > 0 ? CUSTOM_ID : DECKS[0].id);
  else render();
}

function stopTimer() {
  clearInterval(timer);
  timer = null;
  byId("timer").textContent = `Start ${TURN_SECONDS}-second turn`;
  byId("timer").classList.remove("is-running");
}

function toggleTimer() {
  if (timer) {
    stopTimer();
    return;
  }
  // Measured against the clock, because phones slow timers down in the background.
  const endsAt = Date.now() + TURN_SECONDS * 1000;
  const tick = () => {
    const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
    byId("timer").textContent = `${left}s left · stop`;
    if (left === 0) {
      stopTimer();
      byId("status").textContent = "Time! Next person's turn.";
      navigator.vibrate?.(200);
    }
  };
  byId("status").textContent = "";
  byId("timer").classList.add("is-running");
  timer = setInterval(tick, 250);
  tick();
}

async function share() {
  const url = new URL(location.href);
  url.hash = encodeShare(deck.id, playable());
  try {
    if (navigator.share) await navigator.share({ title: `Ice breakers: ${deck.name}`, url: url.href });
    else {
      await navigator.clipboard.writeText(url.href);
      byId("status").textContent = "Link copied. It opens this same deck.";
    }
  } catch (error) {
    if (error.name !== "AbortError") byId("status").textContent = `Copy this link: ${url.href}`;
  }
}

function next() {
  byId("status").textContent = "";
  setRun(isFinished(run) ? startRun(deck) : advance(run));
}

byId("next").addEventListener("click", next);
byId("back").addEventListener("click", () => setRun(goBack(run)));
byId("skip").addEventListener("click", () => setRun(skip(run)));
byId("timer").addEventListener("click", toggleTimer);
byId("share").addEventListener("click", share);
byId("big-screen").addEventListener("click", () => {
  const on = document.body.classList.toggle("big-screen");
  byId("big-screen").setAttribute("aria-pressed", String(on));
  byId("big-screen").textContent = on ? "Exit big screen" : "Big screen";
});

byId("custom-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = byId("custom-input");
  const before = custom.length;
  setCustom([...custom, ...input.value.split("\n")]);
  const added = custom.length - before;
  byId("status").textContent =
    added > 0 ? `Added ${added}. Pick “Your Questions” to play them.` : "Nothing new to add.";
  if (added > 0) input.value = "";
});

document.addEventListener("keydown", (event) => {
  if (event.target.closest("input, textarea, button, summary, a")) return;
  if (event.key === "ArrowRight" || event.key === " ") {
    event.preventDefault();
    next();
  } else if (event.key === "ArrowLeft") {
    setRun(goBack(run));
  }
});

stopTimer();
render();

if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
