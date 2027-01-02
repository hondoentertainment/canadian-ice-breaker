# Canadian Tuxedo Ice Breakers

A deck of party questions for your phone or TV. Pick a deck, draw a card, and take turns. It started as 15 questions for the Canadian Tuxedo Party and now has decks for any group.

**Live site:** https://canadian-ice-breaker.vercel.app

## What it does

- Four decks: Canadian Tuxedo, Just Met, Quick Fire and Old Friends
- Shuffled draws with no repeats until the deck runs out, plus "Save for later"
- A line on each card saying who goes first, and an optional 60-second turn
- Your own questions, saved on your device
- **Share deck** makes a link that opens the same deck. Your own questions go in the part of the link after `#`, which is never sent to a server
- **Big screen** for a TV, with Space or the arrow keys to move
- **People bingo** ([`bingo.html`](bingo.html)): everyone who opens the link gets a different “Find someone who…” card, signs squares with the names of people they meet, and leaves with a list of who they met. The host can add their own squares or print paper cards. Names stay on each phone
- Works offline after the first visit

## Change the questions

Every deck is in `DECKS` at the top of [`deck.js`](deck.js). When you change a file the site needs offline, bump `CACHE` in [`sw.js`](sw.js).

## Run it

There is no build step.

```bash
npm install     # only needed for the browser tests
npm start       # http://127.0.0.1:4173
npm test        # deck and bingo rules
npm run test:e2e
```

The Canadian Tuxedo Party site shows this page in a frame, so check it at phone width too.
