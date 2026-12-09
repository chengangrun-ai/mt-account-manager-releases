/* 官网交互：滚动渐显、标题逐词上升、数字计数、卡片里的迷你演示、定价切换、下载链接。
   零依赖。尊重 prefers-reduced-motion。 */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 标题逐词上升 ----------
     注意要保留 <em> 这类行内标签的样式，所以按子节点拆，不直接拿 textContent 重建。 */
  function splitInto(parent, counter) {
    [].slice.call(parent.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        var parts = node.textContent.match(/[A-Za-z0-9\/.\-]+|\s+|[^\sA-Za-z0-9\/.\-]/g) || [];
        var frag = document.createDocumentFragment();
        parts.forEach(function (part) {
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(' '));
            return;
          }
          var span = document.createElement('span');
          span.className = 'w';
          span.style.setProperty('--i', String(counter.value));
          span.textContent = part;
          frag.appendChild(span);
          counter.value += 1;
        });
        parent.replaceChild(frag, node);
      } else if (node.nodeType === 1) {
        splitInto(node, counter);
      }
    });
  }
  document.querySelectorAll('[data-split]').forEach(function (el) {
    if (el.dataset.splitDone) return;
    el.dataset.splitDone = '1';
    splitInto(el, { value: 0 });
  });

  /* ---------- 滚动渐显 ---------- */
  var targets = [].slice.call(document.querySelectorAll('[data-rise], [data-split]'));
  if (reduced || !('IntersectionObserver' in window)) {
    targets.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 数字计数 ---------- */
  var counters = [].slice.call(document.querySelectorAll('[data-count]'));
  function runCount(el) {
    var goal = Number(el.getAttribute('data-count')) || 0;
    if (reduced) { el.textContent = String(goal); return; }
    var start = performance.now();
    var dur = 1400;
    function frame(now) {
      var p = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(goal * eased));
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  if ('IntersectionObserver' in window && !reduced) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        runCount(entry.target);
        co.unobserve(entry.target);
      });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { co.observe(el); });
  } else {
    counters.forEach(runCount);
  }

  /* ---------- 导航：滚动收缩 + 窄屏展开 ---------- */
  var nav = document.getElementById('nav');
  var toggle = document.getElementById('nav-toggle');
  var fabTop = document.getElementById('fab-top');
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (nav) nav.classList.toggle('is-scrolled', y > 40);
    if (fabTop) fabTop.hidden = y < 600;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }
  if (fabTop) {
    fabTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  /* ---------- 首屏产品截图切换 ---------- */
  var stageImg = document.getElementById('stage-img');
  var stageTabs = document.getElementById('stage-tabs');
  if (stageImg && stageTabs) {
    stageTabs.addEventListener('click', function (ev) {
      var btn = ev.target.closest('button[data-shot]');
      if (!btn) return;
      stageTabs.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b === btn); });
      var next = new Image();
      next.onload = function () {
        stageImg.src = next.src;
        stageImg.alt = btn.getAttribute('data-alt') || '';
      };
      next.src = btn.getAttribute('data-shot');
    });
  }

  /* ---------- 定价：月付 / 年付 ---------- */
  var switcher = document.getElementById('billing-switch');
  if (switcher) {
    switcher.addEventListener('click', function (ev) {
      var btn = ev.target.closest('button[data-cycle]');
      if (!btn) return;
      var cycle = btn.getAttribute('data-cycle');
      switcher.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b === btn); });
      document.querySelectorAll('[data-price-' + cycle + ']').forEach(function (el) {
        el.textContent = '¥' + el.getAttribute('data-price-' + cycle);
      });
      document.querySelectorAll('[data-note-' + cycle + ']').forEach(function (el) {
        el.textContent = el.getAttribute('data-note-' + cycle);
      });
    });
  }

  /* ---------- 卡片里的迷你演示（纯 CSS/Canvas 画，不放假数据） ---------- */
  var DEMOS = {
    market: function (host) {
      host.innerHTML =
        '<svg viewBox="0 0 320 170" width="100%" height="100%" preserveAspectRatio="none">' +
        '<defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1601f" stop-opacity=".28"/><stop offset="1" stop-color="#f1601f" stop-opacity="0"/></linearGradient></defs>' +
        '<path d="M0 128 L34 116 L68 124 L102 92 L136 100 L170 70 L204 78 L238 46 L272 56 L320 28 L320 170 L0 170 Z" fill="url(#g1)"/>' +
        '<path d="M0 128 L34 116 L68 124 L102 92 L136 100 L170 70 L204 78 L238 46 L272 56 L320 28" fill="none" stroke="#f1601f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle cx="320" cy="28" r="4.5" fill="#f1601f"/></svg>';
    },
    chat: function (host) {
      host.innerHTML =
        '<div style="width:84%;font:500 13px/1.6 ui-monospace,Consolas,monospace;color:#131312">' +
        '<div style="color:#8b8983">❯ 黄金 H1 支撑在哪</div>' +
        '<div style="margin-top:8px"><b style="color:#f1601f">北上</b> · 现价 3811，支撑 3780，阻力 3847</div>' +
        '<div style="margin-top:6px;color:#6b6a66">止损放 3775，盈亏比 2.3</div></div>';
    },
    vault: function (host) {
      var rows = [['MT5 · 主力', '12,480.20', '#3ad29f'], ['MT5 · 备用', '5,300.00', '#3ad29f'], ['MT4 · 对冲', '2,915.60', '#f0646f']];
      host.innerHTML = '<div style="width:86%;display:flex;flex-direction:column;gap:8px">' +
        rows.map(function (r) {
          return '<div style="display:flex;justify-content:space-between;align-items:center;padding:9px 12px;border-radius:10px;background:#f4f2ee;font-size:13px">' +
            '<span style="color:#6b6a66">' + r[0] + '</span><b style="color:' + r[2] + ';font-variant-numeric:tabular-nums">' + r[1] + '</b></div>';
        }).join('') + '</div>';
    },
    lab: function (host) {
      var bars = [38, 62, 45, 80, 54, 92, 70, 48, 86, 60];
      host.innerHTML = '<div style="width:84%;height:70%;display:flex;align-items:flex-end;gap:6px">' +
        bars.map(function (v, i) {
          var h = Math.round(v * 0.9);
          return '<i style="flex:1;height:' + h + '%;border-radius:5px 5px 2px 2px;background:' + (i % 3 === 0 ? '#f1601f' : '#131312') + ';opacity:' + (i % 3 === 0 ? 1 : .82) + '"></i>';
        }).join('') + '</div>';
    },
    radar: function (host) {
      host.innerHTML =
        '<svg viewBox="0 0 320 170" width="100%" height="100%">' +
        '<g fill="#d8d5ce">' +
        '<circle cx="60" cy="70" r="3"/><circle cx="90" cy="56" r="3"/><circle cx="128" cy="64" r="3"/>' +
        '<circle cx="170" cy="52" r="3"/><circle cx="212" cy="68" r="3"/><circle cx="252" cy="60" r="3"/>' +
        '<circle cx="80" cy="104" r="3"/><circle cx="128" cy="112" r="3"/><circle cx="190" cy="104" r="3"/>' +
        '<circle cx="240" cy="110" r="3"/></g>' +
        '<circle cx="170" cy="52" r="7" fill="#f1601f"/>' +
        '<path d="M170 52 Q 210 20 252 60" fill="none" stroke="#f1601f" stroke-width="1.6" stroke-dasharray="4 4"/>' +
        '<circle cx="252" cy="60" r="5" fill="#131312"/></svg>';
    },
    hub: function (host) {
      host.innerHTML = '<div style="width:84%;display:flex;flex-direction:column;gap:9px">' +
        [['MT5 · 5077', '在线'], ['MT5 · 5088', '在线'], ['MT4 · 4471', '离线']].map(function (r, i) {
          return '<div style="display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:10px;background:#f4f2ee;font-size:13px">' +
            '<i style="width:8px;height:8px;border-radius:50%;background:' + (i === 2 ? '#c9c6bf' : '#3ad29f') + '"></i>' +
            '<span style="flex:1;color:#131312">' + r[0] + '</span><span style="color:#8b8983">' + r[1] + '</span></div>';
        }).join('') + '</div>';
    },
    draw: function (host) {
      host.innerHTML =
        '<svg viewBox="0 0 320 170" width="100%" height="100%">' +
        '<path d="M20 130 L80 96 L130 108 L180 62 L230 74 L300 34" fill="none" stroke="#131312" stroke-width="2" stroke-linejoin="round"/>' +
        '<rect x="118" y="44" width="110" height="70" rx="6" fill="rgba(241,96,31,.12)" stroke="#f1601f" stroke-width="1.6"/>' +
        '<line x1="20" y1="88" x2="300" y2="88" stroke="#f1601f" stroke-width="1.4" stroke-dasharray="5 5"/>' +
        '<circle cx="118" cy="44" r="4" fill="#f1601f"/><circle cx="228" cy="114" r="4" fill="#f1601f"/></svg>';
    },
    formula: function (host) {
      host.innerHTML =
        '<div style="width:86%;padding:12px 14px;border-radius:10px;background:#131312;color:#e9f0f6;font:500 12.5px/1.75 ui-monospace,Consolas,monospace">' +
        '<span style="color:#8b8983">// 自己写公式</span><br>' +
        'm5 = ma(close, 5)<br>' +
        'm20 = ma(close, 20)<br>' +
        '<span style="color:#ffb58e">golden = cross(m5, m20)</span></div>';
    },
    lock: function (host) {
      host.innerHTML =
        '<svg viewBox="0 0 320 170" width="100%" height="100%">' +
        '<rect x="96" y="74" width="128" height="70" rx="12" fill="#131312"/>' +
        '<path d="M124 74V54a36 36 0 0 1 72 0v20" fill="none" stroke="#131312" stroke-width="12" stroke-linecap="round"/>' +
        '<circle cx="160" cy="104" r="9" fill="#f1601f"/><rect x="156" y="110" width="8" height="16" rx="4" fill="#f1601f"/></svg>';
    },
    shield: function (host) {
      host.innerHTML =
        '<svg viewBox="0 0 320 170" width="100%" height="100%">' +
        '<path d="M160 24l56 20v42c0 34-24 56-56 62-32-6-56-28-56-62V44z" fill="none" stroke="#131312" stroke-width="9" stroke-linejoin="round"/>' +
        '<path d="M138 88l16 16 30-34" fill="none" stroke="#f1601f" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    },
    guard: function (host) {
      host.innerHTML = '<div style="width:86%;display:flex;flex-direction:column;gap:10px">' +
        [['单笔手数上限', '1.00', 34], ['单日笔数上限', '20', 52], ['最大回撤', '8%', 22]].map(function (r) {
          return '<div style="font-size:12.5px;color:#6b6a66"><div style="display:flex;justify-content:space-between;margin-bottom:5px">' +
            '<span>' + r[0] + '</span><b style="color:#131312">' + r[1] + '</b></div>' +
            '<div style="height:6px;border-radius:3px;background:#ebe9e4;overflow:hidden"><i style="display:block;height:100%;width:' + r[2] + '%;background:#f1601f;border-radius:3px"></i></div></div>';
        }).join('') + '</div>';
    }
  };
  document.querySelectorAll('[data-demo]').forEach(function (host) {
    var fn = DEMOS[host.getAttribute('data-demo')];
    if (fn) fn(host);
  });

  /* ---------- 下载链接：读公开仓库的最新 Release ---------- */
  var REPO = window.__releaseRepo || '';
  var note = document.getElementById('download-note');
  function setLinks(url, text) {
    document.querySelectorAll('[data-download]').forEach(function (el) {
      if (el.tagName === 'A') el.href = url;
    });
    if (note && text) note.textContent = text;
  }
  if (!REPO) {
    setLinks('#download', '下载链接待发布');
  } else {
    fetch('https://api.github.com/repos/' + REPO + '/releases/latest')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.assets || !data.assets.length) {
          setLinks('https://github.com/' + REPO + '/releases', '去发布页下载');
          return;
        }
        var asset = data.assets.find(function (a) { return /\.zip$/i.test(a.name); }) || data.assets[0];
        var mb = (asset.size / 1048576).toFixed(1);
        setLinks(asset.browser_download_url, '最新版本 ' + data.tag_name + ' · ' + mb + ' MB · Windows 64 位');
      })
      .catch(function () {
        setLinks('https://github.com/' + REPO + '/releases', '去发布页下载');
      });
  }
})();
