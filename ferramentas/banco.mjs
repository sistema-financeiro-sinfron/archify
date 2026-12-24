// Transforma conteudo/banco.yaml nas abas do MER: o mapa geral, as tabelas de cada grupo e a lista.
const LT = 264, LG = 306;   // largura dos cartões: tabela e grupo do mapa geral
const erro = m => { throw new Error(`conteudo/banco.yaml: ${m}`); };

export function montaBanco(b, { modulos, requisitos, usa, grade, linhas }) {
  const donas = {};
  for (const [m, g] of Object.entries(b.modulos)) {
    if (!modulos[m]) erro(`o módulo "${m}" não existe em modulos.yaml`);
    for (const t of Object.keys(g.tabelas)) { if (donas[t]) erro(`a tabela "${t}" aparece duas vezes`); donas[t] = m; }
  }
  /* Conferências */
  const usados = new Set(Object.keys(b.sem_tabela)), deps = {};
  for (const [m, g] of Object.entries(b.modulos)) {
    for (const [t, p] of Object.entries(g.tabelas)) {
      for (const r of p.requisitos) { if (!requisitos[r]) erro(`${t} cita ${r}, que não existe`); usados.add(r); }
      for (const o of p.guarda || []) {
        if (!donas[o]) erro(`${t} guarda o código de "${o}", que não existe`);
        if (donas[o] === m) erro(`${t} e ${o} são do mesmo módulo. Use "ligacoes"`);
        (deps[m] ||= new Set()).add(donas[o]);
      }
    }
    for (const l of g.ligacoes || []) for (const x of [l.de, l.para]) if (donas[x] !== m) erro(`a ligação "${l.texto}" de ${m} cita "${x}", que não é desse módulo`);
  }
  const falta = Object.keys(requisitos).filter(r => r.startsWith('RF-') && !usados.has(r));
  if (falta.length) erro(`requisitos sem tabela: ${falta.join(', ')}`);
  const tudo = Object.fromEntries(Object.keys(modulos).map(m => [m, new Set([...usa[m] || [], ...deps[m] || []])]));
  const anda = (m, trilha) => { if (trilha.includes(m)) erro(`dependência em círculo: ${[...trilha, m].join(' > ')}`); for (const n of tudo[m]) anda(n, [...trilha, m]); };
  Object.keys(modulos).forEach(m => anda(m, []));
  const barra = m => b.modulos[m].largo === 5, setas = new Set(b.ligacoes.map(l => `${l.de} > ${l.para}`));
  const reais = new Set(Object.entries(deps).filter(([m]) => !barra(m)).flatMap(([m, s]) => [...s].filter(n => !barra(n)).map(n => `${m} > ${n}`)));
  for (const s of reais) if (!setas.has(s)) erro(`falta a seta ${s} no mapa geral`);
  for (const s of setas) if (!reais.has(s)) erro(`a seta ${s} não bate com nenhum código guardado`);

  /* Medidas */
  const mono = (t, px) => t.length * px * .602;
  const fila = (ls, util) => { let n = 1, c = 0; for (const w of ls) { if (c && c + 6 + w > util) { n++; c = w; } else c += (c ? 6 : 0) + w; } return n; };
  const alturaTabela = (p, larg) => {
    const util = larg - 34, fichas = [...p.guarda, ...p.solto];
    return 46 + 13 + 23 * linhas(p.texto, 17, util) + 11 + 26 + (fichas.length ? 12 + 20 + 6 + 32 * fila(fichas.map(f => mono(f, 14) + 38), util) - 6 : 0) + 19;
  };
  const alturaModulo = (p, larg) => {
    const util = larg - 38;
    if (p.barra && larg > 1400) return 78;
    return 18 + 40 + 12 + 36 * fila(p.tabelas.map(t => mono(t, 17) + 22), util) - 6 + (p.nota || p.alto ? 10 + 23 * linhas(p.nota || p.texto, 17, util) : 0) + 20;
  };

  const peca = (m, t) => { const g = b.modulos[m], p = g.tabelas[t]; return { id: t, tipo: 'tabela', nome: t, modulo: m, cor: g.cor, etiqueta: `Tabela de ${modulos[m].nome}`, guarda: [], solto: [], ...p }; };
  const ilha = (m, chave) => {
    const g = b.modulos[m], op = chave === 'lugar' ? { L: LT, vao: 28 } : { L: LT, vao: 20 };
    const pecas = Object.keys(g.tabelas).map(t => { const p = peca(m, t), [c, l, largo] = p[chave]; return { ...p, lugar: [c, l], largo: chave === 'celular' ? largo : p.largo, alto: chave === 'celular' ? undefined : p.alto }; });
    return grade('banco: ' + m, { pecas, ligacoes: g.ligacoes || [] }, { ...op, altura: alturaTabela });
  };
  /* Põe cada grupo no lugar: colunas de grupos empilhados */
  const PX = 26, PT = 70, PB = 26, V = 34;
  const junta = (colunas, chave) => {
    const pos = {}, lin = {}, nomes = {}, grupos = []; let x = 4, alto = 0;
    const cols = colunas.map(c => c.map(m => ({ m, g: ilha(m, chave) })));
    const altura = c => c.reduce((s, { g }) => s + g.a + PT + PB, (c.length - 1) * V);
    alto = Math.max(...cols.map(altura));
    for (const c of cols) {
      const larg = Math.max(...c.map(({ g }) => g.l)) + 2 * PX, folga = (alto - altura(c)) / c.length; let y = 4;
      for (const { m, g } of c) {
        const h = g.a + PT + PB + folga, dx = x + (larg - g.l) / 2, dy = y + PT;
        for (const [k, [a, q, l, z]] of Object.entries(g.pos)) pos[k] = [Math.round(a + dx), Math.round(q + dy), l, z];
        lin[m] = g.linhas.map(s => s.map(([a, q]) => [Math.round(a + dx), Math.round(q + dy)]));
        nomes[m] = g.nomes.map(([a, q, l, z]) => [Math.round(a + dx), Math.round(q + dy), l, z]);
        grupos.push({ x: Math.round(x), y: Math.round(y), l: Math.round(larg), a: Math.round(h), nome: modulos[m].nome, icone: modulos[m].icone, cor: b.modulos[m].cor, n: Object.keys(b.modulos[m].tabelas).length });
        y += h + V;
      }
      x += larg + V;
    }
    const ordem = colunas.flat();
    return { l: Math.round(x - V + 4), a: Math.round(alto + 8), pos, grupos, linhas: ordem.flatMap(m => lin[m]), nomes: ordem.flatMap(m => nomes[m]) };
  };
  const saida = {}, onde = {};
  b.abas.forEach((aba, i) => {
    const ms = aba.colunas.flat(); ms.forEach(m => Object.keys(b.modulos[m].tabelas).forEach(t => onde[t] = aba.id));
    const pecas = ms.flatMap(m => Object.keys(b.modulos[m].tabelas).map(t => peca(m, t))).map(({ lugar, celular, largo, alto, ...p }) => p);
    saida[aba.id] = { area: 'banco', mer: true, ordem: 21 + i, aba: aba.aba, titulo: b.titulo, resumo: aba.resumo, pecas, ligacoes: ms.flatMap(m => b.modulos[m].ligacoes || []), deitado: junta(aba.colunas, 'lugar'), emPe: junta([ms], 'celular') };
  });
  const fora = Object.keys(donas).filter(t => !onde[t]); if (fora.length) erro(`tabelas fora das abas: ${fora.join(', ')}`);
  for (const d of Object.values(saida)) for (const p of d.pecas) p.usada = Object.values(b.modulos).flatMap(g => Object.entries(g.tabelas)).filter(([, q]) => (q.guarda || []).includes(p.id)).map(([t]) => t);

  /* Mapa geral */
  const geral = Object.entries(b.modulos).map(([m, g]) => ({ id: m, tipo: 'grupo-mer', nome: modulos[m].nome, icone: modulos[m].icone, texto: modulos[m].texto, cor: g.cor, nota: g.nota, barra: barra(m) || undefined, tabelas: Object.keys(g.tabelas), etiqueta: `${Object.keys(g.tabelas).length} ${Object.keys(g.tabelas).length > 1 ? 'tabelas' : 'tabela'}`, abre: onde[Object.keys(g.tabelas)[0]], requisitos: [...new Set(Object.values(g.tabelas).flatMap(t => t.requisitos))].sort(), lugar: g.lugar, largo: g.largo, alto: g.alto }));
  const d = { area: 'banco', mer: true, geral: true, ordem: 20, aba: 'Mapa geral', titulo: b.titulo, resumo: b.resumo, pecas: geral, ligacoes: b.ligacoes.map(l => ({ ...l, tipo: 'futuro' })) };
  d.deitado = grade('banco', d, { L: LG, vao: 28, altura: alturaModulo });
  /* No celular, o mapa vira uma lista de grupos, e as setas viram "Guarda códigos de" */
  const LC = 560, ordem = b.abas.flatMap(a => a.colunas.flat()), pos = {}; let y = 4;
  for (const p of geral) p.usa = b.ligacoes.filter(l => l.de === p.id).map(l => modulos[l.para].nome);
  for (const m of [...ordem.filter(m => m !== 'sincronizacao'), 'sincronizacao']) {
    const p = geral.find(q => q.id === m), h = alturaModulo({ ...p, alto: undefined }, LC) + (p.usa.length ? 36 : 0);
    pos[m] = [4, y, LC, h]; y += h + 18;
  }
  d.emPe = { l: LC + 8, a: y - 14, pos, linhas: [], nomes: [], lista: true }; saida.banco = d;
  const cita = r => `**${r}** ${requisitos[r]}`;
  const lista = { area: 'banco', ordem: 30, aba: 'Lista', titulo: b.lista.titulo, resumo: b.lista.resumo, partes: [
    ...b.abas.flatMap(a => a.colunas.flat()).map(m => ({ nome: modulos[m].nome, busca: `${Object.keys(b.modulos[m].tabelas).length} no banco de dados`, icone: modulos[m].icone, cor: b.modulos[m].cor, blocos: [{ tabela: { classe: 'mer', colunas: ['Tabela', 'Para que serve', 'Requisito'], linhas: Object.entries(b.modulos[m].tabelas).map(([t, p]) => ['`' + t + '`', p.texto, p.requisitos.map(cita).join('\n')]) } }] })),
    { nome: 'Sem tabela', busca: 'O que é calculado na hora', blocos: [{ tabela: { classe: 'mer', colunas: ['Módulo', 'Por quê', 'Requisito'], linhas: Object.entries(b.sem_tabela).map(([r, t]) => [Object.values(modulos).find(m => m.requisitos.includes(r)).nome, t, cita(r)]) } }] },
    ...b.lista.fim] };
  return { diagramas: saida, lista, total: Object.keys(donas).length };
}
