// Lê os arquivos de conteudo/, calcula o lugar de cada peça e monta dist/index.html.
import { readFileSync as ler, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { parse } from 'yaml';
import ELK from 'elkjs';

const yaml = c => parse(ler(`conteudo/${c}`, 'utf8'));
const elk = new ELK();
const L = 244;   // largura das peças

/* Medida aproximada do texto na fonte Inter */
const medida = (t, px, peso = 1) => [...t].reduce((s, c) => s + (/[iíjl.,:;'|!]/.test(c) ? .27 : /[ftrI()[\]/ -]/.test(c) ? .36 : /[mwMW]/.test(c) ? .88 : /[A-ZÀ-Ú]/.test(c) ? .69 : .585), 0) * px * peso;
const linhas = (t, px, largura, peso) => {
  let n = 1, c = 0; const espaco = px * .28;
  for (const p of (t || '').split(' ')) { const w = medida(p, px, peso); if (c && c + espaco + w > largura) { n++; c = w; } else c += (c ? espaco : 0) + w; }
  return n;
};
const TIPOS = { pessoa: 'Pessoa', sistema: 'Sistema de software', externo: 'Sistema externo', conteiner: 'Contêiner', dados: 'Contêiner' };
const etiqueta = p => `[${TIPOS[p.tipo]}${p.tecnologia ? ': ' + p.tecnologia : p.futuro ? ', futuro' : ''}]`;

function altura(p) {
  const util = L - 38, comIcone = p.tipo !== 'pessoa' && p.tipo !== 'dados';
  const nome = Math.max(27 * linhas(p.nome, 21, comIcone ? util - 51 : util, 1.06), comIcone ? 40 : 0);
  const resto = 6 + 20 * linhas(etiqueta(p), 14.5, util) + 7 + 23 * linhas(p.texto, 17, util);
  return nome + resto + ({ pessoa: 70 + 18, dados: 46 + 32 }[p.tipo] || 18 + 20);
}
const pilula = l => [Math.round(Math.max(medida(l.texto, 15, 1.05), l.detalhe ? medida(`[${l.detalhe}]`, 14) : 0) + 26), l.detalhe ? 50 : 32];

function conferir(id, d, req) {
  const ids = new Set(d.pecas.map(p => p.id));
  const erro = m => { throw new Error(`conteudo/diagramas/${id}.yaml: ${m}`); };
  if (ids.size !== d.pecas.length) erro('há duas peças com o mesmo id');
  for (const l of d.ligacoes) for (const x of [l.de, l.para]) if (!ids.has(x)) erro(`a ligação cita "${x}", que não existe`);
  for (const p of d.pecas) {
    if (!TIPOS[p.tipo]) erro(`${p.id} tem o tipo "${p.tipo}", que não existe`);
    for (const r of p.requisitos || []) if (!req[r]) erro(`${p.id} cita ${r}, que não existe`);
  }
}

/* Modo automático: o ELK escolhe o lugar de tudo */
async function automatico(d, direcao) {
  const caixa = p => ({ id: p.id, width: L, height: altura(p) });
  const dentro = d.pecas.filter(p => p.dentro).map(caixa);
  const g = await elk.layout({
    id: 'raiz',
    layoutOptions: {
      'elk.algorithm': 'layered', 'elk.direction': direcao, 'elk.edgeRouting': 'ORTHOGONAL',
      'elk.hierarchyHandling': 'INCLUDE_CHILDREN', 'elk.json.shapeCoords': 'ROOT', 'elk.json.edgeCoords': 'ROOT',
      'elk.layered.spacing.nodeNodeBetweenLayers': '26', 'elk.spacing.nodeNode': '24',
      'elk.spacing.edgeNode': '26', 'elk.spacing.edgeEdge': '22', 'elk.layered.spacing.edgeNodeBetweenLayers': '18',
      'elk.layered.spacing.edgeEdgeBetweenLayers': '14', 'elk.padding': '[top=4,left=4,bottom=4,right=4]',
      'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX', 'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES',
    },
    children: [
      ...d.pecas.filter(p => !p.dentro).map(caixa),
      ...(dentro.length ? [{ id: '_grupo', children: dentro, layoutOptions: { 'elk.padding': '[top=70,left=30,bottom=30,right=30]' } }] : []),
    ],
    edges: d.ligacoes.map((l, i) => { const [w, h] = pilula(l); return { id: 'l' + i, sources: [l.de], targets: [l.para], labels: [{ text: l.texto, width: w, height: h, layoutOptions: { 'elk.edgeLabels.inline': 'true' } }] }; }),
  });
  const pos = {}, r = Math.round;
  const anda = n => { for (const c of n.children || []) { pos[c.id] = [r(c.x), r(c.y), r(c.width), r(c.height)]; anda(c); } };
  anda(g);
  const lig = [], junta = n => { for (const e of n.edges || []) lig[+e.id.slice(1)] = e; (n.children || []).forEach(junta); }; junta(g);
  return {
    l: r(g.width), a: r(g.height), pos,
    linhas: lig.map(e => { const s = e.sections[0]; return [s.startPoint, ...(s.bendPoints || []), s.endPoint].map(p => [r(p.x), r(p.y)]); }),
    nomes: lig.map(e => { const b = e.labels[0]; return [r(b.x), r(b.y), r(b.width), r(b.height)]; }),
  };
}

/* Modo grade: usado quando todas as peças têm "lugar" */
function grade(id, d) {
  const P = Object.fromEntries(d.pecas.map(p => [p.id, { ...p, c: p.lugar[0] - 1, r: p.lugar[1] - 1, h: altura(p) }]));
  const todas = Object.values(P), C = Math.max(...todas.map(p => p.c)) + 1, R = Math.max(...todas.map(p => p.r)) + 1;
  const pares = {};
  d.ligacoes.forEach((l, i) => {
    const a = P[l.de], b = P[l.para];
    if (Math.abs(a.c - b.c) + Math.abs(a.r - b.r) !== 1) throw new Error(`conteudo/diagramas/${id}.yaml: ${l.de} e ${l.para} precisam ficar lado a lado, ou tire o "lugar" das peças`);
    (pares[[l.de, l.para].sort()] ||= []).push(i);
  });
  const vaoX = Array(C).fill(60), vaoY = Array(R).fill(60);
  d.ligacoes.forEach(l => {
    const a = P[l.de], b = P[l.para], [w, h] = pilula(l), borda = !!a.dentro !== !!b.dentro ? 30 : 0;
    if (a.r === b.r) { const k = Math.min(a.c, b.c); vaoX[k] = Math.max(vaoX[k], w + 50 + borda); }
    else { const k = Math.min(a.r, b.r); vaoY[k] = Math.max(vaoY[k], h + 56 + borda); }
  });
  const alt = Array.from({ length: R }, (_, r) => Math.max(...todas.filter(p => p.r === r).map(p => p.h)));
  const X = [4], Y = [74];
  for (let c = 1; c < C; c++) X[c] = X[c - 1] + L + vaoX[c - 1];
  for (let r = 1; r < R; r++) Y[r] = Y[r - 1] + alt[r - 1] + vaoY[r - 1];
  const pos = {};
  for (const p of todas) pos[p.id] = [X[p.c], Math.round(Y[p.r] + (alt[p.r] - p.h) / 2), L, p.h];
  const membros = todas.filter(p => p.dentro).map(p => pos[p.id]);
  if (membros.length) {
    const x = Math.min(...membros.map(m => m[0])) - 30, y = Math.min(...membros.map(m => m[1])) - 70;
    pos._grupo = [x, y, Math.max(...membros.map(m => m[0] + m[2])) + 30 - x, Math.max(...membros.map(m => m[1] + m[3])) + 30 - y];
  }
  const lin = [], nomes = [];
  for (const grupo of Object.values(pares)) grupo.forEach((i, k) => {
    const l = d.ligacoes[i], a = pos[l.de], b = pos[l.para], [w, h] = pilula(l), passo = k - (grupo.length - 1) / 2;
    const fora = !!P[l.de].dentro !== !!P[l.para].dentro ? 30 : 0;
    if (P[l.de].r === P[l.para].r) {
      const y = Math.round((Math.max(a[1], b[1]) + Math.min(a[1] + a[3], b[1] + b[3])) / 2 + passo * 66), vai = a[0] < b[0];
      const x1 = vai ? a[0] + L : a[0], x2 = vai ? b[0] : b[0] + L;
      lin[i] = [[x1, y], [x2, y]]; nomes[i] = [Math.round((x1 + x2 - w - fora) / 2), y - h / 2, w, h];
    } else {
      const x = Math.round(a[0] + L / 2 + passo * (Math.max(...grupo.map(g => pilula(d.ligacoes[g])[0])) + 8)), desce = a[1] < b[1];
      const y1 = desce ? a[1] + a[3] : a[1], y2 = desce ? b[1] : b[1] + b[3];
      lin[i] = [[x, y1], [x, y2]]; nomes[i] = [Math.round(x - w / 2), Math.round((y1 + y2 - h) / 2), w, h];
    }
  });
  const caixas = Object.values(pos), topo = Math.min(...caixas.map(m => m[1])) - 4;
  for (const m of [...caixas, ...nomes]) m[1] -= topo;
  for (const s of lin) for (const p of s) p[1] -= topo;
  return { l: Math.max(...caixas.map(m => m[0] + m[2])) + 4, a: Math.max(...caixas.map(m => m[1] + m[3])) + 4, pos, linhas: lin, nomes };
}

const site = yaml('site.yaml'), requisitos = yaml('requisitos.yaml'), tecnologias = yaml('tecnologias.yaml');
const diagramas = {};
for (const f of readdirSync('conteudo/diagramas').sort()) {
  const id = f.replace('.yaml', ''), d = yaml('diagramas/' + f);
  conferir(id, d, requisitos);
  for (const p of d.pecas) p.etiqueta = etiqueta(p);
  d.deitado = d.pecas.every(p => p.lugar) ? grade(id, d) : await automatico(d, 'RIGHT');
  d.emPe = await automatico(d, 'DOWN');
  diagramas[id] = d;
}
const fonte = ler('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2').toString('base64');
const simbolo = 'data:image/svg+xml;base64,' + ler('src/simbolo.svg').toString('base64');
const html = ler('src/pagina.html', 'utf8')
  .replace('/*ESTILO*/', () => ler('src/tokens.css', 'utf8') + ler('src/estilo.css', 'utf8').replace('FONTE', () => fonte))
  .replace('/*DADOS*/', () => JSON.stringify({ site, requisitos, tecnologias, diagramas }).replaceAll('<', '\\u003c'))
  .replace('/*CODIGO*/', () => ler('src/icones.js', 'utf8') + ler('src/codigo.js', 'utf8'))
  .replaceAll('SIMBOLO', () => simbolo);
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);
for (const [k, d] of Object.entries(diagramas)) console.log(k, 'deitado', d.deitado.l, 'x', d.deitado.a, '| em pé', d.emPe.l, 'x', d.emPe.a);
console.log('dist/index.html pronto,', Math.round(html.length / 1024), 'KB');
