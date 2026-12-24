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

// Fotoğraf görüntüleyici: buyut(fotoğraflar, sıra, { kart, son })
// Fotoğraf kartının içinden büyüyerek açılır, kapanırken kartına döner; sayfa arkada görünür kalır
const buyut = (() => {
  let d, perde, serit, kare = [], sira = 0, hedef = null, bekle, bag = {}, kapaniyor = false, tut = null, suruklendi = false;
  const sakin = matchMedia('(prefers-reduced-motion: reduce)');
  const tus = (sinif, ad, yol) => `<button type="button" class="${sinif}" aria-label="${ad}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${yol}"/></svg></button>`;
  const indir = m => { if (!m.getAttribute('src')) { m.alt = m.dataset.ad; m.src = m.dataset.src; } };
  // Yalnızca bakılan fotoğraf ve iki komşusu indirilir
  const yukle = () => [sira, sira + 1, sira - 1].forEach(i => { i = (i + kare.length) % kare.length; indir(kare[i]); bag.hazirla?.(i); });
  const git = (i, ani) => { serit.scrollTo({ left: i * serit.clientWidth, behavior: ani || sakin.matches ? 'instant' : 'smooth' }); };
  const yon = y => { if (kapaniyor || !kare.length) return; const n = kare.length, i = (hedef ?? sira) + y; hedef = (i + n) % n; sira = hedef; yukle(); git(hedef, i !== hedef); };
  // Küçük fotoğraflar bulanıklaşacak kadar büyütülmez
  let W = 0, H = 0;
  const olc = () => { const s = getComputedStyle(kare[0].parentNode); W = serit.clientWidth - parseFloat(s.paddingLeft) * 2; H = serit.clientHeight - parseFloat(s.paddingTop) * 2; };
  const boyutla = m => {
    const gw = m.naturalWidth || m.gw, gh = m.naturalHeight || m.gh; if (!gw) return;
    const k = Math.min(W / gw, H / gh, 1.7); m.style.width = Math.round(gw * k) + 'px'; m.style.height = Math.round(gh * k) + 'px';
  };
  // Kartta kırpılmış duran fotoğrafı, büyük haline taşıyan ilk kare
  const karttan = (m, c) => {
    const f = m.getBoundingClientRect(), k = Math.max(c.width / f.width, c.height / f.height), x = Math.max(0, (f.width - c.width / k) / 2), y = Math.max(0, (f.height - c.height / k) / 2);
    return { transform: `translate(${c.left + c.width / 2 - f.left - f.width / 2}px,${c.top + c.height / 2 - f.top - f.height / 2}px) scale(${k})`, clipPath: `inset(${y}px ${x}px round ${8 / k}px)` };
  };
  const tam = { transform: 'none', clipPath: 'inset(0px 0px round 10px)' };
  const ekranda = c => c && c.width && c.right > 0 && c.left < innerWidth && c.bottom > 0 && c.top < innerHeight;
  const sol = (el, ac, ms, ek = 0) => el.animate({ opacity: ac ? [0, 1] : [1, 0] }, { duration: ms, delay: ek, easing: 'ease-out', fill: 'both' });
  const acilis = async c => {
    // Fotoğraf çizime hazır olunca harekete başlar; komşular hareket bitince indirilir, böylece animasyon takılmaz
    const m = kare[sira]; d.style.opacity = 0; m.style.willChange = 'transform';
    if (!m.dataset.on || m.dataset.on === m.dataset.src) { indir(m); await Promise.race([m.decode().catch(() => {}), new Promise(r => setTimeout(r, 160))]); }
    d.style.opacity = ''; if (kapaniyor || !kare.includes(m)) return;
    setTimeout(() => { m.style.willChange = ''; if (kare.includes(m) && !kapaniyor) yukle(); }, 520);
    sol(perde, true, 380); d.querySelectorAll('button').forEach(b => sol(b, true, 220, sakin.matches ? 0 : 240));
    if (sakin.matches || !m.style.width || !ekranda(c)) return sol(m, true, 260);
    m.animate([karttan(m, c), tam], { duration: 480, easing: 'cubic-bezier(.22,.85,.25,1)' });
  };
  const topla = () => { if (!kare.length) return; kare = []; kapaniyor = false; clearTimeout(bekle); tut = null; serit.textContent = ''; bag.son?.(sira); };
  const kapat = () => {
    if (kapaniyor || !kare.length) return; kapaniyor = true; tut = null;
    const m = kare[sira], c = bag.kart?.(sira)?.getBoundingClientRect(), ms = 340; let a;
    d.querySelectorAll('button').forEach(b => sol(b, false, 120)); sol(perde, false, ms);
    if (sakin.matches || !m.style.width || !ekranda(c)) a = sol(m, false, 220);
    else { a = m.animate([tam, karttan(m, c)], { duration: ms, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }); m.animate({ opacity: [1, 1, 0], offset: [0, .72, 1] }, { duration: ms, fill: 'forwards' }); }
    const bit = () => { if (!kapaniyor) return; d.close(); topla(); };
    a.finished.then(bit, bit); setTimeout(bit, ms + 200);
  };
  const kur = () => {
    d = document.createElement('dialog'); d.className = 'buyut'; d.setAttribute('aria-label', 'Fotoğraflar');
    d.innerHTML = '<div class="buyut-perde"></div><div class="buyut-serit" tabindex="-1" autofocus></div>' + tus('geri', 'Önceki fotoğraf', 'M15 5l-7 7 7 7') + tus('ileri', 'Sonraki fotoğraf', 'M9 5l7 7-7 7') + tus('kapat', 'Kapat', 'M6 6l12 12M18 6L6 18');
    document.body.append(d); perde = d.firstElementChild; serit = perde.nextElementSibling;
    d.querySelector('.geri').onclick = () => yon(-1); d.querySelector('.ileri').onclick = () => yon(1); d.querySelector('.kapat').onclick = kapat;
    d.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') yon(-1); else if (e.key === 'ArrowRight') yon(1); else if (!['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key) && (e.key !== ' ' || e.target.tagName === 'BUTTON')) return; e.preventDefault(); });
    // Arkadaki sayfa kaymasın
    d.addEventListener('wheel', e => { if (Math.abs(e.deltaY) >= Math.abs(e.deltaX)) e.preventDefault(); }, { passive: false });
    d.addEventListener('cancel', e => { e.preventDefault(); kapat(); });
    d.addEventListener('close', () => { if (!d.open) topla(); });
    serit.addEventListener('scroll', () => {
      if (!kare.length) return;
      if (hedef === null) { const i = Math.max(0, Math.min(kare.length - 1, Math.round(serit.scrollLeft / serit.clientWidth))); if (i !== sira) { sira = i; yukle(); } }
      clearTimeout(bekle); bekle = setTimeout(() => { if (tut) return; if (hedef !== null && Math.abs(serit.scrollLeft - hedef * serit.clientWidth) > 1) git(hedef, true); hedef = null; if (kare.length && !kapaniyor) bag.izle?.(sira); }, 150);
    }, { passive: true });
    new ResizeObserver(() => { if (kare.length) { olc(); kare.forEach(boyutla); git(sira, true); } }).observe(serit);
    // Fareyle sürükleme; dokunmatikte tarayıcının kendi kaydırması çalışır
    serit.addEventListener('pointerdown', e => { suruklendi = false; if (e.pointerType === 'mouse' && !e.button) tut = { x: e.clientX, sol: serit.scrollLeft, sira }; });
    addEventListener('pointermove', e => { if (!tut) return; const dx = e.clientX - tut.x; if (!suruklendi && Math.abs(dx) < 6) return; suruklendi = true; serit.classList.add('tutuldu'); hedef = tut.sira; serit.scrollLeft = tut.sol - dx; }, { passive: true });
    const birak = e => {
      if (!tut) return; const t = tut, dx = e.clientX - t.x; tut = null; if (!suruklendi || !kare.length) return;
      hedef = sira = Math.max(0, Math.min(kare.length - 1, t.sira - (Math.abs(dx) > 60 ? Math.sign(dx) : 0))); yukle(); git(sira);
      setTimeout(() => serit.classList.remove('tutuldu'), 450);
    };
    addEventListener('pointerup', birak); addEventListener('pointercancel', birak);
    // Fotoğrafın dışındaki boşluğa basınca kapanır
    serit.addEventListener('click', e => {
      if (!suruklendi && e.target.tagName !== 'IMG') kapat();
    });
  };
  // Pencere sayfa boştayken önceden kurulur, ilk tıklamada beklenmez
  const bosta = window.requestIdleCallback || (f => setTimeout(f, 600));
  if (document.querySelector('.urunler .product')) bosta(() => { if (!d) kur(); });
  return (foto, i, secenek = {}) => {
    if (!d) kur(); if (d.open) return; topla();
    bag = secenek; sira = i; const c = bag.kart?.(i)?.getBoundingClientRect(); hedef = null; serit.classList.remove('tutuldu');
    serit.replaceChildren(...foto.map(k => {
      const kutu = document.createElement('div'), m = new Image(); kutu.className = 'buyut-kare'; m.dataset.ad = k.alt; m.dataset.src = k.src; m.decoding = 'async'; m.draggable = false;
      if (k.on) m.style.backgroundImage = `url("${k.on}")`;
      m.dataset.on = k.on; m.gw = k.w; m.gh = k.h; m.onload = () => boyutla(m);
      kutu.append(m); return kutu;
    }));
    kare = [...serit.querySelectorAll('img')]; d.querySelector('.geri').hidden = d.querySelector('.ileri').hidden = kare.length < 2;
    d.showModal(); olc(); kare.forEach(boyutla); git(i, true); acilis(c);
  };
})();

// Ürün kartları: tıklanınca o bölümün fotoğrafları tam ekranda açılır
document.querySelectorAll('.urunler .product-container').forEach(k => {
  const kart = [...k.querySelectorAll('.product')];
  // Bakılan ürünün kartı şeritte görünür tutulur; fotoğraf kapanınca oraya döner
  const goster = j => {
    const r = kart[j].getBoundingClientRect(), s = k.getBoundingClientRect(), fark = r.left < s.left - 2 ? r.left - s.left : r.right > s.right + 2 ? r.right - s.right : 0;
    if (fark) k.scrollTo({ left: k.scrollLeft + fark, behavior: 'instant' }); return kart[j];
  };
  const ac = i => buyut(kart.map(x => {
    const m = x.querySelector('img'); return { src: m.src.replace('/kucuk/', '/'), on: m.complete ? m.src : '', w: m.naturalWidth, h: m.naturalHeight, alt: x.querySelector('h3')?.textContent.trim() || m.alt };
  }), i, { kart: goster, izle: goster, hazirla: j => { kart[j].querySelector('img').loading = 'eager'; } });
  kart.forEach((x, i) => {
    x.tabIndex = 0; x.setAttribute('role', 'button'); x.setAttribute('aria-haspopup', 'dialog');
    x.addEventListener('click', () => ac(i));
    x.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ac(i); } });
  });
});

// Bilim Parkı galerisi: yay hareketli, başa saran 3 boyutlu vitrin
// Kare döngüsü yalnızca hareket varken çalışır; dururken işlemciyi kullanmaz
(() => {
  const g = document.querySelector('.park-galeri-bolumu .galeri-grid'); if (!g) return;
  const bol = g.closest('section'), sakin = matchMedia('(prefers-reduced-motion: reduce)').matches, SURE = 3800;
  const kart = [...g.querySelectorAll('.galeri-item')].map(el => {
    const img = el.querySelector('img'), yazi = el.querySelector('.galeri-overlay'), ad = yazi.textContent.trim();
    img.alt = ad; img.draggable = false; img.decoding = 'async';
    img.insertAdjacentHTML('afterend', '<div class="golge"></div><div class="parilti"><i></i></div>');
    const golge = img.nextElementSibling, parilti = golge.nextElementSibling;
    return { el, img, yazi, ad, golge, parilti, isik: parilti.firstElementChild, gor: false, par: false, yz: 0, z: -1, renk: null };
  }), n = kart.length;
  const ok = (sinif, etiket, d) => `<button type="button" class="slayt-ok ${sinif}" aria-label="${etiket}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg></button>`;
  bol.classList.add('vitrin');
  // Zemin ışığı: 8x5 piksellik tuval büyütülür, ayrıca bulanıklaştırma gerekmez
  const isik = document.createElement('canvas'); isik.className = 'vitrin-isik'; isik.width = 8; isik.height = 5; isik.setAttribute('aria-hidden', 'true'); bol.prepend(isik);
  const boya = isik.getContext('2d');
  const sahne = document.createElement('div'); sahne.className = 'vitrin-sahne'; g.before(sahne);
  sahne.innerHTML = ok('geri', 'Önceki fotoğraf', 'M15 5l-7 7 7 7'); sahne.append(g); sahne.insertAdjacentHTML('beforeend', ok('ileri', 'Sonraki fotoğraf', 'M9 5l7 7-7 7'));
  bol.querySelector('.galeri-baslik-alani').insertAdjacentHTML('beforeend', '<div class="vitrin-alt"><b aria-live="polite"></b><span></span><button type="button" class="vitrin-oynat"><svg viewBox="0 0 46 46" aria-hidden="true"><path class="durdur" d="M17.500 16h4v14h-4zM24.500 16h4v14h-4z"/><path class="baslat" d="M19 15.500l12 7.500-12 7.500z"/></svg></button></div>');
  const duyuru = bol.querySelector('.vitrin-alt b'), sayi = bol.querySelector('.vitrin-alt span'), oynat = bol.querySelector('.vitrin-oynat');
  g.tabIndex = 0; g.setAttribute('role', 'region'); g.setAttribute('aria-label', 'Fotoğraf galerisi, ok tuşlarıyla gezilir');

  let pos = 0, hiz = 0, hedef = 0, acilim = sakin ? 1 : 0, gorunur = false, yakinda = false, oto = !sakin, uzerinde = false, acik = false, orta = false, saat = 0, tut = null, son = 0, kare = 0, eski = -1, w = 1, yan = 3;
  const mod = x => (x % n + n) % n, uzak = i => mod(i - pos + n / 2) - n / 2;
  const olc = () => { w = kart[0].el.offsetWidth; yan = Math.min(2, Math.max(1, Math.ceil((g.clientWidth / 2 / w - .5) / .56))); };
  const ciz = () => {
    const a = 1 - (1 - acilim) ** 3;
    kart.forEach((k, i) => {
      const o = uzak(i), m = Math.abs(o), gor = m < yan + .5;
      if (gor !== k.gor) { k.gor = gor; k.el.style.visibility = gor ? 'visible' : 'hidden'; k.el.classList.toggle('yakin', gor); }
      if (!gor) return;
      const y = Math.min(1, m), f = Math.max(0, m - 1), yon = o < 0 ? -1 : 1, e = y * (2 - y), z = 100 - Math.round(m * 10);
      // Ortadaki fotoğraf tam boyda; yandakiler belirgin biçimde geride, eğik ve karanlık
      k.el.style.transform = `translateX(-50%) translate3d(${(yon * (y * 1.02 + f * .85) * w * a).toFixed(1)}px,0,${(-(e * 1.35 + f * .3) * w).toFixed(1)}px) rotateY(${(-yon * y * 42 * a).toFixed(2)}deg)`;
      k.el.style.opacity = Math.min(1, (yan + .5 - m) * 2).toFixed(3);
      if (z !== k.z) { k.z = z; k.el.style.zIndex = z; }
      k.golge.style.opacity = Math.min(.8, y * .5 + f * .2).toFixed(3);
      const yz = +(Math.max(0, 1 - m * 2.2) * a).toFixed(3); if (yz !== k.yz) { k.yz = yz; k.yazi.style.opacity = yz; }
      const par = m > .03 && m < .97; if (par !== k.par) { k.par = par; k.parilti.style.visibility = par ? 'visible' : 'hidden'; }
      if (par) k.isik.style.transform = `translateX(${(o * 90 + 45).toFixed(1)}%)`;
    });
    const b = Math.floor(pos), f = pos - b;
    [[mod(b), 1], [mod(b + 1), f]].forEach(([i, t]) => { if (kart[i].renk && t > .01) { boya.globalAlpha = t; boya.drawImage(kart[i].renk, 0, 0); } });
    const s = mod(Math.round(pos));
    if (s !== eski) { eski = s; sayi.textContent = `${s + 1} / ${n}`; kart.forEach((k, i) => k.el.setAttribute('aria-hidden', i !== s)); if (yakinda) yukle(); }
  };
  // Önce görünen fotoğraflar, kalanlar hareket yokken birer birer hazırlanır; böylece kayarken yükleme olmaz
  const bosta = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 200);
  const sirada = () => { const k = kart.filter(k => !k.istendi).sort((a, b) => Math.abs(uzak(kart.indexOf(a))) - Math.abs(uzak(kart.indexOf(b))))[0]; if (!k) return; if (kare) return setTimeout(sirada, 300); hazirla(k).then(() => bosta(sirada)); };
  const yukle = () => Promise.all(kart.filter((k, i) => !k.istendi && Math.abs(uzak(i)) <= yan + 1).map(hazirla));
  const hazirla = k => {
    k.istendi = true; k.img.loading = 'eager';
    return k.img.decode().then(() => { const c = document.createElement('canvas'), r = k.img, h = r.naturalWidth * .62; c.width = 8; c.height = 5; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(r, 0, (r.naturalHeight - h) * .55, r.naturalWidth, h, 0, 0, 8, 5); k.renk = c; if (!kare) ciz(); }).catch(() => {});
  };

  const dongu = t => {
    kare = 0; const dt = Math.min(50, t - (son || t - 16)); son = t;
    if (acilim < 1) acilim = Math.min(1, acilim + dt / 1100);
    if (!tut) {
      if (sakin) { pos = hedef; hiz = 0; }
      else for (let i = 0; i < 4; i++) { const d = dt / 4000; hiz += ((hedef - pos) * 78 - hiz * 13.500) * d; pos += hiz * d; }
      if (Math.abs(hedef - pos) < .001 && Math.abs(hiz) < .01) { pos = hedef; hiz = 0; }
    }
    ciz();
    if (gorunur && (tut ? tut.oynadi : acilim < 1 || pos !== hedef)) baslat(); else son = 0;
  };
  const baslat = () => { if (!kare) kare = requestAnimationFrame(dongu); };
  const kur = (ek = 0) => { clearTimeout(saat); if (oto && gorunur && !acik && !uzerinde && !tut && !document.hidden) saat = setTimeout(() => { hedef = Math.round(hedef) + 1; baslat(); kur(); }, SURE + ek); };
  const git = h => { hedef = h; duyuru.textContent = kart[mod(h)].ad; baslat(); kur(2000); };
  const durum = () => { oynat.classList.toggle('durdu', !oto); oynat.setAttribute('aria-label', oto ? 'Otomatik geçişi durdur' : 'Otomatik geçişi başlat'); kur(); };
  oynat.onclick = () => { oto = !oto; durum(); }; durum();
  sahne.querySelector('.geri').onclick = () => git(Math.round(hedef) - 1); sahne.querySelector('.ileri').onclick = () => git(Math.round(hedef) + 1);
  sahne.addEventListener('pointerenter', e => { uzerinde = e.pointerType === 'mouse'; kur(); }); sahne.addEventListener('pointerleave', () => { uzerinde = false; kur(); });
  document.addEventListener('visibilitychange', () => kur());
  g.addEventListener('focus', () => { if (!acik && g.matches(':focus-visible')) { oto = false; durum(); } });
  g.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') git(Math.round(hedef) - 1); else if (e.key === 'ArrowRight') git(Math.round(hedef) + 1); else if (e.key === 'Enter') ac(); else return; e.preventDefault(); });

  // Sürükleyip bırakınca hızına göre kayar; yandaki fotoğrafa basınca o ortaya gelir
  g.addEventListener('pointerdown', e => { if (e.button) return; tut = { x: e.clientX, pos, sx: e.clientX, st: e.timeStamp, v: 0, oynadi: false, i: kart.findIndex(k => k.el === e.target.closest('.galeri-item')) }; hiz = 0; kur(); });
  addEventListener('pointermove', e => {
    if (!tut) return; const dx = e.clientX - tut.x, a = w * .95;
    if (!tut.oynadi && Math.abs(dx) > 5) { tut.oynadi = true; g.classList.add('tutuldu'); }
    if (e.timeStamp > tut.st) { tut.v = .6 * tut.v + .4 * (tut.sx - e.clientX) / a / (e.timeStamp - tut.st) * 1000; tut.sx = e.clientX; tut.st = e.timeStamp; }
    if (tut.oynadi) { pos = tut.pos - dx / a; baslat(); }
  }, { passive: true });
  const birak = e => {
    if (!tut) return; const t = tut; tut = null; orta = false; g.classList.remove('tutuldu');
    if (t.oynadi) { const v = e.timeStamp - t.st > 90 ? 0 : t.v; hiz = v; let h = Math.round(pos + v * .22); const b = Math.round(t.pos), d = pos - t.pos; if (h === b && Math.abs(d) > .16) h = b + Math.sign(d); return git(h); }
    if (e.type === 'pointerup' && t.i >= 0) { const o = Math.round(uzak(t.i)); if (o) return git(Math.round(pos) + o); orta = true; }
    baslat(); kur();
  };
  addEventListener('pointerup', birak); addEventListener('pointercancel', birak);
  // Ortadaki fotoğrafa basınca tam ekran açılır; kapanınca galeri son bakılan fotoğrafta kalır
  const ac = () => { acik = true; kur(); buyut(kart.map(k => ({ src: k.img.src.replace('/galeri/', '/'), on: k.istendi ? k.img.src : '', w: 1080, h: 1920, alt: k.ad })), mod(Math.round(hedef)), { kart: i => { pos = hedef = i; hiz = 0; ciz(); return kart[i].el; }, son: () => { acik = false; kur(2000); } }); };
  g.addEventListener('click', () => { if (orta) { orta = false; ac(); } });
  let teker = 0;
  g.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); if (e.timeStamp - teker > 320 && Math.abs(e.deltaX) > 12) { teker = e.timeStamp; git(Math.round(hedef) + Math.sign(e.deltaX)); } }, { passive: false });

  new IntersectionObserver((e, io) => { if (!e.some(x => x.isIntersecting)) return; io.disconnect(); yakinda = true; yukle().then(() => bosta(sirada)); }, { rootMargin: '900px' }).observe(g);
  new IntersectionObserver(e => { gorunur = e[e.length - 1].isIntersecting; if (gorunur) baslat(); kur(); }, { threshold: .3 }).observe(g);
  new ResizeObserver(() => { olc(); ciz(); if (yakinda) yukle(); }).observe(g); olc(); ciz();
})();
