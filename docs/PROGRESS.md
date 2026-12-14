# 2026-12-14 No.001
ローカル基盤完成。Git main。GitHub公開リポジトリ作成済み、Pages公開済み。https://yawenzhitian649-art.github.io/reef-shift/ で作成、ロビー入室、移動、ソナーの動作を確認。Node単体とChromium 1024×768のHTTP版・単体版で作成、退出、コード検証、参加、キー操作、2点タッチ合格。実機、Google Sites、複数人は未確認。
次は通信設計の承認、2台接続、15人負荷試験。会議、投票、配役、勝敗、音声は未実装。

# No.002
2プロセスのChromiumとテスト用PeerServer・ループバックSTUNで実DataChannelを検証。4人・15人相当で入室、移動、満員拒否、開始、切断を確認。端末間・回線間の速度保証なし。開発環境のPeerJS Cloud接続はWebSocket失敗。通常のsandbox iframeで練習、地図、設定、退出を確認。次は公開環境の接続実績を集め、配役・勝利条件・会議を実装する。
GitHub Pages でホスト作成・コード発行・移動を確認。STUNのみでは別タブが接続できず、PeerJS標準の中継候補を復元。
