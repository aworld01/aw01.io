(function () {
    'use strict';

    var root = document.documentElement;
    var body = document.body;
    root.classList.add('js');

    var nav = document.querySelector('.nav');
    var panel = document.getElementById('menuPanel');
    var menuBtn = document.getElementById('menuBtn');
    var themeBtn = document.getElementById('themeToggle');
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Mobile menu ---------- */
    function setMenu(open) {
        if (!panel || !menuBtn) return;
        panel.classList.toggle('open', open);
        body.classList.toggle('menu-open', open);
        menuBtn.setAttribute('aria-expanded', String(open));
        menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        menuBtn.firstElementChild.innerHTML = open ? '&#10005;' : '&#9776;';
    }

    // Kept for older pages that still use onClick="myFunc()"
    window.myFunc = function () { setMenu(!panel.classList.contains('open')); };

    if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(!panel.classList.contains('open')); });
    if (panel) panel.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 960) setMenu(false); });

    /* ---------- Theme ---------- */
    function applyTheme(theme) {
        root.setAttribute('data-theme', theme);
        if (!themeBtn) return;
        themeBtn.firstElementChild.innerHTML = theme === 'dark' ? '&#9728;' : '&#9790;';
        themeBtn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
        var meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b0d1a' : '#f5f6fc');
    }

    var saved = null;
    try { saved = localStorage.getItem('theme'); } catch (err) { /* storage blocked */ }
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(saved || (prefersDark ? 'dark' : 'light'));

    if (themeBtn) {
        themeBtn.addEventListener('click', function () {
            var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            applyTheme(next);
            try { localStorage.setItem('theme', next); } catch (err) { /* ignore */ }
        });
    }

    /* ---------- Scroll: header, progress bar, back-to-top ---------- */
    var progress = document.getElementById('progress');
    var fab = document.getElementById('fab');
    var ticking = false;

    function onScroll() {
        var y = window.scrollY || window.pageYOffset;
        var max = document.documentElement.scrollHeight - window.innerHeight;
        if (nav) nav.classList.toggle('scrolled', y > 8);
        if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
        if (fab) fab.classList.toggle('show', y > 500);
        ticking = false;
    }
    window.addEventListener('scroll', function () {
        if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
    onScroll();

    if (fab) fab.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });

    /* ---------- Reveal on scroll ---------- */
    var items = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1 });
        items.forEach(function (el, i) {
            el.style.transitionDelay = (i % 3) * 90 + 'ms';
            io.observe(el);
        });
    } else {
        items.forEach(function (el) { el.classList.add('visible'); });
    }

    /* ---------- Rotating word in the headline ---------- */
    var rot = document.getElementById('rotator');
    if (rot && !reduceMotion) {
        var words = (rot.getAttribute('data-words') || '').split(',');
        var idx = 0;
        if (words.length > 1) {
            setInterval(function () {
                rot.classList.add('out');
                setTimeout(function () {
                    idx = (idx + 1) % words.length;
                    rot.textContent = words[idx];
                    rot.classList.remove('out');
                }, 350);
            }, 2600);
        }
    }

    /* ---------- Live clock & date facts ---------- */
    var elTime = document.getElementById('clockTime');
    var elDate = document.getElementById('clockDate');
    var elDay = document.getElementById('clockDay');
    var elWeek = document.getElementById('clockWeek');
    var elLeft = document.getElementById('clockLeft');

    function tick() {
        var now = new Date();
        var y = now.getFullYear();
        var startOfYear = new Date(y, 0, 1);
        var startOfToday = new Date(y, now.getMonth(), now.getDate());
        var dayOfYear = Math.round((startOfToday - startOfYear) / 864e5) + 1;
        var daysInYear = Math.round((new Date(y + 1, 0, 1) - startOfYear) / 864e5);

        elTime.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        elDate.textContent = now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        elDay.textContent = dayOfYear;
        elWeek.textContent = Math.ceil((dayOfYear + startOfYear.getDay()) / 7);
        elLeft.textContent = daysInYear - dayOfYear;
    }
    if (elTime && elDate && elDay && elWeek && elLeft) { tick(); setInterval(tick, 1000); }

    /* ---------- Search (home cards, topics, command lists) ---------- */
    var search = document.getElementById('filter');
    function filter() {
        var q = search.value.trim().toLowerCase();
        var items = Array.prototype.slice.call(document.querySelectorAll('[data-item]'));
        items.forEach(function (i) {
            var hay = (i.textContent + ' ' + (i.getAttribute('data-tags') || '')).toLowerCase();
            i.hidden = hay.indexOf(q) === -1;
            if (!i.hidden) i.classList.add('visible');
        });
        document.querySelectorAll('.panel, [data-group]').forEach(function (box) {
            var inner = Array.prototype.slice.call(box.querySelectorAll('[data-item]'));
            box.hidden = q !== '' && !inner.some(function (i) { return !i.hidden; });
        });
        document.getElementById('none').hidden = items.some(function (i) { return !i.hidden; });
    }
    if (search) search.addEventListener('input', filter);
    document.addEventListener('keydown', function (e) {
        var tag = (document.activeElement && document.activeElement.tagName) || '';
        if (search && e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
            e.preventDefault();
            search.focus();
            search.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
        }
        if (e.key === 'Escape') {
            setMenu(false);
            if (search && document.activeElement === search) { search.value = ''; filter(); search.blur(); }
        }
    });

    /* ---------- English practice mode ---------- */
    var hide = document.getElementById('hideHi');
    var hindi = document.querySelectorAll('.hi');
    if (hide) hide.addEventListener('click', function () {
        var on = body.classList.toggle('hide-hi');
        hide.textContent = on ? 'Show Hindi' : 'Hide Hindi (practice mode)';
        hide.setAttribute('aria-pressed', String(on));
        hindi.forEach(function (h) { h.classList.remove('show'); });
    });
    hindi.forEach(function (h) { h.addEventListener('click', function () { h.classList.toggle('show'); }); });

    /* ---------- Cursor spotlight on cards ---------- */
    document.querySelectorAll('.card').forEach(function (card) {
        card.addEventListener('pointermove', function (e) {
            var r = card.getBoundingClientRect();
            card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
            card.style.setProperty('--my', (e.clientY - r.top) + 'px');
        });
    });

    /* ---------- Footer year ---------- */
    var year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();
})();
