# Blob demos

Small browser game prototypes starring the same slime. `index.html` is the menu, which can also reset the progress saved in the browser.

Play them at https://blob.sexyiceberg.com

- [`arena`](arena): Blob Arena. Jump, stick to walls and grapple triangles to eat them.
- [`battler`](battler): Blob Battler. A side-scrolling auto-battler, for now only the fight.
- [`swarm`](swarm): Blob Swarm. A top-down auto-battler, with triangles coming from every side.
- [`shared`](shared): the slime, sounds and slider panel that the menu, Blob Battler and Blob Swarm use. Blob Arena has its own copy.

To add a demo, put it in its own folder and add it to the `DEMOS` list in `index.html`.

When a script or stylesheet changes, raise the `?v=` number on the links to it in the `index.html` files. Browsers keep files for 10 minutes, so without that a page can mix old and new ones.
