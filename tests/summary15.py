from pathlib import Path
import ast,csv,statistics
root=Path('../review15')
folder=root/'tests'
def read(file):
 with (folder/file).open(encoding='utf-8-sig') as f:return list(csv.reader(f))[1:]
def loads(v,k,col):return statistics.median(float(row[col]) for row in read('load.csv') if row[:2]==[str(v),str(k)])
rows={(int(v),int(k),int(n)):list(map(float,r)) for v,k,n,*r in read('render.csv')}
assert len(rows)==12 and len(read('load.csv'))==18
for i,n in enumerate([16,34,100]):
 r=read(f'live-{i+1}.csv')
 assert len(r)==n and all(row[-1]=='PASS' for row in r)
with (root/'Performance-015.md').open('w') as f:
 def emit(*args):print(*args,file=f)
 emit('# No.015 描画性能比較\n')
 emit('ヘッドレスChromium、1180×820、同じカメラ軌道・同じ15色・同じアニメーションを使用。各条件で80フレームの準備後、240区間を測定。1人と15人は描画用に座標を動かしたアバター数。描画範囲外・遮蔽時は通常の描画判定を適用。実際の通信試験は別に実施。値はrequestAnimationFrameの間隔で、GPU単体の処理時間ではない。\n')
 emit('|マップ|人数|平均fps 014→015|P95 ms 014→015|P99 ms 014→015|')
 emit('|---|---:|---:|---:|---:|')
 for k,name in enumerate(['小型','中型','大型']):
  for n in (1,15):
   a,b=[rows[v,k,n] for v in [14,15]]
   emit(f'|{name}|{n}|'+''.join(f'{a[i]:.2f} → {b[i]:.2f}|' for i in [1,2,3]))
 emit('\nP95、P99は短い順に並べたフレーム間隔の95、99パーセンタイル。小さいほど滑らか。60fpsの目安は16.67ms、30fpsの目安は33.33ms。ヘッドレス環境の負荷による変動を含む。\n')
 emit('## ローカルHTMLの読み込みと起動\n')
 emit('各条件3回の中央値。読み込みはナビゲーション開始からloadイベント終了、起動はマップ選択後の開始操作から使用ボタン表示後2フレームまで。通信経路からのダウンロード時間は含まない。\n')
 emit('|マップ|読み込みms 014→015|練習開始ms 014→015|\n|---|---:|---:|')
 for k,name in enumerate(['小型','中型','大型']):
  emit(f'|{name}|'+''.join(f'{loads(14,k,i):.1f} → {loads(15,k,i):.1f}|' for i in [2,3]))
 emit('\n## 常駐背景と区画キャッシュ\n')
 emit('実際に確保されたCanvasの縦横×4バイトをMiBに換算。常駐分は全マップの旧背景・切り出し元・家具・移動床。区画分はプレイ時の測定範囲における最大値。旧小型は1枚の全面Canvas。ブラウザー内部の複製、GPU、デコード画像、JSヒープは別。\n')
 emit('|マップ|版|常駐MiB|追加背景MiB|合計MiB|\n|---|---|---:|---:|---:|')
 for k,name in enumerate(['小型','中型','大型']):
  for v in [14,15]:
   r=rows[v,k,15];a,b=r[4]/1048576,r[5]/1048576
   emit(f'|{name}|0{v}|{a:.2f}|{b:.2f}|{a+b:.2f}|')
 emit('\n小型・中型は512×512＋外周各2pxを20枚まで再利用。プレイ用上限20.31MiB。俯瞰表示を開くと別に横1400pxの縮小版が最大約6.39MiB加わる。大型の現行版は従来の画像を使用。大型と同じ8100×4050に区画処理を適用した100視点の試験では上限20.31MiB、俯瞰込み24.05MiB。全面を等倍展開する仮定では125.14MiB。\n')
 log=[x for x in (folder/'long.txt').read_text().splitlines() if x and x[0].isdigit()]
 assert len(log)>=62
 with (folder/'duration.csv').open('w') as d:
  w=csv.writer(d);w.writerow(['elapsed','frames','interval frames','p99ms','tiles','tile bytes','JS heap used','backing bytes'])
  samples=[]
  for line in log:
   sec,s=line.split(' ',1);stat,heap=s.split('] ',1)
   a,n,p,c=ast.literal_eval(stat+']');h=ast.literal_eval(heap)
   samples.append((float(sec),a,n,h['usedSize']/1048576,c['bytes']/1048576))
   w.writerow([sec,a,n,p,c['count'],c['bytes'],h['usedSize'],h['backingStorageSize']])
 v=samples[-1];js=[s[3] for s in samples]
 emit('## 長時間運転とマップ切替\n')
 emit(f'15人描画、10秒ごとに小型・中型・大型を切り替え、{v[0]:.1f}秒で{v[1]:,}フレーム、平均{v[1]/v[0]:.2f}fps。完了区間の最低は約{min(x[2] for x in samples[1:])/10:.1f}fps。JSヒープ使用量は{min(js):.2f}〜{max(js):.2f}MiB、最後は{js[-1]:.2f}MiB。区画は最大{max(x[4] for x in samples):.2f}MiB。\n')
 emit('描画基盤の連続試験は扉表示と招集設備の最終調整前に開始。経路動画、通信試験などの並行負荷あり。30秒ごとにガベージコレクションを要求。大型への切替時に区画キャッシュを解放し、10秒ごとの記録で確認。実機のOS全体の使用量や長期間のリークの有無までは判定できない。')
