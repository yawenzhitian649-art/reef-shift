# ORBIT SHIFT 0.4 開発版

No.003。4人で対戦するには全員が同じ開発版を開き、1人が「ルームを作成」でマップを選び、他の3人が6文字のコードで参加する。ロビーの設定から速度、役職の人数・出現率・能力を調整できる。4人以上でホストが開始。ボットは0人。ひとりで練習は対戦を伴わない。

- 移動は左スティック、WASD、矢印キー。「使用」はSpaceにも対応。マップと設定は右上。
- クルーは異なる3室で使用して点検。会議ボタンや移動設備から離れて行う。脱落後も点検可能。
- インポスターは能力ボタンで近くの相手をキル。ベントのそばで使用して入り、前後ボタンで移動、再度使用で出る。
- 発見時は通報。緊急会議ボタンのそばで使用すると1人1回会議が可能。会議で発言し、候補者かスキップを選択。全員投票または90秒で集計する。
- 結果画面からホストが全員をロビーに戻せる。ホスト退出で解散。

[美術素材の交換方法](assets/maps/README.md) ・ [承認原本](docs/design/reference/) ・ [制限事項](docs/BUGS.md)

無料のPeerJS Cloudで仲介、WebRTCで直接通信またはPeerJS標準のTURN候補で中継。ホストはページを表示したままにする。コードは本人確認には使えず、接続相手にIPアドレスが伝わる場合がある。信頼できる相手とニックネームで遊ぶこと。接続条件は [通信設計](src/network/DESIGN.md) を参照。

## 開発
main 直下を GitHub Pages で配信。ビルド不要。Google Sitesでは「埋め込む」から公開URLを指定し、横長の表示枠を使用。サイト側や管理者の制限は別途確認が必要。

- python -m http.server 8701 で起動。http://127.0.0.1:8701/ を開く。
- node tests/unit.js で入室・権限・移動・衝突・役職を検証。
- Python Playwright と Chromium を用意。上記HTTPサーバーに加え、別端末ウィンドウで npx --package=peer@1.0.2 peerjs --port 9000 --path / と python tests/loopback.py を起動。python tests/browser.py で4人、環境変数 SIZE=15 で15人をテスト。CHROME で実行ファイル指定可。テスト時のみ仲介先とSTUNをループバックに差し替え、状態参照を追加する。テスト用サーバーは外部公開しない。
- python tests/embed.py で埋め込みテスト。URL 環境変数で対象を指定可。
- esbuild が利用可能なら python build.py で親フォルダに単体HTMLを生成（Orbit-4.html）。PeerJS 1.5.5 MIT、ライセンスは vendor/ を参照。

追加検査は node tests/match.js、node tests/maps.js とビルド後の CHROME=/path/to/chromium python tests/screens.py。
