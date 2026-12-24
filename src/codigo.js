const D = JSON.parse(document.getElementById('dados').textContent);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], tela = $('#tela');
const seg = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const mac = /Mac|iPhone|iPad/.test(navigator.platform), atalho = mac ? '⌘K' : 'Ctrl K';
const areas = D.site.areas, area = id => areas.find(a => a.id === id);
let parar = () => {};   // desliga o que a tela anterior deixou rodando
let escolher = null;    // peça ou tecnologia pedida pela busca

/* ---------- Formas do C4 ---------- */
const iconeDe = p => p.icone || (p.tipo === 'pessoa' ? 'pessoa' : p.tipo);
const pessoaSvg = (l, a, r = 27) => `<path class="corpo" d="M1 ${a - 19}V78C1 54 18 38 42 38H${l - 42}C${l - 18} 38 ${l - 1} 54 ${l - 1} 78V${a - 19}A18 18 0 0 1 ${l - 19} ${a - 1}H19A18 18 0 0 1 1 ${a - 19}Z" fill="#fff" stroke="#475569" stroke-opacity=".45"/><circle cx="${l / 2}" cy="${r + 3}" r="${r}" fill="#475569" stroke="#f5f5f7" stroke-width="5"/>`;
const cilindroSvg = (l, a, ry = 17) => `<path class="corpo" d="M1 ${ry + 1}V${a - ry - 1}A${l / 2 - 1} ${ry} 0 0 0 ${l - 1} ${a - ry - 1}V${ry + 1}" fill="#fff" stroke="#a85a06" stroke-opacity=".5"/><ellipse class="corpo" cx="${l / 2}" cy="${ry + 1}" rx="${l / 2 - 1}" ry="${ry}" fill="#fcefdc" stroke="#a85a06" stroke-opacity=".5"/>`;
const forma = (p, l, a) => p.tipo === 'pessoa' ? `<svg class="forma" viewBox="0 0 ${l} ${a}" aria-hidden="true">${pessoaSvg(l, a)}</svg>` : p.tipo === 'dados' ? `<svg class="forma" viewBox="0 0 ${l} ${a}" aria-hidden="true">${cilindroSvg(l, a)}</svg>` : '';
const fichas = (l, c) => l.map(t => `<code class="ficha${c || ''}">${icone(c ? 'solto' : 'ligacao')}${seg(t)}</code>`).join('');
const selo = r => `<small class="selo${r.startsWith('RNF') ? ' rnf' : ''}">${r}</small>`;
let comCampos = true;   // mostra os campos dentro das tabelas
const MARCAS = { chave: ['chave', 'Chave da tabela'], liga: ['ligacao', 'Ligação com tabela do mesmo grupo'], codigo: ['codigo2', 'Código de tabela de outro grupo'], solto: ['solto', 'Código que serve para mais de uma tabela'] };
const marcaCampo = f => f.k ? `<i class="${f.k}" title="${MARCAS[f.k][1]}">${icone(MARCAS[f.k][0])}</i>` : '<i></i>';
function pecaHtml(p, [x, y, l, a], marcada) {
  const abre = c => `<button type="button" class="peca ${c}" data-p="${p.id}" aria-pressed="${marcada}" style="--cor:${p.cor};left:${x}px;top:${y}px;width:${l}px;height:${a}px">`;
  if (p.tipo === 'tabela' && comCampos) return `${abre('tabela')}<span class="faixa">${icone('tabela')}<b>${seg(p.nome)}</b><span class="fila">${p.requisitos.map(selo).join('')}</span></span><span class="corpo campos">${p.campos.map(f => `<span class="${f.o ? 'opc' : ''}">${marcaCampo(f)}<code>${f.n}</code><small>${f.t}</small></span>`).join('')}</span></button>`;
  if (p.tipo === 'tabela') return `${abre('tabela')}<span class="faixa">${icone('tabela')}<b>${seg(p.nome)}</b></span><span class="corpo"><span class="faz">${seg(p.texto)}</span><span class="fila">${p.requisitos.map(selo).join('')}</span>${p.guarda.length + p.solto.length ? `<span class="guarda"><small>Guarda o código de</small><span class="fila">${fichas(p.guarda)}${fichas(p.solto, ' solta')}</span></span>` : ''}</span></button>`;
  if (p.tipo === 'grupo-mer') {
    const cab = `<span class="cab"><span class="bloco-ic">${icone(p.icone)}</span><b>${seg(p.nome)}</b></span>`, fila = l === 560, nota = p.nota || p.alto && !fila ? `<span class="nota">${seg(p.nota || p.texto)}</span>` : '';
    return `${abre(p.barra && l > 1400 ? 'grupo-mer barra' : 'grupo-mer')}${cab}<span class="fila">${p.tabelas.map(t => `<code>${t}</code>`).join('')}</span>${nota}${fila && p.usa.length ? `<span class="usa">Guarda códigos de <b>${seg(p.usa.join(', '))}</b></span>` : ''}</button>`;
  }
  const cab = p.tipo === 'pessoa' || p.tipo === 'dados' ? `<b>${seg(p.nome)}</b>` : `<span class="cab"><span class="bloco-ic">${icone(iconeDe(p))}</span><b>${seg(p.nome)}</b></span>`;
  return `<button type="button" class="peca ${p.tipo}${p.principal ? ' principal' : ''}" data-p="${p.id}" aria-pressed="${marcada}" style="left:${x}px;top:${y}px;width:${l}px;height:${a}px">${forma(p, l, a)}${cab}<i>${seg(p.etiqueta)}</i><span class="faz">${seg(p.texto)}</span>${p.abre ? `<span class="descer" title="Abrir por dentro">${icone('entrar')}</span>` : ''}</button>`;
}
const LEGENDA = [
  ['<circle cx="17" cy="6" r="5.500" fill="#475569"/><path d="M4 26v-7a8 8 0 0 1 8-7h10a8 8 0 0 1 8 7v7z" fill="#fff" stroke="#475569"/>', 'Pessoa'],
  ['<rect x="1" y="3" width="32" height="20" rx="5" fill="#2152e5"/>', 'Sistema de software'],
  ['<rect x="1" y="3" width="32" height="20" rx="5" fill="#fff" stroke="#c3c9d4"/><rect x="5" y="8" width="10" height="10" rx="3" fill="#2152e5"/>', 'Contêiner'],
  ['<rect x="1" y="3" width="32" height="20" rx="5" fill="#fff" stroke="#c3c9d4"/><rect x="5" y="8" width="10" height="10" rx="3" fill="#0b7a58"/>', 'Contêiner principal', 2],
  ['<rect x="1" y="3" width="32" height="20" rx="5" fill="#fff" stroke="#c3c9d4"/><rect x="5" y="8" width="10" height="10" rx="3" fill="#0b7a58"/>', 'Módulo com regra de dinheiro (hexagonal)', 3],
  ['<rect x="1" y="3" width="32" height="20" rx="5" fill="#fff" stroke="#c3c9d4"/><rect x="5" y="8" width="10" height="10" rx="3" fill="#2152e5"/>', 'Módulo em camadas', 3],
  ['<path d="M5 6v14c0 5 24 5 24 0V6" fill="#fff" stroke="#a85a06"/><ellipse cx="17" cy="6" rx="12" ry="4" fill="#fcefdc" stroke="#a85a06"/>', 'Banco de dados ou arquivos'],
  ['<rect x="1" y="3" width="32" height="20" rx="5" fill="#f0f1f4" stroke="#8b93a3" stroke-dasharray="4 3"/>', 'Sistema externo'],
  ['<path d="M1 13h27" stroke="#7b8799" stroke-width="2"/><path d="M26 8l7 5-7 5z" fill="#7b8799"/>', 'Relação, no sentido da seta'],
  ['<path d="M1 13h27" stroke="#7b8799" stroke-width="2" stroke-dasharray="4 4"/><path d="M26 8l7 5-7 5z" fill="#7b8799"/>', 'Tempo real (SSE) ou futuro', 2],
  ['<path d="M1 13h27" stroke="#7b8799" stroke-width="2" stroke-dasharray="4 4"/><path d="M26 8l7 5-7 5z" fill="#7b8799"/>', 'Evento ou tempo real', 3],
];
const pe = 'M1 13h32M33 7L23 13l10 6', risco = 'M6 8v10';
const LEGENDA_MER = {
  campos: Object.values(MARCAS).map(([i, t], n) => [`<g transform="translate(5 1)" stroke="${['#a85a06', '#2152e5', '#6a6a71', '#6a6a71'][n]}" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round">${ICONES[i]}</g>`, t]).concat([['<path d="M4 9h26M4 17h18" stroke="#1d1d1f" stroke-width="2.600"/>', 'Campo obrigatório'], ['<path d="M4 9h26M4 17h18" stroke="#a9adb6" stroke-width="2"/>', 'Campo opcional']]),
  geral: [[`<path d="M1 13h27" stroke="#7b8799" stroke-width="2" stroke-dasharray="4 4"/><path d="M26 8l7 5-7 5z" fill="#7b8799"/>`, 'Guarda só o código da outra tabela']],
  aba: [
    [`<path d="${pe}${risco}" stroke="#7b8799" stroke-width="2"/>`, 'Uma para várias'],
    [`<path d="M1 13h32M6 8v10M28 8v10" stroke="#7b8799" stroke-width="2"/>`, 'Uma para uma'],
    ['<rect x="1" y="3" width="32" height="20" rx="7" fill="#eef0f4"/><path d="M9 13h16" stroke="#515157" stroke-width="2"/>', 'Código de uma tabela de outro grupo'],
    ['<rect x="1.500" y="3.500" width="31" height="19" rx="7" fill="#fff" stroke="#8b93a3" stroke-dasharray="4 3"/><path d="M9 13h16" stroke="#8b93a3" stroke-width="2"/>', 'Código que serve para mais de um lugar'],
  ],
};

/* Caminho com cantos arredondados */
function caminho(p, raio = 16) {
  let d = `M${p[0]}`;
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, c] = [p[i - 1], p[i], p[i + 1]];
    const perto = q => { const x = q[0] - b[0], y = q[1] - b[1], n = Math.hypot(x, y) || 1, r = Math.min(raio, n / 2); return [b[0] + x / n * r, b[1] + y / n * r]; };
    d += `L${perto(a)}Q${b} ${perto(c)}`;
  }
  return d + `L${p.at(-1)}`;
}

/* ---------- Visão geral ---------- */
function miniatura(a) {
  const d = D.diagramas[a.id];
  if (!d) return `<svg viewBox="0 0 260 120" aria-hidden="true">${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${8 + i % 3 * 84}" y="${10 + (i / 3 | 0) * 54}" width="74" height="44" rx="11" fill="#fff" stroke="#b9c1ce" stroke-width="1.500" stroke-dasharray="5 5"/>`).join('')}</svg>`;
  const v = d.deitado, g = v.pos._grupo;
  return `<svg viewBox="-4 -4 ${v.l + 8} ${v.a + 8}" aria-hidden="true">${g ? `<rect x="${g[0]}" y="${g[1]}" width="${g[2]}" height="${g[3]}" rx="40" fill="none" stroke="#a9b4c6" stroke-width="5" stroke-dasharray="16 14"/>` : ''}${v.linhas.map(l => `<path d="${caminho(l)}" fill="none" stroke="#a3aebf" stroke-width="7"/>`).join('')}${d.pecas.map(p => {
    const [x, y, l, h] = v.pos[p.id];
    if (p.tipo === 'pessoa' || p.tipo === 'dados') return `<g transform="translate(${x} ${y})" stroke-width="6">${p.tipo === 'pessoa' ? pessoaSvg(l, h, 34) : cilindroSvg(l, h, 28)}</g>`;
    return `<rect x="${x}" y="${y}" width="${l}" height="${h}" rx="30" fill="${p.tipo === 'sistema' ? '#2152e5' : p.tipo === 'externo' ? '#f0f1f4' : '#fff'}" stroke="${p.principal ? '#0b7a58' : p.tipo === 'externo' ? '#a5adbb' : '#2152e5'}" stroke-width="6" ${p.tipo === 'externo' ? 'stroke-dasharray="16 12"' : ''}/>`;
  }).join('')}</svg>`;
}
const PASSOS = ['Uma pessoa lança a despesa', 'O servidor confere e faz as contas', 'O banco de dados guarda', 'O outro aparelho mostra na hora'];
const TRILHOS = ['M204 150H388', 'M480 204V268', 'M480 268V204', 'M572 150H756'];
function celular(x, id) {
  return `<g transform="translate(${x} 10)"><rect x="1" y="1" width="150" height="296" rx="30" fill="#1d1d1f"/><rect x="8" y="8" width="136" height="282" rx="24" fill="#f5f5f7"/><rect x="54" y="15" width="44" height="11" rx="6" fill="#1d1d1f"/>
  <rect x="18" y="40" width="116" height="72" rx="15" fill="#2152e5"/><text x="30" y="62" fill="#dbe4ff" font-size="13" font-weight="500">Neste mês</text><path d="M30 98l20-13 18 7 26-19 28 10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  ${[0, 1].map(i => `<g transform="translate(18 ${176 + i * 51})"><rect width="116" height="43" rx="13" fill="#fff"/><rect x="10" y="10" width="23" height="23" rx="8" fill="#e9edf2"/><rect x="42" y="18" width="${40 - i * 9}" height="7" rx="3.500" fill="#c5ccd7"/></g>`).join('')}
  <g id="${id}" transform="translate(18 124)"><rect width="116" height="43" rx="13" fill="#fff" stroke="#0b7a58" stroke-width="2"/><rect x="10" y="10" width="23" height="23" rx="8" fill="#e4f4ed"/><path d="M15 18h13l-1.500 9h-10zM18.500 18a3 3 0 0 1 6 0" fill="none" stroke="#0b7a58" stroke-width="1.700"/><text x="41" y="26.500" fill="#1d1d1f" font-weight="600" font-size="14">Mercado</text></g></g>`;
}
function inicio() {
  const niveis = areas.filter(a => a.nivel), outras = areas.filter(a => !a.nivel);
  tela.innerHTML = `<div class="pagina">
    <h1>${seg(D.site.titulo)}</h1><p class="guia">${seg(D.site.resumo)}</p>
    <div class="bloco cena grade-pontos">
      <svg viewBox="0 0 960 372" role="img" aria-label="Uma despesa sai de um celular, passa pelo servidor, é guardada no banco de dados e aparece no outro celular">
        ${TRILHOS.map((t, i) => i === 2 ? '' : `<path d="${t}" stroke="#b4bece" stroke-width="2.500" stroke-dasharray="2 8" stroke-linecap="round"/>`).join('')}
        ${celular(52, 'cel1')}${celular(756, 'cel2')}
        <rect x="388" y="96" width="184" height="108" rx="22" fill="#fff" stroke="#d6dbe4"/><rect x="406" y="126" width="46" height="46" rx="13" fill="#e4f4ed"/><g transform="translate(416 136) scale(1.1)" fill="none" stroke="#0b7a58" stroke-width="1.700" stroke-linecap="round">${ICONES.servidor}</g><text x="465" y="146" fill="#1d1d1f" font-size="19" font-weight="650" letter-spacing="-.3">Servidor</text><text x="465" y="168" fill="#515157" font-size="15">Java</text>
        <g transform="translate(396 268)">${cilindroSvg(168, 96, 15)}<text x="84" y="63" text-anchor="middle" fill="#1d1d1f" font-size="17" font-weight="650">Banco de dados</text></g>
        <g id="bola"><circle r="13" fill="#0b7a58" opacity=".18"/><circle r="7" fill="#0b7a58"/></g>
      </svg>
      <div class="passos">${PASSOS.map((p, i) => `<button type="button" id="passo-${i}">${p}</button>`).join('')}</div>
    </div>
    <div class="numeros">${D.site.numeros.map(n => `<div><b>${seg(n.valor)}</b><span>${seg(n.texto)}</span></div>`).join('')}</div>
    <h2>Do sistema inteiro até as peças</h2><p>O C4 Model funciona como um mapa. Cada nível aproxima mais.</p>
    <div class="niveis">${niveis.map(a => `<a class="bloco nivel" href="#${a.id}"><div class="mini grade-pontos">${miniatura(a)}</div><div><h3>${seg(a.nome)}</h3><p>${seg(a.texto)}</p>${a.situacao === 'pronto' ? `<span class="abrir">Abrir nível ${a.nivel}${icone('seta')}</span>` : `<span class="abrir espera">Nível ${a.nivel}, em breve</span>`}</div></a>`).join('')}</div>
    <h2>Outras visões</h2>
    <div class="bloco lista">${outras.map(a => `<a href="#${a.id}"><div class="quadradinho">${icone(a.icone)}</div><span><b>${seg(a.nome)}</b>${seg(a.texto)}</span>${a.situacao === 'pronto' ? '<small class="pronto">Pronto</small>' : '<small>Na construção</small>'}</a>`).join('')}</div>
  </div>`;
  const bola = $('#bola'), trilhos = TRILHOS.map(t => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', t); return p; });
  let passo = 0, t0 = performance.now(), quadro = 0;
  const chegou = v => { $('#cel2').style.opacity = v ? 1 : 0; };
  const mostra = () => { $$('.passos button').forEach((b, i) => b.classList.toggle('vale', i === passo)); chegou(passo === 3 && calmo); };
  const roda = agora => {
    const k = Math.min((agora - t0) / 2100, 1), f = Math.min(k * 1.6, 1), s = f * f * (3 - 2 * f), p = trilhos[passo];
    const q = p.getPointAtLength(p.getTotalLength() * s); bola.setAttribute('transform', `translate(${q.x} ${q.y})`);
    if (passo === 3) chegou(f === 1);
    if (k === 1) { passo = (passo + 1) % 4; t0 = agora; mostra(); }
    quadro = requestAnimationFrame(roda);
  };
  $$('.passos button').forEach((b, i) => b.onclick = () => { passo = i; t0 = performance.now(); mostra(); });
  if (calmo) { passo = 3; bola.remove(); mostra(); } else { mostra(); quadro = requestAnimationFrame(roda); }
  parar = () => cancelAnimationFrame(quadro);
}

/* ---------- Diagramas ---------- */
function abas(id, area) {
  const irmaos = [...Object.entries(D.diagramas), ...Object.entries(D.paginas)].filter(([, o]) => o.area === area && o.aba);
  return irmaos.length > 1 ? `<div class="abas" role="group" aria-label="Partes desta visão">${irmaos.map(([k, o]) => `<a href="#${k}"${k === id ? ' aria-current="true"' : ''}>${seg(o.aba)}</a>`).join('')}</div>` : '';
}
const camposHtml = l => `<ul class="ficha-campos">${l.map(f => `<li class="${f.o ? 'opc' : ''}">${marcaCampo(f)}<div><code>${f.n}</code><small>${f.t}${f.o ? ', opcional' : ''}</small><p>${rico(f.x)}</p></div></li>`).join('')}</ul>`;
const tabela = n => { for (const [a, d] of Object.entries(D.diagramas)) { const p = d.mer && !d.geral && d.pecas.find(q => q.id === n); if (p) return [a, p]; } };
const diagrama2 = id => { parar(); diagrama(id); };
function diagrama(id) {
  const d = D.diagramas[id], peca = k => d.pecas.find(p => p.id === k);
  tela.innerHTML = `<div class="mesa grade-pontos"><div class="quadro"><div class="palco"></div></div>
    <div class="titulo"><p>${d.mer ? (d.campos && comCampos ? 'Diagrama Entidade-Relacionamento (DER)' : 'Modelo Entidade-Relacionamento (MER)') : `C4 Model, nível ${d.nivel}`}</p><div class="linha-titulo"><h1>${seg(d.titulo)}</h1>${abas(id, d.area)}</div>${d.campos ? `<div class="linha-resumo"><p>${seg(d.resumo)}</p>` : `<p>${seg(d.resumo)}</p>`}${d.campos ? `<label class="interruptor"><input type="checkbox" id="campos"${comCampos ? ' checked' : ''}><span></span>Mostrar os campos</label></div>` : ''}</div>
    <details class="legenda vidro"${!d.mer && innerWidth > 1100 && innerHeight > 860 ? ' open' : ''}${d.geral ? ' data-geral' : ''}><ul>${(d.mer ? [...LEGENDA_MER[d.geral ? 'geral' : 'aba'].slice(0, comCampos && !d.geral ? 2 : 9), ...(comCampos && !d.geral ? LEGENDA_MER.campos : [])] : LEGENDA.filter(([, , n]) => !n || (n === 3) === (d.nivel === 3)).filter(([, t]) => d.nivel < 3 || !/^(Pessoa|Sistema|Banco)/.test(t))).map(([s, t]) => `<li><svg viewBox="0 0 34 26" fill="none" aria-hidden="true">${s}</svg>${t}</li>`).join('')}</ul><summary>Legenda${d.mer ? '' : ' do C4'}</summary></details>
    <div class="controles vidro"><button type="button" id="menos" aria-label="Diminuir">${icone('menos')}</button><output id="zoom"></output><button type="button" id="mais" aria-label="Aumentar">${icone('mais')}</button><button type="button" id="ajustar" aria-label="Mostrar tudo" title="Mostrar tudo">${icone('ajustar')}</button><button type="button" id="cheia" aria-label="Tela cheia" title="Tela cheia">${icone('cheia')}</button></div></div>`;
  $('.abas [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  const mesa = $('.mesa'), quadro = $('.quadro'), palco = $('.palco');
  let v, z = 1, x = 0, y = 0, fixa = null, mexeu = false;
  const aplica = suave => {
    palco.classList.toggle('suave', !!suave); palco.style.transform = `translate(${x}px,${y}px) scale(${z})`; $('#zoom').textContent = Math.round(z * 100) + '%';
    mesa.style.backgroundSize = `${22 * z}px ${22 * z}px`; mesa.style.backgroundPosition = `${x}px ${y}px`;
  };
  const area = () => {
    const l = quadro.clientWidth, a = quadro.clientHeight, m = l < 620 ? 12 : 30, topo = $('.titulo').offsetHeight - (l < 620 ? 8 : 12);
    return { m, topo, l: l - 2 * m, a: a - topo - (l < 620 ? 74 : 78) };
  };
  const cabe = (f, r) => Math.min(r.l / f.l, r.a / f.a);
  function monta() {
    const r = area(), estreita = r.l < 700, D2 = d.campos && comCampos ? d.campos : d;
    v = d.mer ? (estreita ? D2.emPe : D2.deitado) : !estreita && cabe(d.deitado, r) >= cabe(d.emPe, r) * .8 ? d.deitado : estreita ? d.emPe : cabe(d.emPe, r) > cabe(d.deitado, r) ? d.emPe : d.deitado;
    const g = v.pos._grupo, cx = ([a, b, l, h]) => `left:${a}px;top:${b}px;width:${l}px;height:${h}px`;
    palco.style.width = v.l + 'px'; palco.style.height = v.a + 'px';
    const ponta = (n, c) => `<marker id="${n}" viewBox="0 0 18 18" refX="17" refY="9" markerWidth="18" markerHeight="18" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="${/muitos/.test(n) ? 'M17 2L4 9l13 7' : 'M9 3v12'}" style="fill:none;stroke:${c};stroke-width:1.800"/></marker>`, er = d.mer && !d.geral;
    const pontas = (l, viva) => er ? `marker-start="url(#um${viva})" marker-end="url(#${l.fim || 'muitos'}${viva})"` : `marker-end="url(#seta${viva})"`;
    palco.innerHTML = (v.grupos || []).map(q => `<div class="zona" style="--cor:${q.cor};${cx([q.x, q.y, q.l, q.a])}"><span class="bloco-ic">${icone(q.icone)}</span><b>${seg(q.nome)}</b><small>${q.n} ${q.n > 1 ? 'tabelas' : 'tabela'}</small></div>`).join('') + (g ? `<div class="grupo" style="${cx(g)}">${seg(d.grupo)}<small>[${seg(d.grupoTipo || 'Sistema de software')}]</small></div>` : '') +
      `<svg class="fios" width="${v.l}" height="${v.a}" aria-hidden="true"><defs>${[['seta', 'var(--seta)'], ['seta-viva', 'var(--sistema)']].map(([n, c]) => `<marker id="${n}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="15" markerHeight="15" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 .8L10 5L0 9.200z" style="fill:${c}"/></marker>`).join('')}${er ? ponta('um', 'var(--seta)') + ponta('um-viva', 'var(--sistema)') + ponta('muitos', 'var(--seta)') + ponta('muitos-viva', 'var(--sistema)') : ''}</defs>
      ${(v.lista ? [] : d.ligacoes).map((l, n) => `<g data-l="${n}" class="${l.tipo || ''}"><path d="${caminho(v.linhas[n])}" ${pontas(l, '')}/></g>`).join('')}</svg>` +
      (v.lista ? [] : d.ligacoes).map((l, n) => `<div class="pilula" data-l="${n}" style="${cx(v.nomes[n])}">${seg(l.texto)}${l.detalhe ? `<small>[${seg(l.detalhe)}]</small>` : ''}</div>`).join('') +
      d.pecas.map(p => pecaHtml(p, v.pos[p.id], fixa === p.id)).join('');
    palco.querySelectorAll('.peca').forEach(b => {
      b.onmouseenter = b.onfocus = () => foca(b.dataset.p); b.onmouseleave = b.onblur = () => foca(fixa);
      const desce = () => { const a = peca(b.dataset.p).abre; if (a) location.hash = a; };
      b.onclick = e => { if (mexeu) return; if (e.target.closest('.descer')) desce(); else detalhe(b.dataset.p); };
      b.ondblclick = desce;
    });
    ajusta(); foca(fixa); if (fixa) revela();
  }
  function ajusta(suave) {
    const r = area(); z = Math.max(quadro.clientWidth < 900 ? (d.mer ? Math.max(.5, Math.min(.62, r.l / v.l)) : .62) : .4, Math.min(cabe(v, r), 1.15));
    x = r.m + (r.l - v.l * z) / 2; y = r.topo + Math.max(0, (r.a - v.a * z) / 2); aplica(suave);
  }
  function foca(k) {
    palco.classList.toggle('foca', !!k);
    const viz = new Set([k]);
    d.ligacoes.forEach(l => { if (l.de === k || l.para === k) { viz.add(l.de); viz.add(l.para); } });
    palco.querySelectorAll('[data-l]').forEach(e => {
      const l = d.ligacoes[e.dataset.l], sim = l.de === k || l.para === k;
      e.classList.toggle('fora', !!k && !sim); e.classList.toggle('viva', !!k && sim); e.classList.toggle('saida', !!k && sim && !(d.mer && !d.geral));
      const fio = e.querySelector('path'), viva = k && sim ? '-viva' : ''; if (!fio) return;
      if (d.mer && !d.geral) { fio.setAttribute('marker-start', `url(#um${viva})`); fio.setAttribute('marker-end', `url(#${l.fim || 'muitos'}${viva})`); } else fio.setAttribute('marker-end', `url(#seta${viva})`);
    });
    palco.querySelectorAll('[data-p]').forEach(e => e.classList.toggle('fora', !!k && !viz.has(e.dataset.p)));
  }
  /* Traz a peça escolhida para a parte livre da tela, ao lado do painel */
  function revela() {
    const [px, py, pl, pa] = v.pos[fixa], baixo = quadro.clientWidth < 620, r = area();
    const livreL = quadro.clientWidth - (baixo ? 0 : 388), livreA = baixo ? quadro.clientHeight * .38 : quadro.clientHeight - 80;
    const esq = x + px * z, dir = esq + pl * z, cima = y + py * z, fim = cima + pa * z;
    if (dir > livreL - 24) x -= dir - livreL + 24; else if (esq < 16) x += 16 - esq;
    if (baixo) y += (r.topo + livreA - pa * z) / 2 - cima; else if (fim > livreA) y -= fim - livreA; else if (cima < 16) y += r.topo - cima;
    aplica(true);
  }
  function detalhe(k) {
    const tinha = !!fixa; fixa = k; $('.painel')?.remove();
    palco.querySelectorAll('.peca').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === k)); foca(k);
    if (!k) { if (tinha) ajusta(true); return; }
    const p = peca(k), lig = (t, ls, lado) => ls.length ? `<h3>${t}</h3><ul class="conversa">${ls.map(l => { const o = peca(l[lado]); return `<li><button type="button" data-ir="${o.id}">${icone(iconeDe(o))}<span><b>${seg(o.nome)}</b><small>${seg(l.texto)}${l.detalhe ? ` [${seg(l.detalhe)}]` : ''}</small></span>${icone('seta')}</button></li>`; }).join('')}</ul>` : '';
    const outras = (t, ts) => ts?.length ? `<h3>${t}</h3><ul class="conversa">${ts.map(n => { const [a, q] = tabela(n); return `<li><a href="#${a}" data-tab="${n}" data-a="${a}" style="--cor:${q.cor}">${icone('tabela')}<span><b>${n}</b><small>${seg(q.etiqueta)}</small></span>${icone('seta')}</a></li>`; }).join('')}</ul>` : '';
    mesa.insertAdjacentHTML('beforeend', `<section class="painel vidro" aria-label="Detalhes de ${seg(p.nome)}"><button type="button" class="fechar" aria-label="Fechar">${icone('fechar')}</button><div>
      <h2>${seg(p.nome)}</h2><p class="tipo" style="color:${p.cor || ''}${p.cor ? ';--x:' : ''}var(--${p.principal ? 'principal' : { pessoa: 'pessoa', dados: 'dados', externo: 'externo' }[p.tipo] || 'sistema'})">${seg(p.etiqueta)}</p>
      <p class="resumo">${seg(p.texto)}</p>${p.abre ? `<a class="botao" href="#${p.abre}">${d.mer ? 'Abrir as tabelas' : 'Abrir por dentro'}${icone('seta')}</a>` : ''}
      ${p.campos ? `<h3>${p.campos.length} campos</h3>${camposHtml(p.campos)}` : ''}
      ${p.faz ? `<h3>O que faz</h3><ul class="faz">${p.faz.map(f => `<li>${seg(f)}</li>`).join('')}</ul>` : ''}
      ${d.mer ? `${outras('Tabelas', p.tabelas)}${lig('Ligada a', d.ligacoes.filter(l => l.de === k), 'para')}${lig(p.tabelas ? 'Usada por' : 'Vem de', d.ligacoes.filter(l => l.para === k && l.de !== k), 'de')}${outras('Guarda o código de', p.guarda)}${p.solto?.length ? `<h3>Código que serve para mais de um lugar</h3><p class="fila">${fichas(p.solto, ' solta')}</p>` : ''}${outras('Quem guarda o código dela', p.usada)}` : lig('Recebe de', d.ligacoes.filter(l => l.para === k), 'de') + lig('Envia para', d.ligacoes.filter(l => l.de === k), 'para')}
      ${p.requisitos ? `<h3>Requisitos ligados</h3><ul class="selos">${p.requisitos.map(r => `<li class="${r.startsWith('RNF') ? 'rnf' : ''}"><b>${r}</b>${seg(D.requisitos[r])}</li>`).join('')}</ul>` : ''}</div></section>`);
    if (tinha) $('.painel').style.animation = 'none';
    $('.painel .fechar').onclick = () => { detalhe(null); palco.querySelector(`[data-p="${k}"]`)?.focus({ preventScroll: true }); foca(null); };
    $$('.painel [data-tab]').forEach(b => b.onclick = e => { e.preventDefault(); if (b.dataset.a === id) detalhe(b.dataset.tab); else { escolher = b.dataset.tab; location.hash = b.dataset.a; } });
    $$('[data-ir]').forEach(b => b.onclick = () => detalhe(b.dataset.ir));
    revela();
  }
  if ($('#campos')) $('#campos').onchange = e => { comCampos = e.target.checked; escolher = fixa; diagrama2(id); };
  const zoom = (f, cx = quadro.clientWidth / 2, cy = quadro.clientHeight / 2, suave) => { const n = Math.max(.35, Math.min(2.5, z * f)); x = cx - (cx - x) * n / z; y = cy - (cy - y) * n / z; z = n; aplica(suave); };
  $('#mais').onclick = () => zoom(1.25, undefined, undefined, true); $('#menos').onclick = () => zoom(.8, undefined, undefined, true); $('#ajustar').onclick = () => ajusta(true);
  $('#cheia').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else mesa.requestFullscreen?.().catch(() => {}); };
  /* Arrastar com um dedo ou mouse, aproximar com dois dedos */
  const dedos = new Map(); let inicioX = 0, inicioY = 0;
  quadro.onpointerdown = e => { dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 1) { mexeu = false; inicioX = e.clientX; inicioY = e.clientY; } };
  const move = e => {
    const antes = dedos.get(e.pointerId); if (!antes) return;
    const agora = [e.clientX, e.clientY];
    if (dedos.size === 2) {
      const outro = [...dedos].find(([k]) => k !== e.pointerId)[1], dist = q => Math.hypot(q[0] - outro[0], q[1] - outro[1]), r = quadro.getBoundingClientRect();
      mexeu = true; zoom(dist(agora) / (dist(antes) || 1), (agora[0] + outro[0]) / 2 - r.left, (agora[1] + outro[1]) / 2 - r.top);
    } else {
      if (!mexeu && Math.hypot(e.clientX - inicioX, e.clientY - inicioY) < 6) return;
      if (!mexeu) antes[0] = inicioX, antes[1] = inicioY;
      mexeu = true; x += agora[0] - antes[0]; y += agora[1] - antes[1]; aplica();
    }
    dedos.set(e.pointerId, agora);
  };
  const solta = e => dedos.delete(e.pointerId);
  const vazio = e => { if (!mexeu && !e.target.closest('.peca') && fixa) detalhe(null); };
  const roda = e => { e.preventDefault(); const r = quadro.getBoundingClientRect(); if (e.ctrlKey || e.metaKey || !e.deltaX && Math.abs(e.deltaY) >= 50) zoom(e.deltaY < 0 ? 1.12 : .89, e.clientX - r.left, e.clientY - r.top); else { x -= e.deltaX; y -= e.deltaY; aplica(); } };
  const esc = e => { if (e.key === 'Escape' && fixa && !busca.open) detalhe(null); };
  quadro.addEventListener('wheel', roda, { passive: false }); quadro.addEventListener('click', vazio);
  addEventListener('pointermove', move); addEventListener('pointerup', solta); addEventListener('pointercancel', solta); addEventListener('keydown', esc);
  let medida = '';
  const olho = new ResizeObserver(() => { const m = mesa.clientWidth + 'x' + mesa.clientHeight; if (m !== medida) { medida = m; monta(); } });
  medida = mesa.clientWidth + 'x' + mesa.clientHeight; monta(); olho.observe(mesa);
  if (escolher) detalhe(escolher); escolher = null;
  parar = () => { olho.disconnect(); removeEventListener('pointermove', move); removeEventListener('pointerup', solta); removeEventListener('pointercancel', solta); removeEventListener('keydown', esc); };
}

/* ---------- Tecnologias e áreas em breve ---------- */
function tecnologias() {
  const T = D.tecnologias;
  tela.innerHTML = `<div class="pagina tecs"><h1>${seg(T.titulo)}</h1><p class="guia">${seg(T.resumo)}</p>${T.grupos.map(g => `<section><h2>${seg(g.nome)}</h2><div>${Object.entries(g.itens).map(([n, t]) => `<p data-t="${seg(n)}"><b>${seg(n)}</b><span>${seg(t[0].toUpperCase() + t.slice(1))}</span></p>`).join('')}</div></section>`).join('')}</div>`;
  const e = escolher && $$('[data-t]').find(q => q.dataset.t === escolher); escolher = null;
  if (e) { e.classList.add('alvo'); e.scrollIntoView({ block: 'center' }); }
}
/* Páginas de texto: cada bloco de conteudo/paginas vira uma parte da tela */
const rico = t => seg(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, (_, x) => selo(x));
const pinta = c => seg(c).replace(/(&#\d+;)|(\/\/.*|(?<=\s)#(?!\d).*)|\b(Funcionalidade|Cenário|Dado|Quando|Então|E|class|void|var|new|return|public|record|static|import|package|private|final|int|long)\b|(@\w+)/gm, (t, ent, com, pal, ano) => ent ? t : com ? `<i>${t}</i>` : pal ? `<b>${t}</b>` : `<u>${t}</u>`);
const BLOCOS = {
  texto: b => `<p class="corrido">${rico(b.texto)}</p>`,
  tabela: b => `<div class="bloco rola"><table class="${b.tabela.colunas.length > 3 ? 'larga4 ' : ''}${b.tabela.classe || ''}"><thead><tr>${b.tabela.colunas.map(c => `<th>${seg(c)}</th>`).join('')}</tr></thead><tbody>${b.tabela.linhas.map(l => `<tr>${l.map((c, i) => `<td${b.tabela.colunas.length > 3 ? ` data-c="${seg(b.tabela.colunas[i])}"` : ''}>${i ? rico(c) : `<b>${rico(c)}</b>`}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  codigo: b => `<figure class="codigo${/\.java$/.test(b.arquivo) ? '' : ' exemplo'}"><figcaption>${seg(b.arquivo)}</figcaption><pre tabindex="0"><code>${pinta(b.codigo.trimEnd())}</code></pre></figure>`,
  arvore: b => `<div class="bloco arvore">${b.arvore.trimEnd().split('\n').map(l => { const [, antes, nome, nota] = l.match(/^(\s*)(\S+)\s*(.*)$/); return `<p style="--n:${antes.length / 2}"${/\/$/.test(nome) ? '' : ' class="arq"'}>${icone(/\/$/.test(nome) ? 'pasta' : 'arquivinho')}<code>${seg(nome.replace(/\/$/, ''))}</code><span>${rico(nota)}</span></p>`; }).join('')}</div>`,
  passos: b => `<ol class="etapas">${b.passos.map(([n, t]) => `<li><b>${seg(n)}</b><span>${rico(t)}</span></li>`).join('')}</ol>`,
  tabelas: b => `<div class="gavetas">${b.tabelas.map(t => `<details style="--cor:${t.cor}" data-gaveta="${t.nome}"><summary><span><b>${t.nome}</b><span>${seg(t.texto)}</span></span><span class="fila">${t.requisitos.map(r => `<span title="${seg(D.requisitos[r])}">${selo(r)}</span>`).join('')}</span><small>${t.campos.length} campos</small></summary>${camposHtml(t.campos)}</details>`).join('')}</div>`,
  lista: b => `<ul class="bloco vai">${b.lista.map(m => `<li>${icone('meta')}<span>${rico(m)}</span></li>`).join('')}</ul>`,
  sequencia: b => sequencia(b.sequencia),
  ese: b => `<div class="ese">${b.ese.map(([q, r, req]) => `<div class="bloco"><h3>${seg(q)}</h3><p>${rico(r)}</p><span title="${seg(D.requisitos[req])}">${selo(req)}</span></div>`).join('')}</div>`,
  figura: b => `<div class="bloco cena grade-pontos">${FIGURAS[b.figura]()}</div>`,
};
/* Desenho de sequência: uma coluna para cada peça e uma linha para cada passo.
   Em tela estreita, a mesma lista vira um passo embaixo do outro. */
function sequencia({ quem, passos }) {
  const N = quem.length, cor = i => `--cor:var(--${quem[i].cor})`, meio = i => (i + .5) / N * 100;
  const passo = p => {
    if (p.junto) return `<li class="junto"><p>${icone('cadeado')}${seg(p.junto)}</p><ol>${p.passos.map(passo).join('')}</ol></li>`;
    const [a, z] = [Math.min(p.i, p.j), Math.max(p.i, p.j)], so = p.tipo === 'nela';
    const nomes = so ? `<b>${seg(quem[p.i].nome)}</b>` : `<b>${seg(quem[p.i].nome)}</b>${icone('seta')}<b>${seg(quem[p.j].nome)}</b>`;
    return `<li class="passo ${p.tipo}${p.j < p.i ? ' esquerda' : ''}${so && p.i === N - 1 ? ' fim' : ''}" style="${cor(p.i)};--a:${meio(a)}%;--l:${(z - a) / N * 100}%;--m:${(meio(a) + meio(z)) / 2}%">
      <div class="fala"><span class="num">${p.n}</span><small class="rota">${nomes}</small><strong>${seg(p.texto)}</strong>${p.nota ? `<span class="nota">${seg(p.nota)}</span>` : ''}${p.tabelas.length ? `<span class="fila">${p.tabelas.map(([t, d]) => `<a class="ficha" href="#${d}" data-ver="${t}" title="Ver a tabela">${icone('tabela')}${t}</a>`).join('')}</span>` : ''}</div>${so ? '' : '<i class="fio"></i>'}</li>`;
  };
  return `<div class="bloco sequencia" style="--n:${N}"><div class="quem">${quem.map((q, i) => `<div style="${cor(i)}"><span class="bloco-ic">${icone(q.icone)}</span><b>${seg(q.nome)}</b><small>${seg(q.sub)}</small></div>`).join('')}</div>
    <div class="raias" aria-hidden="true">${quem.map(() => '<i></i>').join('')}</div><ol class="passos-seq">${passos.map(passo).join('')}</ol></div>
    <ul class="chave-seq"><li><i class="fio"></i>Pedido</li><li><i class="fio volta"></i>Resposta</li><li><i class="fio evento"></i>Aviso de que algo mudou</li><li>${icone('tabela')}Tabela usada no passo. Clique para ver os campos.</li></ul>`;
}
const FIGURAS = {
  hexagono: () => {
    const caixa = (x, y, t, s, c) => `<g transform="translate(${x} ${y})"><rect width="196" height="82" rx="18" fill="#fff" stroke="${c}" stroke-opacity=".45" stroke-width="1.500"/><text x="98" y="36" text-anchor="middle" font-size="18" font-weight="650" fill="#1d1d1f">${t}</text><text x="98" y="59" text-anchor="middle" font-size="15" fill="#515157">${s}</text></g>`;
    const seta = (d, m = 'fseta') => `<path d="${d}" fill="none" stroke="#7b8799" stroke-width="2" marker-end="url(#${m})"/>`;
    const ponta = m => `<defs><marker id="${m}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="15" markerHeight="15" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 .8L10 5L0 9.200z" fill="#7b8799"/></marker></defs>`;
    const fala = 'role="img" aria-label="A regra de dinheiro fica no centro. Em volta ficam os casos de uso. Por fora ficam a API, o banco de dados e os outros módulos. As setas apontam para dentro."';
    return `<svg class="larga" viewBox="0 0 960 380" ${fala}>${ponta('fseta')}
    <path d="M382 14H578L690 190 578 366H382L270 190z" fill="#e9eefd" stroke="#2152e5" stroke-opacity=".4" stroke-width="1.500" stroke-linejoin="round"/>
    <path d="M422 98H538L596 190 538 282H422L364 190z" fill="#0b7a58"/>
    <text x="480" y="182" text-anchor="middle" fill="#fff" font-size="22" font-weight="700">dominio</text><text x="480" y="209" text-anchor="middle" fill="#dff5eb" font-size="16">A regra de dinheiro</text>
    <text x="480" y="54" text-anchor="middle" fill="#1d3f9f" font-size="21" font-weight="700">aplicacao</text><text x="480" y="78" text-anchor="middle" fill="#33458a" font-size="16">Os casos de uso</text>
    <text x="480" y="334" text-anchor="middle" fill="#33458a" font-size="16">Registrar despesa</text>
    ${caixa(12, 88, 'adaptadores.web', 'Recebe o pedido', '#475569')}${caixa(12, 212, 'Outro módulo', 'Chama ou avisa', '#475569')}${caixa(752, 149, 'adaptadores.banco', 'Grava no MySQL', '#a85a06')}
    ${seta('M208 129H303')}${seta('M208 253H305')}${seta('M752 190H694')}</svg>
    <svg class="alta" viewBox="0 0 440 640" ${fala}>${ponta('fseta2')}
    <path d="M122 136H318L430 312 318 488H122L10 312z" fill="#e9eefd" stroke="#2152e5" stroke-opacity=".4" stroke-width="1.500" stroke-linejoin="round"/>
    <path d="M162 220H278L336 312 278 404H162L104 312z" fill="#0b7a58"/>
    <text x="220" y="304" text-anchor="middle" fill="#fff" font-size="22" font-weight="700">dominio</text><text x="220" y="331" text-anchor="middle" fill="#dff5eb" font-size="16">A regra de dinheiro</text>
    <text x="220" y="178" text-anchor="middle" fill="#1d3f9f" font-size="21" font-weight="700">aplicacao</text><text x="220" y="202" text-anchor="middle" fill="#33458a" font-size="16">Os casos de uso</text>
    <text x="220" y="446" text-anchor="middle" fill="#33458a" font-size="16">Registrar despesa</text>
    ${caixa(12, 8, 'adaptadores.web', 'Recebe o pedido', '#475569')}${caixa(232, 8, 'Outro módulo', 'Chama ou avisa', '#475569')}${caixa(122, 546, 'adaptadores.banco', 'Grava no MySQL', '#a85a06')}
    ${seta('M150 90V133', 'fseta2')}${seta('M290 90V133', 'fseta2')}${seta('M220 546V491', 'fseta2')}</svg>`;
  },
};
function pagina(p, id) {
  tela.innerHTML = `<div class="pagina prosa${p.area === 'fluxos' ? ' larga-seq' : ''}">${p.aba ? `<div class="abas-pagina">${abas(id, p.area)}</div>` : ''}<h1>${seg(p.titulo)}</h1><p class="guia">${seg(p.resumo)}</p>${p.requisitos ? `<ul class="fila reqs">${p.requisitos.map(r => `<li title="${seg(D.requisitos[r])}">${selo(r)}<span>${seg(D.requisitos[r])}</span></li>`).join('')}</ul>` : ''}${p.area === 'banco' ? '<button type="button" class="botao" id="abrir-tudo">Abrir todas</button>' : ''}${p.partes.map(q => `<section data-t="${seg(q.nome)}"><h2${q.cor ? ` class="com-ic" style="--cor:${q.cor}"><span class="bloco-ic">${icone(q.icone)}</span` : ''}>${seg(q.nome)}</h2>${q.blocos.map(b => BLOCOS[Object.keys(b).find(k => BLOCOS[k])](b)).join('')}</section>`).join('')}</div>`;
  if ($('#abrir-tudo')) $('#abrir-tudo').onclick = e => { const l = $$('[data-gaveta]'), abre = l.some(q => !q.open); l.forEach(q => q.open = abre); e.target.textContent = abre ? 'Fechar todas' : 'Abrir todas'; };
  $$('[data-ver]').forEach(a => a.onclick = () => { escolher = a.dataset.ver; });
  const e = escolher && $$('[data-t]').find(q => q.dataset.t === escolher); escolher = null;
  $('.abas [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  if (e) e.scrollIntoView();
}
function emBreve(a) {
  tela.innerHTML = `<div class="pagina"><h1>${seg(a.nome)}</h1><p class="guia">${seg(a.texto)} Esta parte é feita na fase de construção.</p>
    <h2>O que vai aparecer aqui</h2><ul class="bloco vai">${a.mostra.map(m => `<li>${icone('mapa')}${seg(m)}</li>`).join('')}</ul><a class="botao" href="#conteineres">Ver os contêineres${icone('seta')}</a></div>`;
}

/* ---------- Busca ---------- */
const limpo = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const vistos = new Set(), indice = [
  ...Object.entries(D.diagramas).flatMap(([a, d]) => d.pecas.filter(p => { const ja = vistos.has(d.area + p.id) || (p.tipo === 'conteiner' && d.nivel === 3); vistos.add(d.area + p.id); return !ja; }).map(p => ({ g: area(d.area).nome, a, k: p.id, n: p.nome, s: p.etiqueta, i: iconeDe(p), t: [p.nome, p.etiqueta, p.texto, ...(p.campos || []).map(f => f.n), ...(p.faz || []), ...(p.requisitos || []).flatMap(r => [r, p.requisitos.length > 6 ? '' : D.requisitos[r]])].join(' ') }))),
  ...D.tecnologias.grupos.flatMap(g => Object.entries(g.itens).map(([n, s]) => ({ g: 'Tecnologias', a: 'tecnologias', k: n, n, s: `${g.nome}, ${s}`, i: 'pilha', t: `${n} ${s} ${g.nome}` }))),
  ...Object.entries(D.paginas).filter(([, p]) => p.area === 'fluxos').map(([a, p]) => ({ g: 'Fluxos', a, k: '', n: p.titulo, s: p.partes[0].busca, i: 'fluxo', t: p.titulo + ' ' + p.resumo + ' ' + p.requisitos.join(' ') + ' ' + JSON.stringify(p.partes).replace(/"(i|j|n|cor|icone|tipo)":[^,}]*/g, '') })),
  ...Object.entries(D.paginas).filter(([, p]) => p.area !== 'fluxos').flatMap(([a, p]) => p.partes.map(q => ({ g: area(p.area || a).nome, a, k: q.nome, n: q.nome, s: q.busca, i: q.icone || area(p.area || a).icone, t: q.nome + ' ' + q.busca + ' ' + JSON.stringify(q.blocos) }))),
  ...areas.map(a => ({ g: 'Áreas', a: a.id, k: '', n: a.nome, s: a.texto, i: a.icone, t: `${a.nome} ${a.texto}` })),
].map(i => ({ ...i, t: limpo(i.t) }));
const busca = $('#busca'), termo = $('#termo'), achados = $('#achados'); let atual = 0;
function marca(n) {
  const l = [...achados.querySelectorAll('a')]; if (!l.length) return; atual = (n + l.length) % l.length;
  l.forEach((a, i) => a.setAttribute('aria-selected', i === atual)); l[atual].scrollIntoView({ block: 'nearest' });
}
function procura() {
  const q = limpo(termo.value.trim()).split(/\s+/), r = indice.filter(i => q.every(p => i.t.includes(p))).slice(0, termo.value.trim() ? 24 : 10);
  achados.innerHTML = [...new Set(r.map(i => i.g))].map(g => `<h2>${seg(g)}</h2>` + r.filter(i => i.g === g).map(i => `<a href="#${i.a}" role="option" data-a="${i.a}" data-k="${seg(i.k)}">${icone(i.i)}<span><b>${seg(i.n)}</b><small>${seg(i.s)}</small></span></a>`).join('')).join('') || '<p>Nada encontrado. Tente outra palavra.</p>';
  marca(0); achados.scrollTop = 0;
}
termo.oninput = procura;
termo.onkeydown = e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); marca(atual + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); marca(atual - 1); }
  else if (e.key === 'Enter') { e.preventDefault(); achados.querySelector('[aria-selected=true]')?.click(); }
};
achados.onclick = e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); escolher = a.dataset.k || null; busca.close(); if (location.hash === '#' + a.dataset.a) abre(); else location.hash = a.dataset.a; };
const abreBusca = () => { if (busca.open) return; fechaMenu(); termo.value = ''; busca.showModal(); procura(); termo.focus(); };
busca.onclick = e => { if (e.target === busca) busca.close(); };
addEventListener('keydown', e => { const digita = /INPUT|TEXTAREA/.test(document.activeElement?.tagName); if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' || e.key === '/' && !digita) { e.preventDefault(); abreBusca(); } });

/* ---------- Navegação ---------- */
function fechaMenu() { document.body.classList.remove('aberto'); $('#abrir-menu').setAttribute('aria-expanded', false); }
$('#abrir-menu').innerHTML = icone('menu'); $('#busca-topo').innerHTML = icone('lupa'); $('#lupa').innerHTML = icone('lupa');
$('#busca-lateral').innerHTML = `${icone('lupa')}Buscar<kbd>${atalho}</kbd>`;
$('#abrir-menu').onclick = () => { document.body.classList.add('aberto'); $('#abrir-menu').setAttribute('aria-expanded', true); };
$('#veu').onclick = fechaMenu; $('#busca-topo').onclick = $('#busca-lateral').onclick = abreBusca;
function abre() {
  parar(); parar = () => {}; fechaMenu();
  const alvo = location.hash.slice(1), a = area(D.diagramas[alvo]?.area || D.paginas[alvo]?.area || alvo), item = (id, ic, nome, fim, depois) => `<a href="#${id}" class="${depois ? 'depois' : ''}"${id === (a?.id || 'inicio') ? ' aria-current="page"' : ''}>${icone(ic)}${seg(nome)}${fim ? `<small>${fim}</small>` : ''}</a>`;
  $('#menu').innerHTML = item('inicio', 'inicio', 'Visão geral') + [...new Set(areas.map(q => q.grupo))].map(g => `<h2>${seg(g)}</h2>` + areas.filter(q => q.grupo === g).map(q => item(q.id, q.icone, q.nome, q.situacao === 'pronto' ? '' : 'Na construção', q.situacao !== 'pronto')).join('')).join('');
  scrollTo(0, 0);
  if (!a) inicio(); else if (D.paginas[alvo]) pagina(D.paginas[alvo], alvo); else if (D.diagramas[a.id] && a.situacao === 'pronto') diagrama(D.diagramas[alvo] ? alvo : a.id); else if (a.id === 'tecnologias') tecnologias(); else if (D.paginas[a.id]) pagina(D.paginas[a.id]); else emBreve(a);
}
addEventListener('hashchange', abre); abre();
