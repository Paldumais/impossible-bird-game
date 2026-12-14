# Impossible Bird

[Play Impossible Bird](https://terminal.pald.me/impossible-bird-game/)

![Impossible Bird at sunset](art/preview.webp)

Choose a course and press **Play**. The bird waits for your first tap, click, Space or ↑. Flap in short bursts to stay between the crystal gates. Use P or the pause button to take a break. Leaving the tab pauses your flight.

## Courses

- **Practice** has wider openings and a slower, steady pace.
- **Classic** speeds up as you clear gates.
- **Daily** gives everyone the same course for a UTC date. Its best score resets with the course.

Each gate is worth one point. With the optional near-miss bonus, flying close to an edge earns one extra point after a safe crossing. Consecutive close passes increase the bonus to two and then three. A regular pass resets the streak.

The game keeps best scores for each course in this browser. Classic uses the previous best score. Sound, bonus preferences and achievements carry over when browser storage is available.

## Development

Open `index.html` in a modern browser or run `python3 -m http.server 8000`. The game uses Canvas and Web Audio with local pixel art and no build step. Run `node tests/flight.cjs` to check collisions, scoring and repeatability.

- `flight.js` contains the fixed-step simulation, gates and scoring.
- `arcade.js` handles drawing, input, sound, saved progress and menus.
- `arcade.css` styles the responsive page.
