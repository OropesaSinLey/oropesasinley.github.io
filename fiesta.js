// Felicitación de Año Nuevo: solo el 1 de enero, según el reloj de cada aparato, y una sola vez en cada aparato. En el menú, y en grande con fuegos artificiales al empezar a jugar.
(() => {
  const toca = () => { const d = new Date(); return d.getMonth() == 0 && d.getDate() == 1; }; let puesto = false, dicho = lee('fiesta', 0) == new Date().getFullYear(), t = 0;
  function mira() { if (!toca()) return; const d = new Date().getFullYear();
    if (!puesto && !dicho) { puesto = true; const l = document.querySelector('#menu .lema'); if (l) { l.textContent = `¡Feliz Año Nuevo ${d}, Oropesa!`; l.style.color = 'var(--sol)'; l.style.fontWeight = '700'; } }
    if (dicho || est != 'juego' || mis || J.muerto || estrellas || GRAFICA.interior || window.BATALLA && BATALLA.viva) { t = 0; return; }
    if (++t < 4) return; dicho = true; guarda('fiesta', d); { const l = document.querySelector('#menu .lema'); if (l) l.textContent = ''; } aviso('¡Feliz Año Nuevo!', `Bienvenido al ${d}, Oropesa`, 'bien'); [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => pitido(f, .24, i*.15, 'triangle', .08));
    const tira = () => { if (est != 'juego' || GRAFICA.interior) return; const P = pos(), a = camY+(Math.random()-.5)*.9; fuegos(P.x+Math.sin(a)*34, P.z+Math.cos(a)*34, 7); }; for (let i = 0; i < 5; i++) setTimeout(tira, 300+i*2600); }
  setInterval(mira, 1000); mira();
})();
