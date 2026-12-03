/* Dungeon Master Tool — site behaviour. No dependencies. */
(function () {
    'use strict';

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var saveData = !!(navigator.connection && navigator.connection.saveData);

    // ---------------------------------------------------------
    // NAV: mobile menu, dropdown, scrolled state
    // ---------------------------------------------------------
    var navbar = document.querySelector('.navbar');
    var menuBtn = document.querySelector('.mobile-menu-btn');
    var navLinks = document.getElementById('navLinks');

    function setMenu(open) {
        if (!menuBtn || !navLinks) return;
        navLinks.classList.toggle('active', open);
        menuBtn.setAttribute('aria-expanded', String(open));
        menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }

    if (menuBtn) {
        menuBtn.addEventListener('click', function () {
            setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
        });
    }

    document.querySelectorAll('.dropdown-toggle').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            var dd = btn.closest('.dropdown');
            var open = !dd.classList.contains('open');
            dd.classList.toggle('open', open);
            btn.setAttribute('aria-expanded', String(open));
        });
    });

    function closeDropdowns(except) {
        document.querySelectorAll('.dropdown.open').forEach(function (d) {
            if (d === except) return;
            d.classList.remove('open');
            var t = d.querySelector('.dropdown-toggle');
            if (t) t.setAttribute('aria-expanded', 'false');
        });
    }

    document.querySelectorAll('.nav-links a').forEach(function (a) {
        a.addEventListener('click', function () {
            closeDropdowns();
            setMenu(false);
        });
    });

    document.addEventListener('click', function (e) {
        document.querySelectorAll('.dropdown.open').forEach(function (d) {
            if (!d.contains(e.target)) closeDropdowns();
        });
    });

    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        closeDropdowns();
        if (navLinks && navLinks.classList.contains('active')) {
            setMenu(false);
            menuBtn.focus();
        }
        closeLightbox();
    });

    var scrolledTicking = false;
    function onScroll() {
        if (scrolledTicking) return;
        scrolledTicking = true;
        requestAnimationFrame(function () {
            navbar.classList.toggle('scrolled', window.scrollY > 80);
            scrolledTicking = false;
        });
    }
    if (navbar) {
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }

    // ---------------------------------------------------------
    // SCROLL REVEAL — one quiet fade per block
    // ---------------------------------------------------------
    if ('IntersectionObserver' in window) {
        var revealObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('revealed');
                    revealObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });
        document.querySelectorAll('.reveal').forEach(function (el) { revealObserver.observe(el); });
    } else {
        document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('revealed'); });
    }

    // ---------------------------------------------------------
    // GITHUB RELEASE — version badge and download links
    // ---------------------------------------------------------
    var REPO_API = 'https://api.github.com/repos/elymsyr/dungeon-master-tool';
    var RELEASE_API = REPO_API + '/releases/latest';
    var CACHE_KEY = 'dmt-release-v1';
    var OS_NAMES = { android: 'Android', ios: 'iOS', macos: 'macOS', windows: 'Windows', linux: 'Linux' };

    function detectPlatform() {
        var ua = navigator.userAgent || '';
        if (/android/i.test(ua)) return 'android';
        if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
        // iPadOS asks for the desktop site and says "Macintosh"; only it has a touch screen
        if (/mac os x|macintosh/i.test(ua)) return navigator.maxTouchPoints > 1 ? 'ios' : 'macos';
        if (/windows/i.test(ua)) return 'windows';
        if (/linux|x11/i.test(ua)) return 'linux';
        return null;
    }

    // Live star count for every [data-stars]; left empty (and hidden by CSS) when the API is out of reach
    function showStars(n) {
        var text = Number(n).toLocaleString('en-US');
        document.querySelectorAll('[data-stars]').forEach(function (el) { el.textContent = text; });
    }

    function fetchStars() {
        try {
            var cached = JSON.parse(localStorage.getItem('dmt-repo-v1') || 'null');
            if (cached && Date.now() - cached.at < 3600 * 1000) return showStars(cached.stars);
        } catch (e) { /* storage blocked: fetch instead */ }
        fetch(REPO_API, { headers: { Accept: 'application/vnd.github+json' } })
            .then(function (r) {
                if (!r.ok) throw new Error('GitHub API ' + r.status);
                return r.json();
            })
            .then(function (data) {
                if (typeof data.stargazers_count !== 'number') return;
                showStars(data.stargazers_count);
                try { localStorage.setItem('dmt-repo-v1', JSON.stringify({ at: Date.now(), stars: data.stargazers_count })); } catch (e) { }
            })
            .catch(function () { /* no number: the star chips stay hidden */ });
    }
    var ASSETS = {
        'download-android-btn': { file: 'DungeonMasterTool-Android.apk', ext: 'APK' },
        'download-ios-btn': { file: 'DungeonMasterTool-iOS.ipa', ext: 'IPA' },
        'download-win-btn': { file: 'DungeonMasterTool-Windows.zip', ext: '.zip' },
        'download-linux-btn': { file: 'DungeonMasterTool-Linux.zip', ext: '.zip' },
        'download-mac-btn': { file: 'DungeonMasterTool-MacOS.zip', ext: '.zip' }
    };

    // "stable-v20.0.0" -> { version: "v20.0.0", channel: "stable" }
    function parseTag(tag) {
        var m = /^(?:([a-z]+)-)?(v?\d[\w.\-]*)$/i.exec(tag || '');
        if (!m) return { version: tag || '', channel: '' };
        var version = m[2].charAt(0) === 'v' ? m[2] : 'v' + m[2];
        return { version: version, channel: (m[1] || '').toLowerCase() };
    }

    function icon(name) {
        return '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
    }

    function applyRelease(data) {
        var tag = parseTag(data.tag_name);
        var badge = document.getElementById('hero-badge-text');
        var badgeBox = document.getElementById('hero-badge');
        var verText = document.getElementById('version-text');
        var parts = [tag.version];
        if (tag.channel) parts.push(tag.channel);
        parts.push('free');
        if (badge) badge.textContent = parts.join(' · ');
        if (badgeBox) badgeBox.classList.toggle('is-stable', tag.channel === 'stable');
        if (verText) verText.textContent = tag.version + (tag.channel ? ' · ' + tag.channel : '');

        Object.keys(ASSETS).forEach(function (id) {
            var btn = document.getElementById(id);
            if (!btn) return;
            var asset = (data.assets || []).filter(function (a) { return a.name === ASSETS[id].file; })[0];
            if (asset) {
                btn.href = asset.browser_download_url;
                btn.innerHTML = icon('download') + ' Download ' + tag.version + ' ' + ASSETS[id].ext;
            } else {
                btn.href = data.html_url;
                btn.innerHTML = icon('external-link') + ' Go to releases';
            }
        });
    }

    function fetchLatestRelease() {
        try {
            var cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
            if (cached && Date.now() - cached.at < 3600 * 1000) {
                applyRelease(cached.data);
                return;
            }
        } catch (e) { /* storage blocked: fetch instead */ }

        fetch(RELEASE_API, { headers: { Accept: 'application/vnd.github+json' } })
            .then(function (r) {
                if (!r.ok) throw new Error('GitHub API ' + r.status);
                return r.json();
            })
            .then(function (data) {
                var slim = {
                    tag_name: data.tag_name,
                    html_url: data.html_url,
                    assets: (data.assets || []).map(function (a) {
                        return { name: a.name, browser_download_url: a.browser_download_url };
                    })
                };
                applyRelease(slim);
                try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data: slim })); } catch (e) { }
            })
            .catch(function (err) {
                console.warn('Latest release lookup failed; links point to the releases page.', err);
                var verText = document.getElementById('version-text');
                if (verText) verText.textContent = 'Latest release';
            });
    }

    // ---------------------------------------------------------
    // DOWNLOAD TABS (ARIA tabs, arrow keys move between them)
    // ---------------------------------------------------------
    var tabs = Array.prototype.slice.call(document.querySelectorAll('.os-btn[role="tab"]'));

    function selectTab(tab, focus) {
        tabs.forEach(function (t) {
            var on = t === tab;
            t.setAttribute('aria-selected', String(on));
            t.tabIndex = on ? 0 : -1;
            var panel = document.getElementById(t.getAttribute('aria-controls'));
            if (panel) panel.hidden = !on;
        });
        if (focus) tab.focus();
    }

    tabs.forEach(function (tab, i) {
        tab.addEventListener('click', function () { selectTab(tab); });
        tab.addEventListener('keydown', function (e) {
            var next = null;
            if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
            else if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
            else if (e.key === 'Home') next = tabs[0];
            else if (e.key === 'End') next = tabs[tabs.length - 1];
            if (next) {
                e.preventDefault();
                selectTab(next, true);
            }
        });
    });

    // Open the visitor's own platform first, and name it on the hero button
    (function pickPlatform() {
        var os = detectPlatform();
        var tab = os && document.getElementById('tab-' + os);
        if (tab) selectTab(tab);
        var cta = document.querySelector('#hero-cta span');
        if (cta && os) cta.textContent = 'Download for ' + OS_NAMES[os];
    })();

    document.querySelectorAll('.copy-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var code = btn.parentElement.querySelector('pre').innerText;
            var done = function () {
                btn.classList.add('copied');
                btn.innerHTML = icon('check');
                btn.setAttribute('aria-label', 'Copied');
                setTimeout(function () {
                    btn.classList.remove('copied');
                    btn.innerHTML = icon('copy');
                    btn.setAttribute('aria-label', 'Copy command');
                }, 2000);
            };
            if (navigator.clipboard) navigator.clipboard.writeText(code).then(done, function () { });
        });
    });

    // ---------------------------------------------------------
    // WHAT YOU GET — tabs that move on by themselves while on screen,
    // pause under the pointer or focus, and stop once the visitor picks one.
    // The cycle length is the CSS variable --gain-ms (the progress bar uses it too).
    // ---------------------------------------------------------
    (function gains() {
        var root = document.querySelector('.gains');
        if (!root) return;
        var strip = root.querySelector('[role="tablist"]');
        var gtabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
        var current = 0, timer = null, onScreen = false, held = false, stopped = reduceMotion;

        function show(i, focus) {
            current = i;
            gtabs.forEach(function (t, k) {
                var on = k === i;
                t.setAttribute('aria-selected', String(on));
                t.tabIndex = on ? 0 : -1;
                document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
            });
            if (focus) gtabs[i].focus();
            // on phones the strip scrolls sideways: keep the active tab in it
            if (strip.scrollWidth > strip.clientWidth)
                strip.scrollTo({ left: gtabs[i].offsetLeft - 16, behavior: reduceMotion ? 'auto' : 'smooth' });
            schedule();
        }

        function schedule() {
            clearTimeout(timer);
            var running = !stopped && onScreen && !held;
            root.classList.toggle('is-running', running);
            if (!running) return;
            var bar = gtabs[current].querySelector('.gain-bar i');
            if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; }
            var ms = parseFloat(getComputedStyle(root).getPropertyValue('--gain-ms')) || 7000;
            timer = setTimeout(function () { show((current + 1) % gtabs.length); }, ms);
        }

        gtabs.forEach(function (t, i) {
            t.addEventListener('click', function () { stopped = true; show(i); });
            t.addEventListener('keydown', function (e) {
                var n = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? (i + 1) % gtabs.length
                    : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? (i - 1 + gtabs.length) % gtabs.length
                        : e.key === 'Home' ? 0 : e.key === 'End' ? gtabs.length - 1 : -1;
                if (n < 0) return;
                e.preventDefault();
                stopped = true;
                show(n, true);
            });
        });
        ['mouseenter', 'focusin'].forEach(function (ev) {
            root.addEventListener(ev, function () { held = true; schedule(); });
        });
        ['mouseleave', 'focusout'].forEach(function (ev) {
            root.addEventListener(ev, function () { held = false; schedule(); });
        });
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) {
                onScreen = entries[0].isIntersecting;
                schedule();
            }, { threshold: 0.4 }).observe(root);
        }
        show(0);
    })();

    // ---------------------------------------------------------
    // GALLERY LIGHTBOX
    // ---------------------------------------------------------
    var lightbox = document.getElementById('lightbox');
    var lastFocus = null;

    function openLightbox(src, alt) {
        if (!lightbox) return;
        var img = lightbox.querySelector('.lightbox-img');
        img.src = src;
        img.alt = alt || '';
        lastFocus = document.activeElement;
        lightbox.classList.add('active');
        document.body.classList.add('lightbox-open');
        lightbox.querySelector('.lightbox-close').focus();
    }

    function closeLightbox() {
        if (!lightbox || !lightbox.classList.contains('active')) return;
        lightbox.classList.remove('active');
        document.body.classList.remove('lightbox-open');
        if (lastFocus) lastFocus.focus();
    }

    document.querySelectorAll('.gallery-item').forEach(function (item) {
        item.addEventListener('click', function () {
            var img = item.querySelector('img');
            openLightbox(item.getAttribute('data-full') || img.currentSrc || img.src, img.alt);
        });
    });

    if (lightbox) {
        lightbox.addEventListener('click', function (e) {
            if (e.target.classList.contains('lightbox-img')) return;
            closeLightbox();
        });
        lightbox.addEventListener('keydown', function (e) {
            if (e.key === 'Tab') { // only the close button is focusable
                e.preventDefault();
                lightbox.querySelector('.lightbox-close').focus();
            }
        });
    }

    // ---------------------------------------------------------
    // VIDEOS: lazy, in view only, the wall in step with the laptop
    // ---------------------------------------------------------
    // A group is a scene or a single video card. Videos keep their source
    // in data-src until the group comes near; they play while it is on
    // screen and pause when it leaves. With reduced motion or Save-Data
    // nothing plays until the visitor presses play.
    function setupGroup(root) {
        var vids = Array.prototype.slice.call(root.querySelectorAll('video[data-src]'));
        if (!vids.length) return;
        var master = root.querySelector('video[data-role="master"]') || vids[0];
        var followers = vids.filter(function (v) { return v.getAttribute('data-role') === 'follow'; });
        var toggle = root.querySelector('.sc-toggle');
        var bigPlay = root.querySelector('.sc-play');
        var allowed = !reduceMotion && !saveData;
        var userPaused = false;
        var visible = false;
        var loaded = false;

        if (!allowed) root.classList.add('needs-play');

        function loadAll() {
            if (loaded) return;
            loaded = true;
            vids.forEach(function (v) {
                if (v.dataset.poster && !v.poster) v.poster = v.dataset.poster;
                v.src = v.dataset.src;
            });
        }

        function showPosters() {
            vids.forEach(function (v) {
                if (v.dataset.poster && !v.poster) v.poster = v.dataset.poster;
            });
        }

        function blocked() {
            // autoplay refused (e.g. iOS Low Power Mode): ask for a tap instead
            allowed = false;
            root.classList.add('needs-play', 'is-paused');
        }

        function play() {
            loadAll();
            root.classList.remove('is-paused');
            if (toggle) toggle.setAttribute('aria-label', 'Pause video');
            vids.forEach(function (v) {
                var p = v.play();
                if (p && p.catch) p.catch(function (err) {
                    if (err && err.name === 'NotAllowedError') blocked();
                });
            });
            startTicker();
        }

        function pause() {
            vids.forEach(function (v) { v.pause(); });
            root.classList.add('is-paused');
            if (toggle) toggle.setAttribute('aria-label', 'Play video');
        }

        function update() {
            if (visible && allowed && !userPaused) play();
            else if (loaded) pause();
        }

        if (toggle) {
            toggle.addEventListener('click', function () {
                if (master.paused) {
                    userPaused = false;
                    allowed = true;
                    play();
                } else {
                    userPaused = true;
                    pause();
                }
            });
        }

        if (bigPlay) {
            bigPlay.addEventListener('click', function () {
                allowed = true;
                userPaused = false;
                root.classList.remove('needs-play');
                play();
                if (toggle) toggle.focus();
            });
        }

        // keep the followers on the master's clock
        function resync() {
            followers.forEach(function (f) {
                if (f.readyState >= 2 && !f.seeking && Math.abs(f.currentTime - master.currentTime) > 0.2) {
                    f.currentTime = master.currentTime;
                }
                if (!master.paused && f.paused && !root.classList.contains('is-paused')) {
                    var p = f.play();
                    if (p && p.catch) p.catch(function () { });
                }
            });
        }
        master.addEventListener('timeupdate', resync);
        master.addEventListener('seeked', resync);
        master.addEventListener('playing', resync);

        // chapters and the dark stretches of the projection
        var chapterBtns = Array.prototype.slice.call(root.querySelectorAll('.chapter-list button[data-t]'));
        var starts = chapterBtns.map(function (b) { return parseFloat(b.getAttribute('data-t')); });
        var titleEl = root.querySelector('.chapter-title');
        var lineEl = root.querySelector('.chapter-line');
        var dark = (root.getAttribute('data-dark') || '').split(/\s+/).filter(Boolean).map(function (r) {
            return r.split('-').map(parseFloat);
        });
        var current = -1;
        var win = root.querySelector('.sc-window');

        function chapterAt(t) {
            var i = 0;
            while (i + 1 < starts.length && t >= starts[i + 1]) i++;
            return i;
        }

        function render() {
            var t = master.currentTime;
            if (dark.length) {
                var isDark = dark.some(function (d) { return t >= d[0] && t < d[1]; });
                root.classList.toggle('is-dark', isDark);
            }
            // the player window's drag runs on the video's clock; before it loads, the window stays on the monitor
            if (win && master.readyState >= 1) win.style.setProperty('--t', t.toFixed(3));
            if (!chapterBtns.length) return;
            var i = chapterAt(t);
            if (i !== current) {
                if (current >= 0) {
                    chapterBtns[current].removeAttribute('aria-current');
                    chapterBtns[current].style.setProperty('--p', 0);
                }
                chapterBtns[i].setAttribute('aria-current', 'true');
                if (titleEl) titleEl.textContent = chapterBtns[i].getAttribute('data-title');
                if (lineEl) lineEl.textContent = chapterBtns[i].getAttribute('data-line');
                current = i;
            }
            var end = i + 1 < starts.length ? starts[i + 1] : (master.duration || starts[i] + 5);
            var p = Math.min(1, Math.max(0, (t - starts[i]) / (end - starts[i])));
            chapterBtns[i].style.setProperty('--p', p.toFixed(3));
        }

        var ticking = false;
        function startTicker() {
            if (ticking) return;
            ticking = true;
            (function tick() {
                render();
                if (!master.paused && visible) requestAnimationFrame(tick);
                else ticking = false;
            })();
        }
        master.addEventListener('seeked', render);
        master.addEventListener('playing', startTicker);

        chapterBtns.forEach(function (b, i) {
            b.addEventListener('click', function () {
                loadAll();
                var go = function () {
                    master.currentTime = starts[i] + 0.05;
                    followers.forEach(function (f) { f.currentTime = starts[i] + 0.05; });
                    render();
                };
                if (master.readyState >= 1) go();
                else master.addEventListener('loadedmetadata', go, { once: true });
                if (!allowed || userPaused) {
                    allowed = true;
                    userPaused = false;
                    root.classList.remove('needs-play');
                }
                play();
            });
        });
        render();

        if (!('IntersectionObserver' in window)) {
            visible = true;
            showPosters();
            update();
            return;
        }

        // posters and sources start loading a little before the group shows up
        new IntersectionObserver(function (entries, obs) {
            if (entries[0].isIntersecting) {
                showPosters();
                if (allowed) loadAll();
                obs.disconnect();
            }
        }, { rootMargin: '400px 0px' }).observe(root);

        new IntersectionObserver(function (entries) {
            visible = entries[0].isIntersecting;
            update();
        }, { threshold: 0.25 }).observe(root);
    }

    document.querySelectorAll('[data-video-group]').forEach(setupGroup);

    fetchLatestRelease();
    fetchStars();

    // Newsletter — Supabase RPC (migration 116). Anon key is public; RLS + RPC guard the table.
    document.querySelectorAll('form.newsletter').forEach(function (nl) {
        nl.addEventListener('submit', function (e) {
            e.preventDefault();
            var input = nl.querySelector('input'), msg = nl.querySelector('.newsletter-msg'), btn = nl.querySelector('button');
            if (!input.checkValidity()) { msg.textContent = 'Please enter a valid email.'; return; }
            btn.disabled = true;
            msg.textContent = 'Subscribing…';
            fetch('https://zapecuofyecpgazfyyhs.supabase.co/rest/v1/rpc/subscribe_newsletter', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', apikey: 'sb_publishable_CDVr4NuxTs9z0ae-rDk-XA_TM126uut' },
                body: JSON.stringify({ p_email: input.value.trim() })
            }).then(function (r) {
                if (!r.ok) throw new Error(r.status);
                msg.textContent = 'Thanks! You are subscribed.';
                input.value = '';
            }).catch(function () {
                msg.textContent = 'Something went wrong. Please try again later.';
            }).finally(function () { btn.disabled = false; });
        });
    });
})();
