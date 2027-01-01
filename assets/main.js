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
