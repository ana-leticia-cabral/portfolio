/* =====================================================
   LÓGICA DO PORTFÓLIO
   Os dados (projetos, certificações, currículo…) ficam em dados.js
===================================================== */

/* =====================================================
   PREPARAÇÃO
===================================================== */
const MESES_NOME = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const MESES_ABR  = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
PROJETOS.forEach(p => {
  const [m, a] = p.ano.split(",");
  p.y = parseInt(a, 10);
  p.m = MESES_NOME.indexOf(m.trim());
  p.key = p.y * 12 + p.m;
});

const esc = s => String(s).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");
const reduzMovimento = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
const ABAS_COM_FILTRO = ["topo", "projetos", "certificacoes", "pratica"];
let abaAtual = "topo";

/* Estado global dos filtros — todo o painel reage a ele */
const filtro = { ferr: null, tipo: null, cat: null };
const ui = { tabela: { meses: false, tipos: false, traj: false }, projCat: "Todas", projBusca: "", projOrdem: "recentes", certAgrupar: "ano" };

const temFerr = it => !filtro.ferr || it.tags.some(t => filtro.ferr.alias.includes(t.toLowerCase()));
const projFerr = () => PROJETOS.filter(temFerr);
const projVisiveis = () => PROJETOS.filter(p => temFerr(p) && (!filtro.cat || p.categoria === filtro.cat));
const certFerr = () => CERTIFICACAO.filter(temFerr);
const certVisiveis = () => CERTIFICACAO.filter(c => temFerr(c) && (!filtro.tipo || c.categoria === filtro.tipo));
const praticaVisiveis = () => PRATICA.filter(temFerr);
const temCertificado = c => !!(c.selo || c.imagem);
const plural = (n, s, p) => n + " " + (n === 1 ? s : p);

function ferrPorTag(tag){
  const t = tag.toLowerCase();
  const s = SKILLS.find(x => x.nome.toLowerCase() === t);
  return s ? { nome: s.nome, alias: s.alias } : { nome: tag, alias: [t] };
}
function alternarFerr(f){
  filtro.ferr = (filtro.ferr && filtro.ferr.nome === f.nome) ? null : f;
  renderTudo();
}
function limparFiltros(){ filtro.ferr = null; filtro.tipo = null; filtro.cat = null; renderTudo(); }

/* botão "Limpar filtros" exibido em qualquer lista vazia */
document.addEventListener("click", e => {
  if(!e.target.closest("[data-limpar-tudo]")) return;
  ui.projBusca = ""; ui.projCat = "Todas";
  document.getElementById("projBusca").value = "";
  limparFiltros();
});

const tagsHtml = tags => tags.map(t => `<span data-tag="${esc(t)}" title="Filtrar por ${esc(t)}">${t}</span>`).join("");

/* =====================================================
   TOOLTIP
===================================================== */
const tip = document.getElementById("tip");
function mostrarTip(el){
  const html = el.getAttribute("data-tip");
  if(!html) return;
  tip.innerHTML = html;
  tip.classList.add("on");
  const r = el.getBoundingClientRect();
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  let x = r.left + r.width / 2 - tw / 2;
  let y = r.top - th - 10;
  if(y < 8) y = r.bottom + 10;
  x = Math.max(8, Math.min(x, window.innerWidth - tw - 8));
  tip.style.left = x + "px";
  tip.style.top = y + "px";
}
const esconderTip = () => tip.classList.remove("on");
document.addEventListener("mouseover", e => { const el = e.target.closest("[data-tip]"); el ? mostrarTip(el) : esconderTip(); });
document.addEventListener("focusin",  e => { const el = e.target.closest("[data-tip]"); if(el) mostrarTip(el); });
document.addEventListener("focusout", esconderTip);
document.addEventListener("scroll", esconderTip, { passive: true, capture: true });

/* clique em qualquer tag = filtrar por ela */
document.addEventListener("click", e => {
  const t = e.target.closest("[data-tag]");
  if(!t) return;
  alternarFerr(ferrPorTag(t.getAttribute("data-tag")));
});

/* =====================================================
   FILTROS ATIVOS
===================================================== */
function renderFiltrosAtivos(){
  const bar = document.getElementById("filtrosAtivos");
  const itens = [];
  if(filtro.ferr) itens.push({ k: "ferr", r: "Ferramenta", v: filtro.ferr.nome });
  if(filtro.tipo) itens.push({ k: "tipo", r: "Tipo", v: filtro.tipo });
  if(filtro.cat) itens.push({ k: "cat", r: "Categoria", v: filtro.cat });
  bar.hidden = !itens.length || !ABAS_COM_FILTRO.includes(abaAtual);
  if(bar.hidden) return;
  bar.innerHTML = `<span class="filtros-rotulo">Filtrando</span>` +
    itens.map(i => `<button type="button" class="filtro-chip" data-limpar="${i.k}" aria-label="Remover filtro ${i.r}: ${esc(i.v)}">${i.r}: <b>${esc(i.v)}</b><span class="x">✕</span></button>`).join("") +
    (itens.length > 1 ? `<button type="button" class="filtros-limpar" data-limpar="tudo">Limpar tudo</button>` : "");
}
document.getElementById("filtrosAtivos").addEventListener("click", e => {
  const b = e.target.closest("[data-limpar]");
  if(!b) return;
  const k = b.getAttribute("data-limpar");
  if(k === "tudo") return limparFiltros();
  filtro[k] = null;
  renderTudo();
});

/* =====================================================
   KPIs (com contagem animada)
===================================================== */
const kpiAtual = {};
const fmtInt = n => String(n);
function setKpi(id, valor, sub, fmt){
  const el = document.getElementById("kpi-" + id);
  const v = el.querySelector(".kpi-valor");
  el.querySelector(".kpi-sub").textContent = sub;
  const de = kpiAtual[id] || 0;
  kpiAtual[id] = valor;
  cancelAnimationFrame(el._raf);
  if(reduzMovimento || de === valor){ v.textContent = fmt(valor); return; }
  const t0 = performance.now(), dur = 650;
  const passo = agora => {
    const k = Math.min(1, (agora - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    v.textContent = fmt(Math.round(de + (valor - de) * e));
    if(k < 1) el._raf = requestAnimationFrame(passo);
  };
  el._raf = requestAnimationFrame(passo);
}

function renderKpis(){
  const ps = projVisiveis();
  const cs = certVisiveis();
  const certificados = cs.filter(temCertificado).length;
  const emAndamento = cs.length - certificados;
  const meses = ps.length ? (Math.max(...ps.map(p => p.key)) - Math.min(...ps.map(p => p.key)) + 1) : 0;

  /* tecnologias distintas (case-insensitive), ordenadas por uso */
  const tec = new Map();
  ps.forEach(p => p.tags.forEach(t => {
    const k = t.toLowerCase();
    if(NAO_FERRAMENTA.includes(k)) return;
    if(!tec.has(k)) tec.set(k, { nome: t, n: 0 });
    tec.get(k).n++;
  }));
  const lista = [...tec.values()].sort((x, y) => (y.n - x.n) || x.nome.localeCompare(y.nome, "pt-BR"));

  setKpi("proj", ps.length, ps.length ? (ps.length === 1 ? "no recorte atual" : "em " + plural(meses, "mês", "meses") + " de atividade") : "nenhum no recorte", fmtInt);
  setKpi("cert", certificados, emAndamento ? "+ " + plural(emAndamento, "formação em andamento", "formações em andamento") : "cursos, eventos e certificações", fmtInt);
  setKpi("tec", lista.length, "usadas nos projetos · clique para filtrar", fmtInt);

  renderFerramentas(lista);
}

/* lista de ferramentas do cartão de perfil (clique = filtrar) */
function renderFerramentas(lista){
  const box = document.getElementById("toolsLista");
  const max = Math.max(1, ...lista.map(x => x.n));
  box.innerHTML = lista.length ? lista.map(x => {
    const ativo = !!(filtro.ferr && filtro.ferr.alias.includes(x.nome.toLowerCase()));
    return `<button type="button" class="tool-row${ativo ? " ativo" : ""}" data-tag="${esc(x.nome)}" aria-pressed="${ativo}" title="${plural(x.n, "projeto", "projetos")} · clique para filtrar">
      <span class="tool-ico" aria-hidden="true">${esc(x.nome.slice(0, 2))}</span>
      <span class="tool-meio"><span class="tool-nome">${esc(x.nome)}</span><span class="tool-barra"><i style="width:${x.n / max * 100}%"></i></span></span>
      <span class="tool-n">${x.n}</span>
    </button>`;
  }).join("") : `<p class="vazio">Nenhuma ferramenta neste recorte.</p>`;
}

/* =====================================================
   CARTÃO: projetos por categoria
===================================================== */
function cabecalhoCard(id, titulo, sub){
  return `<div class="chart-head">
    <div><h4>${titulo}</h4><div class="chart-sub">${sub}</div></div>
    <button type="button" class="btn-tabela" data-tabela="${id}" aria-pressed="${ui.tabela[id]}">${ui.tabela[id] ? "Ver gráfico" : "Ver tabela"}</button>
  </div>`;
}

function renderCategorias(){
  const card = document.getElementById("card-meses");
  const base = projFerr();
  const dados = [...new Set(PROJETOS.map(p => p.categoria))]
    .map(c => ({ c, l: base.filter(p => p.categoria === c) }))
    .sort((a, b) => b.l.length - a.l.length);
  const topo = Math.max(1, ...dados.map(d => d.l.length));
  const sub = filtro.ferr ? `Projetos com ${esc(filtro.ferr.nome)} · clique para filtrar` : "Clique em uma barra para filtrar";
  let corpo;

  if(ui.tabela.meses){
    corpo = `<table class="tbl"><thead><tr><th>Categoria</th><th>Projetos</th><th>Títulos</th></tr></thead><tbody>` +
      dados.map(d => `<tr><td>${d.c}</td><td class="num">${d.l.length}</td><td>${d.l.map(p => esc(p.titulo)).join("; ") || "—"}</td></tr>`).join("") +
      `</tbody></table>`;
  } else {
    corpo = `<div class="hbars ${filtro.cat ? "tem-sel" : ""}">` + dados.map(d => {
      const n = d.l.length;
      const tp = `<b>${d.c}</b><br>${d.l.map(p => "• " + esc(p.titulo)).join("<br>") || "Nenhum projeto"}`;
      return `<button type="button" class="hrow" data-categoria="${esc(d.c)}" aria-pressed="${filtro.cat === d.c}" ${n ? "" : "disabled"} data-tip="${esc(tp)}">
        <span class="h-top"><span class="h-nome">${d.c}</span><span class="h-val">${n}</span></span>
        <span class="h-track"><span class="h-fill" style="--tipo-cor:#927a8f;width:${n / topo * 100}%"></span></span>
      </button>`;
    }).join("") + `</div>`;
  }
  card.innerHTML = cabecalhoCard("meses", "Projetos por categoria", sub) + corpo;
}

/* interações dos gráficos (delegação) */
document.getElementById("topo").addEventListener("click", e => {
  const tb = e.target.closest("[data-tabela]");
  if(tb){ const id = tb.getAttribute("data-tabela"); ui.tabela[id] = !ui.tabela[id]; renderGraficos(); return; }
  const c = e.target.closest("[data-categoria]");
  if(c && !c.disabled){ const v = c.getAttribute("data-categoria"); filtro.cat = filtro.cat === v ? null : v; renderTudo(); return; }
  const t = e.target.closest("[data-tipo]");
  if(t && !t.disabled){ const v = t.getAttribute("data-tipo"); filtro.tipo = filtro.tipo === v ? null : v; renderTudo(); }
});
/* o Painel mostra só o gráfico de projetos, ocupando a largura toda */
const cardTipos = document.getElementById("card-tipos");
if(cardTipos){
  cardTipos.style.display = "none";
  cardTipos.parentElement.style.gridTemplateColumns = "1fr";
}
function renderGraficos(){ esconderTip(); renderCategorias(); }

/* =====================================================
   LISTA DE PROJETOS (painel)
===================================================== */
function renderDestaques(){
  const ps = projVisiveis().sort((a, b) => b.key - a.key);
  const box = document.getElementById("destaques");
  document.getElementById("destaquesTitulo").textContent = (filtro.ferr || filtro.cat) ? plural(ps.length, "projeto no recorte", "projetos no recorte") : "Projetos recentes";
  if(!ps.length){
    box.innerHTML = `<p class="vazio">Nenhum projeto neste recorte. <button type="button" data-limpar-tudo>Limpar filtros</button></p>`;
    return;
  }
  box.innerHTML = ps.slice(0, 4).map(p => `
    <article class="proj">
      <div class="proj-foto" style="background-image:url('${p.imagem}')" role="img" aria-label="${esc(p.titulo)}"></div>
      <div class="proj-meta">${p.categoria}<br>${p.ano}</div>
      <h4>${p.titulo}</h4>
      <a class="proj-link" href="${p.link}" target="_blank" rel="noopener" aria-label="Abrir projeto: ${esc(p.titulo)}">Ver projeto ↗</a>
    </article>`).join("");
}
document.getElementById("verTodosProjetos").addEventListener("click", () => mostrarAba("projetos"));
document.querySelectorAll("[data-ir]").forEach(b => b.addEventListener("click", () => mostrarAba(b.dataset.ir)));

/* =====================================================
   ABA PROJETOS
===================================================== */
function renderProjetos(){
  const base = PROJETOS.filter(p => temFerr(p) && (!filtro.cat || p.categoria === filtro.cat));
  const cats = ["Todas", ...new Set(PROJETOS.map(p => p.categoria))];
  const chips = document.getElementById("projCats");
  chips.innerHTML = cats.map(c => {
    const n = c === "Todas" ? base.length : base.filter(p => p.categoria === c).length;
    return `<button type="button" class="chip-tipo caps" data-cat="${esc(c)}" aria-pressed="${ui.projCat === c}">${c}<span class="n">${n}</span></button>`;
  }).join("");

  const q = ui.projBusca.trim().toLowerCase();
  let ps = base.filter(p => (ui.projCat === "Todas" || p.categoria === ui.projCat) &&
    (!q || (p.titulo + " " + p.descricao + " " + p.tags.join(" ") + " " + p.categoria).toLowerCase().includes(q)));
  ps.sort((a, b) => ui.projOrdem === "recentes" ? b.key - a.key : a.key - b.key);

  document.getElementById("contagem-projetos").textContent = ps.length === PROJETOS.length ? PROJETOS.length + " projetos" : ps.length + " de " + PROJETOS.length + " projetos";
  const grid = document.getElementById("projetos-grid");
  if(!ps.length){ grid.innerHTML = `<p class="vazio ocupa-linha">Nenhum projeto encontrado. <button type="button" data-limpar-tudo>Limpar filtros</button></p>`; return; }
  grid.innerHTML = ps.map(p => `
    <article class="card">
      <div class="card-imagem" style="background-image:url('${p.imagem}')">
        <div class="topo"><span class="tag-categoria">${p.categoria}</span><span class="tag-ano">${p.ano}</span></div>
        <div class="titulo-overlay"><a href="${p.link}" target="_blank" rel="noopener">${p.titulo} ↗</a></div>
      </div>
      <div class="card-corpo">
        <p>${p.descricao}</p>
        <div class="card-tags">${tagsHtml(p.tags)}</div>
      </div>
    </article>`).join("");
}
document.getElementById("projCats").addEventListener("click", e => { const b = e.target.closest("[data-cat]"); if(b){ ui.projCat = b.getAttribute("data-cat"); renderProjetos(); } });
document.getElementById("projBusca").addEventListener("input", e => { ui.projBusca = e.target.value; renderProjetos(); });
document.querySelectorAll("#projOrdem button").forEach(b => b.addEventListener("click", () => {
  ui.projOrdem = b.dataset.ordem;
  document.querySelectorAll("#projOrdem button").forEach(x => x.setAttribute("aria-pressed", x === b));
  renderProjetos();
}));

/* =====================================================
   ABA PRÁTICA TÉCNICA
===================================================== */
const ICONES_PRATICA = {
  sql: img("icone-sql.webp"), python: img("icone-python.webp"),
  estatistica: img("icone-estatistica.webp"), certificacao: img("icone-certificacao.webp")
};
function iconePratica(cat){
  const c = cat.toLowerCase();
  const k = (c.includes("sql") || c.includes("banco")) ? "sql" : c.includes("python") ? "python" : c.includes("certif") ? "certificacao" : "estatistica";
  return `<img src="${ICONES_PRATICA[k]}" alt="${esc(cat)}" loading="lazy" decoding="async">`;
}
function renderPratica(){
  const ps = praticaVisiveis();
  document.getElementById("contagem-pratica").textContent = ps.length === PRATICA.length ? PRATICA.length + " atividades" : ps.length + " de " + PRATICA.length + " atividades";
  const box = document.getElementById("pratica-lista");
  if(!ps.length){ box.innerHTML = `<p class="vazio ocupa-linha">Nenhuma atividade com este filtro. <button type="button" data-limpar-tudo>Limpar filtros</button></p>`; return; }
  box.innerHTML = ps.map(a => `
    <div class="pratica-item">
      <div class="pratica-imagem">${iconePratica(a.categoria)}</div>
      <div class="pratica-corpo">
        <div class="categoria">${a.categoria}</div>
        <div class="corpo"><h4>${a.titulo}</h4><p>${a.descricao}</p></div>
        <div class="pratica-tags">${tagsHtml(a.tags)}</div>
        ${a.link ? `<a class="link" href="${a.link}" target="_blank" rel="noopener">Ver mais →</a>` : ""}
      </div>
    </div>`).join("");
}

/* =====================================================
   ABA CERTIFICAÇÕES
===================================================== */
const ordemTipo = c => { const i = TIPOS_CERT.indexOf(c.categoria); return i === -1 ? 99 : i; };
const ordemAno = a => a === "Em andamento" ? 9999 : (parseInt(a, 10) || 0);

function cardCertificacao(c){
  const idx = CERTIFICACAO.indexOf(c);
  const imgSelo = c.selo || c.imagem;
  const bloco = imgSelo
    ? `<a class="certificacao-selo" href="#" data-cert="${idx}" title="Ver certificado ampliado"><img src="${imgSelo}" alt="Certificado: ${esc(c.titulo)}" loading="lazy" decoding="async"></a>`
    : `<div class="certificacao-selo placeholder"><span class="icone">🎓</span></div>`;
  return `<article class="certificacao-item">
    ${bloco}
    <div class="categoria">${c.categoria}</div>
    <div class="corpo-selo"><h4>${c.titulo}</h4><p>${c.descricao}</p></div>
    ${c.ano ? `<span class="tag-ano">${c.ano}</span>` : ""}
    ${!imgSelo ? `<span class="rotulo-em-breve">Certificado em breve</span>` : ""}
    <div class="certificacao-tags">${tagsHtml(c.tags)}</div>
    ${c.link ? `<a class="link" href="${c.link}" target="_blank" rel="noopener">${c.linkTexto || "Ver certificado →"}</a>` : ""}
  </article>`;
}

function renderCertificacoes(){
  /* chips de tipo (compartilhados com o gráfico) */
  const base = certFerr();
  const opcoes = ["Todos", ...TIPOS_CERT.filter(t => CERTIFICACAO.some(c => c.categoria === t))];
  const chips = document.getElementById("cert-filtros");
  chips.innerHTML = opcoes.map(t => {
    const n = t === "Todos" ? base.length : base.filter(c => c.categoria === t).length;
    const ativo = t === "Todos" ? !filtro.tipo : filtro.tipo === t;
    return `<button type="button" class="chip-tipo" data-tipo-cert="${esc(t)}" aria-pressed="${ativo}">${t}<span class="n">${n}</span></button>`;
  }).join("");

  const visiveis = certVisiveis().map(c => ({ c, i: CERTIFICACAO.indexOf(c) }));
  document.getElementById("contagem-certificacao").textContent =
    visiveis.length === CERTIFICACAO.length ? plural(CERTIFICACAO.length, "certificação", "certificações") : visiveis.length + " de " + CERTIFICACAO.length + " certificações";

  const lista = document.getElementById("certificacao-lista");
  if(!visiveis.length){ lista.innerHTML = `<p class="certificacao-vazio">Nenhuma certificação neste filtro. <button type="button" class="link-texto" data-limpar-tudo>Limpar filtros</button></p>`; return; }

  const porAno = ui.certAgrupar === "ano";
  const grupos = new Map();
  visiveis.forEach(({ c, i }) => { const k = porAno ? (c.ano || "Sem data") : c.categoria; if(!grupos.has(k)) grupos.set(k, []); grupos.get(k).push({ c, i }); });
  const chaves = [...grupos.keys()].sort((a, b) => porAno ? ordemAno(b) - ordemAno(a) : TIPOS_CERT.indexOf(a) - TIPOS_CERT.indexOf(b));

  lista.innerHTML = chaves.map(k => {
    const itens = grupos.get(k).sort((x, y) => porAno ? (ordemTipo(x.c) - ordemTipo(y.c)) || (x.i - y.i) : (ordemAno(y.c.ano) - ordemAno(x.c.ano)) || (x.i - y.i));
    return `<div class="certificacao-grupo">
      <div class="certificacao-grupo-titulo"><h4>${k}</h4><span class="qtd">${itens.length} ${itens.length === 1 ? "item" : "itens"}</span></div>
      <div class="certificacao-grid">${itens.map(({ c }) => cardCertificacao(c)).join("")}</div>
    </div>`;
  }).join("");
}
document.getElementById("cert-filtros").addEventListener("click", e => {
  const b = e.target.closest("[data-tipo-cert]");
  if(!b) return;
  const v = b.getAttribute("data-tipo-cert");
  filtro.tipo = v === "Todos" ? null : v;
  renderTudo();
});
document.querySelectorAll("#cert-agrupar button").forEach(btn => btn.addEventListener("click", () => {
  ui.certAgrupar = btn.dataset.modo;
  document.querySelectorAll("#cert-agrupar button").forEach(b => b.setAttribute("aria-pressed", b === btn));
  renderCertificacoes();
}));
document.getElementById("certificacao-lista").addEventListener("click", e => {
  const a = e.target.closest("[data-cert]");
  if(!a) return;
  e.preventDefault();
  const c = CERTIFICACAO[parseInt(a.getAttribute("data-cert"), 10)];
  const lb = document.getElementById("lightboxCertificado");
  const img = document.getElementById("lightboxCertificadoImg");
  img.src = c.imagem || c.selo;
  img.alt = "Certificado: " + c.titulo;
  lb.classList.add("aberto");
});

function fecharCertificado(){
  document.getElementById("lightboxCertificado").classList.remove("aberto");
  document.getElementById("lightboxCertificadoImg").src = "";
}
document.getElementById("lightboxCertificado").addEventListener("click", e => { if(!e.target.closest("img")) fecharCertificado(); });
document.addEventListener("keydown", e => { if(e.key === "Escape"){ fecharCertificado(); fecharMenu(); } });

/* =====================================================
   ABA CURRÍCULO
   Se o PDF existir no endereço de CURRICULO.arquivo, mostra a
   visualização e o botão de download; se não existir (erro 404),
   mostra o aviso "em breve". Ao abrir o arquivo direto do computador
   (file://) não dá para verificar, então a página assume que existe.
===================================================== */
function iniciarCurriculo(){
  const { arquivo, nomeDownload } = CURRICULO;
  const raiz = document.getElementById("curriculo");
  raiz.querySelectorAll("[data-cv-baixar]").forEach(a => { a.href = arquivo; a.download = nomeDownload; });
  raiz.querySelector("[data-cv-abrir]").href = arquivo;

  const mostrar = disponivel => {
    raiz.querySelector("#cvDisponivel").hidden = !disponivel;
    raiz.querySelector("#cvEmBreve").hidden = disponivel;
    if(disponivel) raiz.querySelector("#cvViewer").data = arquivo + "#view=FitH";
  };
  fetch(arquivo, { method: "HEAD" })
    .then(r => mostrar(r.status !== 404))
    .catch(() => mostrar(true));
}

/* =====================================================
   RENDER GERAL
===================================================== */
const RENDER_ABA = {
  topo:          () => { renderKpis(); renderGraficos(); renderDestaques(); },
  projetos:      renderProjetos,
  pratica:       renderPratica,
  certificacoes: renderCertificacoes
};
/* só a aba aberta é redesenhada; as outras são montadas quando o usuário navega até elas */
function renderTudo(){
  renderFiltrosAtivos();
  if(RENDER_ABA[abaAtual]) RENDER_ABA[abaAtual]();
}

/* =====================================================
   NAVEGAÇÃO EM ABAS (botão "Navegar")
===================================================== */
const linksNav = document.querySelectorAll(".nav-pills a");
const paineis = document.querySelectorAll(".tab-panel");
const navToggle = document.getElementById("navToggle");
const navPills = document.getElementById("navPills");
const navToggleAtual = document.getElementById("navToggleAtual");

function fecharMenu(){ navPills.classList.remove("aberto"); navToggle.setAttribute("aria-expanded", "false"); }
navToggle.addEventListener("click", () => {
  const aberto = navPills.classList.toggle("aberto");
  navToggle.setAttribute("aria-expanded", aberto ? "true" : "false");
});
document.addEventListener("click", e => { if(!e.target.closest(".sidebar-nav")) fecharMenu(); });

function mostrarAba(id, atualizarHash){
  let existe = false;
  paineis.forEach(p => { const ativo = p.id === id; p.classList.toggle("active", ativo); if(ativo) existe = true; });
  if(!existe){ id = "topo"; document.getElementById("topo").classList.add("active"); }
  abaAtual = id;
  linksNav.forEach(a => {
    const ativa = a.getAttribute("href") === "#" + id;
    a.classList.toggle("active", ativa);
    if(ativa) navToggleAtual.textContent = a.textContent.trim();
  });
  if(atualizarHash !== false && history.replaceState) history.replaceState(null, "", "#" + id);
  fecharMenu();
  esconderTip();
  renderTudo();
  const painelAtivo = document.getElementById(id);
  if(painelAtivo) painelAtivo.scrollTop = 0;
}
linksNav.forEach(a => a.addEventListener("click", e => { e.preventDefault(); mostrarAba(a.getAttribute("href").slice(1)); }));

iniciarCurriculo();
mostrarAba((location.hash || "#topo").slice(1), false);

/* Projetos recentes: capas retangulares maiores */
const estiloCapas = document.createElement("style");
estiloCapas.textContent = `
  #destaques .proj { padding: 0 0 18px; overflow: hidden; display: flex; flex-direction: column; align-items: center; }
  #destaques .proj-foto {
    position: static; transform: none; margin: 0 0 14px; inset: auto;
    width: 100%; height: 190px; flex: none; border: 0; border-radius: 0; box-shadow: none;
    background-color: #fff; background-size: cover; background-position: top center;
  }
  #destaques .proj-meta, #destaques .proj h4 { padding: 0 14px; }
  #destaques .proj-link { margin-top: auto; }
`;
document.head.appendChild(estiloCapas);
