// Núcleo rápido (v38). Se carga justo después de three.js. No cambia nada de lo que se ve: hace el mismo trabajo con menos cuentas.
(() => {
  // Math.hypot es muy lenta en todos los navegadores y además crea basura en cada llamada; el juego la usa miles de veces por fotograma
  const lenta = Math.hypot, raiz = Math.sqrt;
  Math.hypot = function (a, b, c) { const n = arguments.length; return n === 2 ? raiz(a*a+b*b) : n === 3 ? raiz(a*a+b*b+c*c) : lenta.apply(Math, arguments); };

  // Matrices de la escena. three.js las rehacía todas en cada fotograma, también las de lo que está escondido o no se ha movido.
  // Aquí se salta lo escondido (se pone al día en cuanto vuelve a verse) y lo que sigue igual que en el fotograma anterior.
  let vuelta = 0, hechas = 0;
  const igual = (o, e) => { const p = o.position, q = o.quaternion, s = o.scale; return e[0] === p.x && e[1] === p.y && e[2] === p.z && e[3] === q._x && e[4] === q._y && e[5] === q._z && e[6] === q._w && e[7] === s.x && e[8] === s.y && e[9] === s.z; };
  const apunta = (o, e) => { const p = o.position, q = o.quaternion, s = o.scale; e[0] = p.x; e[1] = p.y; e[2] = p.z; e[3] = q._x; e[4] = q._y; e[5] = q._z; e[6] = q._w; e[7] = s.x; e[8] = s.y; e[9] = s.z; };
  // (v42) en los grupos grandes, lo que está fijo y ya tiene su sitio calculado no se vuelve a repasar en cada fotograma; la lista se rehace a menudo por si algo cambia
  let raizE = null; const vivos = o => { if (o._nv !== o.children.length || --o._turno < 0) { o._nv = o.children.length; o._turno = 40; o._vivos = o.children.filter(c => c.matrixAutoUpdate || c.children.length || c._padre !== o || c._atras === true || c.matrixWorldNeedsUpdate || c.isSkinnedMesh || (c.updateMatrixWorld !== normal && c.updateMatrixWorld !== piel)); } return o._vivos; };
  function pon(o, padre, forzar) {
    if (!o.visible) { o._atras = true; return; }
    let cambia = forzar || o._atras === true || o.matrixWorldNeedsUpdate || o._padre !== padre;
    if (o.matrixAutoUpdate) { const e = o._ult || (o._ult = new Float64Array(10).fill(NaN)); if (!igual(o, e)) { apunta(o, e); o.updateMatrix(); cambia = true; } }
    if (cambia) { hechas++; o._atras = false; o._padre = padre; if (o.matrixWorldAutoUpdate) { if (padre === null) o.matrixWorld.copy(o.matrix); else o.matrixWorld.multiplyMatrices(padre.matrixWorld, o.matrix); } o.matrixWorldNeedsUpdate = false; }
    if (cambia && o.isSkinnedMesh) { if (o.bindMode === 'attached') o.bindMatrixInverse.copy(o.matrixWorld).invert(); else o.bindMatrixInverse.copy(o.bindMatrix).invert(); }
    let h = o.children; if (h.length > 24 && !cambia && o !== raizE) h = vivos(o); for (let i = 0, n = h.length; i < n; i++) { const c = h[i]; if (c.updateMatrixWorld !== normal && c.updateMatrixWorld !== piel && c.visible) { c.updateMatrixWorld(cambia || c._atras === true); c._atras = false; } else pon(c, o, cambia); }
  }
  const normal = THREE.Object3D.prototype.updateMatrixWorld, piel = THREE.SkinnedMesh.prototype.updateMatrixWorld;
  // al sacar una pieza de su sitio se olvida de quién colgaba: si vuelve, se recoloca
  const saca = THREE.Object3D.prototype.remove; THREE.Object3D.prototype.remove = function (...L) { this._nv = -1; for (const o of L) if (o) o._padre = undefined; return saca.apply(this, L); };
  const mete = THREE.Object3D.prototype.add; THREE.Object3D.prototype.add = function () { this._nv = -1; return mete.apply(this, arguments); };
  /* (v42) Un objeto fijo hecho de muchas piezas con el mismo material se suelda: una sola orden por material en vez de una por pieza (y en las cajas con
     letrero, una por cara). Solo se sueldan piezas opacas, sin hijos y que nadie va a mover. */
  function suelda(g) { g.updateMatrix(); const P = new Map(), M = new THREE.Matrix3(), v = new THREE.Vector3(); for (const m of [...g.children]) { if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m.isBatchedMesh || m.children.length || !m.visible || m.customDepthMaterial || m.morphTargetInfluences) continue; const L = [].concat(m.material), G = m.geometry; if (L.some(q => q.transparent) || !G.index || Object.values(G.attributes).some(a => a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute) || G.drawRange.count !== Infinity) continue; m.updateMatrix(); if (m.matrix.determinant() < 0) continue;
      const T = Array.isArray(m.material) ? G.groups.map(q => [L[q.materialIndex], q.start, q.count]) : [[m.material, 0, G.index.count]], at = Object.keys(G.attributes).sort(); for (const [mt, s, n] of T) { const k = [mt.uuid, m.castShadow, m.receiveShadow, m.renderOrder, m.layers.mask, at.map(a => a+G.attributes[a].itemSize+G.attributes[a].normalized+G.attributes[a].array.constructor.name)].join('|'); let q = P.get(k); if (!q) P.set(k, q = { mt, m, at, L: [] }); q.L.push([m, s, n]); } m._suelta = true; }
    const quita = g.children.filter(m => m._suelta); if (quita.length < 2 && !quita.some(m => Array.isArray(m.material))) { quita.forEach(m => { delete m._suelta; }); return g; } for (const m of quita) g.remove(m);
    for (const { mt, m: m0, at, L } of P.values()) { const D = {}, I = []; for (const a of at) D[a] = []; let b = 0; for (const [m, s, n] of L) { const G = m.geometry, X = G.index, U = new Map(); M.getNormalMatrix(m.matrix); for (let i = s; i < s+n; i++) { const w = X.getX(i); let u = U.get(w); if (u == null) { U.set(w, u = b++); for (const a of at) { const A = G.attributes[a], z = A.itemSize; if (a === 'position' || a === 'normal') { v.fromBufferAttribute(A, w); a === 'position' ? v.applyMatrix4(m.matrix) : v.applyMatrix3(M).normalize(); D[a].push(v.x, v.y, v.z); } else for (let c = 0; c < z; c++) D[a].push(A.array[w*z+c]); } } I.push(u); } }
      const G = new THREE.BufferGeometry(); for (const a of at) { const A = m0.geometry.attributes[a], mio = a === 'position' || a === 'normal', F = mio ? Float32Array : A.array.constructor; G.setAttribute(a, new THREE.BufferAttribute(new F(D[a]), mio ? 3 : A.itemSize, !mio && A.normalized)); } G.setIndex(I); const n = new THREE.Mesh(G, mt); n.castShadow = m0.castShadow; n.receiveShadow = m0.receiveShadow; n.renderOrder = m0.renderOrder; n.layers.mask = m0.layers.mask; n.matrixAutoUpdate = false; g.add(n); }
    for (const m of quita) if (!g.children.some(q => q.geometry === m.geometry)) m.geometry.dispose(); return g; }
  // cajas con un letrero en una cara: las demás caras, que llevan el mismo material, van juntas
  function agrupa(E) { E.traverse(m => { if (!m.isMesh || !Array.isArray(m.material)) return; const G = m.geometry, M = m.material; if (G._junta || !G.index || G.groups.length < 3 || M.some(q => !q || q.transparent)) return; const O = [], C = new Map(); for (const q of G.groups) { const t = M[q.materialIndex]; if (!C.has(t)) C.set(t, []); C.get(t).push(q); } if (C.size === G.groups.length) return; const X = G.index.array, N = new X.constructor(X.length); let o = 0; for (const [t, L] of C) { const s = o; for (const q of L) { N.set(X.subarray(q.start, q.start+q.count), o); o += q.count; } O.push({ start: s, count: o-s, materialIndex: M.indexOf(t) }); } if (o !== X.length) return; G.setIndex(new THREE.BufferAttribute(N, 1)); G.groups = O; G._junta = true; }); }
  // Los planos transparentes de dos caras (letreros, marcas, humo) se dibujaban dos veces y, peor, three.js rehacía su programa dos veces por fotograma.
  // Son de un solo color por píxel, así que de una pasada quedan exactamente igual.
  const Basico = THREE.MeshBasicMaterial; try { THREE.MeshBasicMaterial = class MeshBasicMaterial extends Basico { constructor(o) { super(o); this.forceSinglePass = true; } }; } catch (e) {}
  // Lienzos perezosos: un cartel no se dibuja hasta que va a verse, y en cuanto está en la tarjeta gráfica se suelta su copia.
  // Si algún día hay que volver a subirlo, se dibuja otra vez igual. «sem» = [leer, poner] la semilla del azar de quien dibuja: así sale el mismo dibujo y no se altera nada de lo demás.
  const nada = () => MUDO, MUDO = new Proxy(function () {}, { get: (t, k) => k === 'width' || k === 'height' ? 0 : k === Symbol.toPrimitive ? () => 0 : k === 'measureText' ? () => ({ width: 0 }) : nada, set: () => true, apply: () => MUDO });
  function lienzo(w, h, f, o = {}) { const e = o.e || 1, W = Math.floor(w*e), H = Math.floor(h*e), t = new THREE.CanvasTexture({ width: W, height: H }); let c = null, s0 = 0; if (o.sem) { s0 = o.sem[0](); f(MUDO, w, h); }
    const haz = () => { c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); if (e != 1) x.scale(e, e); if (o.centro) { x.textAlign = 'center'; x.textBaseline = 'middle'; } let s1; if (o.sem) { s1 = o.sem[0](); o.sem[1](s0); } f(x, w, h); if (o.sem) o.sem[1](s1); return c; };
    Object.defineProperty(t.source, 'data', { configurable: true, get: () => c || haz(), set: v => { c = v; } }); t.onUpdate = () => { if (c) { c.width = c.height = 0; c = null; } }; t.encoding = THREE.sRGBEncoding; t.anisotropy = o.an || 4; t.suelta = t.perezosa = true; return t; }
  // al salir de un local, sus carteles dejan la tarjeta gráfica (al volver a entrar se dibujan de nuevo)
  const sueltaLocal = m => { for (const mt of [].concat(m.material || [])) for (const k of ['map', 'emissiveMap']) if (mt[k] && mt[k].perezosa) mt[k].dispose(); };
  window.NUCLEO = { lienzo, sueltaLocal, suelda, agrupa, matrices(E) { hechas = 0; raizE = E; pon(E, null, false); return hechas; } };
})();
