(() => {
  // Üst menü: telefonda üç çizgiyle açılır; ana sayfada görünen bölümü işaretler
  const h = document.querySelector('.main-header'), nav = h.querySelector('nav'), dugme = h.querySelector('.menu-dugme');
  const menu = ac => { h.classList.toggle('acik', ac); dugme.setAttribute('aria-expanded', ac); };
  dugme.addEventListener('click', () => menu(!h.classList.contains('acik')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
  document.addEventListener('click', e => { if (!h.contains(e.target)) menu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && h.classList.contains('acik')) { menu(false); dugme.focus(); } });
  const bolum = [...nav.querySelectorAll('a')].filter(a => a.hash && a.pathname === location.pathname).map(a => [a, document.getElementById(a.hash.slice(1))]).filter(b => b[1]);
  let son;
  const kay = () => {
    h.classList.toggle('kaydi', scrollY > 40);
    if (!bolum.length) return;
    const b = bolum.filter(([, e]) => e.getBoundingClientRect().top < innerHeight * .4).pop() || bolum[0];
    if (b[0] === son) return;
    son = b[0]; bolum.forEach(([a]) => a.removeAttribute('aria-current')); son.setAttribute('aria-current', 'location');
  };
  addEventListener('scroll', kay, { passive: true }); kay();

  // Süreç: her adımın kaydırma ilerlemesi çizimin ilgili katmanını sürer
  const sahne = document.querySelector('.sahne');
  if (sahne) {
    const adim = [...document.querySelectorAll('.surec li')], sakin = matchMedia('(prefers-reduced-motion: reduce)');
    const ciz = () => {
      const cizgi = innerHeight * (innerWidth > 992 ? .72 : .86); let acik = 0;
      adim.forEach((li, i) => {
        const r = li.getBoundingClientRect(); let p = Math.max(0, Math.min(1, (cizgi - r.top) / (r.height * .7)));
        if (sakin.matches) p = p > .3 ? 1 : 0;
        if (p > .25) acik = i;
        sahne.style.setProperty('--k' + (i + 1), p.toFixed(3));
      });
      adim.forEach((li, i) => li.classList.toggle('acik', i === acik));
    };
    addEventListener('scroll', ciz, { passive: true }); addEventListener('resize', ciz); ciz();
  }

  // Ürün slaytı: iki uçta ok, her basışta bir grup kart
  const ok = (sinif, ad, d) => `<button type="button" class="slayt-ok ${sinif}" aria-label="${ad}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg></button>`;
  document.querySelectorAll('.urunler .product-container').forEach(k => {
    const kart = [...k.querySelectorAll('.product')], bas = k.previousElementSibling;
    const sahne = document.createElement('div'); sahne.className = 'slayt'; k.before(sahne);
    sahne.innerHTML = ok('geri', 'Önceki ürünler', 'M15 5l-7 7 7 7'); sahne.append(k);
    sahne.insertAdjacentHTML('beforeend', ok('ileri', 'Sonraki ürünler', 'M9 5l7 7-7 7'));
    sahne.insertAdjacentHTML('afterend', '<div class="slayt-nokta" aria-hidden="true"></div>');
    const geri = sahne.firstElementChild, ileri = sahne.lastElementChild, nokta = sahne.nextElementSibling;
    k.tabIndex = 0; k.setAttribute('role', 'region'); k.setAttribute('aria-label', bas.textContent.trim().replace(/\s+/g, ' '));
    const olcu = () => { const adim = kart.length > 1 ? kart[1].offsetLeft - kart[0].offsetLeft : k.clientWidth; return { adim, n: Math.max(1, Math.round(k.clientWidth / adim)) }; };
    const yenile = () => {
      const { adim, n } = olcu(), bitis = k.scrollWidth - k.clientWidth, sayfa = Math.ceil(kart.length / n);
      geri.hidden = ileri.hidden = nokta.hidden = bitis < 8;
      geri.disabled = k.scrollLeft < 4; ileri.disabled = k.scrollLeft > bitis - 4;
      if (nokta.children.length !== sayfa) nokta.innerHTML = '<i></i>'.repeat(sayfa);
      const acik = ileri.disabled ? sayfa - 1 : Math.min(sayfa - 1, Math.round(k.scrollLeft / (adim * n)));
      [...nokta.children].forEach((x, i) => x.classList.toggle('acik', i === acik));
    };
    // Hedef kart akılda tutulur: animasyon sürerken art arda basılsa da slayt hep tam karta oturur
    let hedef = null, bekle;
    const git = yon => { const { adim, n } = olcu(); hedef = Math.max(0, Math.min(kart.length - n, (hedef ?? Math.round(k.scrollLeft / adim)) + yon * n)); k.scrollTo({ left: hedef * adim, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
    geri.onclick = () => git(-1); ileri.onclick = () => git(1);
    k.addEventListener('scroll', () => { yenile(); clearTimeout(bekle); bekle = setTimeout(() => { hedef = null; }, 200); }, { passive: true }); new ResizeObserver(yenile).observe(k); yenile();
  });
})();
