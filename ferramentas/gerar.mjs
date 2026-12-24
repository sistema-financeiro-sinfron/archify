// Lê os arquivos de conteudo/, calcula o lugar de cada peça e monta dist/index.html.
import { readFileSync as ler, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { parse } from 'yaml';
import ELK from 'elkjs';
import { montaBanco } from './banco.mjs';
import { montaFluxos } from './fluxos.mjs';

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
const TIPOS = { pessoa: 'Pessoa', sistema: 'Sistema de software', externo: 'Sistema externo', conteiner: 'Contêiner', dados: 'Contêiner', componente: 'Componente' };
const etiqueta = p => `[${TIPOS[p.tipo]}${p.tecnologia ? ': ' + p.tecnologia : p.futuro ? ', futuro' : ''}]`;

function altura(p) {
  const util = L - 38, comIcone = p.tipo !== 'pessoa' && p.tipo !== 'dados';
  const nome = Math.max(27 * linhas(p.nome, 21, comIcone ? util - 51 : util, 1.06), comIcone ? 40 : 0);
  const resto = 6 + 20 * linhas(etiqueta(p), 14.5, util) + 7 + 23 * linhas(p.texto, 17, util);
  return nome + resto + ({ pessoa: 70 + 18, dados: 46 + 32 }[p.tipo] || 18 + 20);
}
const pilula = l => [Math.round(Math.max(medida(l.texto, 15, 1.05), l.detalhe ? medida(`[${l.detalhe}]`, 14) : 0) + 26), l.detalhe ? 50 : 32];

/* Troca { modulo: x } pela descrição que está em modulos.yaml */
function trazModulos(id, d, modulos) {
  d.pecas = d.pecas.map(({ modulo, ...p }) => {
    if (!modulo) return p;
    const m = modulos[modulo]; if (!m) throw new Error(`conteudo/diagramas/${id}.yaml: o módulo "${modulo}" não existe em modulos.yaml`);
    const { estrutura, ...resto } = m;
    return { id: modulo, tipo: 'componente', dentro: true, principal: estrutura === 'hexagonal', tecnologia: estrutura, ...resto, ...p };
  });
}
/* Todo requisito funcional precisa de um módulo, e nenhum módulo pode depender em círculo */
function conferirModulos(modulos, diagramas, req) {
  const cobertos = new Set(Object.values(modulos).flatMap(m => m.requisitos));
  const soltos = Object.keys(req).filter(r => r.startsWith('RF-') && !cobertos.has(r));
  if (soltos.length) throw new Error(`conteudo/modulos.yaml: requisitos sem módulo: ${soltos.join(', ')}`);
  const usa = {}, desenhados = new Set();
  for (const d of Object.values(diagramas)) {
    d.pecas.forEach(p => modulos[p.id] && desenhados.add(p.id));
    for (const l of d.ligacoes) if (modulos[l.de] && modulos[l.para]) { const [a, b] = l.tipo === 'evento' ? [l.para, l.de] : [l.de, l.para]; (usa[a] ||= new Set()).add(b); }
  }
  const fora = Object.keys(modulos).filter(m => !desenhados.has(m));
  if (fora.length) throw new Error(`módulos que não estão em nenhum diagrama: ${fora.join(', ')}`);
  const anda = (m, trilha) => { if (trilha.includes(m)) throw new Error(`dependência em círculo: ${[...trilha, m].join(' > ')}`); for (const n of usa[m] || []) anda(n, [...trilha, m]); };
  Object.keys(modulos).forEach(m => anda(m, []));
}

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

/* Modo grade: usado quando todas as peças têm "lugar".
   "largo" e "alto" fazem a peça ocupar mais de uma coluna ou linha. */
function grade(id, d, op = { L, vao: 60, altura }) {
  const { L } = op;
  const erro = m => { throw new Error(`conteudo/diagramas/${id}.yaml: ${m}`); };
  const P = Object.fromEntries(d.pecas.map(p => { const c = p.lugar[0] - 1, r = p.lugar[1] - 1, n = p.largo || 1; return [p.id, { ...p, c, r, c2: c + n - 1, r2: r + (p.alto || 1) - 1, h: op.altura(p, n * L + (n - 1) * op.vao) }]; }));
  const todas = Object.values(P), C = Math.max(...todas.map(p => p.c2)) + 1, R = Math.max(...todas.map(p => p.r2)) + 1;
  const junto = (a1, a2, b1, b2) => Math.max(a1, b1) <= Math.min(a2, b2);
  const pares = {}, curvas = {};
  d.ligacoes.forEach((l, i) => {
    const a = P[l.de], b = P[l.para];
    if (a === b) { curvas[i] = 'nela'; return; }
    const lado = junto(a.r, a.r2, b.r, b.r2) && (a.c2 + 1 === b.c || b.c2 + 1 === a.c), cima = junto(a.c, a.c2, b.c, b.c2) && (a.r2 + 1 === b.r || b.r2 + 1 === a.r);
    if (lado || cima) { const g = pares[[l.de, l.para].sort()] ||= { lado, ids: [] }; g.ids.push(i); return; }
    /* Fora do lado a lado, a seta faz uma curva. O caminho precisa estar livre. */
    const livre = (c1, r1, c2, r2) => !todas.some(p => p !== a && p !== b && junto(p.c, p.c2, Math.min(c1, c2), Math.max(c1, c2)) && junto(p.r, p.r2, Math.min(r1, r2), Math.max(r1, r2)));
    const curva = a.c2 === C - 1 && b.c2 === C - 1 ? 'volta' : a.c === b.c || a.r === b.r ? 0 : livre(a.c, a.r, a.c, b.r) && livre(a.c, b.r, b.c, b.r) ? 'desce' : livre(a.c, a.r, b.c, a.r) && livre(b.c, a.r, b.c, b.r) ? 'lado' : 0;
    if (!curva) erro(`não há caminho livre entre ${l.de} e ${l.para}. Mude o "lugar" das peças ou tire o "lugar" de todas`);
    curvas[i] = curva;
  });
  const vaoX = Array(C).fill(op.vao), vaoY = Array(R).fill(40);
  for (const { lado, ids } of Object.values(pares)) for (const i of ids) {
    const l = d.ligacoes[i], a = P[l.de], b = P[l.para], [w, h] = pilula(l), borda = !!a.dentro !== !!b.dentro ? 30 : 0;
    if (lado) { const k = Math.min(a.c2, b.c2); vaoX[k] = Math.max(vaoX[k], w + 50 + borda); }
    else { const k = Math.min(a.r2, b.r2); vaoY[k] = Math.max(vaoY[k], h + 56 + borda); }
  }
  const alt = Array.from({ length: R }, (_, r) => Math.max(...todas.filter(p => p.r === r && p.r2 === r).map(p => p.h)));
  for (const p of todas) if (p.r2 > p.r) { /* a última linha cresce se a peça alta não couber */
    let tem = 0; for (let r = p.r; r <= p.r2; r++) tem += (alt[r] = Math.max(0, alt[r])) + (r < p.r2 ? vaoY[r] : 0);
    if (op.altura !== altura) alt[p.r2] += Math.max(0, p.h - tem);
  }
  const X = [4], Y = [74];
  for (let c = 1; c < C; c++) X[c] = X[c - 1] + L + vaoX[c - 1];
  for (let r = 1; r < R; r++) Y[r] = Y[r - 1] + alt[r - 1] + vaoY[r - 1];
  const pos = {};
  for (const p of todas) {
    const cheia = p.r2 > p.r, espaco = Y[p.r2] + alt[p.r2] - Y[p.r], h = cheia ? espaco : p.h;
    pos[p.id] = [X[p.c], Math.round(Y[p.r] + (espaco - h) / 2), X[p.c2] + L - X[p.c], h];
  }
  const lin = [], nomes = [], meio = (a, b, k) => Math.round((Math.max(a[k], b[k]) + Math.min(a[k] + a[k + 2], b[k] + b[k + 2])) / 2);
  let sobra = 0;
  for (const { lado, ids } of Object.values(pares)) ids.forEach((i, k) => {
    const l = d.ligacoes[i], a = pos[l.de], b = pos[l.para], [w, h] = pilula(l), passo = k - (ids.length - 1) / 2;
    const fora = !!P[l.de].dentro !== !!P[l.para].dentro ? 30 : 0;
    if (lado) {
      const y = meio(a, b, 1) + passo * 66, vai = a[0] < b[0], x1 = vai ? a[0] + a[2] : a[0], x2 = vai ? b[0] : b[0] + b[2];
      lin[i] = [[x1, y], [x2, y]]; nomes[i] = [Math.round((x1 + x2 - w - fora) / 2), y - h / 2, w, h];
    } else {
      const x = Math.round(meio(a, b, 0) + passo * (Math.max(...ids.map(g => pilula(d.ligacoes[g])[0])) + 8)), desce = a[1] < b[1], y1 = desce ? a[1] + a[3] : a[1], y2 = desce ? b[1] : b[1] + b[3];
      lin[i] = [[x, y1], [x, y2]]; nomes[i] = [Math.round(x - w / 2), Math.round((y1 + y2 - h + fora) / 2), w, h];
    }
  });
  for (const [i, curva] of Object.entries(curvas)) {
    const l = d.ligacoes[i], a = pos[l.de], b = pos[l.para], [w, h] = pilula(l), cx = m => m[0] + Math.round(m[2] / 2), cy = m => Math.round(m[1] + m[3] / 2);
    const vaiX = cx(b) > cx(a), vaiY = cy(b) > cy(a);
    if (curva === 'nela') {
      const x = a[0] + a[2] + 30 + w / 2, y1 = cy(a) - 48, y2 = cy(a) + 48; if (P[l.de].c2 === C - 1) sobra = Math.max(sobra, w + 34);
      lin[i] = [[a[0] + a[2], y1], [x, y1], [x, y2], [a[0] + a[2], y2]]; nomes[i] = [x - w / 2, cy(a) - h / 2, w, h]; continue;
    }
    if (curva === 'volta') {
      const x = X[C - 1] + L + 26 + w / 2; sobra = Math.max(sobra, w + 26);
      lin[i] = [[a[0] + a[2], cy(a)], [x, cy(a)], [x, cy(b)], [b[0] + b[2], cy(b)]]; nomes[i] = [x - w / 2, Math.round((cy(a) + cy(b) - h) / 2), w, h]; continue;
    }
    const p = curva === 'desce' ? [[cx(a), vaiY ? a[1] + a[3] : a[1]], [cx(a), cy(b)], [vaiX ? b[0] : b[0] + b[2], cy(b)]] : [[vaiX ? a[0] + a[2] : a[0], cy(a)], [cx(b), cy(a)], [cx(b), vaiY ? b[1] : b[1] + b[3]]];
    const [q1, q2] = curva === 'desce' ? [p[1], p[2]] : [p[0], p[1]];
    lin[i] = p; nomes[i] = [Math.round((q1[0] + q2[0] - w) / 2), q1[1] - h / 2, w, h];
  }
  const membros = todas.filter(p => p.dentro).map(p => pos[p.id]);
  if (membros.length) {
    const x = Math.min(...membros.map(m => m[0])) - 30, y = Math.min(...membros.map(m => m[1])) - 70, x2 = Math.max(...membros.map(m => m[0] + m[2])) + 30 + sobra, y2 = Math.max(...membros.map(m => m[1] + m[3])) + 30;
    for (const p of todas) { const m = pos[p.id]; if (!p.dentro && m[0] < x2 && x < m[0] + m[2] && m[1] < y2 && y < m[1] + m[3]) erro(`${p.id} está fora do grupo, mas o "lugar" dele cai dentro da borda`); }
    pos._grupo = [x, y, x2 - x, y2 - y];
  }
  const caixas = Object.values(pos), topo = Math.min(...caixas.map(m => m[1])) - 4;
  for (const m of [...caixas, ...nomes]) m[1] -= topo;
  for (const s of lin) for (const p of s) p[1] -= topo;
  return { l: Math.max(...caixas.map(m => m[0] + m[2])) + 4 + (membros.length ? 0 : sobra), a: Math.max(...caixas.map(m => m[1] + m[3])) + 4, pos, linhas: lin, nomes };
}

const site = yaml('site.yaml'), requisitos = yaml('requisitos.yaml'), tecnologias = yaml('tecnologias.yaml'), modulos = yaml('modulos.yaml');
const diagramas = {};
for (const f of readdirSync('conteudo/diagramas').sort()) {
  const id = f.replace('.yaml', ''), d = yaml('diagramas/' + f);
  trazModulos(id, d, modulos);
  d.area ||= id;
  conferir(id, d, requisitos);
  for (const p of d.pecas) p.etiqueta = etiqueta(p);
  d.deitado = d.pecas.every(p => p.lugar) ? grade(id, d) : await automatico(d, 'RIGHT');
  d.emPe = await automatico(d, 'DOWN');
  diagramas[id] = d;
}
conferirModulos(modulos, diagramas, requisitos);
const paginas = Object.fromEntries(readdirSync('conteudo/paginas').map(f => [f.replace('.yaml', ''), yaml('paginas/' + f)]));
for (const [n, p] of Object.entries(paginas)) for (const q of p.partes) for (const { tabela } of q.blocos) for (const l of tabela?.linhas || []) if (l.length !== tabela.colunas.length) throw new Error(`conteudo/paginas/${n}.yaml: a linha "${l[0]}" tem ${l.length} colunas, e a tabela tem ${tabela.colunas.length}. Textos com vírgula precisam de aspas`);
const semMeta = Object.keys(requisitos).filter(r => r.startsWith('RNF-') && !JSON.stringify(paginas.qualidade).includes(r));
const banco = montaBanco(yaml('banco.yaml'), yaml('campos.yaml'), { modulos, requisitos, grade, linhas });
Object.assign(diagramas, banco.diagramas); paginas['banco-lista'] = banco.lista;
Object.assign(paginas, montaFluxos(yaml('fluxos.yaml'), { modulos, requisitos, diagramas, donas: banco.donas, paginaDaTabela: t => Object.keys(banco.diagramas).find(k => k !== 'banco' && banco.diagramas[k].pecas.some(p => p.id === t)) }));
for (const [k, d] of Object.entries(diagramas).sort((a, b) => (a[1].ordem || 0) - (b[1].ordem || 0))) { delete diagramas[k]; diagramas[k] = d; }
if (semMeta.length) throw new Error(`conteudo/paginas/qualidade.yaml: requisitos sem resposta: ${semMeta.join(', ')}`);
const fonte = ler('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2').toString('base64');
const simbolo = 'data:image/svg+xml;base64,' + ler('src/simbolo.svg').toString('base64');
const html = ler('src/pagina.html', 'utf8')
  .replace('/*ESTILO*/', () => ler('src/tokens.css', 'utf8') + ler('src/estilo.css', 'utf8').replace('FONTE', () => fonte))
  .replace('/*DADOS*/', () => JSON.stringify({ site, requisitos, tecnologias, diagramas, paginas }).replaceAll('<', '\\u003c'))
  .replace('/*CODIGO*/', () => ler('src/icones.js', 'utf8') + ler('src/codigo.js', 'utf8'))
  .replaceAll('SIMBOLO', () => simbolo);
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);
for (const [k, d] of Object.entries(diagramas)) console.log(k, 'deitado', d.deitado.l, 'x', d.deitado.a, '| em pé', d.emPe.l, 'x', d.emPe.a);
console.log(banco.total, 'tabelas no banco'); console.log('dist/index.html pronto,', Math.round(html.length / 1024), 'KB');
