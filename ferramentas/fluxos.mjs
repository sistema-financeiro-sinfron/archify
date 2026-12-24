// Lê conteudo/fluxos.yaml, confere cada passo com os módulos e as tabelas e monta uma página por fluxo.
export function montaFluxos(f, { modulos, requisitos, diagramas, donas, paginaDaTabela }) {
  const quem = { ...f.participantes };
  for (const [m, q] of Object.entries(modulos)) quem[m] = { nome: q.nome, sub: q.estrutura === 'hexagonal' ? 'Módulo de dinheiro' : 'Módulo simples', icone: q.icone, cor: q.estrutura === 'hexagonal' ? 'principal' : 'sistema' };
  const ligacoes = new Set(Object.values(diagramas).filter(d => d.nivel === 3).flatMap(d => d.ligacoes.map(l => `${l.de}>${l.para}>${l.tipo === 'evento' ? 'evento' : ''}`)));
  const paginas = {};
  for (const x of f.fluxos) {
    const erro = m => { throw new Error(`conteudo/fluxos.yaml, ${x.titulo}: ${m}`); };
    const pedidos = new Set(), usados = new Set(); let n = 0;
    if (paginas[x.id]) erro(`o id "${x.id}" se repete`);
    for (const q of x.quem) if (!quem[q]) erro(`"${q}" não é módulo nem participante`);
    for (const r of [...x.requisitos, ...x.se.map(s => s[2])]) if (!requisitos[r]) erro(`cita ${r}, que não existe`);
    for (const s of x.se) if (s.length !== 3) erro(`"${s[0]}" precisa de pergunta, resposta e requisito`);
    const passo = p => {
      if (p.junto) return { junto: p.junto, passos: p.passos.map(passo) };
      n++;
      const dois = p.em ? [p.em] : [p.de, p.para], onde = `passo ${n} (${p.texto})`;
      for (const q of dois) { if (!x.quem.includes(q)) erro(`${onde}: "${q}" não está em quem`); usados.add(q); }
      if (!p.em) {
        const evento = p.tipo === 'evento';
        if (p.tipo === 'volta') { if (!pedidos.has(`${p.para}>${p.de}`) && !(x.quem.includes('entrada') && p.para === 'aplicativo') && p.para !== 'administrador') erro(`${onde}: é uma resposta sem pedido`); }
        else if ((modulos[p.de] || p.de === 'automacoes') && p.para !== 'aplicativo' && p.para !== 'outro' && !(evento && p.para === 'sincronizacao') && !ligacoes.has(`${p.de}>${p.para}>${evento ? 'evento' : ''}`)) erro(`${onde}: ${p.de} não fala com ${p.para} em nenhum desenho do nível 3`);
        pedidos.add(`${p.de}>${p.para}`);
      }
      const donos = new Set(dois.flatMap(q => f.participantes[q]?.usa || [q]));
      for (const t of p.tabelas || []) { if (!donas[t]) erro(`${onde}: a tabela ${t} não existe`); if (!donos.has(donas[t])) erro(`${onde}: ${t} é do módulo ${donas[t]}`); }
      const i = x.quem.indexOf(p.em || p.de), j = p.em ? i : x.quem.indexOf(p.para);
      return { n, i, j, texto: p.texto, nota: p.nota, tipo: p.em ? 'nela' : p.tipo || 'pedido', tabelas: (p.tabelas || []).map(t => [t, paginaDaTabela(t)]) };
    };
    const passos = x.passos.map(passo), sobra = x.quem.filter(q => !usados.has(q));
    if (sobra.length) erro(`sem nenhum passo: ${sobra.join(', ')}`);
    paginas[x.id] = { area: 'fluxos', aba: x.aba, titulo: x.titulo, resumo: x.resumo, requisitos: x.requisitos, partes: [
      { nome: 'O caminho', busca: `${n} passos`, icone: 'fluxo', blocos: [{ sequencia: { quem: x.quem.map(q => { const { usa, ...r } = quem[q]; return r; }), passos } }] },
      { nome: 'E se...', busca: 'O que muda em cada caso', blocos: [{ ese: x.se }] },
    ] };
  }
  return paginas;
}
