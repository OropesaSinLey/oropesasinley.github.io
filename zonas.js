// Memoria por zonas (v49). El mapa entero se parte en losetas y en la memoria solo está abierto lo que se usa: lo que hay alrededor de quien juega.
// El resto espera comprimido sin perder ni un dato (o, las piezas de los pueblos, guardado en el disco). No cambia nada de lo que se ve ni de por dónde se pasa.
// Losetas de 64x64 casillas. Solo lectura: al pedir una casilla se abre su loseta y se cierra la que llevaba más tiempo abierta.
class Losetas {
  constructor(W, H, T, abiertas = 96) { this.W = W; this.H = H; this.T = T; this.NX = Math.ceil(W/64); this.NY = Math.ceil(H/64); this.viva = new Array(this.NX*this.NY).fill(null); this.d = new Array(this.NX*this.NY).fill(null); this.anillo = new Int32Array(Math.min(abiertas, this.NX*this.NY)).fill(-1); this.turno = 0; this.fijas = new Map(); this.hace = null; this.bytes = 0; }
  // de una cuadrícula ya calculada; las losetas lisas comparten una sola copia
  static de(S, W, H, abiertas) { const L = new Losetas(W, H, S.constructor, abiertas), B = S.BYTES_PER_ELEMENT; for (let J = 0; J < L.NY; J++) for (let I = 0; I < L.NX; I++) { const t = new L.T(4096), k = J*L.NX+I, w = Math.min(64, W-I*64), h = Math.min(64, H-J*64); for (let j = 0; j < h; j++) { const o = (J*64+j)*W+I*64; t.set(S.subarray(o, o+w), j*64); } L.guarda(k, t, w == 64 && h == 64, B); } return L; }
  guarda(k, t, entera, B) { const v = t[0]; let lisa = entera; for (let i = 1; lisa && i < 4096; i++) if (t[i] !== v) lisa = false; if (lisa) { let f = this.fijas.get(v); if (!f) this.fijas.set(v, f = t); this.viva[k] = f; return; } this.d[k] = LOTE._.guardaV(t, B); this.bytes += this.d[k].length; }
  // la misma cuadrícula, pero hecha por franjas de 64 filas: nunca está entera en la memoria
  static porFranjas(W, H, T, abiertas, franja) { const L = new Losetas(W, H, T, abiertas), B = T.BYTES_PER_ELEMENT; for (let J = 0; J < L.NY; J++) { const S = franja(J*64); for (let I = 0; I < L.NX; I++) { const t = new T(4096), w = Math.min(64, W-I*64), h = Math.min(64, H-J*64); for (let j = 0; j < h; j++) t.set(S.subarray(j*W+I*64, j*W+I*64+w), j*64); L.guarda(J*L.NX+I, t, w == 64 && h == 64, B); } } return L; }
  // distancia al cuadrado desde cada casilla hasta la más cercana de las contrarias, hasta r casillas: positiva donde se pisa, negativa en lo macizo y 0 en los patios cerrados
  static distancias(M, r, abiertas) { const V = 64+2*r, q = new Uint8Array(V*V), A = new Uint8Array(V*64), B = new Uint8Array(V*64), C2 = Int32Array.from({ length: 256 }, (_, i) => i*i), T = r*r;
    return Losetas.alVuelo(M.W, M.H, Int16Array, abiertas, (I, J, t) => { const x0 = I*64-r, y0 = J*64-r; let igual = true, p0 = -1;
      for (let y = 0; y < V; y++) { const Y = y0+y; for (let x = 0; x < V;) { const X = x0+x, n = Math.min(V-x, 64-(X & 63)); if (Y < 0 || Y >= M.H || X < 0 || X >= M.W) q.fill(9, y*V+x, y*V+x+n); else { const l = M.losa((Y >> 6)*M.NX+(X >> 6)), o = (Y & 63) << 6 | X & 63; for (let i = 0; i < n; i++) { const v = X+i < M.W ? l[o+i] : 9; q[y*V+x+i] = v; if (v != 9 && igual) { if (p0 < 0) p0 = v; else if (v !== p0) igual = false; } } } x += n; } }
      if (igual) { t.fill(p0 == 1 ? T : p0 == 0 ? -T : 0); return; }
      // primero en vertical y luego en horizontal: A, hasta lo macizo; B, hasta lo que se pisa
      for (let x = 0; x < V; x++) { let a = r+1, b = r+1; for (let y = 0; y < V; y++) { const v = q[y*V+x]; a = v === 0 ? 0 : a > r ? a : a+1; b = v === 1 || v === 2 ? 0 : b > r ? b : b+1; const Y = y-r; if (Y >= 0 && Y < 64) { A[Y*V+x] = a; B[Y*V+x] = b; } } a = b = r+1; for (let y = V-1; y >= r; y--) { const v = q[y*V+x]; a = v === 0 ? 0 : a > r ? a : a+1; b = v === 1 || v === 2 ? 0 : b > r ? b : b+1; const Y = y-r; if (Y < 64) { if (a < A[Y*V+x]) A[Y*V+x] = a; if (b < B[Y*V+x]) B[Y*V+x] = b; } } }
      for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const o = y*V+x+r, v = q[(y+r)*V+x+r]; if (v === 2 || v === 9) { t[y << 6 | x] = v === 2 ? 0 : -T; continue; } const G = v === 1 ? A : B; let m = T; const g0 = G[o]; if (g0 <= r && C2[g0] < m) m = C2[g0]; for (let d = 1; d < r && C2[d] < m; d++) { const a = G[o-d], b = G[o+d], e = a < b ? a : b; if (e <= r) { const k = C2[e]+C2[d]; if (k < m) m = k; } } t[y << 6 | x] = v === 1 ? m : -m; } }); }
  // las que se calculan cuando hacen falta: hace(I, J, t) rellena la loseta
  static alVuelo(W, H, T, abiertas, hace) { const L = new Losetas(W, H, T, abiertas); L.hace = hace; return L; }
  abre(k) { const A = this.anillo, n = this.turno, q = A[n]; let t; if (q >= 0) { t = this.viva[q]; this.viva[q] = null; } else t = new this.T(4096); A[n] = k; this.turno = (n+1)%A.length; if (this.hace) this.hace(k%this.NX, k/this.NX|0, t); else { const B = t.BYTES_PER_ELEMENT; LOTE._.sacaV(this.d[k], new Uint8Array(t.buffer), 4096*B, B); } return this.viva[k] = t; }
  losa(k) { return this.viva[k] || this.abre(k); }
  lee(i, j) { const k = (j >> 6)*this.NX+(i >> 6); return (this.viva[k] || this.abre(k))[(j & 63) << 6 | i & 63]; }
}
// Casillas de ruta: se leen y se escriben; donde no hay nada (campo abierto) no ocupan. La casilla va con su número de siempre, fila por fila.
class Casillas {
  constructor(W, H) { this.W = W; this.H64 = H; this.NX = Math.ceil(W/64)+1; this.t = new Array(this.NX*(Math.ceil(H/64)+1)).fill(null); }
  lee(c) { const W = this.W, i = c%W, j = (c-i)/W, t = this.t[(j >> 6)*this.NX+(i >> 6)]; return t ? t[(j & 63) << 6 | i & 63] : 0; }
  pon(c, v) { const W = this.W, i = c%W, j = (c-i)/W, k = (j >> 6)*this.NX+(i >> 6), t = this.t[k] || (this.t[k] = new Uint8Array(4096)); t[(j & 63) << 6 | i & 63] = v; }
  get losas() { return this.t.reduce((s, q) => s+(q ? 1 : 0), 0); }
}
/* Lo que ya viene calculado (v51): por dónde se anda y las rutas de todo el mapa salen siempre igual, así que van hechas en rejillas.bin y no hay que calcularlas
   en cada aparato. El archivo lleva la huella de los datos con los que se hizo: si alguien cambia una casa, una calle o un árbol, la huella no coincide,
   no se usa y se calcula como siempre. Con ?rejillas en la dirección no se usa. */
const REJILLAS = (() => {
  let B = null, H = null, n = 0, usa = false; const TIPO = { a: Int16Array, b: Uint8Array };
  const pedida = /[?&]rejillas\b/.test(location.search) || location.protocol == 'file:' ? Promise.resolve() : fetch('rejillas.bin'+((document.currentScript || {}).src || '').replace(/^[^?]*/, '')).then(r => r.ok && window.DecompressionStream ? new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : null).then(b => { if (!b) return; const L = new DataView(b).getUint32(0, true); H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, L))); B = new Uint8Array(b, 4+L); }).catch(() => {});
  function huella(...L) { let a = 2166136261, b = 0; const f = new Float64Array(1), u = new Int32Array(f.buffer), va = q => { if (typeof q == 'number') { f[0] = q; a = Math.imul(a^u[0], 16777619); a = Math.imul(a^u[1], 16777619); b++; } else if (Array.isArray(q) || ArrayBuffer.isView(q)) { a = Math.imul(a^q.length, 16777619); for (let i = 0; i < q.length; i++) va(q[i]); } }; L.forEach(va); return (a >>> 0).toString(36)+b.toString(36); }
  return { lista: pedida, hechas: [], get usa() { return usa; }, abre(h) { usa = !!(H && H.h == h); REJILLAS.h = h; return usa; }, huella,
    saca() { const q = H.m[n++], L = new Losetas(q.W, q.H, TIPO[q.t], q.ab); for (let i = 0; i < q.f.length; i += 2) { const v = q.f[i+1]; let t = L.fijas.get(v); if (!t) L.fijas.set(v, t = new L.T(4096).fill(v)); let k = q.f[i]; L.viva[k] = t; } for (let i = 0, o = q.o; i < q.d.length; i += 2) { L.d[q.d[i]] = B.subarray(o, o += q.d[i+1]); L.bytes += q.d[i+1]; } return L; },
    casillas() { const q = H.p, C = new Casillas(q.W, q.H); for (let i = 0, o = q.o; i < q.d.length; i += 2) { const t = C.t[q.d[i]] = new Uint8Array(4096); LOTE._.sacaV(B.subarray(o, o += q.d[i+1]), t, 4096, 1); } return C; },
    // hace el archivo
    empaqueta(C) { const P = []; let o = 0; const mete = d => { P.push(d); o += d.length; }; const h = { h: REJILLAS.h, m: REJILLAS.hechas.map(L => { const q = { W: L.W, H: L.H, t: L.T === Int16Array ? 'a' : 'b', ab: L.anillo.length, o, f: [], d: [] }, fi = new Map([...L.fijas].map(([v, t]) => [t, v])); for (let k = 0; k < L.d.length; k++) if (L.d[k]) { q.d.push(k, L.d[k].length); mete(L.d[k]); } else q.f.push(k, fi.get(L.viva[k])); return q; }) }; h.p = { W: C.W, H: C.H64, o, d: [] }; C.t.forEach((t, k) => { if (!t) return; const d = LOTE._.guardaV(t, 1); h.p.d.push(k, d.length); mete(d); }); const J = new TextEncoder().encode(JSON.stringify(h)), R = new Uint8Array(4+J.length+o); new DataView(R.buffer).setUint32(0, J.length, true); R.set(J, 4); let a = 4+J.length; for (const d of P) { R.set(d, a); a += d.length; } return R; } };
})();
