# Blob Swarm

An early top-down auto-battler starring the slime from Blob Arena. Triangles swarm in from every side. He moves by himself, spits slime at the closest one, and grapples whenever it has recharged, along the line with the most triangles, eating all of them.

A pop earns 1 goo and a meal earns 3. Goo buys upgrades in the shop under the arena, and both are kept when he goes down and between visits.

Open `index.html` in a browser.

- Buy an upgrade: click it, or press the key on its card
- Pause: Space
- Start over: R
- Sound on or off: M
- Show or hide the sliders: T. Click a group's name to open or close it
- Try every upgrade at its highest level: Max upgrades, above the sliders. The same button puts yours back

The fight is `game.js`, with its numbers in `TUNE` at the top. The upgrades and the shop are `shop.js`. The slime, the sounds and the slider panel are in `../shared`.
