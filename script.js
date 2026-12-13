/* ==========================================================
   Brayan B Varghese – portfolio
   Menu, active section, hero name hover, projects slider,
   skills orbit, copy email, year
   ========================================================== */

(function () {
  "use strict";

  var pointerPos = { x: -9999, y: -9999, on: false };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("site-nav");
  var navLinks = nav ? Array.prototype.slice.call(nav.querySelectorAll("a")) : [];

  function setMenu(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });
    navLinks.forEach(function (link) {
      link.addEventListener("click", function () { setMenu(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        toggle.focus();
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 820) setMenu(false);
    });
  }

  /* ---------- Floating nav: glowing active tab, hover highlight, magnetic links ---------- */
  var navActive = null, navHover = null;
  if (nav && navLinks.length) {
    navHover = document.createElement("span");
    navHover.className = "nav-hover";
    navHover.setAttribute("aria-hidden", "true");
    navActive = document.createElement("span");
    navActive.className = "nav-indicator";
    navActive.setAttribute("aria-hidden", "true");
    nav.appendChild(navHover);
    nav.appendChild(navActive);
  }

  function placeChip(chip, link) {
    if (!chip) return;
    if (!link) { chip.classList.remove("is-on"); return; }
    chip.style.width = link.offsetWidth + "px";
    chip.style.height = link.offsetHeight + "px";
    chip.style.transform = "translate(" + link.offsetLeft + "px, " + link.offsetTop + "px)";
    chip.classList.add("is-on");
  }

  function placeActive() {
    placeChip(navActive, nav ? nav.querySelector('a[aria-current="true"]') : null);
  }

  if (navHover) {
    navLinks.forEach(function (link) {
      link.addEventListener("pointerenter", function (e) {
        if (e.pointerType === "mouse") placeChip(navHover, link);
      });
    });
    nav.addEventListener("pointerleave", function () { placeChip(navHover, null); });
  }

  if (nav && finePointer && !reduceMotion) {
    navLinks.forEach(function (link) {
      link.addEventListener("pointermove", function (e) {
        var r = link.getBoundingClientRect();
        var x = (e.clientX - (r.left + r.width / 2)) / r.width;
        var y = (e.clientY - (r.top + r.height / 2)) / r.height;
        link.style.translate = (x * 6).toFixed(2) + "px " + (y * 4).toFixed(2) + "px";
      });
      link.addEventListener("pointerleave", function () { link.style.translate = ""; });
    });
  }

  window.addEventListener("resize", placeActive);
  placeActive();

  /* ---------- Active section in the navigation ---------- */
  var sections = navLinks
    .map(function (link) { return document.getElementById(link.getAttribute("href").slice(1)); })
    .filter(Boolean);

  function setCurrent(id) {
    navLinks.forEach(function (link) {
      if (link.getAttribute("href") === "#" + id) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
    placeActive();
  }

  if ("IntersectionObserver" in window && sections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { if (entry.isIntersecting) setCurrent(entry.target.id); });
    }, { rootMargin: "-35% 0px -60% 0px", threshold: 0 });
    sections.forEach(function (s) { spy.observe(s); });

    var hero = document.querySelector(".hero");
    if (hero) {
      new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) navLinks.forEach(function (l) { l.removeAttribute("aria-current"); });
      }, { rootMargin: "-35% 0px -60% 0px", threshold: 0 }).observe(hero);
    }
  }

  /* ---------- Hero name: letters respond to the cursor ---------- */
  var heroTitle = document.querySelector(".hero-title");

  if (heroTitle && !reduceMotion) {
    heroTitle.setAttribute("aria-label", heroTitle.textContent.replace(/\s+/g, " ").trim());
    var letters = [];

    Array.prototype.forEach.call(heroTitle.querySelectorAll(".line-inner"), function (line) {
      var text = line.textContent;
      line.textContent = "";
      text.split("").forEach(function (ch) {
        if (ch === " ") { line.appendChild(document.createTextNode(" ")); return; }
        var span = document.createElement("span");
        span.className = "ch";
        span.textContent = ch;
        line.appendChild(span);
        letters.push(span);
      });
    });

    var pointer = null;
    var nameTicking = false;

    var paintLetters = function () {
      nameTicking = false;
      var radius = parseFloat(getComputedStyle(heroTitle).fontSize) * 1.5;
      letters.forEach(function (el) {
        var k = 0;
        if (pointer) {
          var r = el.getBoundingClientRect();
          var dx = pointer.x - (r.left + r.width / 2);
          var dy = pointer.y - (r.top + r.height / 2);
          k = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / radius);
          k = k * k * (3 - 2 * k);
        }
        el.style.setProperty("--k", k.toFixed(3));
      });
    };
    var queuePaint = function () {
      if (!nameTicking) { nameTicking = true; window.requestAnimationFrame(paintLetters); }
    };
    var track = function (e) { pointer = { x: e.clientX, y: e.clientY }; queuePaint(); };
    var release = function () { pointer = null; queuePaint(); };

    heroTitle.addEventListener("pointermove", track);
    heroTitle.addEventListener("pointerdown", track);
    heroTitle.addEventListener("pointerleave", release);
    heroTitle.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") release(); });
    heroTitle.addEventListener("pointercancel", release);
  }

  /* ---------- Projects showcase: one project at a time, switched with a circular reveal ---------- */
  var slider = document.querySelector(".slider");
  var sliderApi = null;

  if (slider) {
    var slides = Array.prototype.slice.call(slider.querySelectorAll(".slide"));
    var prevBtn = document.querySelector('.slider-buttons [data-dir="-1"]');
    var nextBtn = document.querySelector('.slider-buttons [data-dir="1"]');
    var countCur = document.querySelector(".count-cur");
    var countTotal = document.querySelector(".count-total");
    var progressBox = document.querySelector(".slider-progress");
    var segFills = [];
    var changeListeners = [];
    var autoplayOn = false;
    var current = 0;
    var changeTl = null;
    var swipe = null;

    if (countTotal) countTotal.textContent = String(slides.length).padStart(2, "0");

    // One segment per project. The current one fills while autoplay counts down.
    if (progressBox) {
      slides.forEach(function () {
        var seg = document.createElement("span");
        var fill = document.createElement("i");
        seg.className = "seg";
        seg.appendChild(fill);
        progressBox.appendChild(seg);
        segFills.push(fill);
      });
    }

    var paintSegments = function () {
      segFills.forEach(function (fill, i) {
        if (autoplayOn && i === current) return;        // autoplay drives the current segment
        fill.style.setProperty("--f", i <= current ? "1" : "0");
      });
    };

    var transition = function (prevIndex, nextIndex) {
      var prev = slides[prevIndex];
      var next = slides[nextIndex];
      if (changeTl) changeTl.progress(1);                // finish any change still running

      if (!window.gsap || reduceMotion) {
        prev.classList.remove("is-active");
        next.classList.add("is-active");
        return;
      }

      var prevImg = prev.querySelector(".slide-media img");
      var nextMedia = next.querySelector(".slide-media");
      var nextImg = nextMedia.querySelector("img");
      var prevKids = prev.querySelectorAll(".slide-body > *");
      var nextKids = next.querySelectorAll(".slide-body > *");

      prev.classList.remove("is-active");
      prev.classList.add("is-leaving");
      next.classList.add("is-active");
      gsap.set(next, { zIndex: 2 });
      gsap.set(prev, { zIndex: 1 });

      changeTl = gsap.timeline({
        onComplete: function () {
          prev.classList.remove("is-leaving");
          gsap.set([prev, next], { clearProps: "zIndex" });
          gsap.set(prevKids, { clearProps: "opacity,transform" });
          gsap.set(nextMedia, { clearProps: "clipPath" });
        }
      });
      changeTl
        .to(prevKids, { y: -26, opacity: 0, duration: 0.45, ease: "power2.in", stagger: 0.04 }, 0)
        .to(prevImg, { scale: 1.12, duration: 0.9, ease: "power2.in" }, 0)
        .fromTo(nextMedia, { clipPath: "circle(0% at 50% 50%)" }, { clipPath: "circle(75% at 50% 50%)", duration: 1.1, ease: "power3.inOut" }, 0.1)
        .fromTo(nextImg, { scale: 1.3 }, { scale: 1, duration: 1.3, ease: "power3.out" }, 0.1)
        .fromTo(nextKids, { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "power3.out", stagger: 0.07 }, 0.55);
    };

    var goTo = function (i) {
      var n = slides.length;
      i = ((i % n) + n) % n;                              // wraps around in both directions
      if (i === current) return;
      var from = current;
      current = i;
      transition(from, i);
      if (countCur) countCur.textContent = String(i + 1).padStart(2, "0");
      paintSegments();
      changeListeners.forEach(function (fn) { fn(i); });
    };

    [prevBtn, nextBtn].forEach(function (btn) {
      if (!btn) return;
      btn.addEventListener("click", function () { goTo(current + Number(btn.getAttribute("data-dir"))); });
    });

    slider.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); goTo(current + 1); }
      if (e.key === "ArrowLeft")  { e.preventDefault(); goTo(current - 1); }
    });

    // Swipe left or right, or click the picture, to change project
    slider.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      swipe = { x: e.clientX, y: e.clientY };
    });
    slider.addEventListener("pointerup", function (e) {
      if (!swipe) return;
      var dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
      swipe = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        goTo(current + (dx < 0 ? 1 : -1));
      } else if (e.pointerType === "mouse" && Math.abs(dx) < 6 && Math.abs(dy) < 6 && e.target.closest && e.target.closest(".slide-media")) {
        goTo(current + 1);
      }
    });
    slider.addEventListener("pointercancel", function () { swipe = null; });

    sliderApi = {
      el: slider,
      count: slides.length,
      fills: segFills,
      index: function () { return current; },
      goToWrapped: goTo,
      isDragging: function () { return swipe !== null; },
      onChange: function (fn) { changeListeners.push(fn); },
      setAutoplay: function (on) { autoplayOn = on; paintSegments(); }
    };

    paintSegments();
  }

  /* ---------- Skills orbit: drag or swipe to spin, pause on request ---------- */
  var orbit = document.querySelector(".orbit");
  var orbitRing = document.querySelector(".orbit-ring");
  var pauseBtn = document.querySelector(".pause-btn");

  if (orbit && orbitRing) {
    var orbitTiles = Array.prototype.slice.call(orbitRing.querySelectorAll(".orbit-tile"));
    var step = 360 / orbitTiles.length;
    var AUTO_SPEED = 0.14;                 // degrees per frame at 60fps
    var rot = 0, vel = 0, lastX = 0, lastT = 0;
    var spinning = false, orbitPaused = reduceMotion, orbitVisible = false, rafId = 0;

    var setPausedUI = function () {
      if (!pauseBtn) return;
      pauseBtn.setAttribute("aria-pressed", String(orbitPaused));
      pauseBtn.textContent = orbitPaused ? "Resume motion" : "Pause motion";
    };
    setPausedUI();

    var paintOrbit = function () {
      orbitRing.style.setProperty("--rot", rot.toFixed(2) + "deg");
      orbitTiles.forEach(function (tile, i) {
        var a = (i * step + rot) * Math.PI / 180;
        var facing = (Math.cos(a) + 1) / 2;       // 1 at the front, 0 at the back
        tile.style.opacity = (0.22 + 0.78 * Math.pow(facing, 1.4)).toFixed(3);
      });
    };

    var orbitFrame = function (now) {
      rafId = 0;
      var dt = lastT ? Math.min((now - lastT) / 16.667, 3) : 1;
      lastT = now;
      if (!spinning) {
        var target = orbitPaused ? 0 : AUTO_SPEED;
        vel += (target - vel) * 0.04 * dt;
        rot += vel * dt;
      }
      paintOrbit();
      if (orbitVisible) rafId = window.requestAnimationFrame(orbitFrame);
    };
    var startOrbit = function () {
      if (!rafId) { lastT = 0; rafId = window.requestAnimationFrame(orbitFrame); }
    };

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        orbitVisible = entries[0].isIntersecting;
        if (orbitVisible) startOrbit();
      }, { threshold: 0 }).observe(orbit);
    } else {
      orbitVisible = true;
      startOrbit();
    }

    orbit.addEventListener("pointerdown", function (e) {
      spinning = true;
      lastX = e.clientX;
      orbit.classList.add("is-dragging");
      orbit.setPointerCapture(e.pointerId);
    });
    orbit.addEventListener("pointermove", function (e) {
      if (!spinning) return;
      var dx = e.clientX - lastX;
      lastX = e.clientX;
      rot += dx * 0.35;
      vel = Math.max(-6, Math.min(6, dx * 0.35));
      paintOrbit();
    });
    var releaseOrbit = function () {
      spinning = false;
      orbit.classList.remove("is-dragging");
      startOrbit();
    };
    orbit.addEventListener("pointerup", releaseOrbit);
    orbit.addEventListener("pointercancel", releaseOrbit);

    if (pauseBtn) {
      pauseBtn.addEventListener("click", function () {
        orbitPaused = !orbitPaused;
        setPausedUI();
        startOrbit();
      });
    }
    paintOrbit();
  }

  /* ---------- Copy email ---------- */
  var copyBtn = document.querySelector(".copy-btn");
  var status = document.querySelector(".copy-status");
  var statusTimer;

  function announce(message) {
    if (!status) return;
    status.textContent = message;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(function () { status.textContent = ""; }, 3500);
  }

  function fallbackCopy(text) {
    var field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.top = "-1000px";
    document.body.appendChild(field);
    field.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
    document.body.removeChild(field);
    return ok;
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var text = copyBtn.getAttribute("data-copy");
      var done = function () { announce("Email address copied."); };
      var fail = function () { announce("Copy failed. Select the address above instead."); };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text) ? done() : fail(); });
      } else {
        fallbackCopy(text) ? done() : fail();
      }
    });
  }

  /* ==========================================================
     Motion: Lenis smooth scroll + GSAP / ScrollTrigger / SplitText
     Everything here is optional. If the libraries fail to load,
     the page above still works with native scrolling.
     ========================================================== */
  var lenis = null;

  var BUILD = "20261202-v16";

  function librariesReady() { return !!(window.gsap && window.ScrollTrigger && window.Lenis); }

  function loadScript(src, next) {
    var tag = document.createElement("script");
    tag.src = src;
    tag.onload = function () { next(); };
    tag.onerror = function () { next(); };
    document.head.appendChild(tag);
  }

  // If assets/vendor/ was not uploaded, try the same files from a CDN before giving up
  function ensureLibraries(done) {
    if (librariesReady()) { done(); return; }
    var base = "https://cdn.jsdelivr.net/npm/";
    loadScript(base + "gsap@3.15.1/dist/gsap.min.js", function () {
      loadScript(base + "gsap@3.15.1/dist/ScrollTrigger.min.js", function () {
        loadScript(base + "gsap@3.15.1/dist/SplitText.min.js", function () {
          loadScript(base + "lenis@1.3.29/dist/lenis.min.js", done);
        });
      });
    });
  }

  function initMotion() {
    ensureLibraries(function () {
      if (librariesReady()) {
        console.info("Portfolio build " + BUILD + " | motion on (GSAP " + gsap.version + ", Lenis)");
        startMotion();
      } else {
        console.warn("Portfolio build " + BUILD + " | motion libraries could not load. Check that assets/vendor/ was uploaded.");
      }
    });
  }

  function startMotion() {

    var plugins = [window.ScrollTrigger];
    if (window.SplitText) plugins.push(window.SplitText);
    gsap.registerPlugin.apply(gsap, plugins);

    // One frame loop: GSAP's ticker drives Lenis, Lenis drives ScrollTrigger
    ScrollTrigger.config({ ignoreMobileResize: true });   // no refresh jank when the mobile toolbar shows or hides

    // Lenis already smooths the scroll, so scrubbed tweens below follow it directly (scrub: true)
    // instead of adding a second layer of lag.
    lenis = new Lenis({ autoRaf: false, lerp: 0.075, wheelMultiplier: 0.95 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);

    initNavigation();

    var mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", function () {
      initEffects();
    });

    var refresh = function () { ScrollTrigger.refresh(); };
    window.addEventListener("load", refresh);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  }


  /* ---------- Section-to-section page transition ---------- */
  function initNavigation() {
    var curtain = document.querySelector(".curtain");
    var pixelCanvas = document.querySelector(".pixel-fx");
    var pctx = pixelCanvas ? pixelCanvas.getContext("2d") : null;
    var label = document.querySelector(".curtain-label");
    var nameEl = document.querySelector(".curtain-name");
    var indexEl = document.querySelector(".curtain-index");
    var COVER_MS = 850, HOLD_MS = 170, BREAK_MS = 1050;
    var grid = null;
    var header = document.querySelector(".site-header");
    var busy = false;

    function motionAllowed() { return !window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
    function offset() { return -((header ? header.offsetHeight : 0) + 1); }
    function focusTarget(el) { el.setAttribute("tabindex", "-1"); el.focus({ preventScroll: true }); }

    // Lay the screen out as a grid of tiles, each split into four fragments
    function buildGrid() {
      var W = window.innerWidth, H = window.innerHeight;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      pixelCanvas.width = Math.round(W * dpr);
      pixelCanvas.height = Math.round(H * dpr);
      pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var size = Math.max(28, Math.min(64, Math.round(W / 30)));
      var cols = Math.ceil(W / size), rows = Math.ceil(H / size);
      var cx = W / 2, cy = H / 2, maxD = Math.hypot(cx, cy);
      var tiles = [];
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var x = c * size, y = r * size;
          var d = Math.hypot(x + size / 2 - cx, y + size / 2 - cy) / maxD;
          var frags = [];
          for (var fy = 0; fy < 2; fy++) {
            for (var fx = 0; fx < 2; fx++) {
              var fxc = x + size * (fx ? 0.75 : 0.25), fyc = y + size * (fy ? 0.75 : 0.25);
              var ang = Math.atan2(fyc - cy, fxc - cx) + (Math.random() - 0.5) * 0.9;
              var dist = 70 + Math.random() * 190 + d * 90;
              frags.push({
                x: x + fx * size / 2, y: y + fy * size / 2, s: size / 2,
                vx: Math.cos(ang) * dist,
                vy: Math.sin(ang) * dist - 40 * Math.random(),
                mode: Math.random() < 0.6 ? 0 : 1,
                delay: (1 - d) * 0.38 + Math.random() * 0.14
              });
            }
          }
          tiles.push({ x: x, y: y, s: size, d: d, jitter: Math.random() * 0.14, glitch: Math.random() < 0.05, frags: frags });
        }
      }
      grid = { W: W, H: H, tiles: tiles };
    }

    function easeOut(x) { return x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3); }

    // Phase 1: tiles grow in across the screen until it is covered
    function drawCover(t) {
      var k = t / COVER_MS;
      grid.tiles.forEach(function (tile) {
        var p = easeOut((k - (tile.d * 0.42 + tile.jitter)) / 0.3);
        if (p <= 0) return;
        var sz = tile.s * p;
        var ox = tile.x + (tile.s - sz) / 2, oy = tile.y + (tile.s - sz) / 2;
        pctx.fillStyle = tile.glitch && p > 0.6 && p < 0.95 ? "rgba(234, 241, 248, .55)" : "#0A0C14";
        pctx.fillRect(ox, oy, sz, sz);
        pctx.strokeStyle = "rgba(234, 241, 248, .12)";
        pctx.lineWidth = 1;
        pctx.strokeRect(ox + 0.5, oy + 0.5, sz - 1, sz - 1);
      });
      // a digital scan line sweeps down as the page is covered
      pctx.fillStyle = "rgba(224, 242, 229, .55)";
      pctx.fillRect(0, k * grid.H - 1, grid.W, 2);
    }

    // Phase 3: fragments scatter outward or dissolve in place, revealing the new page
    function drawBreak(u) {
      grid.tiles.forEach(function (tile) {
        tile.frags.forEach(function (f) {
          var p = (u / 1000 - f.delay) / 0.85;
          if (p <= 0) {
            pctx.fillStyle = "#0A0C14";
            pctx.fillRect(f.x, f.y, f.s, f.s);
            return;
          }
          if (p >= 1) return;
          var e = easeOut(p), a, sz, px, py;
          if (f.mode === 0) {
            px = f.x + f.vx * e; py = f.y + f.vy * e;
            sz = f.s * (1 - 0.5 * p); a = 1 - Math.pow(p, 1.5);
          } else {
            px = f.x; py = f.y;
            sz = f.s * (1 - p); a = 1 - p;
          }
          pctx.fillStyle = "rgba(10, 12, 20, " + a.toFixed(3) + ")";
          pctx.fillRect(px, py, sz, sz);
          if (p > 0.45 && p < 0.9) {
            pctx.fillStyle = "rgba(234, 241, 248, " + (a * 0.9).toFixed(3) + ")";
            pctx.fillRect(px + sz / 2 - 1, py + sz / 2 - 1, 2, 2);
          }
        });
      });
    }

    function go(el, name, hash, index) {
      if (busy) return;
      if (hash) history.replaceState(null, "", hash);

      if (!motionAllowed() || !pixelCanvas || !pctx || !nameEl) {
        lenis.scrollTo(el, { immediate: true, offset: offset() });
        focusTarget(el);
        return;
      }

      busy = true;
      lenis.stop();
      nameEl.textContent = name;
      if (indexEl) indexEl.textContent = String(index).padStart(2, "0");
      buildGrid();
      curtain.style.display = "block";

      var start = performance.now(), jumped = false;

      function finish() {
        pctx.clearRect(0, 0, grid.W, grid.H);
        curtain.style.display = "none";
        label.style.opacity = "0";
        busy = false;
        lenis.start();
        focusTarget(el);
      }

      function frame(now) {
        var t = now - start;
        var W = grid.W, H = grid.H;
        pctx.clearRect(0, 0, W, H);

        if (t < COVER_MS) {
          drawCover(t);
          label.style.opacity = Math.min(1, Math.max(0, (t - 220) / 380)).toFixed(3);
        } else {
          if (!jumped) {
            jumped = true;
            pctx.fillStyle = "#0A0C14";
            pctx.fillRect(0, 0, W, H);
            lenis.scrollTo(el, { immediate: true, force: true, offset: offset() });
            ScrollTrigger.update();
          }
          var u = t - COVER_MS - HOLD_MS;
          if (u < 0) {
            pctx.fillStyle = "#0A0C14";
            pctx.fillRect(0, 0, W, H);
            label.style.opacity = "1";
          } else {
            drawBreak(u);
            label.style.opacity = Math.max(0, 1 - u / 300).toFixed(3);
          }
        }

        if (t < COVER_MS + HOLD_MS + BREAK_MS) requestAnimationFrame(frame);
        else finish();
      }

      requestAnimationFrame(frame);
    }

    Array.prototype.forEach.call(document.querySelectorAll("a[data-go]"), function (link) {
      link.addEventListener("click", function (e) {
        var hash = link.getAttribute("href");
        var el = document.querySelector(hash);
        if (!el) return;
        e.preventDefault();
        go(el, link.textContent.replace(/\s+/g, " ").trim(), hash, Array.prototype.indexOf.call(document.querySelectorAll("main > section"), el) + 1);
      });
    });

    Array.prototype.forEach.call(document.querySelectorAll("a[data-top], .brand"), function (link) {
      link.addEventListener("click", function (e) {
        e.preventDefault();
        history.replaceState(null, "", window.location.pathname + window.location.search);
        lenis.scrollTo(0, { duration: 1.4 });
      });
    });
  }

  /* ---------- Scroll-linked and ambient effects ---------- */
  function initEffects() {
    var root = document.documentElement;

    // Scroll progress: fills as you read, gradient keeps moving
    gsap.set(".progress span", { scaleX: 0 });
    gsap.to(".progress span", {
      scaleX: 1, ease: "none",
      scrollTrigger: { trigger: root, start: "top top", end: "bottom bottom", scrub: true }
    });
    gsap.to(".progress span", { backgroundPosition: "300% 0", duration: 9, ease: "none", repeat: -1 });

    // Background fields: slow drift, parallax at different speeds, colour mix changes by section
    var wraps = gsap.utils.toArray(".blob-wrap");
    var blobs = gsap.utils.toArray(".blob");
    [-280, -460, -180].forEach(function (dist, i) {
      gsap.to(wraps[i], { y: dist, ease: "none",
        scrollTrigger: { trigger: root, start: "top top", end: "bottom bottom", scrub: true } });
    });
    blobs.forEach(function (blob, i) {
      gsap.to(blob, { x: (i % 2 ? -1 : 1) * 70, y: (i % 2 ? 1 : -1) * 55, scale: 1.12,
        duration: 14 + i * 4, ease: "sine.inOut", yoyo: true, repeat: -1 });
    });

    var mix = [
      { el: ".hero",        v: [1.0, 0.55, 0.0] },
      { el: "#about",       v: [0.75, 0.45, 0.25] },
      { el: "#projects",    v: [0.45, 0.9, 0.5] },
      { el: "#education",   v: [0.7, 0.35, 0.6] },
      { el: "#skills",      v: [1.0, 0.4, 0.3] },
      { el: "#experience",  v: [0.5, 0.85, 0.35] },
      { el: "#contact",     v: [0.9, 0.35, 0.85] }
    ];
    mix.forEach(function (m) {
      var target = document.querySelector(m.el);
      if (!target) return;
      var apply = function () {
        gsap.to(wraps, { opacity: function (i) { return m.v[i]; }, duration: 1.8, ease: "power2.out", overwrite: "auto" });
      };
      ScrollTrigger.create({ trigger: target, start: "top 60%", end: "bottom 60%", onEnter: apply, onEnterBack: apply });
    });

    // Hero: leaves with a little parallax as you scroll away
    gsap.timeline({ scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } })
      .to(".hero-copy", { y: 70, opacity: 0.25, ease: "none" }, 0)
      .to(".hero-photo", { y: -60, ease: "none" }, 0)
      .to(".floaters", { y: -110, ease: "none" }, 0);

    // Sections arrive with a scrubbed rise and fade; headings drift slightly against the scroll
    gsap.utils.toArray(".section").forEach(function (sec) {
      gsap.fromTo(sec, { y: 70, opacity: 0 }, { y: 0, opacity: 1, ease: "none",
        scrollTrigger: { trigger: sec, start: "top 100%", end: "top 65%", scrub: true } });

      var head = sec.querySelector("[data-parallax]");
      if (head) {
        var amount = parseFloat(head.getAttribute("data-parallax")) || 20;
        gsap.fromTo(head, { y: -amount }, { y: amount, ease: "none",
          scrollTrigger: { trigger: sec, start: "top bottom", end: "bottom top", scrub: true } });
      }
    });

    // Project pictures move inside their frames
    gsap.utils.toArray(".slide-media img").forEach(function (img) {
      gsap.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: "none",
        scrollTrigger: { trigger: ".section-projects", start: "top bottom", end: "bottom top", scrub: true } });
    });

    // Floating objects: slow continuous drift, paused while off screen
    gsap.utils.toArray("[data-float]").forEach(function (el, i) {
      var amp = parseFloat(el.getAttribute("data-float")) || 10;
      var shape = el.classList.contains("fl");
      var dir = i % 2 ? 1 : -1;
      var tween = gsap.to(el, {
        y: -amp, x: dir * amp * 0.4,
        rotation: "+=" + (dir * (shape ? 10 : 0.5)),
        duration: 3.2 + (i % 4) * 0.7, ease: "sine.inOut", yoyo: true, repeat: -1, paused: true
      });
      ScrollTrigger.create({
        trigger: el, start: "top bottom", end: "bottom top",
        onRefresh: function (self) { tween.paused(!self.isActive); },
        onToggle: function (self) { tween.paused(!self.isActive); }
      });
    });

    // Text reveal: masked lines and words rise into place
    if (window.SplitText) {
      gsap.utils.toArray("[data-split]").forEach(function (el) {
        var words = el.getAttribute("data-split") === "words";
        SplitText.create(el, {
          type: words ? "words,lines" : "lines",
          mask: "lines",
          linesClass: "split-line",
          autoSplit: true,
          onSplit: function (self) {
            return gsap.from(words ? self.words : self.lines, {
              yPercent: 110, duration: 1.1, ease: "power4.out", stagger: words ? 0.08 : 0.09,
              scrollTrigger: { trigger: el, start: "top 88%", once: true }
            });
          }
        });
      });
    }

    // Ripple from the click point, inside the button
    if (!reduceMotion) {
      Array.prototype.forEach.call(document.querySelectorAll(".btn"), function (btn) {
        btn.addEventListener("click", function (e) {
          var r = btn.getBoundingClientRect();
          var dot = document.createElement("span");
          dot.className = "ripple";
          dot.style.left = (e.clientX - r.left) + "px";
          dot.style.top = (e.clientY - r.top) + "px";
          btn.appendChild(dot);
          setTimeout(function () { dot.remove(); }, 800);
        });
      });
    }

    // Liquid fill: the wave of each button tilts toward the side the pointer enters from
    if (finePointer && !reduceMotion) {
      Array.prototype.forEach.call(document.querySelectorAll(".btn"), function (btn) {
        btn.addEventListener("pointerenter", function (e) {
          var r = btn.getBoundingClientRect();
          var side = (e.clientX - r.left) / r.width - 0.5;
          btn.style.setProperty("--lx", (side * -22).toFixed(1));
        });
      });
    }

    // Hover: buttons lean toward the pointer
    if (finePointer) {
      Array.prototype.forEach.call(document.querySelectorAll(".btn"), function (btn) {
        var xTo = gsap.quickTo(btn, "x", { duration: 0.5, ease: "power3" });
        var yTo = gsap.quickTo(btn, "y", { duration: 0.5, ease: "power3" });
        btn.addEventListener("pointermove", function (e) {
          var r = btn.getBoundingClientRect();
          xTo((e.clientX - (r.left + r.width / 2)) * 0.22);
          yTo((e.clientY - (r.top + r.height / 2)) * 0.32);
        });
        btn.addEventListener("pointerleave", function () { xTo(0); yTo(0); });
      });
    }

    initField();
    initPointerEffects();
    initAutoplay();
    initProjectHover();
  }


  /* ---------- Moving dot field (canvas) ---------- */
  function initField() {
    var canvas = document.querySelector(".field");
    if (!canvas || !canvas.getContext) return;

    var ctx = canvas.getContext("2d");
    var TAU = Math.PI * 2;
    var RADIUS = 170;                           // how far the pointer lights up the field
    var rand = gsap.utils.random(0, 1, true);   // reusable random function
    var clampV = gsap.utils.clamp(-40, 40);
    var W = 0, H = 0, gap = 44, cols = 0, rows = 0, groups = [];
    var sx = -9999, sy = -9999, vel = 0;

    function build() {
      W = window.innerWidth;
      H = window.innerHeight;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gap = W < 700 ? 36 : 44;
      cols = Math.ceil(W / gap) + 2;
      rows = Math.ceil(H / gap) + 3;
      groups = [
        { alpha: 0.16, list: [] },    // centre of the screen
        { alpha: 0.10, list: [] },
        { alpha: 0.05, list: [] }     // edges fade out
      ];
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var nx = (c * gap - W * 0.5) / (W * 0.62);
          var ny = (r * gap - H * 0.42) / (H * 0.7);
          var ring = Math.sqrt(nx * nx + ny * ny);
          groups[ring < 0.6 ? 0 : ring < 1 ? 1 : 2].list.push({ c: c, r: r, px: rand() * TAU, py: rand() * TAU, d: rand() });
        }
      }
    }
    build();

    var resizeTimer;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (Math.abs(window.innerWidth - W) > 0 || Math.abs(window.innerHeight - H) > 120) build();
      }, 150);
    });

    gsap.ticker.add(function (time) {
      // smooth the pointer and the scroll speed so the field never snaps
      if (pointerPos.on) { sx += (pointerPos.x - sx) * 0.2; sy += (pointerPos.y - sy) * 0.2; }
      else { sx = -9999; sy = -9999; }
      vel += (clampV(lenis ? lenis.velocity || 0 : 0) - vel) * 0.12;

      var shift = (window.scrollY * 0.18) % gap;   // the field moves slower than the page
      var R2 = RADIUS * RADIUS;
      var near = [];

      ctx.clearRect(0, 0, W, H);

      for (var g = 0; g < groups.length; g++) {
        var list = groups[g].list;
        ctx.fillStyle = "rgba(234, 241, 248, " + groups[g].alpha + ")";
        ctx.beginPath();

        for (var i = 0; i < list.length; i++) {
          var d = list[i];
          var x = d.c * gap - gap + Math.sin(time * 0.5 + d.px) * 5;
          var y = d.r * gap - gap - shift + Math.cos(time * 0.42 + d.py) * 5 + vel * (0.6 + d.d * 1.4);
          var dx = x - sx, dy = y - sy;
          var dist2 = dx * dx + dy * dy;

          if (dist2 < R2) {
            near.push(x, y, dx, dy, dist2);
          } else {
            ctx.moveTo(x + 1.1, y);
            ctx.arc(x, y, 1.1, 0, TAU);
          }
        }
        ctx.fill();
      }

      // dots near the pointer swell, brighten and push gently away
      for (var n = 0; n < near.length; n += 5) {
        var dist = Math.sqrt(near[n + 4]) || 0.001;
        var k = 1 - dist / RADIUS;
        k = k * k;
        var px = near[n] + (near[n + 2] / dist) * k * 14;
        var py = near[n + 1] + (near[n + 3] / dist) * k * 14;
        ctx.fillStyle = "rgba(224, 242, 229, " + (0.18 + 0.72 * k).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(px, py, 1.1 + k * 2.4, 0, TAU);
        ctx.fill();
      }
    });
  }

  /* ---------- Cursor, cursor-reactive gradients and background mouse parallax ---------- */
  function initPointerEffects() {
    // Slow rotating colour mesh: ambient gradient motion that needs no pointer
    gsap.to(".mesh", { rotation: 360, duration: 90, ease: "none", repeat: -1 });

    if (!finePointer) return;

    var root = document.documentElement;
    var cursor = document.querySelector(".cursor");
    var shape = document.querySelector(".cursor-shape");
    var ring = document.querySelector(".cursor-ring");
    var dot = document.querySelector(".cursor-dot");
    var label = document.querySelector(".cursor-label");
    var glows = gsap.utils.toArray(".glow");
    var wraps = gsap.utils.toArray(".blob-wrap");
    if (!cursor || !ring || !dot) return;

    var spot = document.querySelector(".spot");
    var spotX = spot ? gsap.quickTo(spot, "x", { duration: 0.22, ease: "power3" }) : null;
    var spotY = spot ? gsap.quickTo(spot, "y", { duration: 0.22, ease: "power3" }) : null;

    gsap.set(ring, { xPercent: -50, yPercent: -50 });
    gsap.set(dot, { xPercent: -50, yPercent: -50 });
    gsap.set(glows, { opacity: 0 });

    // quickTo / quickSetter reuse one tween per property, so mousemove stays cheap
    var ringX = gsap.quickTo(ring, "x", { duration: 0.5, ease: "power3" });
    var ringY = gsap.quickTo(ring, "y", { duration: 0.5, ease: "power3" });
    var dotX = gsap.quickSetter(dot, "x", "px");
    var dotY = gsap.quickSetter(dot, "y", "px");
    var glowX = glows.map(function (g, i) { return gsap.quickTo(g, "x", { duration: 0.9 + i * 0.9, ease: "power3" }); });
    var glowY = glows.map(function (g, i) { return gsap.quickTo(g, "y", { duration: 0.9 + i * 0.9, ease: "power3" }); });

    // Background fields lean a little toward the pointer, each at its own depth
    var lean = [-1, 1.6, -0.7];
    var leanX = wraps.map(function (w) { return gsap.quickTo(w, "--mx", { duration: 1.4, ease: "power3" }); });
    var leanY = wraps.map(function (w) { return gsap.quickTo(w, "--my", { duration: 1.4, ease: "power3" }); });
    var centred = function (v, size, range) { return gsap.utils.mapRange(0, size, -range, range, gsap.utils.clamp(0, size, v)); };

    var visible = false;
    var scale = 1, pressed = false;

    var show = function (x, y) {
      if (visible) return;
      visible = true;
      root.classList.add("has-cursor");
      gsap.set(ring, { x: x, y: y });
      gsap.set(glows, { x: x, y: y });
      if (spot) { gsap.set(spot, { x: x, y: y }); gsap.to(spot, { opacity: 1, duration: 0.6 }); }
      gsap.to(cursor, { opacity: 1, duration: 0.3 });
      gsap.to(glows, { opacity: 1, duration: 1.2, ease: "power2.out" });
    };

    window.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      show(e.clientX, e.clientY);
      pointerPos.x = e.clientX; pointerPos.y = e.clientY; pointerPos.on = true;
      if (spotX) { spotX(e.clientX); spotY(e.clientY); }
      dotX(e.clientX); dotY(e.clientY);
      ringX(e.clientX); ringY(e.clientY);
      glowX.forEach(function (fn) { fn(e.clientX); });
      glowY.forEach(function (fn) { fn(e.clientY); });
      leanX.forEach(function (fn, i) { fn(centred(e.clientX, window.innerWidth, 40) * lean[i]); });
      leanY.forEach(function (fn, i) { fn(centred(e.clientY, window.innerHeight, 40) * lean[i]); });
    }, { passive: true });

    root.addEventListener("mouseleave", function () {
      pointerPos.on = false;
      gsap.to(cursor, { opacity: 0, duration: 0.25 });
      if (spot) gsap.to(spot, { opacity: 0, duration: 0.4 });
    });
    root.addEventListener("mouseenter", function () {
      if (!visible) return;
      gsap.to(cursor, { opacity: 1, duration: 0.25 });
      if (spot) gsap.to(spot, { opacity: 1, duration: 0.4 });
    });

    // Cursor states: link, drag (projects), spin (orbit)
    var setState = function (state) {
      var cfg = {
        idle: { s: 1,   text: "",     on: false },
        link: { s: 1.7, text: "",     on: false },
        next: { s: 2.7, text: "Next", on: true },
        spin: { s: 2.4, text: "Spin", on: true }
      }[state];
      scale = cfg.s;
      cursor.setAttribute("data-state", state);
      if (label) label.textContent = cfg.text;
      gsap.to(shape, { scale: scale * (pressed ? 0.88 : 1), duration: 0.45, ease: "power3.out", overwrite: "auto" });
      if (label) gsap.to(label, { opacity: cfg.on ? 1 : 0, duration: 0.25 });
      gsap.to(dot, { scale: cfg.on || state === "link" ? 0 : 1, duration: 0.25 });
      if (spot) gsap.to(spot, { scale: cfg.on ? 1.5 : state === "link" ? 1.25 : 1, duration: 0.6, ease: "power3.out", overwrite: "auto" });
    };

    var stateFor = function (t) {
      if (!t || !t.closest) return "idle";
      if (t.closest(".slide-media")) return "next";
      if (t.closest(".orbit")) return "spin";
      if (t.closest("a, button, summary, [role='button']")) return "link";
      return "idle";
    };
    var current = "idle";
    document.addEventListener("pointerover", function (e) {
      if (e.pointerType !== "mouse") return;
      var next = stateFor(e.target);
      if (next !== current) { current = next; setState(next); }
    });
    document.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse") return;
      pressed = true; gsap.to(shape, { scale: scale * 0.88, duration: 0.2, overwrite: "auto" });
    });
    document.addEventListener("pointerup", function () {
      pressed = false; gsap.to(shape, { scale: scale, duration: 0.3, overwrite: "auto" });
    });
  }

  /* ---------- Projects: automatic switching with pause controls ---------- */
  function initAutoplay() {
    var api = sliderApi;
    var btn = document.querySelector(".autoplay-btn");
    var section = document.querySelector(".section-projects");
    if (!api || !btn || !section) return;

    var INTERVAL = 6.5;                     // seconds each project stays up
    var wanted = true;                      // the visitor's choice (button)
    var hovering = false, focused = false, onScreen = false;
    var tween = null;

    btn.hidden = false;
    api.setAutoplay(true);

    var allowed = function () {
      return wanted && !hovering && !focused && onScreen && !document.hidden && !api.isDragging();
    };
    var sync = function () { if (tween) tween.paused(!allowed()); };

    var restart = function () {
      if (tween) tween.kill();
      var idx = api.index();
      api.fills.forEach(function (fill, i) { fill.style.setProperty("--f", i < idx ? "1" : "0"); });
      tween = gsap.fromTo(api.fills[idx], { "--f": 0 }, {
        "--f": 1, duration: INTERVAL, ease: "none",
        onComplete: function () { api.goToWrapped(gsap.utils.wrap(0, api.count, idx + 1)); }
      });
      sync();
    };

    api.onChange(restart);
    restart();

    // Pause while the visitor is looking, reading, or interacting
    api.el.addEventListener("pointerenter", function () { hovering = true; sync(); });
    api.el.addEventListener("pointerleave", function () { hovering = false; sync(); });
    // Only keyboard focus on the slider or its buttons pauses; the section itself is focused after a nav jump
    section.addEventListener("focusin", function (e) {
      var inside = !!(e.target.closest && e.target.closest(".slider, .slider-controls"));
      var byKeyboard = false;
      try { byKeyboard = e.target.matches(":focus-visible"); } catch (err) { byKeyboard = true; }
      focused = inside && byKeyboard;                   // a mouse click on a button should not stop autoplay
      sync();
    });
    section.addEventListener("focusout", function () { focused = false; sync(); });
    api.el.addEventListener("pointerdown", sync);
    window.addEventListener("pointerup", sync);
    document.addEventListener("visibilitychange", sync);

    ScrollTrigger.create({
      trigger: section, start: "top 80%", end: "bottom 20%",
      onToggle: function (self) { onScreen = self.isActive; sync(); },
      onRefresh: function (self) { onScreen = self.isActive; sync(); }
    });

    btn.addEventListener("click", function () {
      wanted = !wanted;
      btn.setAttribute("aria-pressed", String(!wanted));
      btn.querySelector("span").textContent = wanted ? "Pause autoplay" : "Play autoplay";
      sync();
    });

    return function () {
      if (tween) tween.kill();
      api.setAutoplay(false);
      btn.hidden = true;
    };
  }

  /* ---------- Projects: light that follows the pointer, picture drifts the other way ---------- */
  function initProjectHover() {
    if (!finePointer) return;
    gsap.utils.toArray(".slide-media").forEach(function (media) {
      var img = media.querySelector("img");
      var px = gsap.quickTo(media, "--px", { duration: 0.35, ease: "power3" });
      var py = gsap.quickTo(media, "--py", { duration: 0.35, ease: "power3" });
      var ix = gsap.quickTo(media, "--ix", { duration: 0.8, ease: "power3" });
      var iy = gsap.quickTo(media, "--iy", { duration: 0.8, ease: "power3" });

      media.addEventListener("pointermove", function (e) {
        var r = media.getBoundingClientRect();
        var nx = gsap.utils.clamp(0, 1, (e.clientX - r.left) / r.width);
        var ny = gsap.utils.clamp(0, 1, (e.clientY - r.top) / r.height);
        px(nx * 100); py(ny * 100);
        ix(gsap.utils.mapRange(0, 1, 14, -14, nx));
        iy(gsap.utils.mapRange(0, 1, 10, -10, ny));
      });
      media.addEventListener("pointerleave", function () { ix(0); iy(0); });
      if (img) img.style.willChange = "transform";
    });
  }

  /* ---------- Footer year ---------- */
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  initMotion();
})();
