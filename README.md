# The Pigeons Know

Your crypto wallet is a glass house. The pigeons outside can see everything you buy, and they talk.

**[Play it here](https://relgaj.github.io/the-pigeons-know/)**. It takes about two minutes, in the browser, on a computer or a phone. No wallet, no sign up.

![The glass house with the curtain closed and a crowd of pigeons outside](docs/cover.png)

## What happens

You buy forty rubber ducks, a teddy bear your own size and some very personal shorts. Every payment lands on the public ledger, and every payment brings more pigeons. You can shoo them away. They come back with friends.

Then you pull a rope and the curtain closes. The curtain is [AnomaPay](https://anomapay.app).

- You get a Pay Address and receive your salary on it. The ledger only says `From ? To ? Amount ?`
- You buy something else. Only you can peek behind the curtain to see what it was.
- Three questions check what a pigeon can and can't still see. Deposits and withdrawals stay public, and the game says so.
- It ends with three steps for a first private payment in the real app, and a postcard you can share.

## What is real and what is a game

| | |
|---|---|
| The Pay Address | Real. Made in your browser with `@anomaorg/anoma-app-sdk`. It's for practice: the keys are gone when you close the page, so nobody should send money to it. |
| The check on the address you paste into the postcard | Real, done by the same SDK. Nothing you type leaves your browser. |
| The payments, the ledger and the salary | Part of the story. The game moves no funds and never asks for a wallet. |

One more thing worth knowing: today AnomaPay's proving service sees payment details while it builds the proof. It can't spend your money. The game tells the player this at the end.

## How it's built

Plain JavaScript and one canvas, no engine. The pigeons, the house and the ducks are all drawn in code, there are no image files in the game.

| File | |
|---|---|
| `docs/game.js` | the story, the pigeons, the postcard, the sound |
| `docs/art.js` | everything that gets drawn |
| `docs/sdk.js` | the Anoma SDK and a QR encoder, bundled from `src/sdk.js` |

`docs` is the whole site, so any static server can run it:

```
npm start
```

To rebuild the SDK bundle after an update:

```
npm install
npm run sdk
```

## Credits

Made by [Relgaj](https://github.com/Relgaj) with Claude, for the BNB Chain Privacy Hackathon, AnomaPay track. It isn't made or endorsed by Anoma.

Sounds and music from [Pixabay](https://pixabay.com), under the Pixabay Content License. The jingle is by andriih. Fonts are Young Serif and Courier Prime, under the SIL Open Font License. The Anoma App SDK is Apache 2.0 and qrcode-generator is MIT. The rest of the code is MIT.
