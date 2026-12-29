'use strict';
/* ---------- Utilidades ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const copia = o => JSON.parse(JSON.stringify(o));
// Aceita "42,5" e "42.5"; vazio ou inválido vira null (nada é obrigatório)
const num = v => { const n = parseFloat(String(v ?? '').trim().replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : null; };
const fmt = (n, d = 1) => n == null ? '' : n.toLocaleString('pt-BR', { maximumFractionDigits: d });
const edit = n => n == null ? '' : String(n).replace('.', ',');
const data = (t, o = { day: '2-digit', month: '2-digit' }) => new Date(t).toLocaleDateString('pt-BR', o);
const dataLonga = t => data(t, { weekday: 'long', day: 'numeric', month: 'long' });
const DIA = 864e5;
const plural = (n, a, b) => `${fmt(n, 0)} ${n === 1 ? a : b}`;
const relogio = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const descTxt = s => !s ? 'Sem' : s < 60 ? s + ' s' : s % 60 ? relogio(s) : s / 60 + ' min';
const isoLocal = t => { const d = new Date(t); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const deIso = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12).getTime(); };
const ytId = u => { const m = String(u).trim().match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/) || String(u).trim().match(/^([\w-]{11})$/); return m ? m[1] : null; };

const IC = {
  volta: '<path d="M15 5l-7 7 7 7"/>', play: '<path d="M7 4.5v15l12-7.5z"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  ok: '<path d="M5 12.5l5 5L19 7.5"/>', sobe: '<path d="M12 19V5M6 11l6-6 6 6"/>', desce: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  lixo: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', mais: '<path d="M12 5v14M5 12h14"/>',
  ajuste: '<path d="M4 8h9M19 8h1M4 16h1M11 16h9"/><circle cx="16" cy="8" r="2.6"/><circle cx="8" cy="16" r="2.6"/>',
  tempo: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2.5h6"/>',
  treinos: '<path d="M2 12h20M6 6v12M18 6v12M9.5 8.5v7M14.5 8.5v7"/>', corrida: '<rect x="2.5" y="5" width="19" height="14" rx="7"/><rect x="7" y="9.3" width="10" height="5.4" rx="2.7"/>',
  exercicios: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.2v5.6l4.8-2.8z"/>', evolucao: '<path d="M3 19h18M4 15l5-5 4 3 7-8"/>'
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;

/* ---------- Dados (ficam só neste aparelho) ---------- */
const CHAVE = 'treino-hibrido';
const montaPadrao = t => ({ id: t.id, sigla: t.sigla, cor: t.cor, foco: t.foco, aquec: t.aquec,
  itens: t.itens.map(([ex, reps, desc], i) => ({ id: t.id + i + '-' + ex, ex, reps: [...reps], desc })) });
const inicial = () => ({ v: 1, treinos: TREINOS_PADRAO.map(montaPadrao), exs: [], videos: {}, sessoes: [], corridas: [], pesos: [], altura: null, nome: '', rasc: {} });
let S;
try { S = Object.assign(inicial(), JSON.parse(localStorage.getItem(CHAVE) || '{}')); }
catch (e) { try { localStorage.setItem(CHAVE + '-corrompido', localStorage.getItem(CHAVE)); } catch (_) {} S = inicial(); }
function salva() {
  try { localStorage.setItem(CHAVE, JSON.stringify(S)); }
  catch (e) { aviso('Não foi possível salvar neste aparelho. Faça um backup em Evolução.'); }
}
const catalogo = () => [...EXERCICIOS, ...S.exs];
const exer = id => catalogo().find(e => e.id === id) || { id, nome: 'Exercício removido', grupo: 'Outro' };
const video = e => S.videos[e.id] ?? e.yt ?? null;
const treino = id => S.treinos.find(t => t.id === id);
const nomeT = t => 'Treino ' + t.sigla;
const conta = s => s.ok || s.kg != null;
const volume = ss => ss.reduce((a, s) => a + s.itens.reduce((b, i) => b + i.series.reduce((c, x) => c + (x.kg || 0) * x.reps, 0), 0), 0);
const nSeries = ss => ss.reduce((a, s) => a + s.itens.reduce((b, i) => b + i.series.length, 0), 0);
const ordena = () => { S.sessoes.sort((a, b) => a.fim - b.fim); S.pesos.sort((a, b) => a.data - b.data); S.corridas.sort((a, b) => a.data - b.data); };

/* Última carga usada nesse exercício, série por série */
function ultimaCarga(ex, i) {
  for (let k = S.sessoes.length - 1; k >= 0; k--) {
    const it = S.sessoes[k].itens.find(x => x.ex === ex && x.series.some(s => s.kg != null));
    if (it) { const s = it.series.find(s => s.n === i + 1 && s.kg != null) || it.series.filter(s => s.kg != null).pop(); return s.kg; }
  }
  return null;
}
function proximo() {
  const u = [...S.sessoes].reverse().find(s => treino(s.tid));
  const aberto = S.treinos.find(t => S.rasc[t.id] && marcadas(t).feitas);
  if (aberto) return aberto;
  return u ? S.treinos[(S.treinos.findIndex(t => t.id === u.tid) + 1) % S.treinos.length] : S.treinos[0];
}
/* Rascunho = o que está sendo preenchido no treino de hoje */
const linha = (t, it, i) => S.rasc[t.id]?.v?.[it.id]?.[i] || { kg: null, ok: false };
function gravaLinha(t, it, i, m) {
  const r = S.rasc[t.id] ||= { inicio: Date.now(), v: {} }, l = r.v[it.id] ||= [];
  while (l.length <= i) l.push({ kg: null, ok: false });
  Object.assign(l[i], m); salva();
}
function marcadas(t) {
  let feitas = 0, total = 0;
  t.itens.forEach(it => it.reps.forEach((_, i) => { total++; if (conta(linha(t, it, i))) feitas++; }));
  return { feitas, total };
}

/* ---------- Peças de interface ---------- */
let tAviso;
function aviso(m) { const a = $('#aviso'); a.textContent = m; try { a.hidePopover(); } catch (e) {} a.classList.add('v'); try { a.showPopover(); } catch (e) {} // popover: aparece por cima das janelas abertas
  clearTimeout(tAviso); tAviso = setTimeout(() => { a.classList.remove('v'); try { a.hidePopover(); } catch (e) {} }, 2600); }
const anilha = t => `<span class="anilha ${t.cor}" aria-hidden="true"><b>${esc(t.sigla)}</b></span>`;
function disco(t) {
  const { feitas, total } = marcadas(t), r = 118, c = 2 * Math.PI * r, p = total ? feitas / total : 0;
  return `<svg class="disco" viewBox="0 0 290 290" aria-hidden="true">
    <defs><linearGradient id="aco" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f6f8fa"/><stop offset="1" stop-color="#aeb9c3"/></linearGradient></defs>
    <circle cx="145" cy="145" r="143" fill="#000" opacity=".16"/><circle cx="145" cy="145" r="132" fill="var(--c)"/>
    <circle cx="145" cy="145" r="${r}" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="7"/>
    <circle cx="145" cy="145" r="${r}" fill="none" stroke="#fff" stroke-width="7" stroke-dasharray="${c * p} ${c}" transform="rotate(-90 145 145)"/>
    <circle cx="145" cy="145" r="74" fill="url(#aco)" stroke="#000" stroke-opacity=".28" stroke-width="2"/>
    <text x="${t.sigla.length > 1 ? 135 : 131}" y="${t.sigla.length > 1 ? 164 : 174}" text-anchor="middle" fill="#14202b" font-family="Archivo" font-weight="900" font-size="${t.sigla.length > 1 ? 50 : 82}" style="font-stretch:120%">${esc(t.sigla)}</text></svg>`;
}
const faixa = (tit, act, ops, sel, ex = '') => `<fieldset class="faixa"><legend>${tit}</legend><div>${ops.map(o => {
  const [v, r] = Array.isArray(o) ? o : [o, o]; return `<button type="button" data-a="${act}" data-v="${v}" ${ex} aria-pressed="${String(v) === String(sel)}">${r}</button>`; }).join('')}</div></fieldset>`;
const volta = (h, fim = '') => `<div class="topo"><a class="ic" href="${h}" aria-label="Voltar">${ic('volta')}</a><div class="fim">${fim}</div></div>`;
const campoNum = (nome, rot, un, v = '', ph = '') => `<label class="campo"><span>${rot}</span><span class="cx"><input name="${nome}" inputmode="decimal" autocomplete="off" value="${esc(edit(v))}" placeholder="${ph}"><span>${un}</span></span></label>`;
const campoTxt = (nome, rot, v = '', ph = '', ex = '') => `<label class="campo"><span>${rot}</span><span class="cx"><input name="${nome}" autocomplete="off" value="${esc(v)}" placeholder="${esc(ph)}" ${ex}></span></label>`;
const campoData = v => `<label class="campo"><span>Data</span><span class="cx"><input type="date" name="data" value="${isoLocal(v)}" max="${isoLocal(Date.now())}" required></span></label>`;

const folha = $('#folha');
function abre(tit, html) {
  folha.innerHTML = `<div class="f-t"><h2>${esc(tit)}</h2><button class="ic" data-a="fecha" aria-label="Fechar">${ic('x')}</button></div>${html}`;
  if (!folha.open) folha.showModal(); folha.scrollTop = 0;
}
const fecha = () => folha.close();
folha.addEventListener('close', () => { folha.innerHTML = ''; });
folha.addEventListener('click', e => { if (e.target === folha) fecha(); });
let aoConfirmar;
function confirma(tit, txt, bot, f) { aoConfirmar = f; abre(tit, `<p style="margin-bottom:18px">${txt}</p><button class="bt larga" data-a="confirmado">${bot}</button><button class="bt sec larga" style="margin-top:8px" data-a="fecha">Cancelar</button>`); }

function verVideo(nome, yt, exId) {
  const busca = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(nome + ' execução correta');
  abre(nome, (yt
    ? (navigator.onLine === false ? '<p class="nota">Sem internet agora. O vídeo abre quando a conexão voltar; o registro do treino continua funcionando.</p>'
      : `<div class="video"><iframe src="https://www.youtube.com/embed/${esc(yt)}?playsinline=1&rel=0" title="Vídeo: ${esc(nome)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`)
      + `<p style="margin-top:10px"><a class="lk" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${esc(yt)}">Abrir no YouTube</a></p>`
    : `<p style="margin-bottom:14px">Este exercício ainda não tem vídeo.</p><a class="bt larga" target="_blank" rel="noopener" href="${busca}">Procurar no YouTube</a>`)
    + (exId ? `<button class="lk" data-a="trocaVideo" data-ex="${esc(exId)}">${yt ? 'Trocar o vídeo' : 'Adicionar link do vídeo'}</button>` : ''));
}

/* ---------- Telas ---------- */
const T = {};
T.treinos = () => {
  if (!S.treinos.length) return `<h1>Seus treinos</h1><p class="nota">Nenhum treino por aqui. Monte um do zero ou volte para os cinco da planilha.</p>
    <button class="bt larga" data-a="novoTreino">Montar treino</button><button class="bt sec larga" style="margin-top:8px" data-a="restaura">Restaurar treinos A a E</button>`;
  const p = proximo(), m = marcadas(p), u = id => [...S.sessoes].reverse().find(s => s.tid === id);
  const ini = new Date(); ini.setHours(0, 0, 0, 0); ini.setDate(ini.getDate() - (ini.getDay() + 6) % 7);
  const sem = S.sessoes.filter(s => s.fim >= ini).length;
  return `<h1>Bora treinar</h1><p class="suave">${sem ? plural(sem, 'treino feito', 'treinos feitos') + ' nesta semana' : 'Nenhum treino feito nesta semana ainda'}</p>
  <section class="prox ${p.cor}"><div class="txt"><span>${m.feitas ? 'Em andamento' : 'Próximo'}</span><h2>${esc(p.foco || nomeT(p))}</h2>
    <span>${m.feitas ? `${m.feitas} de ${m.total} séries` : plural(p.itens.length, 'exercício', 'exercícios')}</span>
    <a class="bt" style="text-decoration:none" href="#/treino/${p.id}">${m.feitas ? 'Continuar' : 'Começar'}</a></div>${disco(p)}</section>
  <h2>Todos os treinos</h2><div class="lista">${S.treinos.map(t => { const s = u(t.id); return `<a class="li" style="text-decoration:none" href="#/treino/${t.id}">${anilha(t)}<span class="m"><strong>${esc(t.foco || nomeT(t))}</strong><span class="suave peq">${s ? 'Último em ' + data(s.fim) : 'Ainda não feito'}</span></span></a>`; }).join('')}</div>
  <button class="bt sec larga" style="margin-top:12px;background:var(--sup)" data-a="novoTreino">${ic('mais')}Montar treino</button>`;
};

let ajusteAberto = null;
function cartao(t, it) {
  const e = exer(it.ex), feito = it.reps.every((_, i) => conta(linha(t, it, i))), ab = ajusteAberto === it.id;
  const iguais = it.reps.every(r => r === it.reps[0]);
  return `<article class="ex ${feito ? 'feito' : ''}" data-it="${it.id}"><div class="ex-t"><div class="m"><h3>${esc(e.nome)}</h3>
    <span class="suave peq">${e.tabata ? plural(it.reps.length, 'sequência', 'sequências') : `${it.reps.length} x ${iguais ? it.reps[0] : it.reps.join('-')}`}${it.desc ? `, descanso ${descTxt(it.desc)}` : ''}</span></div></div>
  <div class="acoes"><button class="pil" data-a="video" data-ex="${esc(e.id)}">${ic('play')}Vídeo</button>
    ${e.tabata ? `<button class="pil" data-a="tabata">${ic('tempo')}Cronômetro</button>` : ''}
    <button class="pil" data-a="ajustar" aria-expanded="${ab}">${ic('ajuste')}Ajustar</button></div>
  ${e.tabata ? '' : '<div class="serie cab" aria-hidden="true"><span></span><span>Repetições</span><span>Carga</span><span></span></div>'}
  ${it.reps.map((r, i) => { const l = linha(t, it, i), u = e.tabata ? null : ultimaCarga(it.ex, i); return `<div class="serie" data-i="${i}"><span class="n">${i + 1}</span>
    ${e.tabata ? '<span style="grid-column:2/4">8 tiros de 20 s</span>' : `<label class="cx"><select data-c="reps" aria-label="Repetições da série ${i + 1}">${REPS.map(x => `<option ${x === r ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
    <label class="cx"><input data-c="kg" inputmode="decimal" autocomplete="off" maxlength="6" aria-label="Carga da série ${i + 1} em quilos" value="${edit(l.kg)}" placeholder="${u != null ? edit(u) : ''}"><span>kg</span></label>`}
    <button class="chk" data-a="marca" aria-pressed="${!!l.ok}" aria-label="Série ${i + 1} feita">${ic('ok')}</button></div>`; }).join('')}
  ${ab ? `<div class="ajuste">${faixa('Séries', 'series', [1, 2, 3, 4], it.reps.length)}${e.tabata ? '' : faixa('Repetições em todas as séries', 'repsTodas', REPS, iguais ? it.reps[0] : '')}${faixa('Descanso', 'desc', DESCANSOS.map(d => [d, descTxt(d)]), it.desc)}</div>` : ''}</article>`;
}
T.treino = id => {
  const t = treino(id); if (!t) return T.treinos();
  const m = marcadas(t), r = S.rasc[id], velho = r && m.feitas && Date.now() - r.inicio > 18 * 36e5;
  return `${volta('#/treinos', `<a class="lk" style="display:inline-flex;align-items:center;padding:0 8px" href="#/editar/${id}">Editar treino</a>`)}
  <div class="titulo">${anilha(t)}<div><h1>${esc(nomeT(t))}</h1><span class="suave">${esc(t.foco)}</span></div></div>
  ${velho ? `<div class="nota">Estas marcações são de ${dataLonga(r.inicio)}.<br><button class="lk" data-a="limpa">Limpar e começar de novo</button></div>` : ''}
  ${AQUECIMENTO[t.aquec] ? `<button class="lista li" data-a="aquec" data-q="${t.aquec}">${ic('play').replace('<svg', '<svg width="22" fill="none" stroke="currentColor" stroke-width="2.2"')}<span class="m"><strong>${AQUECIMENTO[t.aquec].nome}</strong><span class="suave peq">Vídeo da planilha</span></span></button>` : ''}
  ${t.itens.map(i => cartao(t, i)).join('') || '<p class="nota">Este treino está vazio. Toque em Editar treino para adicionar exercícios.</p>'}
  ${t.itens.length ? `<button class="bt larga" style="margin-top:18px" data-a="conclui" id="bconc">${rotConclui(m)}</button>
  <button class="bt sec larga" style="margin-top:8px;background:none" data-a="limpaPede">Limpar marcações</button>` : ''}`;
};
const rotConclui = m => `Concluir treino${m.feitas ? ` (${m.feitas} de ${m.total} séries)` : ''}`;

T.editar = id => {
  const t = treino(id); if (!t) return T.treinos();
  return `${volta('#/treino/' + id)}<div class="titulo">${anilha(t)}<h1>Editar treino</h1></div>
  <div class="dupla" style="grid-template-columns:96px 1fr">${campoTxt('sigla', 'Letra', t.sigla, 'F', 'data-t="sigla" maxlength="2"')}${campoTxt('foco', 'Grupos ou nome', t.foco, 'Ex.: Glúteos', 'data-t="foco" maxlength="40"')}</div>
  <fieldset class="faixa cores"><legend>Cor da anilha</legend><div>${['vermelha', 'azul', 'amarela', 'verde', 'grafite'].map(c => `<button class="${c}" data-a="cor" data-v="${c}" aria-label="${c}" aria-pressed="${c === t.cor}"></button>`).join('')}</div></fieldset>
  <h2>Exercícios</h2>${t.itens.length ? `<div class="lista">${t.itens.map((it, i) => `<div class="li" data-it="${it.id}"><span class="m"><strong>${esc(exer(it.ex).nome)}</strong><span class="suave peq">${it.reps.length} ${it.reps.length === 1 ? 'série' : 'séries'}</span></span>
    <span style="display:flex;margin-right:-8px"><button class="ic" data-a="move" data-v="-1" aria-label="Subir" ${i ? '' : 'disabled'}>${ic('sobe')}</button><button class="ic" data-a="move" data-v="1" aria-label="Descer" ${i < t.itens.length - 1 ? '' : 'disabled'}>${ic('desce')}</button><button class="ic" data-a="tira" aria-label="Remover">${ic('lixo')}</button></span></div>`).join('')}</div>` : '<p class="nota">Nenhum exercício ainda.</p>'}
  <button class="bt larga" style="margin-top:12px" data-a="escolheEx">${ic('mais')}Adicionar exercício</button>
  <h2>Opções</h2><button class="bt sec larga" style="background:var(--sup)" data-a="duplica">Duplicar treino</button>
  ${TREINOS_PADRAO.some(p => p.id === id) ? '<button class="bt sec larga" style="background:var(--sup);margin-top:8px" data-a="voltaPadrao">Voltar ao original</button>' : ''}
  <button class="bt perigo larga" data-a="apagaTreino">Excluir treino</button>`;
};

T.corrida = () => `<h1>Corrida</h1><p class="suave">Base para completar 3 km contínuos. Corra em zona 3, em que conversar já fica difícil, e caminhe em zona 1.</p>
  <button class="lista li" style="margin-top:14px" data-a="aquec" data-q="corrida">${ic('play').replace('<svg', '<svg width="22" fill="none" stroke="currentColor" stroke-width="2.2"')}<span class="m"><strong>Aquecimento dinâmico</strong><span class="suave peq">Faça antes de correr</span></span></button>
  ${CORRIDAS.map(c => `<article class="ex"><h3>${c.dia}: ${c.nome}</h3><p class="suave peq" style="margin-top:4px">5 min leve, ${c.voltas} vezes de ${c.corre === 60 ? '1 min' : c.corre + ' s'} correndo e ${c.anda === 60 ? '1 min' : c.anda + ' s'} caminhando, 5 min leve. Total ${descTxt(600 + c.voltas * (c.corre + c.anda)).replace(' min', '')} min.</p>
    <div class="acoes" style="margin-bottom:0"><button class="pil" style="background:var(--acao);color:var(--na-acao)" data-a="correr" data-id="${c.id}">${ic('tempo')}Iniciar</button><button class="pil" data-a="videoCor" data-id="${c.id}">${ic('play')}Vídeo</button></div></article>`).join('')}
  <h2>Registros</h2>${S.corridas.length ? `<div class="lista">${[...S.corridas].reverse().map(c => `<button class="li" data-a="formCor" data-id="${c.id}"><span class="m"><strong>${esc(c.nome)}</strong><span class="suave peq">${[data(c.data), c.km != null && fmt(c.km, 2) + ' km', c.min != null && fmt(c.min) + ' min', c.km && c.min && 'ritmo ' + relogio(Math.round(c.min * 60 / c.km)) + '/km'].filter(Boolean).join(', ')}</span></span></button>`).join('')}</div>` : '<p class="suave">Suas corridas aparecem aqui.</p>'}
  <button class="bt sec larga" style="margin-top:12px;background:var(--sup)" data-a="formCor">Registrar corrida</button>`;

T.exercicios = () => `<h1>Exercícios</h1><p class="suave">Toque para ver a execução.</p>${GRUPOS.map(g => { const l = catalogo().filter(e => e.grupo === g); return l.length ? `<h2>${g}</h2><div class="lista">${l.map(e => `<div class="li" style="padding-right:6px"><button class="m" data-a="video" data-ex="${esc(e.id)}" style="min-height:44px"><strong>${esc(e.nome)}</strong>${video(e) ? '' : '<span class="suave peq">Sem vídeo</span>'}</button>${S.exs.includes(e) ? `<button class="ic" data-a="apagaEx" data-ex="${e.id}" aria-label="Excluir ${esc(e.nome)}">${ic('lixo')}</button>` : ''}</div>`).join('')}</div>` : ''; }).join('')}
  <button class="bt larga" style="margin-top:18px" data-a="formEx">${ic('mais')}Criar exercício</button>`;

/* ---------- Evolução ---------- */
let periodo = 30, exGraf = null;
const noPeriodo = (l, k) => periodo ? l.filter(x => x[k] >= Date.now() - periodo * DIA) : l;
function cargas(ss) {
  const m = new Map();
  ss.forEach(s => s.itens.forEach(i => { const k = i.series.filter(x => x.kg != null).map(x => x.kg); if (!k.length) return;
    if (!m.has(i.ex)) m.set(i.ex, { ex: i.ex, nome: i.nome, p: [] }); const o = m.get(i.ex); o.nome = i.nome; o.p.push({ d: s.fim, v: Math.max(...k) }); }));
  return [...m.values()].sort((a, b) => b.p.length - a.p.length);
}
const imc = kg => kg && S.altura ? kg / (S.altura / 100) ** 2 : null;
const dif = (a, b, u = 'kg') => { const d = Math.round((b - a) * 10) / 10; return d ? `${d > 0 ? '+' : '-'}${fmt(Math.abs(d))} ${u}` : 'igual'; };
function grafico(pts, rot) {
  const W = 340, H = 170, e = 38, d = 12, c = 12, b = 24, vs = pts.map(p => p.v);
  let mn = Math.min(...vs), mx = Math.max(...vs); if (mn === mx) { mn = Math.max(0, mn - 5); mx += 5; } const f = (mx - mn) * .12; mn = Math.max(0, mn - f); mx += f;
  const t0 = pts[0].d, t1 = pts[pts.length - 1].d, X = p => t1 === t0 ? (e + W - d) / 2 : e + (W - e - d) * (p.d - t0) / (t1 - t0), Y = v => c + (H - c - b) * (1 - (v - mn) / (mx - mn));
  return `<div class="graf" data-p='${JSON.stringify(pts.map(p => ({ x: Math.round(X(p)), y: Math.round(Y(p.v)), t: `${data(p.d)}: ${fmt(p.v)} kg` })))}'><output>${data(t1)}: ${fmt(vs[vs.length - 1])} kg</output>
  <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(rot)}: de ${fmt(vs[0])} a ${fmt(vs[vs.length - 1])} kg">${[0, .5, 1].map(q => { const v = mn + (mx - mn) * q; return `<line class="gr" x1="${e}" x2="${W - d}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${e - 6}" y="${Y(v) + 4}" text-anchor="end">${fmt(v, mx - mn < 8 ? 1 : 0)}</text>`; }).join('')}
  <text x="${t1 === t0 ? (e + W - d) / 2 : e}" y="${H - 5}" ${t1 === t0 ? 'text-anchor="middle"' : ''}>${data(t0)}</text>${t1 !== t0 ? `<text x="${W - d}" y="${H - 5}" text-anchor="end">${data(t1)}</text>` : ''}
  <path class="ln" d="${pts.map((p, i) => (i ? 'L' : 'M') + X(p).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join('')}"/>${pts.length <= 20 ? pts.map(p => `<circle class="pt" cx="${X(p)}" cy="${Y(p.v)}" r="4.5"/>`).join('') : ''}
  <circle class="pt foco" cx="${X(pts[pts.length - 1])}" cy="${Y(vs[vs.length - 1])}" r="6.5"/></svg></div>`;
}
T.evolucao = () => {
  const ss = noPeriodo(S.sessoes, 'fim'), cs = noPeriodo(S.corridas, 'data'), ps = noPeriodo(S.pesos, 'data'), cg = cargas(ss);
  if (!cg.some(c => c.ex === exGraf)) exGraf = cg[0]?.ex ?? null;
  const at = cg.find(c => c.ex === exGraf), pu = S.pesos[S.pesos.length - 1], km = cs.reduce((a, c) => a + (c.km || 0), 0), i = imc(pu?.kg);
  return `<h1 style="margin-bottom:14px">Evolução</h1>${faixa('Período', 'periodo', [[30, '30 dias'], [90, '90 dias'], [0, 'Tudo']], periodo).replaceAll('var(--campo)', 'var(--sup)')}
  <div class="resumo" style="margin-top:14px"><div><b class="num">${ss.length}</b><span class="suave peq">${ss.length === 1 ? 'treino' : 'treinos'}</span></div><div><b class="num">${nSeries(ss)}</b><span class="suave peq">séries feitas</span></div>
  <div><b class="num">${fmt(volume(ss), 0)}</b><span class="suave peq">kg levantados no total</span></div><div><b class="num">${cs.length}</b><span class="suave peq">${cs.length === 1 ? 'corrida' : 'corridas'}${km ? `, ${fmt(km, 2)} km` : ''}</span></div></div>
  <button class="bt larga" style="margin-top:12px" data-a="relatorio">Gerar relatório em PDF</button>
  <h2>Carga por exercício</h2>${at ? `<label class="cx" style="background:var(--sup);margin-bottom:10px"><select data-c="exGraf" aria-label="Exercício" style="font-size:16px">${cg.map(c => `<option value="${esc(c.ex)}" ${c.ex === exGraf ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select><span>Trocar</span></label>${grafico(at.p, at.nome)}
    <p class="suave peq" style="margin-top:8px">Maior carga de cada treino.${at.p.length > 1 ? ` Do primeiro ao último: ${dif(at.p[0].v, at.p[at.p.length - 1].v)}.` : ''}</p>` : '<p class="suave">Preencha a carga das séries durante o treino e a curva aparece aqui.</p>'}
  <h2>Peso e altura</h2>${ps.length ? grafico(ps.map(p => ({ d: p.data, v: p.kg })), 'Peso corporal') : ''}
  ${pu || S.altura ? `<p style="margin:10px 0">${[pu && `Peso atual ${fmt(pu.kg)} kg`, S.altura && `altura ${fmt(S.altura)} cm`, i && `IMC ${fmt(i)}`].filter(Boolean).join(', ')}.</p>` : '<p class="suave" style="margin-bottom:10px">Opcional. Serve para acompanhar o peso e calcular o IMC no relatório.</p>'}
  <button class="bt sec larga" style="background:var(--sup)" data-a="formPeso">Registrar peso e altura</button>${S.pesos.length ? '<button class="lk" data-a="listaPesos">Ver pesos registrados</button>' : ''}
  <h2>Histórico</h2>${ss.length ? `<div class="lista">${[...ss].reverse().map(s => `<a class="li" style="text-decoration:none" href="#/sessao/${s.id}">${anilha(s)}<span class="m"><strong>${esc(s.foco || 'Treino ' + s.sigla)}</strong><span class="suave peq">${data(s.fim, { weekday: 'short', day: '2-digit', month: '2-digit' })}, ${plural(nSeries([s]), 'série', 'séries')}</span></span></a>`).join('')}</div>` : '<p class="suave">Os treinos concluídos aparecem aqui.</p>'}
  <h2>Backup</h2><p class="suave peq" style="margin-bottom:10px">Tudo fica salvo só neste aparelho. Guarde uma cópia no app Arquivos de vez em quando.</p>
  <div class="dupla"><button class="bt sec" style="background:var(--sup)" data-a="exporta">Salvar cópia</button><button class="bt sec" style="background:var(--sup)" data-a="importa">Restaurar</button></div>`;
};
T.sessao = id => {
  const s = S.sessoes.find(x => x.id === id); if (!s) return T.evolucao();
  const min = Math.round((s.fim - s.inicio) / 6e4), v = volume([s]);
  return `${volta('#/evolucao')}<div class="titulo">${anilha(s)}<div><h1>Treino ${esc(s.sigla)}</h1><span class="suave">${dataLonga(s.fim)}</span></div></div>
  <p>${[plural(nSeries([s]), 'série', 'séries'), v && fmt(v, 0) + ' kg levantados', min > 4 && min < 240 && min + ' min'].filter(Boolean).join(', ')}.</p>
  ${s.itens.map((it, a) => `<article class="ex" data-a2="${a}"><h3>${esc(it.nome)}</h3>${it.tabata ? `<p class="suave">${plural(it.series.length, 'sequência', 'sequências')}</p>` : it.series.map((x, i) => `<div class="serie" style="grid-template-columns:22px 1fr 1.4fr"><span class="n">${x.n}</span><span>${x.reps} repetições</span><label class="cx"><input data-c="kgS" data-i="${i}" inputmode="decimal" maxlength="6" value="${edit(x.kg)}" aria-label="Carga da série ${x.n}"><span>kg</span></label></div>`).join('')}</article>`).join('')}
  <button class="bt perigo larga" style="margin-top:16px" data-a="apagaSessao">Excluir este registro</button>`;
};

/* ---------- Rotas ---------- */
let rota = [];
const ABAS = [['treinos', 'Treinos'], ['corrida', 'Corrida'], ['exercicios', 'Exercícios'], ['evolucao', 'Evolução']];
function desenha(topo) {
  const [r, id] = rota, y = scrollY;
  $('#tela').innerHTML = (T[r] || T.treinos)(id);
  const aba = { treino: 'treinos', editar: 'treinos', sessao: 'evolucao' }[r] || (T[r] ? r : 'treinos');
  $('#abas').innerHTML = ABAS.map(([k, n]) => `<a href="#/${k}" ${k === aba ? 'aria-current="page"' : ''}>${ic(k)}${n}</a>`).join('');
  scrollTo(0, topo ? 0 : y);
}
function navega() { rota = location.hash.replace(/^#\/?/, '').split('/'); ajusteAberto = null; if (folha.open) fecha(); desenha(true); }
addEventListener('hashchange', navega);
function redesenhaEx(t, itId) {
  const el = $(`[data-it="${itId}"]`); el.outerHTML = cartao(t, t.itens.find(i => i.id === itId)); $('#bconc').textContent = rotConclui(marcadas(t));
}

/* ---------- Som e tela acesa ---------- */
let audio, trava;
function ligaSom() { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) {} }
function bipe(f = 880, d = .18, em = 0) {
  if (!audio) return; try { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + em; o.frequency.value = f; o.connect(g); g.connect(audio.destination);
    g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.start(t); o.stop(t + d); } catch (e) {}
}
async function acende(on) { try { if (on) { if (!trava || trava.released) trava = await navigator.wakeLock?.request('screen'); } else { await trava?.release(); trava = null; } } catch (e) {} }

/* ---------- Descanso ---------- */
let fimDesc = 0, tDesc;
function descansa(s) { if (!s) return; fimDesc = Date.now() + s * 1000; clearInterval(tDesc); tDesc = setInterval(tickDesc, 250); acende(true);
  $('#descanso').innerHTML = `<span class="num"></span><span class="m">Descanso</span><button data-a="mais15">+15 s</button><button data-a="pulaDesc">Pular</button>`; $('#descanso').hidden = false; tickDesc(); }
function paraDesc() { clearInterval(tDesc); $('#descanso').hidden = true; if (!C) acende(false); }
function tickDesc() { const r = Math.ceil((fimDesc - Date.now()) / 1000); if (r <= 0) { if (r > -3) { bipe(); bipe(1175, .35, .2); navigator.vibrate?.(300); } paraDesc(); aviso('Descanso acabou. Próxima série.'); return; } $('#descanso .num').textContent = relogio(r); }

/* ---------- Cronômetro de intervalos (tabata e corrida) ---------- */
let C = null, tC;
const cr = $('#cronometro'), CORF = { prep: '#3d4954', forte: '#b01c2a', leve: '#155fbf' };
function cronometra(fases, aoFim) { paraDesc(); ligaSom(); C = { fases, i: 0, fim: Date.now() + fases[0].s * 1000, pausa: null, aoFim }; cr.showModal(); pintaC(); clearInterval(tC); tC = setInterval(tickC, 200); acende(true); }
function pintaC() {
  const f = C.fases[C.i], p = C.fases[C.i + 1];
  cr.style.setProperty('--cf', CORF[f.t]);
  cr.innerHTML = `<div style="align-self:flex-end"><button class="ic" data-a="sairC" aria-label="Encerrar">${ic('x')}</button></div><h1 class="fase">${f.n}</h1><div class="num" role="timer"></div><p class="meio">${f.v || ''}<br>${p ? 'Depois: ' + p.n.toLowerCase() + ', ' + descTxt(p.s) : 'Última parte'}</p>
  <div class="bts"><button class="s" data-a="pausaC">${C.pausa ? 'Continuar' : 'Pausar'}</button><button class="s" data-a="pulaC">Pular</button></div>`; restoC();
}
function restoC() { const r = Math.max(0, Math.ceil(((C.fim - (C.pausa || Date.now())) / 1000))); cr.querySelector('.num').textContent = r < 60 ? r : relogio(r); return r; }
function tickC() {
  if (!C || C.pausa) return;
  let mudou = false;
  while (C && Date.now() >= C.fim) { // recupera o atraso se a tela ficou em segundo plano
    if (++C.i >= C.fases.length) return fimC(true); C.fim += C.fases[C.i].s * 1000; mudou = true; }
  if (mudou) { bipe(C.fases[C.i].t === 'forte' ? 1175 : 660, .4); navigator.vibrate?.(250); pintaC(); return; }
  const a = C.ult, r = restoC(); if (r !== a && r <= 3 && r > 0) bipe(520, .1); C.ult = r;
}
function fimC(completo) { const f = C?.aoFim; C = null; clearInterval(tC); cr.close(); acende(false); if (completo) { bipe(880); bipe(1175, .5, .25); f?.(); } }
cr.addEventListener('cancel', e => { e.preventDefault(); });
const fasesTabata = () => { const f = [{ n: 'Prepare-se', s: 10, t: 'prep' }]; for (let i = 1; i <= 8; i++) { f.push({ n: 'Abdominal', s: 20, t: 'forte', v: `${i} de 8` }); if (i < 8) f.push({ n: 'Descanse', s: 10, t: 'leve', v: `${i} de 8` }); } return f; };
const fasesCorrida = c => { const f = [{ n: 'Comece leve', s: 300, t: 'leve', v: 'Aquecimento, zona 1' }]; for (let i = 1; i <= c.voltas; i++) f.push({ n: 'Corra', s: c.corre, t: 'forte', v: `${i} de ${c.voltas}, zona 3` }, { n: 'Caminhe', s: c.anda, t: 'leve', v: `${i} de ${c.voltas}, zona 1` }); f.push({ n: 'Desacelere', s: 300, t: 'leve', v: 'Volta à calma, zona 1' }); return f; };
document.addEventListener('visibilitychange', () => { if (!document.hidden && (C || !$('#descanso').hidden)) { acende(true); audio?.resume?.(); } });

/* ---------- Arquivos ---------- */
async function entrega(blob, nome) {
  const f = new File([blob], nome, { type: blob.type });
  const toque = matchMedia('(pointer: coarse)').matches;
  if (toque && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return true;
}
function relatorio(nome) {
  const ss = noPeriodo(S.sessoes, 'fim'), cs = noPeriodo(S.corridas, 'data'), ps = noPeriodo(S.pesos, 'data'), cg = cargas(ss), D = { day: '2-digit', month: '2-digit', year: 'numeric' };
  const p = new PDF(), azul = '#1463c9', cz = '#566472', corta = (s, n) => s.length > n ? s.slice(0, n - 1) + '.' : s;
  const tit = (t, h = 60) => { p.espaco(h); p.y -= 30; p.t(t, 50, p.y, 14, true); p.y -= 8; p.linha([[50, p.y], [545, p.y]]); p.y -= 17; };
  p.t('Relatório de desenvolvimento', 50, p.y, 21, true); p.y -= 20;
  const ds = [...ss.map(s => s.fim), ...cs.map(c => c.data), ...ps.map(x => x.data)];
  const de = periodo ? Date.now() - periodo * DIA : ds.length ? Math.min(...ds) : Date.now();
  p.t(`${nome ? nome + ', ' : ''}${data(de, D)} a ${data(Date.now(), D)}`, 50, p.y, 11, false, cz); p.y -= 44;
  const km = cs.reduce((a, c) => a + (c.km || 0), 0);
  [[ss.length, 'treinos'], [nSeries(ss), 'séries feitas'], [fmt(volume(ss), 0) + ' kg', 'levantados'], [cs.length, 'corridas' + (km ? ` (${fmt(km, 2)} km)` : '')]].forEach(([a, b], i) => { p.t(a, 50 + i * 128, p.y, 19, true); p.t(b, 50 + i * 128, p.y - 15, 10, false, cz); }); p.y -= 22;
  if (S.pesos.length || S.altura) {
    tit('Peso e medidas', 130); const u = S.pesos[S.pesos.length - 1], i = imc(u?.kg);
    p.t([u && `Peso atual: ${fmt(u.kg)} kg`, S.altura && `Altura: ${fmt(S.altura)} cm`, i && `IMC: ${fmt(i)}`].filter(Boolean).join('     '), 50, p.y, 11); p.y -= 16;
    if (ps.length > 1) { p.t(`No período: de ${fmt(ps[0].kg)} kg para ${fmt(ps[ps.length - 1].kg)} kg (${dif(ps[0].kg, ps[ps.length - 1].kg)})`, 50, p.y, 11); p.y -= 62; p.curva(ps.map(x => x.kg), 50, p.y, 495, 48, azul); p.y -= 6; }
  }
  tit('Evolução de carga (maior carga do treino)', 90);
  if (!cg.length) { p.t('Nenhuma carga preenchida no período.', 50, p.y, 11, false, cz); p.y -= 16; }
  else {
    const cab = () => { ['Exercício', 'Treinos', 'Primeira', 'Última', 'Diferença'].forEach((t, i) => p.t(t, [50, 258, 305, 358, 411][i], p.y, 9, true, cz)); p.y -= 18; }; cab();
    cg.forEach(c => { if (p.y < 70) { p.nova(); cab(); } const a = c.p[0].v, b = c.p[c.p.length - 1].v;
      [[corta(c.nome, 38), 50], [c.p.length, 258], [fmt(a) + ' kg', 305], [fmt(b) + ' kg', 358], [c.p.length > 1 ? dif(a, b) : '-', 411]].forEach(([t, x], i) => p.t(t, x, p.y, 10, i === 4)); p.curva(c.p.map(x => x.v), 475, p.y - 2, 70, 11, azul); p.y -= 19; });
  }
  if (cs.length) { tit('Corridas'); cs.forEach(c => { if (p.y < 60) p.nova(); p.t(data(c.data, D), 50, p.y); p.t(corta(c.nome, 40), 125, p.y); p.t([c.km != null && fmt(c.km, 2) + ' km', c.min != null && fmt(c.min) + ' min', c.km && c.min && relogio(Math.round(c.min * 60 / c.km)) + ' por km'].filter(Boolean).join(', '), 350, p.y); p.y -= 16; }); }
  tit('Treinos feitos'); if (!ss.length) p.t('Nenhum treino concluído no período.', 50, p.y, 11, false, cz);
  ss.forEach(s => { if (p.y < 60) p.nova(); const v = volume([s]); p.t(data(s.fim, D), 50, p.y); p.t(corta(`Treino ${s.sigla}${s.foco ? ': ' + s.foco : ''}`, 42), 125, p.y); p.t(`${plural(nSeries([s]), 'série', 'séries')}${v ? ', ' + fmt(v, 0) + ' kg' : ''}`, 350, p.y); p.y -= 16; });
  return p.blob();
}

/* ---------- Formulários ---------- */
function formEx(tid) { abre('Criar exercício', `<form data-f="ex" data-tid="${tid || ''}">${campoTxt('nome', 'Nome', '', 'Ex.: Mesa flexora', 'required maxlength="60"')}<label class="campo"><span>Grupo</span><span class="cx"><select name="grupo">${GRUPOS.map(g => `<option>${g}</option>`).join('')}</select></span></label>${campoTxt('yt', 'Link do YouTube (opcional)', '', 'https://youtu.be/...')}<button class="bt larga">Criar exercício</button></form>`); }
function escolheEx() { abre('Adicionar exercício', `<button class="bt sec larga" data-a="formExT">${ic('mais')}Criar um novo</button>${GRUPOS.map(g => { const l = catalogo().filter(e => e.grupo === g); return l.length ? `<h3 style="margin:18px 0 4px">${g}</h3>${l.map(e => `<button class="li" style="padding:8px 2px;min-height:48px;border-bottom:1px solid var(--linha)" data-a="poeEx" data-ex="${esc(e.id)}"><span class="m">${esc(e.nome)}</span>${ic('mais').replace('<svg', '<svg width="22" fill="none" stroke="currentColor" stroke-width="2.2"')}</button>`).join('')}` : ''; }).join('')}`); }
function poeEx(t, ex) { t.itens.push({ id: novoId(), ex, reps: exer(ex).tabata ? [15, 15] : [15, 15, 15, 15], desc: 60 }); salva(); fecha(); desenha(); aviso('Exercício adicionado'); }
function formCor(id, pre) { const c = S.corridas.find(x => x.id === id) || pre || {}; abre(id ? 'Editar corrida' : 'Registrar corrida', `<form data-f="cor" data-id="${id || ''}"><label class="campo"><span>Treino</span><span class="cx"><select name="nome">${[...CORRIDAS.map(x => x.nome), 'Corrida livre'].map(n => `<option ${n === c.nome ? 'selected' : ''}>${n}</option>`).join('')}</select></span></label>${campoData(c.data || Date.now())}<div class="dupla">${campoNum('km', 'Distância (opcional)', 'km', c.km)}${campoNum('min', 'Tempo (opcional)', 'min', c.min)}</div><button class="bt larga">Salvar corrida</button></form>${id ? `<button class="bt perigo larga" data-a="apagaCor" data-id="${id}">Excluir corrida</button>` : ''}`); }

const F = {
  ex(f, el) { const yt = f.yt.trim() ? ytId(f.yt) : null; if (f.yt.trim() && !yt) return aviso('Esse link não parece ser de um vídeo do YouTube.'); if (!f.nome.trim()) return aviso('Dê um nome ao exercício.');
    const e = { id: novoId(), nome: f.nome.trim(), grupo: f.grupo, yt }; S.exs.push(e); salva(); const t = treino(el.dataset.tid); if (t) poeEx(t, e.id); else { fecha(); desenha(); aviso('Exercício criado'); } },
  video(f, el) { const v = f.yt.trim() ? ytId(f.yt) : null; if (f.yt.trim() && !v) return aviso('Esse link não parece ser de um vídeo do YouTube.'); if (v) S.videos[el.dataset.ex] = v; else delete S.videos[el.dataset.ex]; salva(); fecha(); desenha(); aviso(v ? 'Vídeo salvo' : 'Vídeo original de volta'); },
  cor(f, el) { let c = S.corridas.find(x => x.id === el.dataset.id); if (!c) S.corridas.push(c = { id: novoId() }); Object.assign(c, { nome: f.nome, data: deIso(f.data), km: num(f.km), min: num(f.min) }); ordena(); salva(); fecha(); desenha(); aviso('Corrida salva'); },
  peso(f) { const kg = num(f.kg); let a = num(f.altura); if (a && a < 3) a = Math.round(a * 100); // aceita 1,75 ou 175
    if (kg != null && (kg < 20 || kg > 400)) return aviso('Confira o peso: use quilos, como 82,5.'); if (a != null && (a < 80 || a > 250)) return aviso('Confira a altura: use centímetros, como 175.');
    S.altura = a; if (kg != null) { const d = deIso(f.data); S.pesos = S.pesos.filter(p => isoLocal(p.data) !== f.data); S.pesos.push({ data: d, kg }); ordena(); } salva(); fecha(); desenha(); aviso('Medidas salvas'); },
  async rel(f) { S.nome = f.nome.trim(); salva(); if (await entrega(relatorio(S.nome), `relatorio-treino-${isoLocal(Date.now())}.pdf`)) fecha(); }
};
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target; F[f.dataset.f]?.(Object.fromEntries(new FormData(f)), f); });

/* ---------- Ações ---------- */
const A = {
  fecha, confirmado() { const f = aoConfirmar; fecha(); f?.(); },
  video(b) { const e = exer(b.dataset.ex); verVideo(e.nome, video(e), e.id); },
  aquec(b) { const q = AQUECIMENTO[b.dataset.q]; verVideo(q.nome, q.yt); },
  videoCor(b) { const c = CORRIDAS.find(x => x.id === b.dataset.id); verVideo(c.nome, c.yt); },
  trocaVideo(b) { const e = exer(b.dataset.ex); abre('Vídeo do exercício', `<form data-f="video" data-ex="${esc(e.id)}">${campoTxt('yt', 'Link do YouTube', video(e) ? 'https://youtu.be/' + video(e) : '', 'https://youtu.be/...')}<p class="suave peq" style="margin:-4px 0 14px">Deixe vazio para voltar ao vídeo original.</p><button class="bt larga">Salvar vídeo</button></form>`); },
  ajustar(b, t, it) { ajusteAberto = ajusteAberto === it.id ? null : it.id; const ant = $('.ajuste')?.closest('.ex')?.dataset.it; if (ant && ant !== it.id) redesenhaEx(t, ant); redesenhaEx(t, it.id); },
  series(b, t, it) { const n = +b.dataset.v; while (it.reps.length < n) it.reps.push(it.reps[it.reps.length - 1]); it.reps.length = n; const l = S.rasc[t.id]?.v?.[it.id]; if (l && l.length > n) l.length = n; salva(); redesenhaEx(t, it.id); },
  repsTodas(b, t, it) { it.reps = it.reps.map(() => +b.dataset.v); salva(); redesenhaEx(t, it.id); },
  desc(b, t, it) { it.desc = +b.dataset.v; salva(); redesenhaEx(t, it.id); },
  marca(b, t, it) {
    const i = +b.closest('.serie').dataset.i, l = linha(t, it, i), ok = !l.ok, m = { ok };
    if (ok && l.kg == null && !exer(it.ex).tabata) m.kg = ultimaCarga(it.ex, i); // repete a última carga; dá para editar
    gravaLinha(t, it, i, m); redesenhaEx(t, it.id); if (ok) { ligaSom(); const { feitas, total } = marcadas(t); if (feitas < total) descansa(it.desc); else paraDesc(); }
  },
  tabata(b, t, it) { cronometra(fasesTabata(), () => { const i = it.reps.findIndex((_, i) => !linha(t, it, i).ok); if (i >= 0) { gravaLinha(t, it, i, { ok: true }); if ($(`[data-it="${it.id}"]`)) redesenhaEx(t, it.id); if (i < it.reps.length - 1) descansa(it.desc); } }); },
  conclui(b, t) { const m = marcadas(t); m.feitas ? finaliza(t) : confirma('Concluir sem marcar séries?', 'Nenhuma série foi marcada. O treino entra no histórico só com a data.', 'Concluir treino', () => finaliza(t)); },
  limpa(b, t) { delete S.rasc[t.id]; salva(); paraDesc(); desenha(true); },
  limpaPede(b, t) { confirma('Limpar marcações?', 'As cargas e séries preenchidas agora serão apagadas. O histórico não muda.', 'Limpar marcações', () => A.limpa(b, t)); },
  mais15() { fimDesc += 15000; tickDesc(); }, pulaDesc: paraDesc,
  novoTreino() { const l = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find(x => !S.treinos.some(t => t.sigla === x)) || '+'; const t = { id: novoId(), sigla: l, cor: ['vermelha', 'azul', 'amarela', 'verde', 'grafite'][S.treinos.length % 5], foco: '', itens: [] }; S.treinos.push(t); salva(); location.hash = '#/editar/' + t.id; },
  cor(b, t) { t.cor = b.dataset.v; salva(); desenha(); },
  move(b, t, it) { const i = t.itens.indexOf(it), j = i + +b.dataset.v; [t.itens[i], t.itens[j]] = [t.itens[j], t.itens[i]]; salva(); desenha(); },
  tira(b, t, it) { t.itens = t.itens.filter(x => x !== it); if (S.rasc[t.id]?.v) delete S.rasc[t.id].v[it.id]; salva(); desenha(); aviso('Exercício removido do treino'); },
  escolheEx, poeEx(b, t) { poeEx(t, b.dataset.ex); }, formEx() { formEx(); }, formExT(b, t) { formEx(t.id); },
  duplica(b, t) { const n = copia(t); n.id = novoId(); n.itens.forEach(i => i.id = novoId()); n.sigla = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find(x => !S.treinos.some(y => y.sigla === x)) || '+'; S.treinos.push(n); salva(); location.hash = '#/editar/' + n.id; aviso(`Cópia criada como treino ${n.sigla}`); },
  voltaPadrao(b, t) { confirma('Voltar ao original?', 'Exercícios, séries e repetições deste treino voltam ao começo. O histórico não muda.', 'Voltar ao original', () => { S.treinos[S.treinos.indexOf(t)] = montaPadrao(TREINOS_PADRAO.find(p => p.id === t.id)); delete S.rasc[t.id]; salva(); desenha(true); }); },
  apagaTreino(b, t) { confirma('Excluir treino?', `O ${esc(nomeT(t).toLowerCase())} sai da lista. O que você já registrou continua no histórico.`, 'Excluir treino', () => { S.treinos = S.treinos.filter(x => x !== t); delete S.rasc[t.id]; salva(); location.hash = '#/treinos'; }); },
  restaura() { S.treinos = TREINOS_PADRAO.map(montaPadrao); salva(); desenha(true); },
  apagaEx(b) { const id = b.dataset.ex, us = S.treinos.filter(t => t.itens.some(i => i.ex === id)); if (us.length) return aviso(`Está em uso no treino ${us.map(t => t.sigla).join(', ')}. Remova de lá primeiro.`); confirma('Excluir exercício?', `${esc(exer(id).nome)} sai da lista. O histórico não muda.`, 'Excluir exercício', () => { S.exs = S.exs.filter(e => e.id !== id); delete S.videos[id]; salva(); desenha(); }); },
  correr(b) { const c = CORRIDAS.find(x => x.id === b.dataset.id); cronometra(fasesCorrida(c), () => formCor('', { nome: c.nome, min: (600 + c.voltas * (c.corre + c.anda)) / 60 })); },
  formCor(b) { formCor(b.dataset.id); }, apagaCor(b) { const id = b.dataset.id; confirma('Excluir corrida?', 'O registro será apagado.', 'Excluir corrida', () => { S.corridas = S.corridas.filter(c => c.id !== id); salva(); desenha(); }); },
  pausaC() { if (C.pausa) { C.fim += Date.now() - C.pausa; C.pausa = null; } else C.pausa = Date.now(); pintaC(); },
  pulaC() { const p = C.pausa; if (++C.i >= C.fases.length) return fimC(true); C.fim = (p || Date.now()) + C.fases[C.i].s * 1000; pintaC(); },
  sairC() { fimC(false); },
  periodo(b) { periodo = +b.dataset.v; desenha(); },
  formPeso() { abre('Peso e altura', `<form data-f="peso"><div class="dupla">${campoNum('kg', 'Peso (opcional)', 'kg')}${campoNum('altura', 'Altura (opcional)', 'cm', S.altura)}</div>${campoData(Date.now())}<button class="bt larga">Salvar medidas</button></form>`); },
  listaPesos() { if (!S.pesos.length) return fecha(); abre('Pesos registrados', [...S.pesos].reverse().map(p => `<div class="li" style="padding:4px 0;border-bottom:1px solid var(--linha)"><span class="m">${data(p.data, { day: '2-digit', month: '2-digit', year: 'numeric' })}</span><strong>${fmt(p.kg)} kg</strong><button class="ic" data-a="apagaPeso" data-v="${p.data}" aria-label="Excluir">${ic('lixo')}</button></div>`).join('')); },
  apagaPeso(b) { S.pesos = S.pesos.filter(p => p.data !== +b.dataset.v); salva(); desenha(); A.listaPesos(); },
  apagaSessao() { const id = rota[1]; confirma('Excluir registro?', 'Este treino sai do histórico e do relatório.', 'Excluir registro', () => { S.sessoes = S.sessoes.filter(s => s.id !== id); salva(); location.hash = '#/evolucao'; }); },
  relatorio() { abre('Relatório em PDF', `<form data-f="rel"><p style="margin-bottom:14px">Vai com o que você preencheu ${periodo ? `nos últimos ${periodo} dias` : 'desde o começo'}. Para mudar, troque o período na tela anterior.</p>${campoTxt('nome', 'Seu nome (opcional)', S.nome)}<button class="bt larga">Gerar PDF</button></form>`); },
  async exporta() { await entrega(new Blob([JSON.stringify({ app: CHAVE, ...S })], { type: 'application/json' }), `backup-treino-${isoLocal(Date.now())}.json`); },
  importa() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => {
    try { const o = JSON.parse(await i.files[0].text()); if (o.app !== CHAVE || !['treinos', 'sessoes', 'exs', 'pesos', 'corridas'].every(k => Array.isArray(o[k]))) throw 0; delete o.app;
      confirma('Restaurar esta cópia?', `Ela tem ${plural(o.sessoes.length, 'treino feito', 'treinos feitos')} e substitui tudo que está no app agora.`, 'Restaurar', () => { S = Object.assign(inicial(), o); ordena(); salva(); desenha(true); aviso('Cópia restaurada'); }); }
    catch (e) { aviso('Esse arquivo não é um backup deste app.'); } }; i.click(); }
};
function finaliza(t) {
  const r = S.rasc[t.id], itens = t.itens.map(it => { const e = exer(it.ex); return { ex: it.ex, nome: e.nome, ...(e.tabata && { tabata: true }), series: it.reps.map((reps, i) => ({ n: i + 1, reps, ...linha(t, it, i) })).filter(conta).map(({ n, reps, kg }) => ({ n, reps, kg })) }; }).filter(i => i.series.length);
  const agora = Date.now(), s = { id: novoId(), tid: t.id, sigla: t.sigla, cor: t.cor, foco: t.foco, inicio: r?.inicio || agora, fim: agora, itens };
  if (agora - s.inicio > 18 * 36e5) s.fim = s.inicio; // marcações antigas ficam na data em que foram feitas
  S.sessoes.push(s); ordena(); delete S.rasc[t.id]; salva(); paraDesc(); location.hash = '#/sessao/' + s.id; aviso('Treino concluído');
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const t = treino(rota[1]), id = b.closest('[data-it]')?.dataset.it;
  A[b.dataset.a]?.(b, t, t?.itens.find(i => i.id === id));
});
document.addEventListener('input', e => {
  const el = e.target, t = treino(rota[1]);
  if (el.dataset.t && t) { t[el.dataset.t] = el.value.trim() || (el.dataset.t === 'sigla' ? t.sigla : ''); if (el.dataset.t === 'sigla') { t.sigla = t.sigla.toUpperCase(); $('.titulo b').textContent = t.sigla; } return salva(); }
  const c = el.dataset.c, it = t?.itens.find(i => i.id === el.closest('[data-it]')?.dataset.it), i = +el.closest('.serie')?.dataset.i;
  if (c === 'kg') { gravaLinha(t, it, i, { kg: num(el.value) }); $('#bconc').textContent = rotConclui(marcadas(t)); }
  if (c === 'reps') { it.reps[i] = +el.value; salva(); redesenhaEx(t, it.id); }
  if (c === 'kgS') { S.sessoes.find(s => s.id === rota[1]).itens[+el.closest('.ex').dataset.a2].series[+el.dataset.i].kg = num(el.value); salva(); }
  if (c === 'exGraf') { exGraf = el.value; desenha(); }
});
document.addEventListener('pointerdown', tocaGraf); document.addEventListener('pointermove', tocaGraf);
function tocaGraf(e) {
  const g = e.target.closest?.('.graf'); if (!g) return; const r = g.querySelector('svg').getBoundingClientRect(), x = (e.clientX - r.left) * 340 / r.width;
  const p = JSON.parse(g.dataset.p).reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a); g.querySelector('output').textContent = p.t; const f = g.querySelector('.foco'); f.setAttribute('cx', p.x); f.setAttribute('cy', p.y);
}

navega();
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
