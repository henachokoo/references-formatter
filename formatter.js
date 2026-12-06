/* Reference formatter core (SIST 02-2007 / APA 7th). Pure functions, no network. */
(function (root) {
  'use strict';

  var FW_RE = /[０-９Ａ-Ｚａ-ｚ．，：；（）－／]/g;
  function toHalf(s) {
    return String(s == null ? '' : s).replace(FW_RE, function (c) {
      var code = c.charCodeAt(0);
      if (c === '－') return '-';
      return String.fromCharCode(code - 0xFEE0);
    });
  }
  function hasFullWidth(s) { FW_RE.lastIndex = 0; return FW_RE.test(String(s || '')); }
  function t(s) { return String(s == null ? '' : s).trim(); }

  function normDoi(d) {
    d = t(d).replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '');
    return d;
  }
  function endsWithPunct(s) { return /[.!?。．]$/.test(s); }
  function addPeriod(s) { s = t(s); return !s ? '' : (endsWithPunct(s) ? s : s + '.'); }

  function authorsList(rec) {
    return (rec.authors || []).filter(function (a) { return t(a.family) || t(a.given); });
  }
  function isUnknown(rec) { return rec.authorType === 'unknown' || (authorsList(rec).length === 0 && rec.authorType !== 'organization'); }

  function personJa(a) { return t(a.family) + t(a.given); }
  function personEnSist(a) { return t(a.given) ? t(a.family) + ', ' + t(a.given) : t(a.family); }
  function orgName(rec) { var a = (rec.authors || [])[0] || {}; return t(a.family) || t(a.given); }

  /* ---------- SIST 02 ---------- */
  function sistAuthors(rec) {
    if (rec.authorType === 'organization') return orgName(rec);
    var list = authorsList(rec);
    if (!list.length) return '';
    if (rec.lang === 'ja') return list.map(personJa).join(', ');
    return list.map(personEnSist).join('; ');
  }
  function sistDate(d) { return t(d); }

  function formatSIST(rec, opts) {
    opts = opts || {};
    var full = opts.sistFull === true;
    var en = rec.lang === 'en';
    var parts = [];
    var au = sistAuthors(rec);
    if (au) parts.push(addPeriod(au));
    var title = t(rec.title);
    var tail;
    if (rec.sourceType === 'book') {
      parts.push(addPeriod(title));
      var els = [];
      if (t(rec.edition)) els.push(t(rec.edition));
      var place = t(rec.pubPlace);
      if (place && !/^(東京|tokyo)$/i.test(place)) els.push(place);
      if (t(rec.publisher)) els.push(t(rec.publisher));
      els.push(t(rec.year) || '[n.d.]');
      if (t(rec.totalPages)) els.push(t(rec.totalPages) + 'p.');
      var doi = normDoi(rec.doi);
      if (doi) els.push('doi:' + doi);
      if (t(rec.url) && !doi) els.push(t(rec.url));
      tail = els.join(', ');
      parts.push(addPeriod(tail));
      if (t(rec.url) && doi) { /* url omitted when DOI present */ }
    } else if (rec.sourceType === 'paper') {
      parts.push(addPeriod(title));
      parts.push(addPeriod(t(rec.containerTitle)));
      var e = [t(rec.year) || '[n.d.]'];
      var v = t(rec.volume), i = t(rec.issue);
      if (full) {
        if (v) e.push('vol. ' + v);
        if (i) e.push('no. ' + i);
      } else if (v) {
        e.push(v + (i ? '(' + i + ')' : ''));
      } else if (i) { e.push('(' + i + ')'); }
      var pg = t(rec.pages);
      if (pg) e.push((/^e\d+/i.test(pg) ? '' : 'p. ') + pg);
      var d2 = normDoi(rec.doi);
      if (d2) e.push('doi:' + d2);
      parts.push(addPeriod(e.join(', ')));
      if (t(rec.url) && !d2) parts.push(sistWebTail(rec, en));
    } else {
      parts.push('“' + title + '”.');
      if (t(rec.containerTitle)) parts.push(addPeriod(t(rec.containerTitle)));
      if (t(rec.pubDate)) parts.push(addPeriod(sistDate(rec.pubDate)));
      parts.push(sistWebTail(rec, en));
    }
    return parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  }
  function sistWebTail(rec, en) {
    var s = t(rec.url);
    if (t(rec.accessDate)) s += ', (' + (en ? 'accessed ' : '参照 ') + t(rec.accessDate) + ')';
    return addPeriod(s);
  }

  /* ---------- APA 7 ---------- */
  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  function apaAuthors(rec) {
    if (rec.authorType === 'organization') return orgName(rec);
    var list = authorsList(rec);
    if (!list.length) return '';
    if (rec.lang === 'ja') return list.map(personJa).join('・');
    var names = list.map(function (a) { return t(a.given) ? t(a.family) + ', ' + t(a.given) : t(a.family); });
    if (names.length > 20) {
      return names.slice(0, 19).join(', ') + ', . . . ' + names[names.length - 1];
    }
    if (names.length === 1) return names[0];
    if (names.length === 2) return names[0] + ', & ' + names[1];
    return names.slice(0, -1).join(', ') + ', & ' + names[names.length - 1];
  }
  function apaDate(rec) {
    var y = t(rec.year);
    if (rec.sourceType === 'website') {
      var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t(rec.pubDate));
      if (m) {
        var mo = parseInt(m[2], 10), da = parseInt(m[3], 10);
        if (mo >= 1 && mo <= 12) {
          return rec.lang === 'ja' ? m[1] + ', ' + mo + '月' + da + '日' : m[1] + ', ' + MONTHS[mo - 1] + ' ' + da;
        }
      }
      var m2 = /^(\d{4})/.exec(t(rec.pubDate));
      return m2 ? m2[1] : 'n.d.';
    }
    return y || 'n.d.';
  }
  function apaPages(p) { return t(p).replace(/\s*[-‐‑–—]\s*/g, '–'); }

  /* returns string with *italic* markers */
  function formatAPAMarked(rec) {
    var au = apaAuthors(rec);
    var title = t(rec.title);
    var date = '(' + apaDate(rec) + ')';
    var head, out = [];
    var unknown = !au;
    var doi = normDoi(rec.doi);
    var link = doi ? 'https://doi.org/' + doi : t(rec.url);

    if (rec.sourceType === 'book') {
      var ed = t(rec.edition) ? ' (' + t(rec.edition) + ')' : '';
      if (unknown) out.push('*' + stripEnd(title) + '*' + ed + '.', date + '.');
      else out.push(auPart(au, rec) + ' ' + date + '.', '*' + stripEnd(title) + '*' + ed + '.');
      if (t(rec.publisher) && t(rec.publisher) !== au) out.push(addPeriod(t(rec.publisher)));
      if (link) out.push(link);
    } else if (rec.sourceType === 'paper') {
      var pv = '*' + t(rec.containerTitle) + '*';
      if (t(rec.volume)) pv += ', *' + t(rec.volume) + '*' + (t(rec.issue) ? '(' + t(rec.issue) + ')' : '');
      if (t(rec.pages)) pv += ', ' + (/^e\d+/i.test(t(rec.pages)) ? 'Article ' + t(rec.pages) : apaPages(rec.pages));
      if (unknown) out.push(addPeriod(title), date + '.');
      else out.push(auPart(au, rec) + ' ' + date + '.', addPeriod(title));
      out.push(pv + '.');
      if (link) out.push(link);
    } else {
      if (unknown) out.push('*' + stripEnd(title) + '*.', date + '.');
      else out.push(auPart(au, rec) + ' ' + date + '.', '*' + stripEnd(title) + '*.');
      var site = t(rec.containerTitle);
      if (site && site !== au) out.push(addPeriod(site));
      if (link) out.push(link);
    }
    return out.join(' ').replace(/\s+/g, ' ').trim();
  }
  function stripEnd(s) { return s.replace(/[.]$/, ''); }
  function auPart(au, rec) {
    if (rec.lang === 'ja' || rec.authorType === 'organization') return au;
    return endsWithPunct(au) ? au : au + '.';
  }
  function escHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function formatAPA(rec) {
    var m = formatAPAMarked(rec);
    return { plain: m.replace(/\*/g, ''), html: escHtml(m).replace(/\*([^*]+)\*/g, '<em>$1</em>') };
  }

  /* ---------- Checker ---------- */
  var FIELDS = ['title', 'containerTitle', 'year', 'pubDate', 'publisher', 'pubPlace', 'edition', 'totalPages', 'volume', 'issue', 'pages', 'doi', 'url', 'accessDate'];
  function check(rec, style) {
    var issues = [];
    var urlPresent = !!t(rec.url);
    FIELDS.forEach(function (f) {
      if (hasFullWidth(rec[f])) issues.push({ level: 'WARN', code: 'FULLWIDTH', field: f, message: '全角英数字・記号が含まれています（SIST 02・APAとも半角統一が原則）。', fixable: true });
    });
    (rec.authors || []).forEach(function (a, idx) {
      if (rec.lang === 'en' && (hasFullWidth(a.family) || hasFullWidth(a.given))) issues.push({ level: 'WARN', code: 'FULLWIDTH', field: 'authors', message: '欧文著者名に全角文字が含まれています。', fixable: true });
    });
    if (rec.sourceType === 'website' || urlPresent) {
      if (!t(rec.accessDate)) {
        var apaOnly = style === 'apa';
        issues.push({
          level: apaOnly ? 'INFO' : 'ERROR', code: 'NO_ACCESS_DATE', field: 'accessDate', fixable: true,
          message: apaOnly ? 'APA第7版では通常のWebページに閲覧日は不要です（頻繁に更新されるページのみ必要）。SIST 02では参照日が必要です。'
                           : 'オンライン資料にはアクセス日（参照日）が必要です（SIST 02）。'
        });
      }
    }
    if (rec.authorType !== 'unknown' && rec.authorType !== 'organization' && authorsList(rec).length === 0) {
      issues.push({ level: 'WARN', code: 'NO_AUTHOR', field: 'authors', message: '著者が空欄です。著者不明の資料の場合は「著者不明」を選択してください。', fixable: false });
    }
    if (rec.authorType === 'organization' && !orgName(rec)) {
      issues.push({ level: 'WARN', code: 'NO_AUTHOR', field: 'authors', message: '団体名が空欄です。', fixable: false });
    }
    if (!t(rec.title)) issues.push({ level: 'ERROR', code: 'NO_TITLE', field: 'title', message: '標題は必須です。', fixable: false });
    if (rec.sourceType === 'paper' && !t(rec.containerTitle)) issues.push({ level: 'ERROR', code: 'NO_CONTAINER', field: 'containerTitle', message: '誌名は必須です。', fixable: false });
    if (rec.sourceType === 'book' && !t(rec.publisher)) issues.push({ level: 'WARN', code: 'NO_PUBLISHER', field: 'publisher', message: '出版者が空欄です。', fixable: false });
    if (rec.sourceType === 'paper' && !t(rec.year)) issues.push({ level: 'ERROR', code: 'NO_YEAR', field: 'year', message: '出版年は必須です。', fixable: false });
    if (urlPresent && !/^https?:\/\//i.test(toHalf(rec.url))) issues.push({ level: 'WARN', code: 'BAD_URL', field: 'url', message: 'URLは http:// または https:// で始めてください。', fixable: false });
    if (t(rec.year) && !/^\d{4}$/.test(toHalf(rec.year))) issues.push({ level: 'WARN', code: 'BAD_YEAR', field: 'year', message: '出版年は西暦4桁で入力してください。', fixable: false });
    ['pubDate', 'accessDate'].forEach(function (f) {
      var v = toHalf(rec[f]);
      if (t(v) && !/^\d{4}-\d{2}-\d{2}$/.test(t(v))) issues.push({ level: 'WARN', code: 'BAD_DATE', field: f, message: '日付は YYYY-MM-DD 形式で入力してください。', fixable: false });
    });
    var d = t(rec.doi);
    if (/^(https?:\/\/|doi:)/i.test(d)) issues.push({ level: 'INFO', code: 'DOI_PREFIX', field: 'doi', message: 'DOIのプレフィックスを自動で整形して出力します。', fixable: false });
    if (style === 'apa' && t(rec.pubPlace)) issues.push({ level: 'INFO', code: 'APA_NO_PLACE', field: 'pubPlace', message: 'APA第7版では出版地は出力されません。', fixable: false });
    return issues;
  }

  function autoFix(rec) {
    var r = JSON.parse(JSON.stringify(rec));
    FIELDS.forEach(function (f) { if (r[f] != null) r[f] = toHalf(r[f]); });
    if (r.lang === 'en') {
      (r.authors || []).forEach(function (a) { a.family = toHalf(a.family); a.given = toHalf(a.given); });
    }
    return r;
  }

  var api = { formatSIST: formatSIST, formatAPA: formatAPA, check: check, autoFix: autoFix, toHalf: toHalf, hasFullWidth: hasFullWidth, normDoi: normDoi };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RefFormatter = api;
})(typeof window !== 'undefined' ? window : this);
