# GoMarmotGo!!

**[▶ Play / ゲームで遊ぶ](https://sejiseji.github.io/GoMarmotGo/)**

![GoMarmotGo!! — goal celebration](docs/celebration.png)

Pick your favorite marmot and cheer as six racers compete across three courses. Watch them snack, get startled, wrestle, and sprint! A crowd of 42 baby marmots follows with floating hearts and gathers around the racers to celebrate at the finish.

推しのマーモットを選んで、6匹のレースを見守るブラウザゲーム。3つのコースでは道草、びっくり、相撲、寿司での妨害などが起こります。42匹のちびマーモットがハートを出しながら追走し、ゴールではみんなを囲んでお祝いします。

## How to play / 遊び方

- Choose **English** or **日本語** on the opening screen, then tap to play. You can switch languages at any time in the top bar. / 最初の画面で言語を選んで遊べます。プレイ中の切り替えも可能です。
- Pick a favorite, start the race, drag to orbit the camera, or use Pack cam / Auto cam / Follow leader. / 推しを選びレース開始。ドラッグで旋回、全体カメラ・自動カメラ・先頭追従も使えます。
- Tap Hey! (コラッ！) up to twice each race, and unlock legacy outfits by playing. / 「コラッ！」は1レース2回。従来衣装は遊ぶほど増えます。
- Choose matching outfits for everyone or dress each racer individually. All five special outfits are free from the first race. Their victory shows play only when the wearer finishes first. / 全員おそろい・個別設定が可能。特別な衣装5種は最初から無料。着用者が1位のときだけ優勝演出が発動します。
- If your pick wins, enjoy repeating confetti and crackers. Use SE OFF to mute sound effects. / 1位的中でクラッカーと紙吹雪が繰り返し発生します。

![Special victory — scarf](docs/special-scarf.png)

![Free special outfits](docs/special-wardrobe.png)

![Opening language selection](docs/entry.png)

## Development / 開発

No build step to play: open `index.html` in a browser. The projection stage uses Rust/WASM with a JavaScript fallback; shared cached baby sprites use 16 directions and smooth shading. [Verification notes / 検証資料](docs/validation.md).

ビルド不要。Rust/WASMで投影処理を一括化し、未対応環境ではJSにフォールバック。ちびマーモットは16方向のキャッシュ画像を使います。
