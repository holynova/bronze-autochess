# Bronze Autochess · 器灵争霸

[Play in your browser](https://bronze-autochess.xiaosang.cc/) · [简体中文](README.md) · [GitHub](https://github.com/holynova/bronze-autochess)

Learn to recognize 15 types of Chinese bronze objects in a ten-round, single-player auto battler. The game uses a portrait layout and a Chinese interface. Each collection entry pairs a character with its name, pinyin, purpose and a photograph of a museum object. The local version is v0.5.1.

<a href="https://bronze-autochess.xiaosang.cc/"><img src="public/screenshot.png" width="245" alt="Practice lineup screenshot"></a>
<img src="assets/guidebook.png" width="245" alt="Museum objects grouped by use">
<img src="assets/qr.png" width="146" alt="Scan the QR code to play on mobile">

## Explore the collection

Open **图鉴** to explore cooking, feasting, washing, wine vessels and weapons. Tap a museum photograph to inspect details and compare objects in the same group. For example, look at the two levels of the **甗** steamer and compare them with the single bowl of the **鼎** cauldron. Expand the timeline at the bottom for historical context.

The shop, quizzes and practice squads use the same 15 types. Previous saves retain their full collection and any previously recruited units can finish the current run.

Append `?demo=2` to the local preview URL to try the banquet squad. Add `&history` to open the collection directly. Use **换阵容** to cycle through three squads. **回到游戏** takes you back to your saved run.

Tap a character to inspect it. Drag to move or swap it. Three copies of the same kind and star level merge automatically, up to three stars. The five bench slots hold reserves that sit out the fight.

## Play a run

1. Buy the **鼎** cauldron from the first shop. You already have one on the board and one on the bench, so the purchase makes a two-star cauldron.
2. Recruit **匜** and **盘**. One pours water to extinguish flames and the other catches it to shield your team. Try their sound effects under **羁绊**.
3. Tap **开战** to fight. Switch between damage, damage taken, healing and shields. The first two count health lost. The other two count effective gains. Tap a portrait to pause and read the ability.
4. Identify objects by purpose, photograph or sound between rounds to earn coins. Choose a bonus after round five and field a sixth ally from round six. Beat the final boss to unlock a photograph of a rectangular cauldron.

The illustrated characters and sound effects were made with generative tools. Combat abilities are fictional. Open **图鉴** to inspect labeled details on real objects. Your browser stores progress locally. The public site uses Umami for traffic statistics.

## Run locally

Use Node.js 24 or newer and pnpm 10. Open the URL printed by the preview command.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build
pnpm preview
```

[Development and testing notes in Chinese](DEVELOPMENT.md) · [Museum image credits and licenses](public/credits.txt) · [Noto license](public/fonts/noto-LICENSE.txt) · [Nunito license](public/fonts/nunito-LICENSE.txt)
