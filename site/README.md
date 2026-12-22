# site: rrweb の紹介サイト

開いた瞬間から見ている人の操作を記録し、その場で巻き戻して見せる 1 ページのサイトです。
記録はタブのメモリにだけ持ち、保存も送信もしません。5 分たつと自動で止まります。

## 動かし方

```sh
npm install
npm run dev
```

`index.html` の文章を変えたら `npm run fonts` を実行してください。
見出し用フォントは、使っている文字だけに絞って `src/fonts/` に置いています。

## Vercel に置くとき

Root Directory に `site` を指定します。ビルドの設定は Vite の既定値のままで動きます。
検索避けの `noindex` を付けていますが、URL を知っている人は誰でも開けます。

## 見るところ

- [src/session.ts](./src/session.ts): ページ全体の記録
- [src/monitor.ts](./src/monitor.ts): 再生と、不具合の瞬間への移動
- [src/mask.ts](./src/mask.ts): 伏せ字の体験。`rrweb-snapshot` に実際に通した結果を表示する
- [src/order.ts](./src/order.ts): わざと不具合を入れた注文フォーム

再生画面や記録バーには `rr-block` を付けて、記録から外しています。
外さないと、表示の更新がまた記録され、操作していなくてもイベントが増え続けます。

`public/how-rrweb-works.html` は [docs/how-rrweb-works.html](../docs/how-rrweb-works.html) の写しです。元を直したら、こちらにもコピーしてください。
