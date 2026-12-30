# Verification / 検証

Baseline: `2cb72de2eb6ce413fa86fe078d0016e5c1c34587`.

- 180 deterministic races and 2,328 event cut-ins match the baseline. The simulation code is unchanged except for the correct-pick celebration interval (5 → 3 seconds), which does not affect the race. Original music and sound-effect source is unchanged.
- 10,240 polygon tests match the JavaScript reference exactly in Rust/WASM, including clipping, projection and depth. JS remains available with `?projector=js`.
- Native Chrome on macOS: bilingual layouts, full races, language persistence, reward continuity and local-file entry. Opening-screen language selection is included in `validation/native-browser.mjs`.
- 42 children visible in sampled mobile-size and desktop-size celebration scenes. 160 cached juvenile tiles (16 directions × 2 elevations × 4 running poses, plus 32 standing poses), 80×80 and 104×104. Each visible child uses a cached sprite and ground shadow. The initial mesh bake is more expensive than the earlier coarse trial, not a new per-frame mesh cost.
- Correct-pick celebratory crackers repeat every three seconds; reduced motion disables extra hearts and jumping. SE OFF mutes effects.
- Mac browser validation is not an iPhone/Safari performance guarantee; actual mobile hardware, GPU timing and battery use remain unverified.

## Reproduce
From repository root, with Node.js supporting WebSocket and Chrome on macOS:

```sh
git clone https://github.com/sejiseji/GoMarmotGo.git /tmp/gomarmot-baseline
git -C /tmp/gomarmot-baseline checkout 2cb72de2eb6ce413fa86fe078d0016e5c1c34587
node validation/core.cjs /tmp/gomarmot-baseline
node validation/project.cjs
node validation/native-browser.mjs
node validation/baby-celebration.mjs
node validation/party-repeat.mjs
node validation/baby-smooth-bake.mjs
```

Optional Rust rebuild: install the `wasm32-unknown-unknown` target and run `sh rust/build.sh` (requires Python 3 to embed the WASM in `projector.js`). The game includes the built module and requires no installation.

## Ground coverage during camera rotation
The sky and mountain scenery are clipped against the actual projected horizontal ground-plane horizon. The opaque ground underlay fills the background even when local terrain facets finish or leave gaps. Actual pointer drags across all three courses, ready/race/result stages and three viewport sizes: 45 sampled frames, 10,078,502 downward-ray pixels compared before and after sky drawing, zero changed. Run `node validation/terrain-ground.mjs` (the harness injects an audit-only pixel readback; the game does not perform that readback).

## Free special outfits / 無料特別衣装の検証 (2026-12-30)

The browser wardrobe is local-only. All five special outfits are selectable free from race one; three legacy unlocks are unchanged. Individual and matching choices are saved under the existing rewards key. Only the first-place wearer gets a special victory animation. No payment interface or native-store integration is included.

5種の特別衣装は初戦から自由に選択でき、既存3衣装の解放条件・旧セーブとの互換性を維持。優勝演出は1位の装備者だけ。景観の改善は描画専用で、決済機能はありません。

- `node validation/free-specials-core.cjs /absolute/path/to/d0e3baf-checkout`: unchanged simulation prefix, legacy saves, five free outfits, 30 winner-only contracts.
- `node validation/project.cjs`: 10,240 exact JS/Rust-WASM projection comparisons.
- `MARMOT_TEST_OUTPUT=/tmp/gomarmot-web-test node validation/free-specials-browser.mjs`: actual Chromium touch events at 320×568 and 390×844, JA/EN switching, individual save/reload, five nonwinner outfits without a special show, five winner shows, 3 courses / 8 races. Same Sunset Rocks winner Hachimitsu 29.0 s in all six test races; Sunlit Pass Momo 28.3 s and Clover Meadow Sora 31.8 s. No JS errors. Real-device performance remains unverified.
