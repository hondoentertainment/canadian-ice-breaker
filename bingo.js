// People bingo rules: no DOM, so they run in the browser and in `node --test`.
import { cleanQuestions, shuffle } from "./deck.js";

export const SIZE = 4;
export const SQUARES = SIZE * SIZE;
/** One friend can sign this many squares, so a full line takes several people. */
export const MAX_PER_PERSON = 2;
export const MAX_NAME = 40;

/** Each finishes "Find someone who…". Nothing here should be awkward to be asked. */
export const PROMPTS = [
  "has never seen snow fall",
  "knows the host longer than you do",
  "can say hello in four languages",
  "has met someone famous by accident",
  "plays an instrument",
  "has a birthday in the same month as you",
  "has lived in more than one country",
  "is wearing something borrowed",
  "can whistle with their fingers",
  "came with nobody they knew",
  "has been on TV or the radio",
  "makes a dish people ask for",
  "has run a race of any length",
  "still has a landline memorized",
  "has broken a bone doing something silly",
  "owns more than three plants",
  "has sung karaoke this year",
  "grew up with a sibling who shared their room",
  "has the same first job as you",
  "has never broken a phone screen",
  "can recite a movie scene",
  "has been to a concert this year",
  "drinks coffee black",
  "has a talent you can see right now",
  "learned to drive in a stick shift",
  "has slept outdoors without a tent",
  "changed careers completely",
  "has read a book this month",
  "owns something denim older than ten years",
  "has won a trophy, medal or ribbon",
  "has a nickname with a story",
  "traveled more than an hour to get here",
];

/** Small seeded generator, so a card can be rebuilt from its number alone. */
export function seeded(seed) {
  let state = 2166136261;
  for (const char of String(seed)) state = Math.imul(state ^ char.codePointAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}


export function makeCard(seed, own = []) {
  const mine = cleanQuestions(own).slice(0, SQUARES);
  const random = seeded(seed);
  const rest = shuffle(PROMPTS.filter((prompt) => !mine.includes(prompt)), random);
  return shuffle([...mine, ...rest].slice(0, SQUARES), random);
}

const LINES = (() => {
  const steps = [...Array(SIZE).keys()];
  return [
    ...steps.map((row) => steps.map((column) => row * SIZE + column)),
    ...steps.map((column) => steps.map((row) => row * SIZE + column)),
    steps.map((i) => i * SIZE + i),
    steps.map((i) => i * SIZE + (SIZE - 1 - i)),
  ];
})();

export function cleanName(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_NAME);
}

const key = (name) => cleanName(name).toLowerCase();

/** Returns the new marks, or a message saying why the name can't go there. */
export function sign(marks, square, value) {
  const name = cleanName(value);
  if (!name) return { marks: marks.map((mark, i) => (i === square ? "" : mark)) };
  const used = marks.filter((mark, i) => i !== square && key(mark) === key(name)).length;
  if (used >= MAX_PER_PERSON) {
    return { error: `${name} has signed ${MAX_PER_PERSON} squares. Find someone new for this one.` };
  }
  return { marks: marks.map((mark, i) => (i === square ? name : mark)) };
}

export function winningLines(marks) {
  return LINES.filter((line) => line.every((square) => marks[square]));
}

/** Everyone you met, in the order of the squares, with what you learned about them. */
export function peopleMet(card, marks) {
  const people = new Map();
  marks.forEach((mark, square) => {
    if (!mark) return;
    const person = people.get(key(mark)) ?? { name: mark, facts: [] };
    person.facts.push(card[square]);
    people.set(key(mark), person);
  });
  return [...people.values()];
}

export const emptyMarks = () => Array(SQUARES).fill("");

export function isValidGame(game, own = []) {
  return Boolean(
    game && typeof game.seed === "string" && Array.isArray(game.marks) && game.marks.length === SQUARES &&
      game.marks.every((mark) => typeof mark === "string") &&
      JSON.stringify(game.own ?? []) === JSON.stringify(cleanQuestions(own)),
  );
}

export function encodeGame(own) {
  const params = new URLSearchParams({ play: "bingo" });
  for (const prompt of cleanQuestions(own).slice(0, SQUARES)) params.append("p", prompt);
  return `#${params}`;
}

/** The host's prompts from a link, or null when the link carries no game. */
export function decodeGame(hash) {
  const params = new URLSearchParams(String(hash ?? "").replace(/^#/, ""));
  return params.get("play") === "bingo" ? cleanQuestions(params.getAll("p")).slice(0, SQUARES) : null;
}
