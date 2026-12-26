# Bronze Autochess · 器灵争霸

[Play in your browser](https://bronze-autochess.xiaosang.cc/) · [简体中文](README.md) · [GitHub](https://github.com/holynova/bronze-autochess)

Learn to recognize 42 Chinese bronze objects in a ten-round, single-player auto battler. The game uses a portrait layout and a Chinese interface. Each collection entry pairs a character with its name, pinyin, purpose and a photograph of a museum object. This release is v0.5.0.

<a href="https://bronze-autochess.xiaosang.cc/"><img src="public/screenshot.png" width="245" alt="Practice lineup screenshot"></a>
<img src="assets/battle.png" width="245" alt="Live damage rankings during battle">
<img src="assets/qr.png" width="146" alt="Scan the QR code to play on mobile">

## Try a formation

[Start with the sword formation](https://bronze-autochess.xiaosang.cc/?demo=3). The square wine vessel shields allies, the jar stuns opponents and the sword chases weakened targets. A flared beaker strikes multiple enemies while a water vessel and a raised food dish support the team. Use **换阵容** to cycle through seven squads. **回到游戏** takes you back to your saved run.

The collection spans twelve chapters from prehistoric metallurgy to modern bronzes. Compare photographs of related objects across periods. Chapters group representative examples and do not date the origin of each form. From round five, the opening shop offers a different period in each round.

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
