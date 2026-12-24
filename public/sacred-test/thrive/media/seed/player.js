/* Local VSL player: 9:16 video, smart autoplay, resume, read-only progress. */
(function () {
  var POS_KEY = "seed_vsl_pos";
  var RESUME_MIN = 3;
  var vs = document.getElementById("seedVsl");
  var video = document.getElementById("seedVslVideo");
  var hit = document.getElementById("seedVslHit");
  var smart = document.getElementById("seedVslSmart");
  var resume = document.getElementById("seedVslResume");
  var continueBtn = document.getElementById("seedVslContinue");
  var restartBtn = document.getElementById("seedVslRestart");
  var bar = vs && vs.querySelector(".vs-bar i");
  if (!vs || !video || !hit) return;

  var started = false;
  var awaitingResume = false;
  var lastTime = 0;
  var seekingLock = false;
  var saveAt = 0;

  window.__vslTime = 0;
  window.__vslSom = false;
  window.__vslFailed = false;

  function syncU() {
    var w = vs.clientWidth || 360;
    vs.style.setProperty("--u", w / 100 + "px");
  }

  function readPos() {
    try {
      var n = parseFloat(localStorage.getItem(POS_KEY) || "");
      return isFinite(n) && n > 0 ? n : 0;
    } catch (e) {
      return 0;
    }
  }

  function writePos(t) {
    try {
      if (!isFinite(t) || t < 1) localStorage.removeItem(POS_KEY);
      else localStorage.setItem(POS_KEY, String(Math.round(t * 10) / 10));
    } catch (e) {}
  }

  function show(el, on) {
    if (!el) return;
    if (on) el.removeAttribute("hidden");
    else el.setAttribute("hidden", "");
  }

  function setHitMode(mode) {
    hit.className = "vs-hit" + (mode ? " " + mode : "");
    hit.innerHTML = "";
    if (mode === "vs-wait") {
      hit.innerHTML = '<span class="vs-spin" aria-hidden="true"></span>';
    } else if (mode === "vs-paused") {
      hit.innerHTML =
        '<span class="vs-play" aria-hidden="true"></span><span class="vs-t2">Tap to continue watching</span>';
    } else if (mode === "vs-error") {
      hit.innerHTML =
        '<span class="vs-card"><span class="vs-t1">Video unavailable</span><span class="vs-t2">Please refresh the page.</span></span>';
    } else if (mode === "vs-end") {
      hit.innerHTML = '<span class="vs-t2">The message has ended</span>';
    }
  }

  function markSound() {
    if (!video.muted && video.volume > 0) window.__vslSom = true;
  }

  function reportTime() {
    var t = video.currentTime || 0;
    window.__vslTime = t;
    lastTime = t;
    if (typeof window.__vzSeedReveal === "function") window.__vzSeedReveal(t);
    var dur = video.duration;
    if (bar && isFinite(dur) && dur > 0) {
      var pct = Math.max(0, Math.min(1, t / dur));
      bar.style.webkitTransform = "scaleX(" + pct + ")";
      bar.style.transform = "scaleX(" + pct + ")";
    }
    if (t > 0.4) vs.classList.add("vs-on");
    var now = Date.now();
    if (now - saveAt > 800) {
      saveAt = now;
      if (!video.ended) writePos(t);
    }
  }

  function markStarted() {
    if (started) return;
    started = true;
    try {
      if (window.__ttfStage) window.__ttfStage("vsl");
    } catch (e) {}
    try {
      (window.dataLayer = window.dataLayer || []).push({
        event: "quiz_step",
        quiz_event: "vsl_play",
        quiz_q: "seed_vsl",
        quiz_answer: undefined,
        quiz_ms: undefined,
        quiz_amount: undefined,
      });
    } catch (e) {}
  }

  function playWithSound() {
    video.muted = false;
    video.defaultMuted = false;
    var p = video.play();
    if (p && typeof p.then === "function") {
      return p.then(function () {
        markSound();
        markStarted();
        show(smart, false);
        setHitMode("");
      });
    }
    markSound();
    markStarted();
    show(smart, false);
    setHitMode("");
    return Promise.resolve();
  }

  function playMutedPreview() {
    video.muted = true;
    video.defaultMuted = true;
    var p = video.play();
    show(smart, true);
    setHitMode("");
    if (p && typeof p.then === "function") {
      return p
        .then(function () {
          markStarted();
        })
        .catch(function () {
          setHitMode("vs-wait");
        });
    }
    markStarted();
    return Promise.resolve();
  }

  function startSmartAutoplay() {
    awaitingResume = false;
    show(resume, false);
    setHitMode("vs-wait");
    playWithSound().catch(function () {
      playMutedPreview();
    });
  }

  function fail() {
    window.__vslFailed = true;
    show(smart, false);
    show(resume, false);
    setHitMode("vs-error");
    if (typeof window.__vzSeedReveal === "function") {
      window.__vzSeedReveal(Number.POSITIVE_INFINITY);
    }
  }

  function maybeResume() {
    var pos = readPos();
    var dur = video.duration;
    if (pos >= RESUME_MIN && (!isFinite(dur) || pos < dur - 5)) {
      awaitingResume = true;
      try {
        video.pause();
      } catch (e) {}
      show(smart, false);
      show(resume, true);
      setHitMode("");
      return true;
    }
    return false;
  }

  video.controls = false;
  video.removeAttribute("controls");
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  video.setAttribute("disablepictureinpicture", "");
  video.setAttribute("controlslist", "nodownload nofullscreen noremoteplayback");
  video.setAttribute("preload", "auto");

  syncU();
  window.addEventListener("resize", syncU);

  video.addEventListener("loadedmetadata", function () {
    syncU();
    if (!awaitingResume) maybeResume();
  });

  video.addEventListener("timeupdate", reportTime);
  video.addEventListener("play", function () {
    if (!video.muted) markSound();
    if (!awaitingResume) markStarted();
  });
  video.addEventListener("playing", function () {
    if (!video.muted) markSound();
    if (!awaitingResume && smart && !smart.hasAttribute("hidden") && video.muted) {
      /* muted preview is already running under the overlay */
    } else if (!video.paused) {
      setHitMode("");
    }
  });
  video.addEventListener("pause", function () {
    if (awaitingResume || video.ended) return;
    if (smart && !smart.hasAttribute("hidden")) return;
    setHitMode("vs-paused");
    writePos(video.currentTime || 0);
  });
  video.addEventListener("ended", function () {
    writePos(0);
    setHitMode("vs-end");
    reportTime();
  });
  video.addEventListener("error", fail);
  video.addEventListener("seeking", function () {
    if (seekingLock) return;
    if (Math.abs((video.currentTime || 0) - lastTime) > 1.25) {
      seekingLock = true;
      try {
        video.currentTime = lastTime;
      } catch (e) {}
      seekingLock = false;
    }
  });
  video.addEventListener("contextmenu", function (e) {
    e.preventDefault();
  });

  hit.addEventListener("click", function (e) {
    e.preventDefault();
    if (awaitingResume) return;
    if (window.__vslFailed) return;
    if (smart && !smart.hasAttribute("hidden")) {
      playWithSound().catch(function () {
        playMutedPreview();
      });
      return;
    }
    if (video.paused) {
      playWithSound().catch(function () {
        video.play().catch(function () {});
      });
    } else if (video.muted) {
      playWithSound().catch(function () {});
    } else {
      video.pause();
    }
  });

  if (smart) {
    smart.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      playWithSound().catch(function () {
        playMutedPreview();
      });
    });
  }

  if (continueBtn) {
    continueBtn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      var pos = readPos();
      awaitingResume = false;
      show(resume, false);
      try {
        if (pos > 0) video.currentTime = pos;
      } catch (err) {}
      lastTime = pos;
      startSmartAutoplay();
    });
  }

  if (restartBtn) {
    restartBtn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      writePos(0);
      awaitingResume = false;
      show(resume, false);
      try {
        video.currentTime = 0;
      } catch (err) {}
      lastTime = 0;
      startSmartAutoplay();
    });
  }

  if (!maybeResume()) startSmartAutoplay();
})();
