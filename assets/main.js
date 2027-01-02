// 動きは3種類だけ：見出し(.rise)・線(.draw)・数字(data-count)。どれも1回だけ。
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const countUp = el => {
  const end = Number(el.dataset.count), t0 = performance.now(), ms = 1100;
  const tick = t => {
    const p = Math.min((t - t0) / ms, 1);
    el.textContent = Math.round(end * (1 - (1 - p) ** 3));
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

if (!still) {
  const io = new IntersectionObserver(list => list.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    e.target.classList.add('on');
    if (e.target.dataset.count) countUp(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.rise, .draw, [data-count]').forEach(el => io.observe(el));
}

// data-until="2027-01-08" を過ぎたお知らせは自動で隠す（日本時間）
document.querySelectorAll('[data-until]').forEach(el => {
  if (new Date() > new Date(el.dataset.until + 'T23:59:59+09:00')) el.hidden = true;
});

// 一次審査結果などへ #w03 で来たとき、その項目を開く
const open = () => { const d = document.getElementById(location.hash.slice(1)); if (d?.tagName === 'DETAILS') d.open = true; };
addEventListener('hashchange', open); open();


// 写真とポスターを、ページを移らずその場で大きく表示する。
// 対象は .photos（写真のページ全体で1組）と .work-posters（作品ごとに1組）の中の <a href="….webp">。
// 写真を足すときは、HTML に同じ形の <a><img></a> を足すだけでよい。
{
  const groups = [...document.querySelectorAll('.photos, .work-posters')];
  const linksOf = g => [...g.querySelectorAll('a[href$=".webp"]')];
  if (groups.some(g => linksOf(g).length) && 'showModal' in HTMLDialogElement.prototype) {
    const arrow = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    const box = document.createElement('dialog');
    box.className = 'viewer';
    box.innerHTML = `<img alt="">
      <button type="button" class="v-close" aria-label="閉じる">${arrow('M5 5l14 14M19 5L5 19')}</button>
      <button type="button" class="v-prev" aria-label="前へ">${arrow('M15 4l-8 8 8 8')}</button>
      <button type="button" class="v-next" aria-label="次へ">${arrow('M9 4l8 8-8 8')}</button>
      <p class="v-count" aria-live="polite"></p>`;
    document.body.append(box);
    const img = box.querySelector('img'), count = box.querySelector('.v-count');
    let list = [], now = 0, poster = false;

    const zoomable = () => poster && !box.classList.contains('zoomed') && img.naturalWidth > img.clientWidth * 1.15;
    const fit = () => {
      if (!img.naturalWidth) return;
      img.style.setProperty('--r', img.naturalWidth / img.naturalHeight);
      img.style.setProperty('--max', img.naturalWidth * (img.naturalWidth < 500 ? 2 : 1) + 'px');  // 昔の小さい画像は2倍まで
      box.classList.toggle('can-zoom', zoomable());
    };
    const unzoom = () => { box.classList.remove('zoomed'); img.style.width = ''; };
    const show = i => {
      unzoom();
      now = (i + list.length) % list.length;
      const thumb = list[now].querySelector('img');
      img.style.setProperty('--r', thumb.width / thumb.height);
      img.style.setProperty('--max', 'none');
      img.style.backgroundImage = `url("${thumb.currentSrc || thumb.src}")`;  // 大きい画像が届くまでの代わり
      img.removeAttribute('src');
      img.src = list[now].href;
      img.alt = thumb.alt.replace('（拡大）', '');
      count.textContent = `${now + 1} / ${list.length}`;
      for (const n of [now + 1, now - 1]) new Image().src = list[(n + list.length) % list.length].href;
    };
    let leaving = false;   // 二度押しで前のページまで戻らないように
    const close = () => {
      if (leaving) return;
      if (history.state?.viewer) { leaving = true; history.back(); } else box.close();
    };

    groups.forEach(g => g.addEventListener('click', e => {
      const a = e.target.closest('a[href$=".webp"]');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;  // 別タブで開きたい人の操作はそのまま
      e.preventDefault();
      list = linksOf(g); poster = g.matches('.work-posters');
      box.classList.toggle('single', list.length < 2);
      box.setAttribute('aria-label', poster ? 'ポスターの拡大表示' : '写真の拡大表示');
      box.showModal();
      show(list.indexOf(a));
      history.pushState({ viewer: true }, '');   // スマホの「戻る」で閉じられるようにする
    }));
    addEventListener('popstate', () => { leaving = false; if (box.open) box.close(); });
    if (history.state?.viewer) history.replaceState(null, '');   // 開いたまま再読み込みしたとき
    box.addEventListener('cancel', e => { e.preventDefault(); close(); });
    box.addEventListener('close', () => { unzoom(); list[now]?.focus({ preventScroll: true }); list[now]?.scrollIntoView({ block: 'nearest', behavior: 'instant' }); });

    img.addEventListener('load', fit);
    addEventListener('resize', () => { if (box.open) { unzoom(); fit(); } });
    box.addEventListener('click', e => {
      if (e.target.closest('.v-close') || e.target === box) return close();
      if (e.target.closest('.v-prev')) return show(now - 1);
      if (e.target.closest('.v-next')) return show(now + 1);
      if (e.target !== img) return;
      if (box.classList.contains('zoomed')) { unzoom(); return fit(); }
      if (!zoomable()) return;
      const r = img.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      const w = Math.min(img.naturalWidth, r.width * 3);
      box.classList.add('zoomed'); img.style.width = w + 'px';
      box.scrollTo(w * x - innerWidth / 2, w * r.height / r.width * y - innerHeight / 2);   // 押した所を中央に
    });
    box.addEventListener('keydown', e => {
      if (list.length < 2 || box.classList.contains('zoomed')) return;
      if (e.key === 'ArrowLeft') show(now - 1);
      if (e.key === 'ArrowRight') show(now + 1);
    });
    let sx = null, sy = 0;
    box.addEventListener('touchstart', e => {
      sx = e.touches.length === 1 && !box.classList.contains('zoomed') && (visualViewport?.scale ?? 1) < 1.05 ? e.touches[0].clientX : null;
      sy = e.touches[0].clientY;
    }, { passive: true });
    box.addEventListener('touchend', e => {
      if (sx === null || list.length < 2) return;
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      sx = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) show(now + (dx < 0 ? 1 : -1));
    });
  }
}
