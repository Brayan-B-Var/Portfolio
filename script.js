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

  /* ---------- Active section in the navigation ---------- */
  var sections = navLinks
    .map(function (link) { return document.getElementById(link.getAttribute("href").slice(1)); })
    .filter(Boolean);

  function setCurrent(id) {
    navLinks.forEach(function (link) {
      if (link.getAttribute("href") === "#" + id) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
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

  var BUILD = "20261202-v12";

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
        document.documentElement.classList.remove("has-preloader", "intro-hold");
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

    runPreloader();
    initNavigation();

    var mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", function () {
      initEffects();
    });

    var refresh = function () { ScrollTrigger.refresh(); };
    window.addEventListener("load", refresh);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  }


  /* ---------- Loading screen: a cinematic title card that breaks into dust ---------- */
  function runPreloader() {
    var root = document.documentElement;
    var pre = document.querySelector(".preloader");
    if (!pre || !root.classList.contains("has-preloader")) return;

    var canvas = pre.querySelector(".pre-canvas");
    var ctx = canvas.getContext("2d", { willReadFrequently: true });
    var grain = pre.querySelector(".pre-grain");
    var bg = pre.querySelector(".pre-bg");
    var flash = pre.querySelector(".pre-flash");
    var barTop = pre.querySelector(".pre-lb-top");
    var barBottom = pre.querySelector(".pre-lb-bottom");
    var skip = pre.querySelector(".pre-skip");
    var num = pre.querySelector(".pre-num");
    var bar = pre.querySelector(".pre-bar i");

    var TAU = Math.PI * 2;
    var FROST = "234, 241, 248", LIME = "224, 242, 229";
    var SWEEP = 0.95;                         // seconds the wind takes to cross the text
    var state = { p: 0 };                     // loading progress, 0 to 1
    var look = { track: 0.34, scale: 1, fx: -0.3, fa: 0 };   // letter spacing, camera push, light flare
    var W = 0, H = 0, dpr = 1, L = null;
    var phase = "loading", ending = false, fontsOk = false;

    lenis.stop();

    /* --- film grain: a tiny noise image that is redrawn a few times a second --- */
    var gctx = grain.getContext("2d");
    grain.width = 160; grain.height = 90;
    var noise = gctx.createImageData(160, 90);
    var grainFrame = 0;
    function grainTick() {
      if (++grainFrame % 3) return;
      var d = noise.data;
      for (var i = 0; i < d.length; i += 4) { var v = (Math.random() * 255) | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
      gctx.putImageData(noise, 0, 0);
    }
    gsap.ticker.add(grainTick);

    /* --- layout: a small credit line, the big title, and "loading" --- */
    function charWidths(text, font) {
      ctx.font = font;
      return text.split("").map(function (ch) { return ctx.measureText(ch).width; });
    }
    function measure() {
      W = window.innerWidth;
      H = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var s1 = Math.min(176, (W * 0.84) / 5.6, H * 0.26);
      var s2 = s1 * 0.3;
      var s3 = Math.max(11, Math.min(s1 * 0.11, 20));
      var F1 = "500 " + s1 + "px 'Space Grotesk', sans-serif";
      var F2 = "400 " + s2 + "px 'Space Grotesk', sans-serif";
      var F3 = "400 " + s3 + "px 'Space Grotesk', sans-serif";
      var credit = "A portfolio by Brayan B Varghese";
      L = {
        s1: s1, s2: s2, s3: s3, F1: F1, F2: F2, F3: F3,
        c1: "Portfolio".split(""),     w1: charWidths("Portfolio", F1),
        c2: "loading...".split(""),    w2: charWidths("loading...", F2),
        c3: credit.split(""),          w3: charWidths(credit, F3),
        y1: H * 0.53
      };
      L.y2 = L.y1 + s2 * 1.75;
      L.y0 = L.y1 - s1 * 0.98;
    }

    var sum = function (arr) { return arr.reduce(function (a, v) { return a + v; }, 0); };
    function drawLine(c, chars, widths, font, y, track, count) {
      c.font = font;
      var total = sum(widths) + track * (widths.length - 1);
      var x = (W - total) / 2;
      for (var i = 0; i < count; i++) { c.fillText(chars[i], x, y); x += widths[i] + track; }
    }
    function lines(color, dots, c) {
      c = c || ctx;
      c.fillStyle = color;
      c.textBaseline = "alphabetic";
      drawLine(c, L.c3, L.w3, L.F3, L.y0, look.track * L.s3 * 1.1, L.c3.length);
      drawLine(c, L.c1, L.w1, L.F1, L.y1, look.track * L.s1, L.c1.length);
      drawLine(c, L.c2, L.w2, L.F2, L.y2, look.track * L.s2 * 0.8, 7 + dots);
    }
    function bounds() {
      var wide = [
        sum(L.w1) + look.track * L.s1 * (L.w1.length - 1),
        sum(L.w2) + look.track * L.s2 * 0.8 * (L.w2.length - 1)
      ];
      var half = Math.max(wide[0], wide[1]) / 2;
      return { left: W / 2 - half, right: W / 2 + half };
    }
    function camera(c, fn) {                      // slow push-in toward the centre of the frame
      c.save();
      c.translate(W / 2, H / 2);
      c.scale(look.scale, look.scale);
      c.translate(-W / 2, -H / 2);
      fn();
      c.restore();
    }

    /* --- anamorphic light streak that crosses the title --- */
    function flare(c, x, y, a) {
      c.save();
      c.globalCompositeOperation = "lighter";
      c.translate(x, y);
      c.save();
      c.scale(1, 0.05);
      var g = c.createRadialGradient(0, 0, 0, 0, 0, W * 0.3);
      g.addColorStop(0, "rgba(255, 255, 255, " + (0.6 * a).toFixed(3) + ")");
      g.addColorStop(0.25, "rgba(" + LIME + ", " + (0.3 * a).toFixed(3) + ")");
      g.addColorStop(1, "rgba(" + LIME + ", 0)");
      c.fillStyle = g;
      c.beginPath(); c.arc(0, 0, W * 0.3, 0, TAU); c.fill();
      c.restore();
      var g2 = c.createRadialGradient(0, 0, 0, 0, 0, 90);
      g2.addColorStop(0, "rgba(255, 255, 255, " + (0.35 * a).toFixed(3) + ")");
      g2.addColorStop(1, "rgba(255, 255, 255, 0)");
      c.fillStyle = g2;
      c.beginPath(); c.arc(0, 0, 90, 0, TAU); c.fill();
      c.restore();
    }
    function sweepFlare(delay, strength) {
      look.fx = -0.25;
      gsap.fromTo(look, { fx: -0.25, fa: 0 }, { fx: 1.25, duration: 1.7, delay: delay, ease: "power2.inOut" });
      gsap.fromTo(look, { fa: 0 }, { fa: strength, duration: 0.7, delay: delay, ease: "power2.out" });
      gsap.to(look, { fa: 0, duration: 0.7, delay: delay + 1.0, ease: "power2.in", overwrite: false });
    }

    /* --- loading: dim title, with a bright copy revealed left to right as the count rises --- */
    function paintLoading(time) {
      if (!fontsOk || !L) return;
      ctx.clearRect(0, 0, W, H);
      var dots = Math.floor(time * 2.5) % 4;
      camera(ctx, function () {
        lines("rgba(" + FROST + ", .13)", 3);
        var bd = bounds();
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, bd.left + (bd.right - bd.left) * state.p, H);
        ctx.clip();
        lines("rgb(" + FROST + ")", dots);
        ctx.restore();
      });
      if (look.fa > 0.001) flare(ctx, W * look.fx, L.y1 - L.s1 * 0.3, look.fa);
    }

    /* --- dust: sample the title into particles and blow them away --- */
    var particles = [], span = null, dust = { t: 0 }, buckets = [];

    function buildParticles() {
      var off = document.createElement("canvas");
      off.width = canvas.width;
      off.height = canvas.height;
      var o = off.getContext("2d", { willReadFrequently: true });
      o.setTransform(dpr, 0, 0, dpr, 0, 0);
      camera(o, function () { lines("#fff", 3, o); });
      var data = o.getImageData(0, 0, off.width, off.height).data;

      var step = Math.max(2, Math.round(dpr * 2));
      var picked;
      for (var attempt = 0; attempt < 4; attempt++) {
        picked = [];
        for (var y = 0; y < off.height; y += step) {
          for (var x = 0; x < off.width; x += step) {
            if (data[(y * off.width + x) * 4 + 3] > 140) picked.push(x / dpr, y / dpr);
          }
        }
        var n = picked.length / 2;
        if (n > 9000) step += 1; else if (n < 2500 && step > 2) step -= 1; else break;
      }

      var minX = Infinity, maxX = -Infinity;
      for (var i = 0; i < picked.length; i += 2) { minX = Math.min(minX, picked[i]); maxX = Math.max(maxX, picked[i]); }
      span = { min: minX, max: maxX };

      var toDelay = gsap.utils.mapRange(minX, maxX, 0, SWEEP);   // the left side lets go first
      var grainSize = (step / dpr) * 0.9;
      particles = [];
      for (var k = 0; k < picked.length; k += 2) {
        particles.push({
          x0: picked[k], y0: picked[k + 1],
          delay: toDelay(picked[k]) + gsap.utils.random(0, 0.28),
          life: gsap.utils.random(1.1, 2.1),
          ang: gsap.utils.random(-1.0, 0.35),                    // mostly up and to the right
          dist: gsap.utils.random(90, 420),
          wob: gsap.utils.random(4, 22),
          ph: gsap.utils.random(0, TAU),
          size: grainSize * gsap.utils.random(0.55, 1.15),
          lime: Math.random() < 0.16
        });
      }
      for (var b = 0; b < 12; b++) buckets.push([]);
    }

    function paintDust() {
      var t = dust.t;
      ctx.clearRect(0, 0, W, H);

      // the part of the title the wind has not reached yet stays solid
      var front = span.min - 20 + (span.max - span.min + 40) * gsap.utils.clamp(0, 1, t / SWEEP);
      ctx.save();
      ctx.beginPath();
      ctx.rect(front, 0, W - front, H);
      ctx.clip();
      camera(ctx, function () { lines("rgb(" + FROST + ")", 3); });
      ctx.restore();

      for (var b = 0; b < buckets.length; b++) buckets[b].length = 0;

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var k = (t - p.delay) / p.life;
        if (k >= 1) continue;
        var x, y, a, s;
        if (k <= 0) {
          if (p.x0 > front) continue;
          x = p.x0; y = p.y0; a = 1; s = p.size;
        } else {
          var e = 1 - Math.pow(1 - k, 2.2);
          x = p.x0 + Math.cos(p.ang) * p.dist * e + Math.sin(k * 5 + p.ph) * p.wob * k;
          y = p.y0 + Math.sin(p.ang) * p.dist * e * 0.6 - 26 * k + Math.cos(k * 4 + p.ph) * p.wob * 0.6 * k;
          a = 1 - Math.pow(k, 1.6);
          s = p.size * (1 - 0.55 * k);
        }
        buckets[Math.min(5, Math.floor(a * 6)) + (p.lime ? 6 : 0)].push(x, y, s);
      }

      for (var q = 0; q < buckets.length; q++) {
        var list = buckets[q];
        if (!list.length) continue;
        ctx.fillStyle = "rgba(" + (q >= 6 ? LIME : FROST) + ", " + (((q % 6) + 1) / 6).toFixed(2) + ")";
        ctx.beginPath();
        for (var m = 0; m < list.length; m += 3) ctx.rect(list[m], list[m + 1], list[m + 2], list[m + 2]);
        ctx.fill();
      }
    }

    /* --- finishing --- */
    function cleanup() {
      gsap.ticker.remove(loadTick);
      gsap.ticker.remove(grainTick);
      gsap.killTweensOf(look);
      root.classList.remove("has-preloader");
      gsap.set([pre, barTop, barBottom], { clearProps: "all" });
      lenis.start();
      ScrollTrigger.refresh();
    }

    function startDust() {
      phase = "dust";
      gsap.ticker.remove(loadTick);
      gsap.killTweensOf(look);                                    // freeze the camera and spacing the particles were sampled from
      look.fa = 0;
      buildParticles();
      root.classList.remove("intro-hold");                        // the hero entrance starts under the dust
      pre.style.pointerEvents = "none";

      // a flash as the title lets go, the stage fades, and the letterbox opens onto the page
      gsap.fromTo(flash, { opacity: 0 }, { opacity: 1, duration: 0.12, ease: "power2.out" });
      gsap.to(flash, { opacity: 0, duration: 0.8, delay: 0.12, ease: "power2.out" });
      gsap.to([bg, grain], { opacity: 0, duration: 0.9, delay: 0.35, ease: "power2.out" });
      gsap.to([barTop, barBottom], { height: 0, duration: 1.2, delay: 0.25, ease: "power4.inOut" });
      gsap.delayedCall(1.2, function () { lenis.start(); });

      var total = SWEEP + 0.28 + 2.1;
      gsap.to(dust, { t: total, duration: total, ease: "none", onUpdate: paintDust, onComplete: cleanup });
    }

    function renderCount() {
      num.textContent = String(Math.round(state.p * 100));
      bar.style.transform = "scaleX(" + state.p.toFixed(3) + ")";
    }

    function finish(fast) {
      if (ending) return;
      ending = true;
      gsap.killTweensOf(state);
      if (fast) {                                                 // skipped: a quick fade, no dust
        phase = "done";
        root.classList.remove("intro-hold");
        gsap.to(pre, { opacity: 0, duration: 0.35, onComplete: cleanup });
        return;
      }
      sweepFlare(0, 1);                                           // a streak of light crosses the finished title
      gsap.to(state, { p: 1, duration: 0.5, ease: "power2.out", onUpdate: renderCount, onComplete: function () {
        gsap.delayedCall(0.2, startDust);
      } });
    }

    var loadTick = function (time) { if (phase === "loading") paintLoading(time); };
    gsap.ticker.add(loadTick);

    var fontsReady = document.fonts && document.fonts.load
      ? Promise.all([document.fonts.load("500 100px 'Space Grotesk'"), document.fonts.load("400 60px 'Space Grotesk'")])
      : Promise.resolve();
    fontsReady.then(function () { fontsOk = true; measure(); }, function () { fontsOk = true; measure(); });
    measure();
    window.addEventListener("resize", function () { if (phase === "loading") measure(); });

    // The letterbox opens, the letters draw together, the camera pushes in, and a streak of light passes
    gsap.from([barTop, barBottom], { height: "50%", duration: 1.4, ease: "power4.inOut" });
    gsap.to(look, { track: 0.03, duration: 3.4, ease: "power3.out" });
    gsap.to(look, { scale: 1.075, duration: 8, ease: "none" });
    sweepFlare(0.6, 0.7);

    // Count up to 90% on a timer, then wait for fonts and the page itself before reaching 100%
    var count = gsap.to(state, { p: 0.9, duration: 2.6, ease: "power1.inOut", onUpdate: renderCount });
    var pageLoaded = document.readyState === "complete"
      ? Promise.resolve()
      : new Promise(function (resolve) { window.addEventListener("load", resolve, { once: true }); });
    var counted = new Promise(function (resolve) { count.eventCallback("onComplete", resolve); });
    Promise.all([pageLoaded, document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve(), counted])
      .then(function () { finish(false); });

    if (skip) skip.addEventListener("click", function () { count.kill(); finish(true); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && phase === "loading") { count.kill(); finish(true); } });
    gsap.delayedCall(10, function () { if (phase === "loading") { count.kill(); finish(true); } });   // failsafe

    renderCount();
  }

  /* ---------- Section-to-section page transition ---------- */
  function initNavigation() {
    var curtain = document.querySelector(".curtain");
    var label = document.querySelector(".curtain-label");
    var header = document.querySelector(".site-header");
    var busy = false;

    function motionAllowed() { return !window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
    function offset() { return -((header ? header.offsetHeight : 0) + 1); }
    function focusTarget(el) { el.setAttribute("tabindex", "-1"); el.focus({ preventScroll: true }); }

    function go(el, name, hash) {
      if (busy) return;
      if (hash) history.replaceState(null, "", hash);

      if (!motionAllowed() || !curtain || !label) {
        lenis.scrollTo(el, { immediate: true, offset: offset() });
        focusTarget(el);
        return;
      }

      busy = true;
      lenis.stop();
      label.textContent = name;

      gsap.timeline({ onComplete: function () { busy = false; lenis.start(); focusTarget(el); } })
        .set(curtain, { display: "flex", yPercent: 100 })
        .to(curtain, { yPercent: 0, duration: 0.6, ease: "power4.inOut" })
        .fromTo(label, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: "power3.out" }, "-=0.3")
        .add(function () {
          lenis.scrollTo(el, { immediate: true, force: true, offset: offset() });
          ScrollTrigger.update();
        })
        .to(label, { yPercent: -60, opacity: 0, duration: 0.35, ease: "power3.in" }, "+=0.12")
        .to(curtain, { yPercent: -100, duration: 0.7, ease: "power4.inOut" }, "-=0.15")
        .set(curtain, { display: "none" });
    }

    Array.prototype.forEach.call(document.querySelectorAll("a[data-go]"), function (link) {
      link.addEventListener("click", function (e) {
        var hash = link.getAttribute("href");
        var el = document.querySelector(hash);
        if (!el) return;
        e.preventDefault();
        go(el, link.textContent.replace(/\s+/g, " ").trim(), hash);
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
