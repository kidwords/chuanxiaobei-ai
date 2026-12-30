/* ==========================================================================
   depth-layer.js — 中国传统色 · 立体深度层交互（适配 D:\kidwords 最新版）

   实现：
     L1  卡片跟随指针 3D 倾斜（自身 perspective，不污染兄弟元素）
         合成原有的 hover 位移，避免内联 transform 顶掉 CSS 效果
         背景随指针微视差
     L2  卡片内部深度分层：名字层 / 色点层 / 色块行按不同倍率反向漂移，
         形成「卡里东西浮在不同高度」的视差
   依赖：depth-layer.css
   ========================================================================== */
(function () {
  'use strict';

  if (window.matchMedia && window.matchMedia('(hover: none)').matches) return;

  function depthReducedMotion() {
    return typeof shouldReduceHomeMotion === 'function'
      ? !!shouldReduceHomeMotion()
      : !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  var TILT = 11;      // 最大倾斜角（度）
  var LIFT = 46;      // Z 轴抬升（px）
  var SEL = '.solar-group, .solar-gallery-card, .pal-card';

  /* L2 分层表：root 为卡片选择器，sel 为卡内元素
     k      跟随指针的位移倍率（px，越大越“浮”）
     lift   悬停时额外上浮的固定像素（负值向上），让名字层脱离卡面
     scale  悬停时的轻微放大，强化“浮起”而非“平移”的观感
     stagger 按子元素序号在 0.55k ~ 1.45k 之间铺开，形成斜向阶梯 */
  var LAYERS = [
    { root: '.solar-group', sel: '.solar-label', k: 13, lift: -4, scale: 1.06 },
    { root: '.solar-group', sel: '.solar-dots', k: 4, lift: 0 },
    { root: '.solar-gallery-card', sel: '.solar-card-name', k: 12, lift: -5, scale: 1.05 },
    { root: '.solar-gallery-card', sel: '.solar-card-top', k: 2, lift: 0 },
    { root: '.solar-gallery-card', sel: '.solar-card-colors', k: 3, lift: 0 },
    { root: '.solar-gallery-card', sel: '.palette-row', k: 5, stagger: true, lift: 0 },
    { root: '.pal-card', sel: '.pal-card-name', k: 11, lift: -4, scale: 1.05 },
    { root: '.pal-card', sel: '.pal-card-grid', k: 4, lift: 0 }
  ];

  var active = null;
  var layers = [];    // 当前激活卡片的子元素清单（进入卡片时构建一次）
  var raf = 0;
  var pending = null;

  // 保留各卡片原本的 hover 位移，合成进 3D 变换里
  function hoverOffset(el) {
    if (el.classList.contains('solar-gallery-card')) return 'translateY(-3px) scale(1.02)';
    if (el.classList.contains('solar-group')) return 'translateY(-2px)';
    if (el.classList.contains('pal-card')) return 'translateY(-2px)';
    return '';
  }

  // 进入卡片时收集可分层元素，并按 stagger 规则算好各自倍率
  function buildLayers(card) {
    var out = [];
    for (var i = 0; i < LAYERS.length; i++) {
      var rule = LAYERS[i];
      if (!card.matches(rule.root)) continue;
      var nodes = card.querySelectorAll(rule.sel);
      var n = nodes.length;
      for (var j = 0; j < n; j++) {
        var k = rule.k;
        if (rule.stagger && n > 1) {
          k = rule.k * (0.55 + 0.9 * (j / (n - 1)));
        }
        out.push({ el: nodes[j], k: k, lift: rule.lift || 0, scale: rule.scale || 1 });
      }
    }
    return out;
  }

  function resetLayers() {
    for (var i = 0; i < layers.length; i++) {
      layers[i].el.style.transform = '';
    }
    layers = [];
  }

  function clearCard(el) {
    if (el) el.style.transform = '';
  }

  function clearMotionState() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    clearCard(active);
    resetLayers();
    active = null;
    pending = null;
  }

  function applyTilt() {
    raf = 0;
    var p = pending;
    if (!p) return;
    if (depthReducedMotion()) { clearMotionState(); return; }
    var el = p.el;
    if (!el || !el.isConnected) return;
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;

    // 归一化到 -1 .. 1
    var nx = ((p.x - r.left) / r.width - 0.5) * 2;
    var ny = ((p.y - r.top) / r.height - 0.5) * 2;

    el.style.transform =
      'perspective(900px) ' +
      'rotateX(' + (-ny * TILT * 0.5).toFixed(2) + 'deg) ' +
      'rotateY(' + (nx * TILT * 0.5).toFixed(2) + 'deg) ' +
      hoverOffset(el) + ' ' +
      'translateZ(' + LIFT + 'px)';

    // L2：卡内各层反向漂移 + 固定上浮 + 轻微放大，制造厚度
    for (var i = 0; i < layers.length; i++) {
      var L = layers[i];
      var tx = -nx * L.k;
      var ty = -ny * L.k + L.lift;
      var s = L.scale !== 1 ? ' scale(' + L.scale + ')' : '';
      L.el.style.transform =
        'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0)' + s;
    }
  }

  document.addEventListener('pointermove', function (e) {
    if (depthReducedMotion()) { if (active || pending || raf) clearMotionState(); return; }
    var t = e.target;
    var el = t && t.closest ? t.closest(SEL) : null;

    if (active !== el) {
      resetLayers();
      clearCard(active);
      active = el;
      if (el) layers = buildLayers(el);
    }
    if (!el) return;

    pending = { el: el, x: e.clientX, y: e.clientY };
    if (!raf) raf = requestAnimationFrame(applyTilt);
  }, { passive: true });

  document.addEventListener('pointerout', function (e) {
    if (!e.relatedTarget && active) {
      clearCard(active);
      resetLayers();
      active = null;
      pending = null;
    }
  });

  // 滚动或视图切换后卡片位置变化，清掉残余变换
  window.addEventListener('scroll', function () {
    if (active) { clearCard(active); resetLayers(); active = null; pending = null; }
  }, { passive: true });

  // ---- 背景鼠标视差 ----
  var bg = document.getElementById('homeBg') || document.querySelector('.home-bg');
  if (bg) {
    document.addEventListener('pointermove', function (e) {
      if (depthReducedMotion()) { if (bg.style.transform) bg.style.transform = ''; return; }
      var dx = e.clientX / window.innerWidth - 0.5;
      var dy = e.clientY / window.innerHeight - 0.5;
      bg.style.transform =
        'translate3d(' + (dx * -20).toFixed(1) + 'px,' +
        (dy * -14).toFixed(1) + 'px,0) scale(1.08)';
    }, { passive: true });
  }
})();
