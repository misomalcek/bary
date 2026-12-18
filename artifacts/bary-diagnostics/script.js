(function () {
  "use strict";

  // ---------- 1. Live Clock ----------
  function pad(num) { return String(num).padStart(2, "0"); }
  function updateClock() {
    var el = document.getElementById("clock");
    if (!el) return;
    var now = new Date();
    el.textContent = pad(now.getHours()) + ":" + pad(now.getMinutes()) + ":" + pad(now.getSeconds());
  }
  setInterval(updateClock, 1000);
  updateClock();

  // ---------- 2. Navigation ----------
  // Smooth scroll for nav links
  document.querySelectorAll('nav a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      var target = document.querySelector(this.getAttribute('href'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  // Highlight active nav link while scrolling
  var navLinks = Array.from(document.querySelectorAll('nav a[href^="#"]'));
  var sections = navLinks.map(function (link) { return document.querySelector(link.getAttribute('href')); });
  function onScroll() {
    var scrollPos = document.documentElement.scrollTop || document.body.scrollTop;
    var offset = 100; // adjust as needed
    for (var i = sections.length - 1; i >= 0; i--) {
      var sec = sections[i];
      if (sec && sec.offsetTop <= scrollPos + offset) {
        navLinks.forEach(function (ln) { ln.classList.remove('active'); });
        navLinks[i].classList.add('active');
        break;
      }
    }
  }
  window.addEventListener('scroll', onScroll);
  onScroll();

  // ---------- 3. Provider Filter ----------
  var filterInput = document.getElementById('filter');
  var providerRows = document.getElementById('provider-rows');
  if (filterInput && providerRows) {
    filterInput.addEventListener('input', function () {
      var query = this.value.trim().toLowerCase();
      var rows = providerRows.getElementsByTagName('tr');
      for (var i = 0; i < rows.length; i++) {
        var txt = rows[i].textContent.toLowerCase();
        var show = !query || txt.includes(query);
        rows[i].style.display = show ? '' : 'none';
      }
    });
  }

  // ---------- 4. Section Collapse ----------
  document.querySelectorAll('section > h2').forEach(function (header) {
    header.style.cursor = 'pointer';
    header.addEventListener('click', function () {
      var body = this.nextElementSibling;
      if (body && body.classList.contains('section-body')) {
        body.classList.toggle('collapsed');
        // optional: hide via CSS (display:none) when .collapsed
        if (body.classList.contains('collapsed')) {
          body.style.display = 'none';
        } else {
          body.style.display = '';
        }
      }
    });
  });

  // ---------- 5. Gap Checkboxes Persistence ----------
  var GAP_STORAGE_KEY = 'bary-diag-gaps';
  function loadGaps() {
    try {
      var data = localStorage.getItem(GAP_STORAGE_KEY);
      if (data) {
        var ids = JSON.parse(data);
        ids.forEach(function (id) {
          var cb = document.getElementById(id);
          if (cb) cb.checked = true;
        });
      }
    } catch (e) { /* ignore storage errors */ }
  }
  function saveGaps() {
    try {
      var checked = Array.from(document.querySelectorAll('.gap-check:checked')).map(function (cb) { return cb.id; });
      localStorage.setItem(GAP_STORAGE_KEY, JSON.stringify(checked));
    } catch (e) { /* ignore storage errors */ }
  }
  document.querySelectorAll('.gap-check').forEach(function (cb) {
    cb.addEventListener('change', saveGaps);
  });
  loadGaps();

  // ---------- 6. Copy Summary ----------
  // Completed by Muse after Bary's own edit attempts ran out of rounds
  // (see artifacts/bary-diagnostics — handler: clipboard + textarea fallback).
  var copyBtn = document.getElementById('copy-summary');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var lines = [document.title || 'Bary Diagnostics'];
      document.querySelectorAll('section h2').forEach(function (h) { lines.push(h.textContent.trim()); });
      var checked = [];
      document.querySelectorAll('.gap-check:checked').forEach(function (cb) {
        var label = cb.closest('label');
        checked.push((label ? label.textContent : cb.id).trim());
      });
      lines.push('Checked gaps: ' + (checked.length ? checked.join('; ') : '(none)'));
      var text = lines.join('\n');
      function fallbackCopy() {
        try {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        } catch (e) { /* clipboard unavailable */ }
      }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).catch(fallbackCopy);
        } else {
          fallbackCopy();
        }
      } catch (e) {
        fallbackCopy();
      }
      var original = copyBtn.textContent;
      copyBtn.textContent = 'Copied';
      setTimeout(function () { copyBtn.textContent = original; }, 1500);
    });
  }
})();