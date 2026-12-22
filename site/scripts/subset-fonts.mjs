// 見出し用フォントを、index.html で使っている文字だけに絞って src/fonts/ に書き出す。
// index.html の文章を変えたら `npm run fonts` を実行する（忘れると、足りない文字だけ別の書体で表示される）。
import { readFile, writeFile } from 'node:fs/promises';
import subsetFont from 'subset-font';

const root = new URL('../', import.meta.url);
const html = await readFile(new URL('index.html', root), 'utf8');
const characters = [...new Set(html)].join('');

for (const script of ['japanese', 'latin']) {
  const name = `ibm-plex-sans-jp-${script}-700-normal.woff2`;
  const font = await readFile(new URL(`node_modules/@fontsource/ibm-plex-sans-jp/files/${name}`, root));
  const subset = await subsetFont(font, characters, { targetFormat: 'woff2' });
  await writeFile(new URL(`src/fonts/heading-${script}.woff2`, root), subset);
  console.log(`heading-${script}.woff2: ${Math.round(subset.length / 1024)} KB`);
}
