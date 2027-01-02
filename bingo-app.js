import {
  decodeGame, emptyMarks, encodeGame, isValidGame, makeCard, peopleMet, sign, winningLines,
} from "./bingo.js";
import { cleanQuestions } from "./deck.js";

const STORAGE_KEY = "people-bingo-v1";
const byId = (id) => document.getElementById(id);
const newSeed = () => crypto.getRandomValues(new Uint32Array(2)).join("-");

const saved = load();
let own = decodeGame(location.hash) ?? cleanQuestions(saved?.own);
let game = isValidGame(saved, own) ? saved : fresh();
let card = makeCard(game.seed, own);
let open = 0;

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function fresh() {
  return { seed: newSeed(), own, marks: emptyMarks() };
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
  } catch {
    // Private browsing or a blocked iframe: the card still works until it's closed.
  }
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function render() {
  const winning = new Set(winningLines(game.marks).flat());
  byId("bingo").replaceChildren(
    ...card.map((prompt, square) => {
      const item = el("li");
      const mark = game.marks[square];
      const button = el("button", `square${mark ? " is-signed" : ""}${winning.has(square) ? " is-winning" : ""}`);
      button.type = "button";
      button.append(el("span", "square__prompt", prompt));
      if (mark) button.append(el("span", "square__name", mark));
      button.addEventListener("click", () => openSigner(square));
      item.append(button);
      return item;
    }),
  );
  const met = peopleMet(card, game.marks);
  byId("met").hidden = met.length === 0;
  byId("met-list").replaceChildren(
    ...met.map((person) => {
      const item = el("li", "custom-item");
      item.append(el("strong", "", person.name), el("span", "", person.facts.join("; ")));
      return item;
    }),
  );
  byId("known-names").replaceChildren(...met.map((person) => {
    const option = el("option");
    option.value = person.name;
    return option;
  }));
  save();
}

function openSigner(square) {
  open = square;
  byId("signer-prompt").textContent = card[square];
  byId("signer-name").value = game.marks[square];
  byId("signer-error").textContent = "";
  byId("signer").showModal();
  byId("signer-name").focus();
}

function put(name) {
  const before = winningLines(game.marks).length;
  const result = sign(game.marks, open, name);
  if (result.error) {
    byId("signer-error").textContent = result.error;
    return;
  }
  game = { ...game, marks: result.marks };
  byId("signer").close();
  render();
  byId("bingo").querySelectorAll("button")[open].focus();
  const met = peopleMet(card, game.marks).length;
  const signed = game.marks.filter(Boolean).length;
  if (signed === game.marks.length) byId("status").textContent = `Full card! You met ${met} people.`;
  else if (winningLines(game.marks).length > before) {
    byId("status").textContent = "Bingo! Shout it, then introduce two people from your line to each other.";
    navigator.vibrate?.(200);
  } else byId("status").textContent = "";
}

function deal() {
  game = fresh();
  card = makeCard(game.seed, own);
  byId("status").textContent = "";
  render();
}

async function copy(text, done) {
  try {
    await navigator.clipboard.writeText(text);
    byId("status").textContent = done;
  } catch {
    byId("status").textContent = `Copy this: ${text}`;
  }
}

byId("signer-form").addEventListener("submit", (event) => {
  event.preventDefault();
  put(byId("signer-name").value);
});
byId("signer-clear").addEventListener("click", () => put(""));
byId("signer-close").addEventListener("click", () => byId("signer").close());

byId("new-card").addEventListener("click", () => {
  if (game.marks.some(Boolean) && !confirm("Start a new card? The names on this one will be cleared.")) return;
  deal();
});

byId("share").addEventListener("click", async () => {
  const url = new URL("bingo.html", location.href);
  url.hash = encodeGame(own);
  if (navigator.share) {
    try {
      await navigator.share({ title: "People bingo", url: url.href });
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
    }
  }
  await copy(url.href, "Link copied. Everyone who opens it gets a different card.");
});

byId("copy-met").addEventListener("click", () =>
  copy(peopleMet(card, game.marks).map((p) => `${p.name}: ${p.facts.join("; ")}`).join("\n"), "List copied."),
);

byId("own-input").value = own.join("\n");
byId("own-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (game.marks.some(Boolean) && !confirm("Change the squares? The names on your card will be cleared.")) return;
  own = cleanQuestions(byId("own-input").value.split("\n")).slice(0, 16);
  history.replaceState(null, "", location.pathname);
  deal();
  byId("status").textContent = "Your squares are on the card. Invite the room to share them.";
});

byId("print-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const count = Math.min(60, Math.max(1, Math.round(Number(byId("print-count").value)) || 1));
  byId("print-sheet").replaceChildren(
    ...Array.from({ length: count }, () => {
      const sheet = el("section", "paper");
      const grid = el("ol", "paper__grid");
      grid.append(...makeCard(newSeed(), own).map((prompt) => el("li", "", prompt)));
      sheet.append(
        el("h2", "", "People Bingo"),
        el("p", "", "Find someone who matches a square and have them sign it. Four in a row wins. Two squares per person at most."),
        grid,
      );
      return sheet;
    }),
  );
  print();
});

render();

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
