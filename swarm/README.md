# Blob Swarm

An early top-down auto-battler starring the slime from Blob Arena. Folded paper triangles swarm in from every side. He moves by himself, spits slime at the closest one, and grapples whenever it has recharged, along the line with the most triangles, eating all of them.

The triangles come in rounds, each bigger and tougher than the last, with a boss every fifth round. He bites pieces off a boss until it is small enough to eat.

Triangles hurt him with a jab: they lean back, aim at where he is heading, and stab with their point. Touching them is harmless. He sees a jab coming and hops aside, but then needs a few seconds before he can do it again.

From round 3 there are paper planes too. They stay out of reach of his spit, circle him and throw paper pellets, so he has to get them with his tongue. He can dodge the pellets like he does a jab.

From round 6 there are stacks of notes. A spit or two bursts one into four small quick notes, but his tongue gets it whole, for more goo.

From round 8 there are cardboard boxes. Spit bounces off, and the first grapple (or a heavy landing) only rips one open. Then his tongue is ready again sooner, and what's inside can be eaten or popped.

The wetter a triangle looks, the less health it has left: his slime stains it and its corners flop over. Only a boss has a health bar.

A pop earns 1 goo and a meal earns 3. Goo buys upgrades in the shop under the arena. Both last one run. When he goes down the pearl shop opens, and the next run starts from round 1 when you press the button. Leaving the page is fine, the run goes on from the start of the same round.

Clearing a round pays pearls: round 7 pays 7, and a boss round pays double. Pearls are kept forever, and so is what they buy in the pearl shop: a stronger start, and four more upgrades for the goo shop. A refund gives them all back and starts a new run.

Open `index.html` in a browser.

- Buy an upgrade: click it, or press the key on its card
- Pearl shop: P
- Auto-buy: B, or the button in the shop. It gets the cheapest upgrade with a tick as soon as there is enough goo
- Pause: Space
- Start the next run: click the button, or press Space or Enter
- New run: R
- Sound on or off: M
- Show or hide the sliders: T. Click a group's name to open or close it
- Try every upgrade at its highest level: Max upgrades, above the sliders. The same button puts your run and pearls back

The fight is `game.js`, with its numbers in `TUNE` at the top. How the paper looks and hops is `paper.js`, how the planes fly and throw is `plane.js`, how the stacks burst is `stack.js`, and how the boxes open is `box.js`. The upgrades and the shop are `shop.js`, and the pearl shop is `pearls.js`. The slime, the sounds and the slider panel are in `../shared`.
