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
  // las que se calculan cuando hacen falta: hace(I, J, t) rellena la loseta
  static alVuelo(W, H, T, abiertas, hace) { const L = new Losetas(W, H, T, abiertas); L.hace = hace; return L; }
  abre(k) { const A = this.anillo, n = this.turno, q = A[n]; let t; if (q >= 0) { t = this.viva[q]; this.viva[q] = null; } else t = new this.T(4096); A[n] = k; this.turno = (n+1)%A.length; if (this.hace) this.hace(k%this.NX, k/this.NX|0, t); else { const B = t.BYTES_PER_ELEMENT; LOTE._.sacaV(this.d[k], new Uint8Array(t.buffer), 4096*B, B); } return this.viva[k] = t; }
  losa(k) { return this.viva[k] || this.abre(k); }
  lee(i, j) { const k = (j >> 6)*this.NX+(i >> 6); return (this.viva[k] || this.abre(k))[(j & 63) << 6 | i & 63]; }
}
// Casillas de ruta: se leen y se escriben; donde no hay nada (campo abierto) no ocupan. La casilla va con su número de siempre, fila por fila.
class Casillas {
  constructor(W, H) { this.W = W; this.NX = Math.ceil(W/64)+1; this.t = new Array(this.NX*(Math.ceil(H/64)+1)).fill(null); }
  lee(c) { const W = this.W, i = c%W, j = (c-i)/W, t = this.t[(j >> 6)*this.NX+(i >> 6)]; return t ? t[(j & 63) << 6 | i & 63] : 0; }
  pon(c, v) { const W = this.W, i = c%W, j = (c-i)/W, k = (j >> 6)*this.NX+(i >> 6), t = this.t[k] || (this.t[k] = new Uint8Array(4096)); t[(j & 63) << 6 | i & 63] = v; }
  get losas() { return this.t.reduce((s, q) => s+(q ? 1 : 0), 0); }
}
