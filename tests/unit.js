const F = require('../formatter.js');
const assert = require('assert');
let n = 0;
function eq(a, b, m) { assert.strictEqual(a, b, m); n++; }
const au = (f, g) => ({ family: f, given: g });

// Case 1
const b1 = { sourceType:'book', lang:'ja', authorType:'individual', authors:[au('井尻','憲一')], title:'宇宙の生物学', publisher:'朝倉書店', year:'2001', totalPages:'148' };
eq(F.formatSIST(b1), '井尻憲一. 宇宙の生物学. 朝倉書店, 2001, 148p.');
eq(F.formatAPA(b1).plain, '井尻憲一 (2001). 宇宙の生物学. 朝倉書店.');
eq(F.formatAPA(b1).html, '井尻憲一 (2001). <em>宇宙の生物学</em>. 朝倉書店.');
// Case 1b
const b2 = { sourceType:'book', lang:'en', authorType:'individual', authors:[au('Jackson','L. M.')], title:'The psychology of prejudice: From attitudes to social action', edition:'2nd ed.', publisher:'American Psychological Association', year:'2019', doi:'10.1037/0000168-000' };
eq(F.formatSIST(b2), 'Jackson, L. M. The psychology of prejudice: From attitudes to social action. 2nd ed., American Psychological Association, 2019, doi:10.1037/0000168-000.');
eq(F.formatAPA(b2).plain, 'Jackson, L. M. (2019). The psychology of prejudice: From attitudes to social action (2nd ed.). American Psychological Association. https://doi.org/10.1037/0000168-000');
// Case 2
const p1 = { sourceType:'paper', lang:'ja', authorType:'individual', authors:[au('西','潔'),au('石原','和弘')], title:'火山地域における震源計算についての提案', containerTitle:'火山', year:'2003', volume:'48', issue:'5', pages:'407-413' };
eq(F.formatSIST(p1, {sistFull:true}), '西潔, 石原和弘. 火山地域における震源計算についての提案. 火山. 2003, vol. 48, no. 5, p. 407-413.');
eq(F.formatSIST(p1), '西潔, 石原和弘. 火山地域における震源計算についての提案. 火山. 2003, 48(5), p. 407-413.');
// Case 2b
const p2 = { sourceType:'paper', lang:'en', authorType:'individual', authors:[au('Grady','J. S.'),au('Her','M.'),au('Moreno','G.')], title:'Emotions in storybooks: A comparison of storybooks that represent ethnic and racial groups in the United States', containerTitle:'Psychology of Popular Media Culture', year:'2019', volume:'8', issue:'3', pages:'207-217', doi:'https://doi.org/10.1037/ppm0000185' };
eq(F.formatSIST(p2), 'Grady, J. S.; Her, M.; Moreno, G. Emotions in storybooks: A comparison of storybooks that represent ethnic and racial groups in the United States. Psychology of Popular Media Culture. 2019, 8(3), p. 207-217, doi:10.1037/ppm0000185.');
eq(F.formatAPA(p2).plain, 'Grady, J. S., Her, M., & Moreno, G. (2019). Emotions in storybooks: A comparison of storybooks that represent ethnic and racial groups in the United States. Psychology of Popular Media Culture, 8(3), 207–217. https://doi.org/10.1037/ppm0000185');
eq(F.formatAPA(p2).html.includes('<em>Psychology of Popular Media Culture</em>, <em>8</em>(3)'), true);
// Case 3
const w1 = { sourceType:'website', lang:'ja', authorType:'individual', authors:[au('山田','太郎')], title:'卒論における引用ルールの基本', containerTitle:'学術ライティング研究室', pubDate:'2025-11-01', url:'https://example.jp/citation-guide', accessDate:'2026-12-06' };
eq(F.formatSIST(w1), '山田太郎. “卒論における引用ルールの基本”. 学術ライティング研究室. 2025-11-01. https://example.jp/citation-guide, (参照 2026-12-06).');
// Case 3b
const w2 = { sourceType:'website', lang:'en', authorType:'individual', authors:[au('Mantel','B.')], title:'How to be a caregiver for someone with multiple sclerosis', containerTitle:'AARP', pubDate:'2025-04-24', url:'https://www.aarp.org/caregiving/health/info-2025/multiple-sclerosis-care-plan/', accessDate:'2026-12-06' };
eq(F.formatSIST(w2), 'Mantel, B. “How to be a caregiver for someone with multiple sclerosis”. AARP. 2025-04-24. https://www.aarp.org/caregiving/health/info-2025/multiple-sclerosis-care-plan/, (accessed 2026-12-06).');
eq(F.formatAPA(w2).plain, 'Mantel, B. (2025, April 24). How to be a caregiver for someone with multiple sclerosis. AARP. https://www.aarp.org/caregiving/health/info-2025/multiple-sclerosis-care-plan/');
// APA: two authors, org=site omitted, unknown author
eq(F.formatAPA({sourceType:'paper',lang:'en',authorType:'individual',authors:[au('Pope','J. P.'),au('Wall','H.')],title:'T',containerTitle:'J',year:'2020',volume:'1',issue:'2',pages:'3-4'}).plain, 'Pope, J. P., & Wall, H. (2020). T. J, 1(2), 3–4.');
eq(F.formatAPA({sourceType:'website',lang:'en',authorType:'organization',authors:[au('AARP','')],title:'Guide',containerTitle:'AARP',pubDate:'',url:'https://a.org/x'}).plain, 'AARP (n.d.). Guide. https://a.org/x');
// Unknown author
const u1 = { sourceType:'website', lang:'en', authorType:'unknown', authors:[], title:'Grants.gov Application Guide SF424 (R&R)', containerTitle:'U.S. Department of Health and Human Services', url:'https://example.gov/g', accessDate:'2026-12-06' };
eq(F.formatSIST(u1).startsWith('“Grants.gov'), true);
// Tokyo place omitted, other place kept
eq(F.formatSIST({...b1, pubPlace:'東京'}), '井尻憲一. 宇宙の生物学. 朝倉書店, 2001, 148p.');
eq(F.formatSIST({...b1, pubPlace:'大阪'}), '井尻憲一. 宇宙の生物学. 大阪, 朝倉書店, 2001, 148p.');
// Checker
const fw = { ...p1, volume:'４８', pages:'４０７－４１３' };
let iss = F.check(fw, 'sist');
eq(iss.filter(i => i.code==='FULLWIDTH').length, 2);
const fixed = F.autoFix(fw);
eq(fixed.volume, '48'); eq(fixed.pages, '407-413');
eq(F.check(fixed,'sist').filter(i => i.code==='FULLWIDTH').length, 0);
eq(F.check({ ...w1, accessDate:'' }, 'sist').some(i => i.code==='NO_ACCESS_DATE' && i.level==='ERROR'), true);
eq(F.check({ ...w1, accessDate:'' }, 'apa').some(i => i.code==='NO_ACCESS_DATE' && i.level==='INFO'), true);
eq(F.check({ ...b1, authors:[] }, 'sist').some(i => i.code==='NO_AUTHOR'), true);
eq(F.check({ ...b1, authors:[], authorType:'unknown' }, 'sist').some(i => i.code==='NO_AUTHOR'), false);
eq(F.check({ ...b1, pubPlace:'東京' }, 'apa').some(i => i.code==='APA_NO_PLACE'), true);
eq(F.check({ ...w1, url:'example.jp' }, 'sist').some(i => i.code==='BAD_URL'), true);
// html escaping
eq(F.formatAPA({sourceType:'book',lang:'en',authorType:'unknown',authors:[],title:'A <b> & c',publisher:'P',year:'2020'}).html, '<em>A &lt;b&gt; &amp; c</em>. (2020). P.');
console.log('unit assertions passed: ' + n);
