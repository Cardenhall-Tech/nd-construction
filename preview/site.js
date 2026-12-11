/* ND Construction preview: menu, mobile action bar, reveal, portfolio + lightbox. No dependencies. */
(function () {
  "use strict";
  var d = document, root = d.documentElement;
  root.classList.remove("no-js");

  // Footer year
  var yr = d.getElementById("yr"); if (yr) yr.textContent = new Date().getFullYear();

  // Mobile menu
  var mb = d.querySelector(".menu-btn"), mn = d.getElementById("mobile-nav");
  if (mb && mn) {
    mb.addEventListener("click", function () {
      var open = mb.getAttribute("aria-expanded") === "true";
      mb.setAttribute("aria-expanded", String(!open));
      mb.setAttribute("aria-label", open ? "Open menu" : "Close menu");
      mn.hidden = open;
    });
    mn.addEventListener("click", function (e) {
      if (e.target.closest("a")) { mn.hidden = true; mb.setAttribute("aria-expanded", "false"); mb.setAttribute("aria-label", "Open menu"); }
    });
  }

  // Mobile action bar: appear after the first screen
  var bar = d.querySelector(".action-bar");
  if (bar) {
    d.body.classList.add("has-bar");
    var onScroll = function () { bar.classList.toggle("show", window.scrollY > window.innerHeight * 0.6); };
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  }

  // Reveal on scroll
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px" }) : null;
  function watch(el) { if (io) io.observe(el); else el.classList.add("in"); }
  d.querySelectorAll(".reveal").forEach(watch);

  // ---------- Portfolio ----------
  var gal = d.getElementById("gallery");
  if (!gal) return;
  var filtersEl = d.getElementById("filters"), noteEl = d.getElementById("gallery-note");
  var limit = parseInt(gal.getAttribute("data-limit") || "0", 10);
  var data = { items: [], categories: [] }, current = "all", visible = [];

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function srcset(base, sizes, ext) { return sizes.map(function (w) { return base + "-" + w + "." + ext + " " + w + "w"; }).join(", "); }
  function pic(img, sizesAttr, eager) {
    var s = img.sizes, small = s[0];
    return '<picture><source type="image/webp" srcset="' + srcset(img.base, s, "webp") + '" sizes="' + sizesAttr + '">' +
      '<img src="' + img.base + "-" + small + '.jpg" srcset="' + srcset(img.base, s, "jpg") + '" sizes="' + sizesAttr + '" width="' + img.w + '" height="' + img.h + '" alt="' + esc(img.alt) + '"' + (eager ? "" : ' loading="lazy" decoding="async"') + "></picture>";
  }
  function catLabel(id) { for (var i = 0; i < data.categories.length; i++) if (data.categories[i].id === id) return data.categories[i].label; return id; }

  function renderFilters() {
    var used = {}; data.items.forEach(function (it) { used[it.category] = true; });
    var cats = data.categories.filter(function (c) { return used[c.id]; });
    if (!filtersEl || cats.length < 2) { if (filtersEl) filtersEl.hidden = true; return; }
    filtersEl.innerHTML = '<button type="button" class="filter" aria-pressed="true" data-cat="all">All work</button>' +
      cats.map(function (c) { return '<button type="button" class="filter" aria-pressed="false" data-cat="' + esc(c.id) + '">' + esc(c.label) + "</button>"; }).join("");
    filtersEl.hidden = false;
    filtersEl.addEventListener("click", function (e) {
      var b = e.target.closest(".filter"); if (!b) return;
      current = b.getAttribute("data-cat");
      filtersEl.querySelectorAll(".filter").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      renderGrid();
    });
  }

  function renderGrid() {
    visible = data.items.filter(function (it) { return current === "all" || it.category === current; });
    var list = limit && current === "all" ? visible.slice(0, limit) : visible;
    gal.innerHTML = list.map(function (it, i) {
      var cover = it.after || it.image;
      var wide = it.wide && current === "all";
      var sizesAttr = wide ? "(min-width:1100px) 50vw, (min-width:760px) 66vw, 100vw" : "(min-width:1100px) 25vw, (min-width:760px) 33vw, 50vw";
      return '<li class="' + (wide ? "wide" : "") + '"><button type="button" class="tile" data-i="' + visible.indexOf(it) + '" aria-label="View larger: ' + esc(it.caption) + '">' +
        pic(cover, sizesAttr, false) + (it.before ? '<span class="tile-ba">Before / after</span>' : "") +
        '<span class="tile-cap"><small>' + esc(catLabel(it.category)) + "</small>" + esc(it.caption) + "</span></button></li>";
    }).join("");
    var live = d.getElementById("gallery-status");
    if (live) live.textContent = "Showing " + list.length + " project photo" + (list.length === 1 ? "" : "s") + (current === "all" ? "" : " in " + catLabel(current)) + ".";
  }

  function renderPlaceholders() {
    var ph = (gal.getAttribute("data-placeholders") || "").split("|").filter(Boolean);
    gal.innerHTML = ph.map(function (c, i) {
      return '<li class="' + (i === 0 ? "wide" : "") + '"><div class="tile tile--placeholder" role="img" aria-label="Placeholder: ' + esc(c) + ' photo coming soon">' +
        '<span class="ph-tag">Placeholder</span><span><span class="ph-cat">' + esc(c) + '</span><span class="ph-note">Project photo coming soon</span></span></div></li>';
    }).join("");
    if (filtersEl) filtersEl.hidden = true;
    if (noteEl) noteEl.hidden = false;
  }

  fetch(gal.getAttribute("data-src"), { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (j) {
    data = j || data;
    if (!data.items || !data.items.length) return renderPlaceholders();
    if (noteEl) noteEl.hidden = true;
    renderFilters(); renderGrid();
  }).catch(renderPlaceholders);

  // ---------- Lightbox ----------
  var lb = d.getElementById("lightbox");
  if (!lb || typeof lb.showModal !== "function") return;
  var fig = lb.querySelector(".lb-figure"), cap = lb.querySelector(".lb-caption"), cnt = lb.querySelector(".lb-count"), idx = 0, opener = null;
  function show(i) {
    idx = (i + visible.length) % visible.length;
    var it = visible[idx], big = "(min-width:1200px) 1600px, 100vw";
    if (it.before) {
      var a = it.after, b = it.before, ar = a.w / a.h;
      fig.innerHTML = '<div class="ba" style="--ar:' + a.w + "/" + a.h + ";--arn:" + ar.toFixed(3) + '">' +
        '<img src="' + a.base + "-" + a.sizes[a.sizes.length - 1] + '.jpg" alt="After: ' + esc(a.alt) + '">' +
        '<img class="ba-before" src="' + b.base + "-" + b.sizes[b.sizes.length - 1] + '.jpg" alt="Before: ' + esc(b.alt) + '">' +
        '<span class="ba-handle"></span><span class="ba-label ba-label--b">Before</span><span class="ba-label ba-label--a">After</span>' +
        '<input type="range" min="0" max="100" value="50" aria-label="Drag to compare before and after"></div>';
      var ba = fig.querySelector(".ba"), rng = ba.querySelector("input");
      rng.addEventListener("input", function () { ba.style.setProperty("--pos", rng.value + "%"); });
    } else {
      fig.innerHTML = pic(it.image, big, true);
    }
    cap.textContent = it.caption;
    cnt.textContent = (idx + 1) + " / " + visible.length;
  }
  gal.addEventListener("click", function (e) {
    var t = e.target.closest(".tile[data-i]"); if (!t) return;
    opener = t; show(parseInt(t.getAttribute("data-i"), 10)); lb.showModal(); d.body.style.overflow = "hidden";
  });
  lb.querySelector(".lb-prev").addEventListener("click", function () { show(idx - 1); });
  lb.querySelector(".lb-next").addEventListener("click", function () { show(idx + 1); });
  lb.querySelector(".lb-close").addEventListener("click", function () { lb.close(); });
  lb.addEventListener("close", function () { d.body.style.overflow = ""; fig.innerHTML = ""; if (opener) opener.focus(); });
  lb.addEventListener("keydown", function (e) {
    if (e.target.tagName === "INPUT") return;
    if (e.key === "ArrowLeft") show(idx - 1); else if (e.key === "ArrowRight") show(idx + 1);
  });
  // swipe
  var x0 = null;
  fig.addEventListener("touchstart", function (e) { if (!e.target.closest(".ba")) x0 = e.touches[0].clientX; }, { passive: true });
  fig.addEventListener("touchend", function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1)); x0 = null; });
  lb.addEventListener("click", function (e) { if (e.target === lb || e.target.classList.contains("lb-inner")) lb.close(); });
})();
