// Pure deck logic: no DOM, so it runs in the browser and in `node --test`.

export const DECKS = [
  {
    id: "tuxedo",
    name: "Canadian Tuxedo",
    blurb: "The original 15, written for a denim-on-denim night.",
    questions: [
      "Which piece of your Canadian tuxedo took the most effort to find — and was it worth it?",
      "What's the most \"small-town America\" thing you've ever experienced?",
      "If you had to choose someone at this party to share a late-night diner booth with after this ends, who's making the shortlist and why?",
      "What's a completely random purchase you made that ended up improving your life way more than expected?",
      "If this party suddenly became a competitive event, what would you dominate everyone at?",
      "What's the weirdest compliment you've ever received?",
      "What's the most chaotic group trip or vacation story you've been part of?",
      "What's a completely normal thing that secretly stresses you out?",
      "If you had to give a TED Talk with zero prep right now, what topic could you absolutely crush?",
      "What's the funniest thing you've ever overheard in public?",
      "If someone here challenged you to a two-step, karaoke duet, or denim runway walk-off, which are you accepting first?",
      "What's the dumbest way you've ever injured yourself?",
      "What's the pettiest reason you've ever disliked someone?",
      "What's your most unhinged late-night food order or snack combination?",
      "If you could throw a party with any theme imaginable, what would it be — and why would people never forget it?",
    ],
  },
  {
    id: "strangers",
    name: "Just Met",
    blurb: "Easy openers for a room where nobody knows each other.",
    questions: [
      "How do you know the host, and what's the first thing you ever did together?",
      "What's something you're weirdly good at that never comes up?",
      "What did you want to be when you were ten?",
      "What's the best meal you've had in the last month?",
      "Which song do you know every single word to?",
      "What's a hobby you picked up and dropped within a week?",
      "What's the last thing that made you laugh out loud?",
      "Where would you take someone visiting your hometown for exactly one afternoon?",
      "What's a small thing that instantly makes your day better?",
      "What's the best piece of advice you've ever ignored?",
      "Which fictional place would you move to tomorrow?",
      "What's your most-used emoji, and what does that say about you?",
    ],
  },
  {
    id: "quick",
    name: "Quick Fire",
    blurb: "Pick a side in five seconds, then defend it.",
    questions: [
      "Window seat or aisle seat?",
      "Never eat cheese again, or never eat chocolate again?",
      "Arrive an hour early or twenty minutes late?",
      "Karaoke solo or karaoke duet?",
      "Lake, ocean, or pool?",
      "Know how every movie ends, or never finish another one?",
      "Text back instantly or three days later?",
      "Always slightly too hot or always slightly too cold?",
      "Breakfast for dinner or dinner for breakfast?",
      "Host the party or be the first guest to leave?",
      "Talk to animals or speak every human language?",
      "Best dressed in the room or funniest in the room?",
    ],
  },
  {
    id: "friends",
    name: "Old Friends",
    blurb: "For people who already have stories about each other.",
    questions: [
      "What was your honest first impression of the person on your left?",
      "Which story about this group should never be told at a wedding?",
      "Who here would survive longest without a phone, and who would go first?",
      "What's something someone here did for you that they've probably forgotten?",
      "What trip should this group take next, and who is not allowed to plan it?",
      "What's a habit of someone here that you've quietly adopted?",
      "Which of us would you call from jail, and why that one?",
      "What were you doing the year you met the oldest friend in this room?",
      "What's a phrase this group says that makes no sense to anyone else?",
      "What do you hope we're all still doing together in ten years?",
    ],
  },
];

export const STARTERS = [
  "Whoever is wearing the most denim goes first.",
  "Whoever arrived most recently goes first.",
  "Whoever has the next birthday goes first.",
  "Whoever has the emptiest glass goes first.",
  "Whoever traveled farthest tonight goes first.",
  "Whoever knows the fewest people here goes first.",
  "Tallest goes first. Settle it back to back.",
  "Whoever sent the last text message goes first.",
];

export const MAX_CUSTOM = 40;
export const MAX_LENGTH = 200;
export const CUSTOM_ID = "custom";

export function findDeck(id, custom = []) {
  if (id === CUSTOM_ID && custom.length > 0) {
    return {
      id: CUSTOM_ID,
      name: "Your Questions",
      blurb: "The ones you or your host wrote.",
      questions: custom,
    };
  }
  return DECKS.find((deck) => deck.id === id) ?? DECKS[0];
}

/** Trim, drop blanks and repeats, and cap the size so a share link stays usable. */
export function cleanQuestions(input) {
  const seen = new Set();
  const kept = [];
  for (const raw of Array.isArray(input) ? input : []) {
    if (typeof raw !== "string") continue;
    const text = raw.replace(/\s+/g, " ").trim().slice(0, MAX_LENGTH);
    const key = text.toLowerCase();
    if (!text || seen.has(key)) continue;
    seen.add(key);
    kept.push(text);
    if (kept.length === MAX_CUSTOM) break;
  }
  return kept;
}

export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * A run through one deck. `order` holds question indexes and `position` the
 * current card, so every question comes up once before any repeats.
 */
export function startRun(deck, random = Math.random) {
  return { deckId: deck.id, order: shuffle(deck.questions.keys(), random), position: 0 };
}

export function advance(run) {
  return { ...run, position: Math.min(run.position + 1, run.order.length) };
}

export function goBack(run) {
  return { ...run, position: Math.max(run.position - 1, 0) };
}

/** Move the current card to the bottom of the pile instead of using it up. */
export function skip(run) {
  if (run.position >= run.order.length - 1) return run;
  const order = [...run.order];
  const [card] = order.splice(run.position, 1);
  order.push(card);
  return { ...run, order };
}

export function isFinished(run) {
  return run.position >= run.order.length;
}

/** A saved run only counts if it still matches the deck it was made from. */
export function isValidRun(run, deck) {
  if (!run || run.deckId !== deck.id || !Array.isArray(run.order)) return false;
  if (!Number.isInteger(run.position) || run.position < 0) return false;
  if (run.position > run.order.length || run.order.length !== deck.questions.length) return false;
  const sorted = [...run.order].sort((a, b) => a - b);
  return sorted.every((value, index) => value === index);
}

/** Custom questions travel in the URL fragment, which browsers never send to a server. */
export function encodeShare(deckId, custom) {
  const params = new URLSearchParams({ deck: deckId });
  if (deckId === CUSTOM_ID) {
    for (const question of cleanQuestions(custom)) params.append("q", question);
  }
  return `#${params}`;
}

export function decodeShare(hash) {
  const params = new URLSearchParams(String(hash ?? "").replace(/^#/, ""));
  const deckId = params.get("deck");
  if (!deckId) return null;
  const custom = cleanQuestions(params.getAll("q"));
  if (deckId === CUSTOM_ID) return custom.length > 0 ? { deckId, custom } : null;
  return DECKS.some((deck) => deck.id === deckId) ? { deckId, custom: [] } : null;
}
