// Partido arcade en la pista de fútbol sala de la calle Ferial.
(() => {
  if (window.FUTBOL) return;

  const pista = PISTAS.L.find(q => q.id == 'futsal');
  if (!pista) {
    console.error('[FUTBOL] No se ha encontrado la pista futsal');
    return;
  }

  const LOCAL = 0, VISITANTE = 1, RETROCESO_PORTERIA = 2;
  const estado = {
    activo: false,
    pelota: null,
    rivales: [],
    marcador: [0, 0],
    goles: 3,
    modo: 'partido',
    premio: 0,
    penalti: null,
    fin: false,
    mensaje: '',
    tMensaje: 0,
    tSaque: 0
  };
  const visual = { grupo: null, porteria: [], hud: null, configuracion: null };
  const P = (a, b) => {
    const [x, z] = PISTAS.p(a, b);
    return { x, z, y: PISTAS.y(pista, a, b) };
  };
  const local = (x, z) => PISTAS.a(x, z);
  const campo = (a, b) => Math.abs(a - pista.bx) <= pista.hx && Math.abs(b - pista.bz) <= pista.hz;
  const enCampo = (x, z) => {
    const [a, b] = local(x, z);
    return campo(a, b);
  };
  const avisa = (t, s = 2.4) => {
    estado.mensaje = t;
    estado.tMensaje = s;
    nota(t, s);
  };
  const material = (c, transparente = false) => new THREE.MeshLambertMaterial({
    color: c,
    transparent: transparente,
    opacity: transparente ? .75 : 1
  });

  function pieza(g, w, h, d, x, y, z, m) {
    const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    q.position.set(x, y, z);
    q.castShadow = true;
    q.receiveShadow = true;
    g.add(q);
    return q;
  }

  function creaPorteria(a, lado) {
    const q = P(a, pista.bz);
    const g = new THREE.Group();
    const blanco = material('#f4f1e5');
    const red = material('#dfe5dd', true);
    const ancho = 3.05, altoG = 1.58, fondo = .9, barra = .1;
    pieza(g, barra, altoG, barra, 0, altoG / 2, -ancho / 2, blanco);
    pieza(g, barra, altoG, barra, 0, altoG / 2, ancho / 2, blanco);
    pieza(g, barra, altoG, ancho + barra, 0, altoG, 0, blanco);
    pieza(g, .05, .05, ancho, lado * fondo, .025, 0, red);
    pieza(g, fondo, .05, .05, lado * fondo / 2, .025, -ancho / 2, red);
    pieza(g, fondo, .05, .05, lado * fondo / 2, .025, ancho / 2, red);
    pieza(g, .05, altoG, .05, lado * fondo, altoG / 2, -ancho / 2, red);
    pieza(g, .05, altoG, .05, lado * fondo, altoG / 2, ancho / 2, red);
    pieza(g, .04, .04, ancho, lado * fondo, altoG, 0, red);
    g.position.set(q.x, q.y, q.z);
    g.rotation.y = PISTAS.r;
    E.add(g);
    visual.porteria.push(g);
  }

  function creaVisual() {
    visual.grupo = new THREE.Group();
    E.add(visual.grupo);
    const q = P(0, pista.bz);
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(.22, 16, 10),
      new THREE.MeshLambertMaterial({ color: '#f7f1df' })
    );
    ball.castShadow = true;
    ball.receiveShadow = true;
    E.add(ball);
    estado.pelota = { m: ball, x: q.x, y: q.y + .23, z: q.z, vx: 0, vy: 0, vz: 0 };
  }

  function creaHUD() {
    if (visual.hud) return;
    const css = document.createElement('style');
    css.id = 'futbol-css';
    css.textContent = '#futbol-hud{position:absolute;left:50%;top:calc(12px + var(--sa));transform:translateX(-50%);padding:6px 14px;background:#1b1715d9;color:#f7efdf;font:700 22px "Barlow Semi Condensed",Arial,sans-serif;text-align:center;pointer-events:none;z-index:3}#futbol-hud small{display:block;font-size:13px;font-weight:600;opacity:.85}';
    document.head.append(css);
    visual.hud = document.createElement('div');
    visual.hud.id = 'futbol-hud';
    visual.hud.hidden = true;
    document.querySelector('#todo').append(visual.hud);
  }

  function creaConfiguracion() {
    if (visual.configuracion) return;
    const css = document.createElement('style');
    css.id = 'futbol-config-css';
    css.textContent = '#futbol-config{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);min-width:260px;padding:18px;background:#1b1715f2;color:#f7efdf;text-align:center;font:600 18px Arial,sans-serif;z-index:8;box-shadow:0 4px 18px #0008}#futbol-config h2{margin:0 0 8px;font-size:24px}#futbol-config p{margin:8px 0 14px}#futbol-config button{margin:4px;padding:8px 14px;border:0;background:#3f86c4;color:#fff;font:700 17px Arial,sans-serif;cursor:pointer}#futbol-config button small{font-size:12px;opacity:.8}#futbol-config .cancelar{background:#665b54}';
    document.head.append(css);
    visual.configuracion = document.createElement('div');
    visual.configuracion.id = 'futbol-config';
    visual.configuracion.hidden = true;
    visual.configuracion.innerHTML = '<h2>Partido de fútbol sala</h2><p>¿A cuántos goles quieres jugar?</p><div class="goles"></div><button class="cancelar">Cancelar</button>';
    document.querySelector('#todo').append(visual.configuracion);
    const botones = visual.configuracion.querySelector('.goles');
    for (const goles of [0, 1, 2]) {
      const premio = { 0: 10, 1: 10, 2: 22 }[goles];
      const b = document.createElement('button');
      b.innerHTML = goles == 0 ? '<small>(0)</small> Tanda de penaltis · premio 10 €' : `<small>(${goles})</small> ${goles} ${goles == 1 ? 'gol' : 'goles'} · premio ${premio} €`;
      b.disabled = J.din < 10;
      b.onclick = () => {
        if (J.din < 10) return nota('Necesitas 10 € para inscribirte', 3);
        visual.configuracion.hidden = true;
        gana(-10);
        if (goles == 0) comienzaPenaltis();
        else comienza(goles, premio);
      };
      botones.append(b);
    }
    visual.configuracion.querySelector('.cancelar').onclick = () => {
      visual.configuracion.hidden = true;
    };
  }

  function pintaHUD() {
    if (!visual.hud) return;
    visual.hud.hidden = !estado.activo;
    if (!estado.activo) return;
    const mensaje = estado.tMensaje > 0 ? estado.mensaje : estado.modo == 'penaltis' ? 'K o clic: lanzar · después te toca parar' : `K o clic: chutar · primero a ${estado.goles} ${estado.goles == 1 ? 'gol' : 'goles'}`;
    visual.hud.innerHTML = `<b>${estado.marcador[LOCAL]} - ${estado.marcador[VISITANTE]}</b><small>${mensaje}</small>`;
  }

  function creaRivales() {
    const q = P(8, pista.bz);
    const e = nuevoActor('ami', 'galgo1', q.x, q.z, {
      arma: null,
      vida: 100,
      intocable: true,
      fijo: true,
      futbol: true,
      equipo: VISITANTE,
      rol: 'jugador',
      vx: 0,
      vz: 0,
      futbolGolpe: 0
    });
    e.guion = () => {};
    estado.rivales = [e];
  }

  function limpiaRivales() {
    for (const e of estado.rivales) if (!e.fuera) quitaActor(e);
    estado.rivales = [];
  }

  function colocaPelota() {
    const q = P(0, pista.bz);
    Object.assign(estado.pelota, { x: q.x, y: q.y + .23, z: q.z, vx: 0, vy: 0, vz: 0 });
    estado.tSaque = reloj + 1;
  }

  function colocaPelotaPenalti(lado) {
    const linea = pista.bx + lado * (pista.hx - RETROCESO_PORTERIA);
    const a = linea - lado * 6;
    const q = P(a, pista.bz);
    Object.assign(estado.pelota, { x: q.x, y: q.y + .23, z: q.z, vx: 0, vy: 0, vz: 0 });
    estado.tSaque = reloj + .7;
    J.x = P(a - lado * 3.8, pista.bz).x;
    J.z = P(a - lado * 3.8, pista.bz).z;
    J.a = PISTAS.r + lado * Math.PI / 2;
    if (window.OSL && OSL.mira) OSL.mira(J.a, -.2);
    const e = estado.rivales[0];
    if (e) {
      e.x = P(linea - lado * .2, pista.bz).x;
      e.z = P(linea - lado * .2, pista.bz).z;
      e.a = PISTAS.r - lado * Math.PI / 2;
      e.vx = e.vz = e.v = 0;
      sincronizaActor(e);
    }
  }

  function sincronizaActor(actor) {
    if (!actor || !actor.m) return;
    actor.m.position.set(actor.x, alto(actor.x, actor.z), actor.z);
    actor.m.rotation.y = actor.a;
  }

  function colocaJugadorPortero(lado) {
    const q = P(pista.bx - lado * (pista.hx - RETROCESO_PORTERIA + .2) + lado * 1.2, pista.bz);
    J.x = q.x;
    J.z = q.z;
    J.a = PISTAS.r + lado * Math.PI / 2;
    if (window.OSL && OSL.mira) OSL.mira(J.a, -.45);
  }

  function colocaJugadores() {
    const posiciones = [[8, pista.bz]];
    for (let i = 0; i < estado.rivales.length; i++) {
      const q = P(...posiciones[i]);
      Object.assign(estado.rivales[i], { x: q.x, z: q.z, a: PISTAS.r - Math.PI / 2, v: 0, muerto: 0, fuera: false });
      sincronizaActor(estado.rivales[i]);
    }
    const q = P(-8, pista.bz);
    J.x = q.x;
    J.y = q.y;
    J.z = q.z;
    J.a = PISTAS.r + Math.PI / 2;
    J.m.position.set(J.x, J.y, J.z);
    J.m.rotation.y = J.a;
    if (window.OSL && OSL.mira) OSL.mira(J.a, -.12);
  }

  function limpia() {
    estado.activo = false;
    estado.fin = false;
    punto.oculto = false;
    limpiaRivales();
    if (estado.pelota) {
      E.remove(estado.pelota.m);
      estado.pelota = null;
    }
    visual.porteria.forEach(q => E.remove(q));
    visual.porteria.length = 0;
    if (visual.grupo) {
      E.remove(visual.grupo);
      visual.grupo = null;
    }
    pintaHUD();
  }

  function termina() {
    estado.fin = true;
    const ganado = estado.marcador[LOCAL] > estado.marcador[VISITANTE];
    estado.mensaje = ganado ? '¡Has ganado!' : 'Partido terminado';
    if (mis) {
      mis.tit = ganado ? 'Ganado' : 'Perdido';
      mis.sub = ganado ? '+20 €' : '-10 €';
    }
    if (ganado) gana(20);
    avisa(estado.mensaje, 4);
  }

  function gol(equipo) {
    estado.marcador[equipo]++;
    const texto = equipo == LOCAL ? '¡GOOOL! Has marcado' : 'Gol del rival';
    avisa(`${texto} · ${estado.marcador[LOCAL]} - ${estado.marcador[VISITANTE]}`, 2.6);
    if (estado.marcador[equipo] >= estado.goles) return termina();
    colocaPelota();
    colocaJugadores();
  }

  function muevePelota(dt) {
    const b = estado.pelota;
    if (!b || estado.fin || reloj < estado.tSaque) return;
    b.vy -= 12 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    b.vx *= Math.exp(-dt * 1.25);
    b.vz *= Math.exp(-dt * 1.25);
    const [a, lateral] = local(b.x, b.z);
    const ySuelo = PISTAS.y(pista, a, lateral) + .23;
    if (b.y < ySuelo) {
      b.y = ySuelo;
      if (Math.abs(b.vy) > 1.1) b.vy *= -.45;
      else b.vy = 0;
    }
    if (Math.abs(lateral - pista.bz) > pista.hz - .25) {
      const q = lateral < pista.bz ? pista.bz - pista.hz + .25 : pista.bz + pista.hz - .25;
      const w = P(a, q);
      b.x = w.x;
      b.z = w.z;
      const va = b.vx * PISTAS.ux + b.vz * PISTAS.uz;
      const vb = (-b.vx * PISTAS.uz + b.vz * PISTAS.ux) * -.55;
      b.vx = va * PISTAS.ux - vb * PISTAS.uz;
      b.vz = va * PISTAS.uz + vb * PISTAS.ux;
    }
    if (estado.modo == 'penaltis') {
      const p = estado.penalti;
      const portero = p && p.pendienteTipo == 'ia' ? J : estado.rivales[0];
      if (p && p.pendiente && portero && Math.hypot(b.x - portero.x, b.z - portero.z) < .58 && b.y < 1.45) {
        b.vx = b.vy = b.vz = 0;
        p.parada = true;
      }
      b.m.position.set(b.x, b.y, b.z);
      b.m.rotation.x += b.vz * dt * 2;
      b.m.rotation.z -= b.vx * dt * 2;
      return;
    }
    if (a < pista.bx - pista.hx + RETROCESO_PORTERIA && Math.abs(lateral - pista.bz) < 2.15) return gol(VISITANTE);
    if (a > pista.bx + pista.hx - RETROCESO_PORTERIA && Math.abs(lateral - pista.bz) < 2.15) return gol(LOCAL);
    if (a < pista.bx - pista.hx || a > pista.bx + pista.hx) {
      const q = Math.max(pista.bx - pista.hx + .3, Math.min(pista.bx + pista.hx - .3, a));
      const w = P(q, lateral);
      b.x = w.x;
      b.z = w.z;
      const va = (b.vx * PISTAS.ux + b.vz * PISTAS.uz) * -.55;
      const vb = -b.vx * PISTAS.uz + b.vz * PISTAS.ux;
      b.vx = va * PISTAS.ux - vb * PISTAS.uz;
      b.vz = va * PISTAS.uz + vb * PISTAS.ux;
    }
    b.m.position.set(b.x, b.y, b.z);
    b.m.rotation.x += b.vz * dt * 2;
    b.m.rotation.z -= b.vx * dt * 2;
  }

  function golpeaPelota(x, z, fuerza, haciaA, lateralDelta = 0) {
    const b = estado.pelota;
    const [a, lateral] = local(b.x, b.z);
    const q = P(a + haciaA, lateral + lateralDelta);
    const dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz) || 1;
    b.vx = dx / d * fuerza + (Math.random() - .5) * .8;
    b.vz = dz / d * fuerza + (Math.random() - .5) * .8;
    b.vy = 1.8;
  }

  function chutaJugador() {
    const b = estado.pelota;
    const [a, lateral] = local(b.x, b.z);
    const objetivo = pista.bx + pista.hx - RETROCESO_PORTERIA;
    const vistaX = Math.sin(camY), vistaZ = Math.cos(camY);
    const vistaLateral = -vistaX * PISTAS.uz + vistaZ * PISTAS.ux;
    const desvio = lim(vistaLateral * 3.6, -2.2, 2.2);
    golpeaPelota(J.x, J.z, 15, objetivo - a, desvio);
    avisa('¡Chut!', .55);
  }

  function controlaJugador() {
    if (!estado.activo || !estado.pelota || estado.fin || reloj < estado.tSaque) return;
  }

  function mueveRivales(dt) {
    const b = estado.pelota;
    if (!b || estado.fin || estado.modo == 'penaltis' || reloj < estado.tSaque) return;
    for (const e of estado.rivales) {
      const [a, lateral] = local(e.x, e.z);
      const [ba, bb] = local(b.x, b.z);
      const velocidadA = b.vx * PISTAS.ux + b.vz * PISTAS.uz;
      const velocidadB = -b.vx * PISTAS.uz + b.vz * PISTAS.ux;
      const objetivoA = lim(ba + velocidadA * .35, pista.bx - pista.hx + 1, pista.bx + pista.hx - 1);
      const objetivoB = lim(bb + velocidadB * .35, pista.bz - pista.hz + 1, pista.bz + pista.hz - 1);
      const q = P(objetivoA, objetivoB);
      const dx = q.x - e.x, dz = q.z - e.z, d = Math.hypot(dx, dz);
      const maxV = 4.6;
      const ax = d > .7 ? dx / d * 18 : 0;
      const az = d > .7 ? dz / d * 18 : 0;
      e.vx = (e.vx + ax * dt) * Math.exp(-dt * 4.5);
      e.vz = (e.vz + az * dt) * Math.exp(-dt * 4.5);
      const v = Math.hypot(e.vx, e.vz);
      if (v > maxV) {
        e.vx *= maxV / v;
        e.vz *= maxV / v;
      }
      e.x += e.vx * dt;
      e.z += e.vz * dt;
      e.v = Math.hypot(e.vx, e.vz);
      if (e.v > .1) e.a = Math.atan2(e.vx, e.vz);
      if (Math.hypot(e.x - b.x, e.z - b.z) < 1.25 && Math.abs(b.y - (alto(e.x, e.z) + .23)) < .8) {
        if (reloj > e.futbolGolpe) {
          const objetivo = pista.bx - pista.hx + 1;
          const desvio = lim((local(J.x, J.z)[1] - pista.bz) * .25, -2.5, 2.5);
          golpeaPelota(e.x, e.z, 8.5, objetivo - ba, desvio);
          e.futbolGolpe = reloj + 1.1;
        }
      }
      if (!campo(...local(e.x, e.z))) {
        const s = P(Math.max(pista.bx - pista.hx + 1, Math.min(pista.bx + pista.hx - 1, a)), pista.bz);
        e.x = s.x;
        e.z = s.z;
      }
    }
  }

  function* partido() {
    while (!estado.fin) yield;
    return 0;
  }

  function abreConfiguracion() {
    if (estado.activo) return;
    if (mis) return nota('Termina primero la actividad actual', 3);
    creaConfiguracion();
    visual.configuracion.hidden = false;
  }

  function comienza(goles, premio) {
    if (estado.activo) return;
    if (mis) return nota('Termina primero la actividad actual', 3);
    trabajo('Partido de fútbol sala', partido);
    estado.activo = true;
    estado.modo = 'partido';
    estado.premio = premio;
    estado.goles = goles;
    estado.marcador = [0, 0];
    estado.fin = false;
    estado.mensaje = `K para chutar · primero a ${goles} ${goles == 1 ? 'gol' : 'goles'}`;
    punto.oculto = true;
    punto.m.visible = false;
    creaHUD();
    creaVisual();
    creaRivales();
    colocaPelota();
    colocaJugadores();
    mis.fin = limpia;
    avisa('¡Empieza el partido!', 2.5);
  }

  function comienzaPenaltis() {
    if (estado.activo) return;
    if (mis) return nota('Termina primero la actividad actual', 3);
    trabajo('Tanda de penaltis', partido);
    estado.activo = true;
    estado.modo = 'penaltis';
    estado.premio = 10;
    estado.marcador = [0, 0];
    estado.goles = 2;
    estado.fin = false;
    estado.penalti = { turno: 'jugador', lado: 1, ronda: 0, lanzamientos: 0, pendiente: 0, objetivo: 0 };
    estado.mensaje = 'K o clic: lanzar · marca 2 de 3';
    punto.oculto = true;
    punto.m.visible = false;
    creaHUD();
    creaVisual();
    creaRivales();
    colocaPelotaPenalti(1);
    mis.fin = limpia;
    avisa('¡Tanda de penaltis!', 2.5);
  }

  function resuelvePenalti(marca) {
    const p = estado.penalti;
    if (!p || estado.fin) return;
    if (p.turno == 'jugador') {
      if (marca) estado.marcador[LOCAL]++;
      p.turno = 'ia';
      p.lado = 1;
      const lado = 1;
      colocaPelotaPenalti(1);
      colocaJugadorPortero(-1);
      const e = estado.rivales[0], linea = pista.bx + (pista.hx - RETROCESO_PORTERIA), a = linea - 6;
      const q = P(a - lado * 3, pista.bz);
      e.x = q.x;
      e.z = q.z;
      e.a = PISTAS.r + lado * Math.PI / 2;
      sincronizaActor(e);
      p.pendienteTipo = 'ia_espera';
      p.iaObjetivo = P(a, pista.bz);
      p.pendiente = reloj + 2;
      p.parada = false;
      avisa(marca ? '¡Penalti dentro! La IA lanzará en 2' : '¡Fallaste! La IA lanzará en 2', 1.2);
      return;
    }
    if (marca) estado.marcador[VISITANTE]++;
    p.lanzamientos++;
    p.ronda++;
    const restantes = 3 - p.ronda;
    if (estado.marcador[LOCAL] >= 2 || estado.marcador[VISITANTE] >= 2 || p.ronda >= 3) {
      if (estado.marcador[LOCAL] > estado.marcador[VISITANTE]) termina();
      else if (estado.marcador[VISITANTE] > estado.marcador[LOCAL]) termina();
      else {
        estado.mensaje = 'Empate en la tanda';
        termina();
      }
      return;
    }
    p.turno = 'jugador';
    p.lado = 1;
    p.parada = false;
    colocaPelotaPenalti(1);
    avisa(marca ? 'La IA ha marcado · vuelve a lanzar' : '¡Parada! Vuelve a lanzar', 1.2);
  }

  function chutaPenalti() {
    const p = estado.penalti, b = estado.pelota;
    if (!p || p.turno != 'jugador' || p.pendiente || reloj < estado.tSaque) return;
    const [a, lateral] = local(b.x, b.z);
    const objetivo = pista.bx + pista.hx - RETROCESO_PORTERIA;
    const vistaX = Math.sin(camY), vistaZ = Math.cos(camY);
    const vistaLateral = -vistaX * PISTAS.uz + vistaZ * PISTAS.ux;
    const desvio = lim(vistaLateral * 3.6, -1.35, 1.35);
    p.objetivo = lateral + desvio;
    p.pendiente = reloj + 1.1;
    p.pendienteTipo = 'jugador';
    p.parada = false;
    golpeaPelota(J.x, J.z, 14, objetivo - a, desvio);
    avisa('¡Lanzamiento!', .7);
  }

  function paraPenalti() {
    const p = estado.penalti;
    if (!p || p.turno != 'ia' || p.pendienteTipo != 'ia') return;
    if (p.pendienteTipo != 'ia') return;
    p.pendiente = 0;
    p.parada = true;
    resuelvePenalti(false);
    p.pendienteTipo = '';
  }

  function actualizaPenaltis(dt) {
    const p = estado.penalti;
    if (!p) return;
    if (p.pendienteTipo == 'ia_espera') {
      const restante = Math.max(0, p.pendiente - reloj);
      const cuenta = Math.ceil(restante);
      estado.mensaje = `La IA lanzará en ${cuenta}`;
      estado.tMensaje = .25;
      if (restante > 0) return;
      p.pendienteTipo = 'ia_carrera';
      p.pendiente = 0;
      estado.mensaje = '¡0! La IA lanza';
      estado.tMensaje = .7;
    }
    if (p.pendienteTipo == 'ia_carrera') {
      const e = estado.rivales[0], b = estado.pelota;
      if (!e || !b) return;
      const dx = b.x - e.x, dz = b.z - e.z, d = Math.hypot(dx, dz);
      if (d > .65) {
        const v = Math.min(4.8, d * 2.5);
        e.x += dx / d * v * dt;
        e.z += dz / d * v * dt;
        e.v = v;
        e.a = Math.atan2(dx, dz);
        sincronizaActor(e);
        return;
      }
        const [a, lateral] = local(b.x, b.z);
        const lado = 1;
      p.objetivo = pista.bz + (Math.random() < .5 ? -1.25 : 1.25);
        golpeaPelota(e.x, e.z, 13, pista.bx + (pista.hx - RETROCESO_PORTERIA) - a, p.objetivo - lateral);
      p.pendienteTipo = 'ia';
      p.pendiente = reloj + 1.1;
      avisa('¡Lanza la IA! K o clic para intentar parar', 1.2);
      return;
    }
    if (!p.pendiente || reloj < p.pendiente) return;
    const [a] = local(estado.pelota.x, estado.pelota.z);
    const linea = pista.hx - RETROCESO_PORTERIA;
    const haEntrado = a >= pista.bx + linea;
    const marca = !p.parada && haEntrado && estado.pelota.y < 2.1;
    p.pendiente = 0;
    const tipo = p.pendienteTipo;
    resuelvePenalti(marca);
    if (tipo == 'ia') p.pendienteTipo = '';
  }

  function actualiza(dt) {
    if (!estado.activo) return;
    estado.tMensaje = Math.max(0, estado.tMensaje - dt);
    if (estado.modo == 'penaltis') actualizaPenaltis(dt);
    controlaJugador();
    mueveRivales(dt);
    muevePelota(dt);
    pintaHUD();
  }

  const extras0 = extras;
  extras = dt => {
    extras0(dt);
    actualiza(dt);
  };

  addEventListener('keydown', e => {
    if (visual.configuracion && !visual.configuracion.hidden && /^Digit[0-2]$/.test(e.code)) {
      e.preventDefault();
      visual.configuracion.querySelectorAll('.goles button')[Number(e.code.slice(-1))].click();
      return;
    }
    if (!estado.activo || e.repeat) return;
    if (e.code == 'Escape') {
      e.preventDefault();
      termina();
      return;
    }
    if (estado.fin || e.code != 'KeyK') return;
    e.preventDefault();
    const b = estado.pelota;
    if (!b || J.coche || reloj < estado.tSaque) return;
    if (estado.modo == 'penaltis') {
      if (estado.penalti.turno == 'ia') paraPenalti();
      else chutaPenalti();
    }
    else if (Math.hypot(J.x - b.x, J.z - b.z) < 2.25) chutaJugador();
  });

  addEventListener('mousedown', e => {
    if (e.button != 0 || !estado.activo || estado.fin || J.coche || reloj < estado.tSaque) return;
    const b = estado.pelota;
    if (estado.modo == 'penaltis') {
      e.preventDefault();
      if (estado.penalti.turno == 'ia') paraPenalti();
      else chutaPenalti();
    } else if (b && Math.hypot(J.x - b.x, J.z - b.z) < 2.25) {
      e.preventDefault();
      chutaJugador();
    }
  });

  const santi = PUNTOS.find(p => p.id == 'santi');
  const q = santi ? P(-24.2, 4.2) : P(pista.bx, pista.bz);
  const punto = {
    id: 'futbol_sala',
    n: 'Campo de fútbol sala',
    ic: 'F',
    c: '#3f86c4',
    x: q.x,
    z: q.z,
    txt: 'Jugar un partido',
    f: abreConfiguracion
  };
  punto.oculto = false;
  punto.futbol = true;
  punto.m = senal(punto, 1.4);
  PUNTOS.push(punto);
  creaHUD();
  creaConfiguracion();
  window.FUTBOL = { inicia: abreConfiguracion, termina: () => estado.activo && termina(), estado };
})();
