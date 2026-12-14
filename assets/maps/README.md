# 背景と家具の交換手順

PNG、WebP、JPEGをこのフォルダーに配置する。原本は docs/design/reference に保持。src/maps/artwork.js の artwork 配列を小・中・大の順に設定する。null は現行の仮背景を使用。

例として、小型の指定は次の形になる。

```js
{background:"small.webp", furniture:[["desk.png",1700,1200,220,180]]}
```

家具はファイル・左上X・左上Y・幅・高さの順。座標はワールド単位。背景は小3936×3360、中4641×3638、大8100×4050と同じ縦横比で、文字・キャラクター・ベント・家具・移動床を含めない。大型の移動床は platform に画像名を指定できる。衝突形状は src/maps/plans.js で独立管理。UIと歩行画像は変更不要。読み込み失敗時は仮素材を維持する。単体HTMLは python build.py で再生成。
