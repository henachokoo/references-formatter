(function () {
  'use strict';
  var F = window.RefFormatter;
  var $ = function (s) { return document.querySelector(s); };
  var form = $('#form');
  var type = 'book';
  var KEY = 'refs_formatter_list_v1';
  var list = [];
  try { list = JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { list = []; }

  function save() { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} }
  function toast(m) { $('#toast').textContent = m; setTimeout(function () { $('#toast').textContent = ''; }, 2500); }

  function addAuthorRow(f, g) {
    var d = document.createElement('div'); d.className = 'author';
    var a = document.createElement('input'); a.placeholder = '姓 / Family'; a.value = f || ''; a.className = 'af';
    var b = document.createElement('input'); b.placeholder = '名 / Given'; b.value = g || ''; b.className = 'ag';
    var x = document.createElement('button'); x.type = 'button'; x.className = 'sub'; x.textContent = '×'; x.setAttribute('aria-label', '削除');
    x.onclick = function () { d.remove(); refresh(); };
    d.appendChild(a); d.appendChild(b); d.appendChild(x);
    $('#authors').appendChild(d);
  }

  function read() {
    var r = { sourceType: type, id: String(Date.now()) + Math.random().toString(16).slice(2, 6) };
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name) return;
      // Fields hidden for the current source type must not feed the formatter / copy text.
      // Their values stay in the DOM, so switching back to the original type restores them.
      var scope = el.closest('[data-for]');
      if (scope && scope.hidden) return;
      r[el.name] = el.value;
    });
    r.authors = Array.prototype.map.call(document.querySelectorAll('.author'), function (d) {
      return { family: d.querySelector('.af').value, given: d.querySelector('.ag').value };
    });
    return r;
  }
  function write(r) {
    Array.prototype.forEach.call(form.elements, function (el) { if (el.name && r[el.name] != null) el.value = r[el.name]; });
    $('#authors').innerHTML = '';
    (r.authors && r.authors.length ? r.authors : [{}]).forEach(function (a) { addAuthorRow(a.family, a.given); });
    setType(r.sourceType || 'book');
  }
  function setType(t) {
    type = t;
    document.querySelectorAll('.tabs button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.type === t ? 'true' : 'false'); });
    document.querySelectorAll('[data-for]').forEach(function (el) {
      var f = el.dataset['for'];
      el.hidden = !(f === 'all' || f.split(' ').indexOf(t) >= 0);
    });
    refresh();
  }
  function sistOpts() { return { sistFull: $('#sistFull').checked }; }

  function refresh() {
    var r = read();
    var hasInput = r.title || r.authors.some(function (a) { return a.family || a.given; });
    $('#outSist').textContent = hasInput ? F.formatSIST(r, sistOpts()) : '';
    $('#outApa').innerHTML = hasInput ? F.formatAPA(r).html : '';
    var box = $('#alerts'); box.innerHTML = '';
    var issues = hasInput ? F.check(r, 'sist').concat(F.check(r, 'apa').filter(function (i) { return i.code === 'APA_NO_PLACE' || (i.code === 'NO_ACCESS_DATE'); })) : [];
    var seen = {};
    issues.forEach(function (i) {
      var k = i.code + i.field + i.level; if (seen[k]) return; seen[k] = 1;
      var p = document.createElement('p'); p.className = 'alert ' + i.level; p.textContent = '[' + i.level + '] ' + i.message; box.appendChild(p);
    });
    $('#fixAll').hidden = !issues.some(function (i) { return i.code === 'FULLWIDTH'; });
    renderList();
  }

  function renderList() {
    var style = $('#listStyle').value, sort = $('#listSort').value, num = $('#listNum').value;
    var items = list.slice();
    if (sort === 'author') {
      items.sort(function (a, b) {
        var ka = ((a.authors[0] || {}).family || a.title || ''), kb = ((b.authors[0] || {}).family || b.title || '');
        var c = ka.localeCompare(kb, 'ja'); return c || String(a.year).localeCompare(String(b.year));
      });
    }
    var ol = $('#list'); ol.innerHTML = '';
    ol.className = 'list' + (num === 'none' ? ' nonum' : '');
    items.forEach(function (r, idx) {
      var li = document.createElement('li');
      var prefix = num === 'dot' ? (idx + 1) + '. ' : num === 'bracket' ? '[' + (idx + 1) + '] ' : num === 'paren' ? (idx + 1) + ') ' : '';
      var span = document.createElement('span');
      if (style === 'apa') span.innerHTML = F.formatAPA(r).html; else span.textContent = F.formatSIST(r, sistOpts());
      if (prefix) li.appendChild(document.createTextNode(prefix));
      li.appendChild(span);
      [['編集', function () { write(r); list = list.filter(function (x) { return x.id !== r.id; }); save(); refresh(); }],
       ['コピー', function () { copyText(plainOf(r, style), style === 'apa' ? F.formatAPA(r).html : null); }],
       ['削除', function () { list = list.filter(function (x) { return x.id !== r.id; }); save(); renderList(); }]
      ].forEach(function (b) { var e = document.createElement('button'); e.type = 'button'; e.className = 'sub'; e.textContent = b[0]; e.onclick = b[1]; li.appendChild(e); });
      ol.appendChild(li);
    });
    return items;
  }
  function plainOf(r, style) { return style === 'apa' ? F.formatAPA(r).plain : F.formatSIST(r, sistOpts()); }

  function copyText(plain, html) {
    function fallback() {
      try { navigator.clipboard.writeText(plain).then(function () { toast('コピーしました'); }, function () { toast('コピーに失敗しました'); }); }
      catch (e) { toast('コピーに失敗しました'); }
    }
    try {
      if (html && window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
        navigator.clipboard.write([new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plain], { type: 'text/plain' })
        })]).then(function () { toast('書式付きでコピーしました'); }, fallback);
      } else fallback();
    } catch (e) { fallback(); }
  }

  document.querySelectorAll('.tabs button').forEach(function (b) { b.onclick = function () { setType(b.dataset.type); }; });
  form.addEventListener('input', refresh);
  $('#sistFull').addEventListener('change', refresh);
  $('#addAuthor').onclick = function () { addAuthorRow(); };
  $('#today').onclick = function () { var d = new Date(); form.elements.accessDate.value = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); refresh(); };
  $('#fixAll').onclick = function () { write(F.autoFix(read())); refresh(); };
  $('#addList').onclick = function () {
    var r = read();
    if (!r.title.trim()) { toast('標題を入力してください'); return; }
    list.push(r); save(); toast('リストに追加しました'); renderList();
  };
  $('#copySist').onclick = function () { copyText($('#outSist').textContent); };
  $('#copyApa').onclick = function () { copyText($('#outApa').textContent, $('#outApa').innerHTML); };
  $('#copyAll').onclick = function () {
    var style = $('#listStyle').value; var items = renderList();
    var txt = items.map(function (r, i) {
      var n = $('#listNum').value; var p = n === 'dot' ? (i + 1) + '. ' : n === 'bracket' ? '[' + (i + 1) + '] ' : n === 'paren' ? (i + 1) + ') ' : '';
      return p + plainOf(r, style);
    }).join('\n');
    var html = style === 'apa' ? items.map(function (r) { return '<p style="padding-left:2em;text-indent:-2em">' + F.formatAPA(r).html + '</p>'; }).join('') : null;
    copyText(txt, html);
  };
  $('#clearAll').onclick = function () { if (confirm('リストを全消去しますか？')) { list = []; save(); renderList(); } };
  ['#listStyle', '#listSort', '#listNum'].forEach(function (s) { $(s).onchange = renderList; });

  addAuthorRow();
  setType('book');
})();
