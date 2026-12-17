(() => {
  // Título: cada palavra sobe em sequência
  const h1 = document.querySelector('[data-titulo]');
  h1.innerHTML = h1.textContent.trim().split(/\s+/).map((p, i) =>
    `<span class="palavra"><span style="animation-delay:${0.75 + i * 0.12}s">${p}</span></span>`).join(' ');

  // Capítulos: troca a foto fixa conforme o texto entra na tela
  const figuras = document.querySelectorAll('.palco figure');
  const passos = document.querySelectorAll('.passo');
  const num = document.getElementById('cap-num'), barra = document.getElementById('cap-barra');
  const ativar = i => {
    passos.forEach((p, k) => p.classList.toggle('ativo', k === i));
    figuras.forEach((f, k) => f.classList.toggle('ativa', k === i));
    num.textContent = String(i + 1).padStart(2, '0');
    barra.style.transform = `scaleX(${(i + 1) / passos.length})`;
  };
  const obsPasso = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && ativar(+e.target.dataset.passo)),
    { rootMargin: '-45% 0px -45% 0px' });
  passos.forEach(p => obsPasso.observe(p));
  ativar(0);

  // Elementos que aparecem ao entrar na tela (cards em cascata)
  const obsRevelar = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('visivel'); obsRevelar.unobserve(e.target);
  }), { threshold: 0.2 });
  document.querySelectorAll('.revelar').forEach(el => obsRevelar.observe(el));
  document.querySelectorAll('.card').forEach((el, i) => { el.style.transitionDelay = `${i * 0.15}s`; obsRevelar.observe(el); });

  // Barra de progresso + palavras que acendem conforme a rolagem
  const prog = document.getElementById('progresso');
  const secPal = document.getElementById('palavras');
  const linhas = secPal.querySelectorAll('.linha'), final = secPal.querySelector('.final');
  let pedido = false;
  const atualizar = () => {
    pedido = false;
    const doc = document.documentElement;
    prog.style.transform = `scaleX(${doc.scrollTop / (doc.scrollHeight - innerHeight || 1)})`;
    const r = secPal.getBoundingClientRect();
    const t = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
    const n = Math.floor(t * (linhas.length + 1.2));
    linhas.forEach((l, i) => l.classList.toggle('acesa', i < n));
    final.classList.toggle('acesa', n > linhas.length);
  };
  addEventListener('scroll', () => { if (!pedido) { pedido = true; requestAnimationFrame(atualizar); } }, { passive: true });
  addEventListener('resize', atualizar);
  atualizar();
})();
