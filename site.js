/* 水獭连接官网交互（v5 统一配色与动效版）：
   - View Transitions 径向换肤（支持 prefers-reduced-motion 降级）
   - 3D 视差控制台舞台与活体 R2-C Q 版小獭互动
   - 4 模块分镜切换 + 日夜主题拖拽对比滑块
   - 交互式三层分流演练场
   - 读取独立 releases.json 填充版本号、OSS 与 Releases 下载链接及更新记录
*/
(function () {
  "use strict";
  var root = document.documentElement;
  var STORAGE_KEY = "otter-site-theme";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  var BASE = "https://otter.oss-cn-beijing.aliyuncs.com/library/media/otter-link/";
  var EXPR_ANIM = "https://otter.oss-cn-beijing.aliyuncs.com/library/common/expr/anim/";
  var EXPR_STILL = "https://otter.oss-cn-beijing.aliyuncs.com/library/common/expr/still/";
  var mediaUrl = function (rel) {
    var u = window.otterMedia ? window.otterMedia(rel) : (BASE + rel);
    return u + (u.indexOf("?") >= 0 ? "&" : "?") + "v=58";
  };
  var exprUrl = function (key) {
    return (reduced ? EXPR_STILL : EXPR_ANIM) + (key || "cheer") + ".webp?v=58";
  };
  $$("img[data-expr-key]").forEach(function (img) {
    var next = exprUrl(img.dataset.exprKey);
    if (img.getAttribute("src") !== next) img.src = next;
  });

  /* ── 1. Porcelain / Obsidian 主题切换（View Transitions 径向波纹） ── */
  function applyTheme(theme, suppress) {
    if (suppress) root.classList.add("theme-switching");
    root.setAttribute("data-theme", theme);
    var toggle = $("[data-theme-toggle]");
    if (toggle) {
      toggle.setAttribute("aria-label", theme === "dark" ? "切换到浅色外观" : "切换到深色外观");
      toggle.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
    }
    $$("img[data-src-light][data-src-dark]").forEach(function (img) {
      var next = theme === "dark" ? img.dataset.srcDark : img.dataset.srcLight;
      if (img.getAttribute("src") !== next) img.src = next;
    });
    if (suppress) {
      void root.offsetHeight;
      requestAnimationFrame(function () { root.classList.remove("theme-switching"); });
    }
  }

  (function initTheme() {
    var initial = "light";
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark") initial = saved;
      else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) initial = "dark";
    } catch (_) {}
    applyTheme(initial, false);

    var toggle = $("[data-theme-toggle]");
    if (!toggle) return;
    toggle.addEventListener("click", function (e) {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      try { localStorage.setItem(STORAGE_KEY, next); } catch (_) {}
      var canVT = typeof document.startViewTransition === "function" && !reduced;
      if (!canVT) {
        applyTheme(next, true);
        return;
      }
      var rect = toggle.getBoundingClientRect();
      var x = e.clientX > 0 ? e.clientX : rect.left + rect.width / 2;
      var y = e.clientY > 0 ? e.clientY : rect.top + rect.height / 2;
      var maxR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      var vt = document.startViewTransition(function () { applyTheme(next, false); });
      vt.ready.then(function () {
        document.documentElement.animate(
          {
            clipPath: [
              "circle(0px at " + x + "px " + y + "px)",
              "circle(" + Math.ceil(maxR) + "px at " + x + "px " + y + "px)"
            ]
          },
          {
            duration: 420,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)"
          }
        );
      }).catch(function () {});
    });
  })();

  /* ── 2. 首屏 3D 视差舞台 ── */
  var stageWrap = $("#hero-tilt");
  if (stageWrap && !reduced) {
    stageWrap.addEventListener("mousemove", function (e) {
      var r = stageWrap.getBoundingClientRect();
      var dx = (e.clientX - r.left) / r.width - 0.5;
      var dy = (e.clientY - r.top) / r.height - 0.5;
      stageWrap.style.setProperty("--rx", (-dy * 3.5).toFixed(2) + "deg");
      stageWrap.style.setProperty("--ry", (dx * 4.5).toFixed(2) + "deg");
    });
    stageWrap.addEventListener("mouseleave", function () {
      stageWrap.style.setProperty("--rx", "0deg");
      stageWrap.style.setProperty("--ry", "0deg");
    });
  }

  /* ── 3. 活体小獭向导互动 ── */
  var hostFace = $("#host-face");
  var hostSay = $("#host-say");
  if (hostFace) hostFace.src = exprUrl("cheer");

  var POKES = [
    ["cheer", "刚刚测完速，东京 01 仅 28ms 绿灯满格。"],
    ["focus", "需要公司内网直连？把域名交给我来加规则。"],
    ["sweat", "遇到异常延迟先别急，切到节点池一键重测。"]
  ];
  var pokeIdx = 0;
  var hostBtn = $("#otter-host");
  if (hostBtn) {
    hostBtn.addEventListener("click", function () {
      pokeIdx = (pokeIdx + 1) % POKES.length;
      var item = POKES[pokeIdx];
      if (hostFace) hostFace.src = exprUrl(item[0]);
      if (hostSay) hostSay.textContent = item[1];
      if (window.gsap && !reduced) {
        gsap.fromTo(hostFace, { scale: 0.86, rotate: -6 }, { scale: 1, rotate: 0, duration: 0.34, ease: "back.out(2)" });
      }
    });
  }

  /* ── 4. 固定分镜（4 模块切换） ── */
  var STEPS = {
    stage: { img: "shots/night-stage.webp", face: "cheer", cap: "主舞台 · 28ms 东京 01 稳定在线" },
    nodes: { img: "shots/night-nodes.webp", face: "cheer", cap: "节点池 · 271 国旗识别与并发测速" },
    rules: { img: "shots/night-rules.webp", face: "focus", cap: "分流拓扑 · 自定义规则命中优先" },
    ai: { img: "shots/night-ai.webp", face: "focus", cap: "小獭 AI · 实查实改先出确认卡" }
  };

  var pinImg = $("#pin-img");
  var pinFace = $("#pin-face");
  var pinCap = $("#pin-cap");
  function activateStep(key) {
    var d = STEPS[key];
    if (!d) return;
    $$(".step").forEach(function (el) { el.classList.toggle("on", el.dataset.step === key); });
    if (pinImg) pinImg.src = mediaUrl(d.img);
    if (pinFace) pinFace.src = exprUrl(d.face);
    if (pinCap) pinCap.textContent = d.cap;
  }
  $$(".step").forEach(function (el) {
    el.addEventListener("click", function () { activateStep(el.dataset.step); });
  });

  /* ── 5. 交互式三层分流演练场 ── */
  var pgMode = "rule";
  var pgDomain = "openai.com";
  var RULES_DB = {
    "oa.corp.com": { act: "direct", reason: "命中「小獭添加」公司内网直连规则，不绕远路。" },
    "openai.com": { act: "proxy", reason: "命中智能分流海外代理规则，走东京 01（28ms）。" },
    "github.com": { act: "proxy", reason: "命中代码仓库加速规则，走东京 01（28ms）。" },
    "bilibili.com": { act: "direct", reason: "命中第 2 层中国大陆直连规则，本地高速直出。" },
    "ads.tracker.net": { act: "block", reason: "命中广告屏蔽拦截规则，请求已在本地静默阻断。" }
  };

  function evalPlayground() {
    var outBadge = $("#pg-badge");
    var outTarget = $("#pg-target");
    var outReason = $("#pg-reason");
    var outFace = $("#pg-face");
    var outLine = $("#pg-line");
    if (!outBadge) return;
    var d = (pgDomain || "example.com").trim().toLowerCase();

    var hit = RULES_DB[d];
    var act, reason;
    if (hit && hit.act === "block") {
      act = "block"; reason = hit.reason;
    } else if (pgMode === "global") {
      act = "proxy"; reason = "全局代理模式下，所有请求统一经东京 01（28ms）加密转发。";
    } else if (pgMode === "direct") {
      act = "direct"; reason = "全部直连模式下，不经过代理服务器，直接由本机网络发出。";
    } else if (hit) {
      act = hit.act; reason = hit.reason;
    } else if (/\.cn$|\.lan$|localhost/.test(d)) {
      act = "direct"; reason = "域名匹配本地/国内特征，智能分流自动直连。";
    } else {
      act = "proxy"; reason = "未命中本地规则，兜底第 3 层走东京 01 加密隧道。";
    }

    var dark = root.getAttribute("data-theme") === "dark";
    if (act === "proxy") {
      outBadge.textContent = "PROXY · 走代理";
      outBadge.className = "pg-pill is-proxy";
      outTarget.textContent = "东京 01 · IPLC (28ms)";
      outFace.src = exprUrl("cheer");
      if (outLine) outLine.setAttribute("stroke", dark ? "#2fd39a" : "#047857");
    } else if (act === "direct") {
      outBadge.textContent = "DIRECT · 直连";
      outBadge.className = "pg-pill is-direct";
      outTarget.textContent = "本地网络直出 (3ms)";
      outFace.src = exprUrl("focus");
      if (outLine) outLine.setAttribute("stroke", dark ? "#7bb4ff" : "#1d4ed8");
    } else {
      outBadge.textContent = "BLOCK · 已拦截";
      outBadge.className = "pg-pill is-block";
      outTarget.textContent = "已于本地静默拒绝";
      outFace.src = exprUrl("sweat");
      if (outLine) outLine.setAttribute("stroke", dark ? "#fca5a5" : "#b91c1c");
    }
    outReason.textContent = d + " → " + reason;
  }

  $$("[data-pg-mode]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      pgMode = btn.dataset.pgMode;
      $$("[data-pg-mode]").forEach(function (b) { b.classList.toggle("on", b === btn); });
      evalPlayground();
    });
  });

  $$("[data-pg-domain]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      pgDomain = btn.dataset.pgDomain;
      $$("[data-pg-domain]").forEach(function (b) { b.classList.toggle("on", b === btn); });
      var inp = $("#pg-input");
      if (inp) inp.value = pgDomain;
      evalPlayground();
    });
  });

  var pgInput = $("#pg-input");
  if (pgInput) {
    pgInput.addEventListener("input", function () {
      pgDomain = pgInput.value || "example.com";
      $$("[data-pg-domain]").forEach(function (b) { b.classList.toggle("on", b.dataset.pgDomain === pgDomain); });
      evalPlayground();
    });
  }
  evalPlayground();

  /* ── 6. 日夜主题拖拽对比滑块（支持触控、鼠标与键盘方向键） ── */
  var cmp = $("#theme-cmp");
  var cmpTop = $("#cmp-top");
  var cmpBar = $("#cmp-bar");
  var cmpRange = $("#cmp-range");
  var cmpVal = 50;
  function setCmp(pct) {
    cmpVal = Math.max(6, Math.min(94, pct));
    if (cmpTop) cmpTop.style.clipPath = "inset(0 " + (100 - cmpVal) + "% 0 0)";
    if (cmpBar) cmpBar.style.left = cmpVal + "%";
    if (cmpRange && Number(cmpRange.value) !== Math.round(cmpVal)) cmpRange.value = String(Math.round(cmpVal));
  }
  if (cmp) {
    if (cmpRange) {
      cmpRange.addEventListener("input", function () { setCmp(Number(cmpRange.value)); });
      cmpRange.addEventListener("change", function () { setCmp(Number(cmpRange.value)); });
    }
    var dragging = false;
    var updateFromEvent = function (clientX) {
      var r = cmp.getBoundingClientRect();
      setCmp(((clientX - r.left) / r.width) * 100);
    };
    cmp.addEventListener("pointerdown", function (e) {
      if (e.target === cmpRange) return;
      dragging = true;
      cmp.setPointerCapture(e.pointerId);
      updateFromEvent(e.clientX);
    });
    cmp.addEventListener("pointermove", function (e) { if (dragging) updateFromEvent(e.clientX); });
    cmp.addEventListener("pointerup", function () { dragging = false; });
    setCmp(50);
  }

  /* ── 6b. 宣传片播放控制（视野内静音自动播，减少动态效果仅留海报） ── */
  $$("[data-promo]").forEach(function (shell) {
    var video = shell.querySelector("video");
    var playBtn = shell.querySelector("[data-promo-play]");
    var muteBtn = shell.querySelector("[data-promo-mute]");
    var fsBtn = shell.querySelector("[data-promo-fs]");
    if (!video) return;
    var failed = false;
    var syncBtns = function () {
      if (playBtn) {
        playBtn.setAttribute("aria-pressed", video.paused ? "false" : "true");
        playBtn.setAttribute("aria-label", video.paused ? "播放宣传片" : "暂停宣传片");
      }
      if (muteBtn) {
        muteBtn.setAttribute("aria-pressed", video.muted ? "false" : "true");
        muteBtn.setAttribute("aria-label", video.muted ? "开启声音" : "静音");
      }
    };
    video.addEventListener("play", syncBtns);
    video.addEventListener("pause", syncBtns);
    video.addEventListener("volumechange", syncBtns);
    video.addEventListener("error", function () { failed = true; shell.classList.add("is-poster-only"); syncBtns(); });
    if (playBtn) playBtn.addEventListener("click", function () { if (!failed) { if (video.paused) video.play().catch(function () {}); else video.pause(); } });
    if (muteBtn) muteBtn.addEventListener("click", function () { video.muted = !video.muted; syncBtns(); });
    if (fsBtn) fsBtn.addEventListener("click", function () {
      if (document.fullscreenElement) document.exitFullscreen && document.exitFullscreen().catch(function () {});
      else if (shell.requestFullscreen) shell.requestFullscreen();
      else if (video.requestFullscreen) video.requestFullscreen();
    });
    if (!reduced && "IntersectionObserver" in window) {
      var pio = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (failed) return;
          if (entry.isIntersecting && entry.intersectionRatio >= 0.45) video.play().catch(function () {});
          else if (!video.paused) video.pause();
        });
      }, { threshold: [0, 0.45, 1] });
      pio.observe(shell);
    }
    syncBtns();
  });

  /* ── 6c. 错峰进场（42ms 节奏，减少动态效果直接显现） ── */
  var staggerItems = $$(".stagger-item");
  if (staggerItems.length) {
    if (reduced || !("IntersectionObserver" in window)) {
      staggerItems.forEach(function (el) { el.classList.add("is-visible"); });
    } else {
      var sio = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            sio.unobserve(entry.target);
          }
        });
      }, { threshold: 0.05 });
      staggerItems.forEach(function (el) { sio.observe(el); });
    }
  }

  /* ── 7. 读取独立 releases.json 填充版本号、GitHub Releases 下载链接与更新记录 ── */
  if (window.fetch) {
    fetch("releases.json", { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data) return;
        if (data.version) {
          $$(".v").forEach(function (el) { el.textContent = "v" + data.version; });
          var navBtn = $('nav a.btn-sm[href="#download"], .nav-actions a.btn-sm[href="#download"]');
          if (navBtn) navBtn.textContent = "下载 v" + data.version;
        }
        if (data.downloads) {
          Object.keys(data.downloads).forEach(function (k) {
            $$('a[data-dl="' + k + '"]').forEach(function (a) { a.href = data.downloads[k]; });
          });
        }
        var list = $("#changelog");
        if (list && Array.isArray(data.changelog) && data.changelog.length) {
          list.textContent = "";
          data.changelog.forEach(function (r) {
            var li = document.createElement("li");
            var b = document.createElement("b");
            b.textContent = "v" + r.version;
            var time = document.createElement("time");
            if (r.date) {
              time.setAttribute("datetime", r.date);
              time.textContent = String(r.date).slice(5);
            }
            var span = document.createElement("span");
            span.textContent = r.zh || "";
            li.appendChild(b);
            li.appendChild(time);
            li.appendChild(span);
            list.appendChild(li);
          });
        }
      })
      .catch(function () {});
  }
})();
