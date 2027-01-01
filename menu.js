// Menú de partida y menú de pausa: dónde empiezas, los ajustes por apartados y los créditos. El aspecto está en index.html (#menu y #pausa).
(() => {
  const P = $('#pausa'), C = $('#cred');
  /* ---- dónde empiezas ---- */
  // solo se mueve al muñeco en el menú y sin misión a medias; al volver al menú desde una partida, si no cambias de pueblo sigues donde estabas
  function mudate(v) { if (v == SALIDA.k) return; if (mis) { nota('Termina antes la misión', 3); return; } SALIDA.elige(v); if (est != 'menu') return; SALIDA.muda(); }
  if (TORR.nada) $('#m-sal [data-v=torralba]').remove(); if (HERR.nada) $('#m-sal [data-v=herreruela]').remove();
  eligeEn('#m-sal>div', mudate, () => SALIDA.k);
  /* ---- apartados ---- */
  let pes = lee('pes', 'graf'); const B = [...$('#p-pes').children], H = [...P.querySelectorAll('.pp')]; if (!B.some(b => b.dataset.v == pes)) pes = 'graf';
  const ver = v => { pes = v; guarda('pes', v); B.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v == v))); H.forEach(h => { h.hidden = h.dataset.p != v; h.scrollTop = 0; }); }; B.forEach(b => b.onclick = () => ver(b.dataset.v)); ver(pes);
  const DICE_G = { auto: 'Se ajusta solo a tu aparato', normal: 'El aspecto de siempre', alto: 'Más nitidez y sombras más finas', ultra: 'Lo máximo, para ordenadores potentes', bateria: 'Como Normal, con menos imágenes por segundo' };
  const cuentaG = () => { $('#o-graf-x').textContent = DICE_G[CALIDAD.modo] || ''; }; $('#o-graf').addEventListener('click', cuentaG); cuentaG();
  /* ---- los ajustes, desde el menú ---- */
  const suelto = v => { $('#p-tit').textContent = v ? 'Ajustes' : 'En pausa'; $('#p-vuelve').hidden = !v; for (const b of P.querySelectorAll('.ml button:not(#p-vuelve)')) b.classList.toggle('fuera', v); };
  $('#b-ajustes').onclick = () => { audio(); suelto(true); HAB.pinta($('#p-hab')); [...$('#o-hora').children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v == op.hora))); $('#p-est').textContent = ''; P.hidden = false; };
  const vuelve = () => { P.hidden = true; suelto(false); }; $('#p-vuelve').onclick = vuelve;
  /* ---- créditos ---- */
  $('#b-cred').onclick = () => { C.hidden = false; }; $('#cr-fin').onclick = () => { C.hidden = true; };
  addEventListener('keydown', e => { if (e.key != 'Escape' || document.body.dataset.est != 'menu') return; if (!C.hidden) C.hidden = true; else if (!P.hidden && !$('#p-vuelve').hidden) vuelve(); });
})();
