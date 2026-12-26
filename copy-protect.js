/* copy-protect-20261226: prevent casual text selection/copy on post pages.
   Note: this cannot fully prevent copying (screenshot, view-source, etc.). */
(function () {
  var style = document.createElement('style');
  style.textContent =
    'body, body * { -webkit-user-select: none !important; -moz-user-select: none !important; user-select: none !important; -webkit-touch-callout: none !important; }' +
    'input, textarea, [contenteditable="true"] { -webkit-user-select: text !important; user-select: text !important; }' +
    'img { -webkit-user-drag: none; }';
  document.head.appendChild(style);

  function block(e) {
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    e.preventDefault();
    return false;
  }
  ['copy', 'cut', 'selectstart', 'dragstart', 'contextmenu'].forEach(function (ev) {
    document.addEventListener(ev, block, true);
  });
  document.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase();
    if ((e.ctrlKey || e.metaKey) && (k === 'c' || k === 'x' || k === 'a' || k === 's' || k === 'u')) {
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      e.preventDefault();
    }
  }, true);
})();
