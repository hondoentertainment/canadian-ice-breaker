import assert from "node:assert/strict";
import { test } from "node:test";
import {
  MAX_PER_PERSON, PROMPTS, SQUARES, decodeGame, emptyMarks, encodeGame, isValidGame, makeCard,
  peopleMet, sign, winningLines,
} from "../bingo.js";

test("a card has no repeats, and the same number always gives the same card", () => {
  const card = makeCard("7");
  assert.equal(new Set(card).size, SQUARES);
  assert.deepEqual(makeCard("7"), card);
  const cards = new Set(Array.from({ length: 200 }, (_, i) => makeCard(String(i)).join()));
  assert.equal(cards.size, 200);
});

test("every built-in prompt turns up across a party's cards", () => {
  const seen = new Set(Array.from({ length: 60 }, (_, i) => makeCard(String(i))).flat());
  assert.equal(seen.size, PROMPTS.length);
});

test("the host's squares are on every card", () => {
  const own = ["was at last year's party", "plays an instrument"];
  for (const seed of ["a", "b", "c"]) {
    const card = makeCard(seed, own);
    assert.ok(own.every((prompt) => card.includes(prompt)));
    assert.equal(new Set(card).size, SQUARES);
  }
  assert.equal(makeCard("a", Array.from({ length: 30 }, (_, i) => `p${i}`)).length, SQUARES);
});

test("one person can only sign so many squares, however they are typed", () => {
  let marks = emptyMarks();
  for (let i = 0; i < MAX_PER_PERSON; i += 1) marks = sign(marks, i, i ? " SAM " : "Sam").marks;
  assert.match(sign(marks, 5, "sam").error, /someone new/);
  assert.equal(sign(marks, 0, "Sam").marks[0], "Sam");
  assert.equal(sign(marks, 0, "  ").marks[0], "");
});

test("rows, columns and diagonals win", () => {
  const filled = (squares) => emptyMarks().map((_, i) => (squares.includes(i) ? `P${i}` : ""));
  for (const line of [[0, 1, 2, 3], [1, 5, 9, 13], [0, 5, 10, 15], [3, 6, 9, 12]]) {
    assert.equal(winningLines(filled(line)).length, 1);
  }
  assert.equal(winningLines(filled([0, 1, 2, 4])).length, 0);
  assert.equal(winningLines(filled([...Array(16).keys()])).length, 10);
});

test("people you met are grouped by name", () => {
  const card = makeCard("1");
  const marks = emptyMarks();
  marks[0] = "Sam";
  marks[3] = "sam";
  marks[4] = "Lee";
  assert.deepEqual(peopleMet(card, marks), [
    { name: "Sam", facts: [card[0], card[3]] },
    { name: "Lee", facts: [card[4]] },
  ]);
});

test("links carry the host's squares and saved cards are checked", () => {
  const own = ["likes 50% & <b>tea</b>"];
  assert.deepEqual(decodeGame(encodeGame(own)), own);
  assert.deepEqual(decodeGame("#play=bingo"), []);
  assert.equal(decodeGame("#deck=quick"), null);
  const game = { seed: "1", own, marks: emptyMarks() };
  assert.ok(isValidGame(game, own));
  assert.ok(!isValidGame(game, []));
  assert.ok(!isValidGame({ ...game, marks: ["Sam"] }, own));
  assert.ok(!isValidGame(null));
});
