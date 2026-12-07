// BL-010 follow-up regression: hidden-field values must not leak into output (needs playwright; prints SKIP if absent)
let chromium; try { chromium = require('playwright').chromium; } catch (e) { console.log('SKIP playwright not available'); process.exit(0); }
const path = require('path'); const assert = require('assert');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage(); let n = 0;
  await pg.goto('file://' + path.resolve(__dirname, '../index.html'));
  const out = async () => ({ sist: await pg.textContent('#outSist'), apa: await pg.textContent('#outApa') });
  const tab = t => pg.click('.tabs button[data-type="' + t + '"]');
  const ok = (c, m) => { assert.ok(c, m); n++; console.log('ok ' + m); };
  await tab('paper');
  await pg.fill('input[name=title]', 'テスト論文'); await pg.fill('input[name=containerTitle]', 'テスト誌');
  await pg.fill('input.af', '山田'); await pg.fill('input.ag', '太郎');
  await pg.fill('input[name=year]', '2019'); await pg.fill('input[name=volume]', '8'); await pg.fill('input[name=issue]', '3');
  await pg.fill('input[name=pages]', '1-9'); await pg.fill('input[name=doi]', '10.1234/abcd');
  let o = await out();
  ok(o.sist.includes('10.1234/abcd') && o.sist.includes('2019'), 'paper mode shows DOI and year');
  await tab('website');
  o = await out();
  ok(!o.sist.includes('10.1234') && !o.apa.includes('10.1234'), '(a) DOI not in output after switch paper -> website');
  ok(!o.sist.includes('2019') && !o.apa.includes('2019'), '(b) stale year not in output after switch');
  ok(!o.sist.includes('8(3)') && !o.sist.includes('1-9'), 'volume/issue/pages not in website output');
  await pg.fill('input[name=pubDate]', '2024-05-06');
  await pg.fill('input[name=url]', 'https://example.jp/x');
  o = await out();
  ok(o.sist.includes('2024-05-06') && !o.sist.includes('2019') && !o.sist.includes('doi:'), '(b2) website uses its own date only');
  await pg.click('#copySist');
  await tab('paper');
  o = await out();
  ok(o.sist.includes('10.1234/abcd') && o.sist.includes('2019') && o.sist.includes('1-9'), '(c) switching back restores paper values');
  await tab('book');
  o = await out();
  ok(!o.sist.includes('8(3)') && !o.sist.includes('1-9') && o.sist.includes('10.1234/abcd'), 'book: DOI applies, paper-only fields excluded');
  await b.close(); console.log('ui regression assertions passed: ' + n);
})().catch(e => { console.error(e.message); process.exit(1); });
