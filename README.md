# rrweb-sample

[rrweb](https://github.com/rrweb-io/rrweb)（ブラウザ操作の記録・再生）のサンプル実装集です。
サンプルごとにディレクトリを分けていて、それぞれ単独で動きます。

| ディレクトリ | 内容 |
|---|---|
| [01-basic](./01-basic) | 1 つのページで操作を記録し、その場で再生する最小構成 |
| [02-server-storage](./02-server-storage) | 記録したイベントをサーバーに保存し、別のページで読み込んで再生する |
| [03-without-rrweb](./03-without-rrweb) | rrweb を使わず、操作と表示だけを記録・再生する最小構成 |
| [04-live](./04-live) | 記録したイベントを WebSocket で流し、別の画面でリアルタイムに表示する |
| [site](./site) | rrweb の魅力を、見ている人自身の操作で体験してもらう紹介サイト（Vercel に置く想定） |
