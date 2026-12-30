# Blob Swarm

An early top-down auto-battler starring the slime from Blob Arena. Triangles swarm in from every side. He moves by himself, spits slime at the closest one, and grapples and eats one whenever his grapple has recharged.

A pop earns 1 goo and a meal earns 3. Goo buys upgrades in the shop under the arena, and both are kept when he goes down and between visits.

Open `index.html` in a browser.

- Buy an upgrade: click it, or press 1 to 7
- Pause: Space
- Start over: R
- Sound on or off: M
- Show or hide the sliders: T

The fight is `game.js`, with its numbers in `TUNE` at the top. The upgrades and the shop are `shop.js`. The slime, the sounds and the slider panel are in `../shared`.
