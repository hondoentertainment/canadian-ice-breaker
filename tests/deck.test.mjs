import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CUSTOM_ID, DECKS, MAX_CUSTOM, MAX_LENGTH, advance, cleanQuestions, decodeShare,
  encodeShare, findDeck, goBack, isFinished, isValidRun, skip, startRun,
} from "../deck.js";

test("decks have unique ids and no repeated questions", () => {
  assert.equal(new Set(DECKS.map((deck) => deck.id)).size, DECKS.length);
  const all = DECKS.flatMap((deck) => deck.questions);
  assert.equal(new Set(all).size, all.length);
  assert.equal(DECKS[0].questions.length, 15);
});

test("a run shows every question exactly once, then finishes", () => {
  for (const deck of DECKS) {
    let run = startRun(deck);
    const seen = [];
    while (!isFinished(run)) {
      seen.push(run.order[run.position]);
      run = advance(run);
    }
    assert.deepEqual(seen.sort((a, b) => a - b), [...deck.questions.keys()]);
    assert.equal(advance(run).position, run.position);
  }
});

test("skipping keeps the card for later and never loses one", () => {
  const run = startRun(DECKS[0]);
  const skipped = skip(run);
  assert.equal(skipped.order.at(-1), run.order[0]);
  assert.equal(skipped.position, 0);
  assert.ok(isValidRun(skipped, DECKS[0]));
  const last = { ...run, position: run.order.length - 1 };
  assert.equal(skip(last), last);
});

test("going back stops at the first card", () => {
  const run = startRun(DECKS[0]);
  assert.equal(goBack(run).position, 0);
  assert.equal(goBack(advance(run)).position, 0);
});

test("a saved run from an older or edited deck is rejected", () => {
  const deck = DECKS[0];
  const run = startRun(deck);
  assert.ok(isValidRun(run, deck));
  assert.ok(!isValidRun(run, DECKS[1]));
  assert.ok(!isValidRun({ ...run, order: run.order.slice(1) }, deck));
  assert.ok(!isValidRun({ ...run, order: run.order.map(() => 0) }, deck));
  assert.ok(!isValidRun({ ...run, position: 99 }, deck));
  assert.ok(!isValidRun(null, deck));
});

test("custom questions are trimmed, deduplicated and capped", () => {
  assert.deepEqual(cleanQuestions(["  Hi   there? ", "hi there?", "", 7, null]), ["Hi there?"]);
  assert.equal(cleanQuestions(["x".repeat(500)])[0].length, MAX_LENGTH);
  assert.equal(cleanQuestions(Array.from({ length: 90 }, (_, i) => `Q${i}`)).length, MAX_CUSTOM);
  assert.deepEqual(cleanQuestions("nope"), []);
});

test("share links round-trip, including awkward characters", () => {
  const custom = ["Rock & roll = 100%?", "Café #1 or <b>two</b>?", "Emoji 🍁?"];
  assert.deepEqual(decodeShare(encodeShare(CUSTOM_ID, custom)), { deckId: CUSTOM_ID, custom });
  assert.deepEqual(decodeShare(encodeShare("quick", custom)), { deckId: "quick", custom: [] });
});

test("broken share links are ignored", () => {
  for (const hash of ["", "#", "#deck=nope", "#deck=custom", "#deck=custom&q=%20", undefined]) {
    assert.equal(decodeShare(hash), null);
  }
});

test("an unknown deck falls back to the first one", () => {
  assert.equal(findDeck("gone").id, DECKS[0].id);
  assert.equal(findDeck(CUSTOM_ID, []).id, DECKS[0].id);
});
