/*
  vereadores.js - Lógica da página "Como votam os vereadores".

  O que faz: lê data/vereadores.json e monta cards, fotos, votos, emendas
             e filtros.
  Por que: nenhum nome, telefone, foto ou voto fica no HTML. Assim você
           atualiza só o JSON, como trocar as peças de um quebra-cabeça.

  REGRAS SEGUIDAS (do bloco _LEIA_PRIMEIRO_CODEX, que NÃO aparece na página):
  - Frases curtas e palavras do dia a dia.
  - Sigla sempre acompanhada do nome simples e do ícone.
  - Fatos, sem opinião e sem ranking de "melhor" ou "pior".
  - Voto sem link de prova é ignorado.
  - Botão "Ouvir" em cada card e no topo.
  - Todo link externo abre em nova aba, com ícone e texto para leitor de tela.
*/

"use strict";

/* ---------------------------------------------------------------
   1. FORMADORES DE NÚÚMERO
   --------------------------------------------------------------- */
const fmtMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const fmtMoedaSemCentavos = new Intl.NumberFormat("pt-BR", {
  style: "currency", currency: "BRL", minimumFractionDigits: 0, maximumFractionDigits: 0
});
const fmtNumero2 = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2, maximumFractionDigits: 2
});

// Número curto: até duas casas, sem zeros extras ("97,7" e não "97,70").
const fmtNumeroCurto = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 0, maximumFractionDigits: 2
});

// Valor curto com singular/plural: "R$ 1,21 milhão" e "R$ 12,65 milhões".
function fmtCurto(valor) {
  const abs = Math.abs(valor);
  if (abs >= 1_000_000_000) return "R$ " + fmtNumeroCurto.format(valor / 1_000_000_000) + " bilhões";
  if (abs >= 1_000_000) {
    const palavra = abs < 2_000_000 ? "milhão" : "milhões";
    return "R$ " + fmtNumeroCurto.format(valor / 1_000_000) + " " + palavra;
  }
  if (abs >= 1_000) return "R$ " + fmtNumeroCurto.format(valor / 1_000) + " mil";
  return fmtMoeda.format(valor);
}

// "2026-10-06" vira "06/10/2026".
function fmtData(iso) {
  if (!iso) return "—";
  const partes = String(iso).split("-");
  if (partes.length !== 3) return String(iso); // aceita também data já pronta
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

/* ---------------------------------------------------------------
   2. ESTADO E ELEMENTOS
   --------------------------------------------------------------- */
let dados = null;

const $ = (seletor) => document.querySelector(seletor);

const el = {
  cardCamara: $("#card-camara"),
  gradeVotacoes: $("#grade-votacoes"),
  cardGeral: $("#card-emendas-geral"),
  listaMudancas: $("#lista-mudancas"),
  busca: $("#busca-vereador"),
  filtroPartido: $("#filtro-partido"),
  ordem: $("#ordem-vereadores"),
  contagem: $("#vereadores-contagem"),
  grade: $("#grade-vereadores"),
  rodape: $("#rodape-dados"),
  ouvirTopo: $("#ouvir-topo"),
  menuBotao: $("#menu-botao"),
  menu: $("#menu-principal")
};

/* ---------------------------------------------------------------
   3. AUXILIARES PEQUENOS
   --------------------------------------------------------------- */

// Cria um elemento com classe e texto. textContent evita HTML malicioso.
function criar(tag, classe, texto) {
  const no = document.createElement(tag);
  if (classe) no.className = classe;
  if (texto !== undefined) no.textContent = texto;
  return no;
}

// Só aceita links http(s): evita esquemas perigosos vindos do JSON.
function ehLinkSeguro(url) {
  return typeof url === "string" && /^https?:\/\//i.test(url.trim());
}

/*
  Link externo padronizado: nova aba + ícone "abre fora" + texto para leitor de tela.
  Por que: a pessoa não perde o nosso site quando vai ver uma prova oficial.
*/
function criarLinkExterno(texto, href, classe) {
  const link = criar("a", classe || "botao-link", texto);
  if (!ehLinkSeguro(href)) {
    link.href = "#";
    return link;
  }
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  const icone = criar("i", "ti ti-external-link link-externo__icone");
  icone.setAttribute("aria-hidden", "true");
  link.append(document.createTextNode(" "), icone, criar("span", "sr-only", "(abre em nova aba)"));
  return link;
}

// Nunca mostramos a sigla sozinha: devolvemos "Saúde (SESAP)".
function nomeSecretaria(sigla) {
  const s = dados.secretarias[sigla];
  if (s) return `${s.nome} (${sigla})`;
  return `Secretaria (${sigla})`; // fallback quando a sigla não está no JSON
}

// Ícone da secretaria. Validamos a classe para não injetar HTML estranho.
function iconeSecretaria(sigla, classeExtra) {
  const s = dados.secretarias[sigla];
  const classe = s && /^ti-[a-z0-9-]+$/.test(s.icone) ? s.icone : "ti-building";
  const cor = s && /^#[0-9a-fA-F]{6}$/.test(s.cor) ? s.cor : "#334155";
  const i = criar("i", "ti " + classe + (classeExtra ? " " + classeExtra : ""));
  i.style.color = cor;
  i.setAttribute("aria-hidden", "true");
  return i;
}

// Iniciais para o fallback da foto: "Dr. Marcelo Cruz" vira "MC".
function iniciais(nome) {
  const ignorar = ["de", "do", "da", "dos", "das", "e", "dr", "dr."];
  return nome
    .split(/\s+/)
    .filter((p) => p.length > 1 && !ignorar.includes(p.toLowerCase()))
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

// Só mostra um voto se ele tiver um link de prova de verdade.
function votosComProva(vereador) {
  return (vereador.votos || []).filter((v) => ehLinkSeguro(v.prova));
}

// Texto do tipo da emenda, traduzido com os textos prontos do JSON.
function textoDoTipo(tipo) {
  if (tipo === "custeio") return dados.textos_prontos.custeio;
  if (tipo === "investimento") return dados.textos_prontos.investimento;
  return "";
}

/* ---------------------------------------------------------------
   4. LEITURA EM VOZ ALTA (Web Speech API)
   --------------------------------------------------------------- */
function configurarOuvir(botao, obterTexto) {
  if (!("speechSynthesis" in window)) {
    botao.hidden = true;
    return;
  }
  botao.addEventListener("click", () => {
    if (speechSynthesis.speaking) {
      speechSynthesis.cancel();
      botao.setAttribute("aria-pressed", "false");
      return;
    }
    const texto = obterTexto().replace(/\s+/g, " ").trim().slice(0, 1200);
    if (!texto) return;
    const fala = new SpeechSynthesisUtterance(texto);
    fala.lang = "pt-BR";
    fala.rate = 0.95;
    fala.onend = () => botao.setAttribute("aria-pressed", "false");
    speechSynthesis.cancel();
    speechSynthesis.speak(fala);
    botao.setAttribute("aria-pressed", "true");
  });
}

/* ---------------------------------------------------------------
   5. MENU HAMBÚRGUER
   --------------------------------------------------------------- */
function configurarMenu() {
  el.menuBotao.addEventListener("click", () => {
    const aberto = el.menu.classList.toggle("aberto");
    el.menuBotao.setAttribute("aria-expanded", String(aberto));
    el.menuBotao.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
  });
  el.menu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      el.menu.classList.remove("aberto");
      el.menuBotao.setAttribute("aria-expanded", "false");
    });
  });
}

/* ---------------------------------------------------------------
   6. CARD DA CÂMARA (ficou no FINAL da página)
   --------------------------------------------------------------- */
function renderizarCamara() {
  const c = dados.camara;
  el.cardCamara.innerHTML = "";

  el.cardCamara.appendChild(criar("p", "cartao-assunto__texto", c.endereco));

  const linhas = criar("div", "camara-linhas");
  const itens = [
    { icone: "ti-phone", texto: "Telefone: " + c.telefone_central },
    { icone: "ti-clock", texto: "Atendimento: " + c.horario },
    { icone: "ti-calendar-event", texto: "Sessões: " + c.sessoes }
  ];
  itens.forEach((item) => {
    const linha = criar("p", "camara-linha");
    const i = criar("i", "ti " + item.icone);
    i.setAttribute("aria-hidden", "true");
    linha.append(i, criar("span", "", item.texto));
    linhas.appendChild(linha);
  });
  el.cardCamara.appendChild(linhas);

  // Link do Google Maps montado com o endereço que vem do JSON.
  const maps = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(c.endereco);
  el.cardCamara.appendChild(criarLinkExterno("Ver no mapa", maps, "botao-link"));
}

/* ---------------------------------------------------------------
   7. VOTAÇÕES ACOMPANHADAS
   --------------------------------------------------------------- */
function renderizarVotacoes() {
  el.gradeVotacoes.innerHTML = "";

  if (!dados.votacoes || dados.votacoes.length === 0) {
    el.gradeVotacoes.appendChild(criar(
      "p", "aviso-votacoes",
      "Em breve: as principais votações da Câmara, explicadas em linguagem simples."
    ));
    return;
  }

  dados.votacoes.forEach((v) => {
    const card = criar("article", "cartao cartao-votacao");
    card.appendChild(criar("h3", "", v.titulo));
    card.appendChild(criar("p", "", v.explicacao));

    const meta = criar("p", "votacao-meta");
    meta.append(criar("span", "", fmtData(v.data)), criar("span", "", v.resultado), criar("span", "", v.placar));
    card.appendChild(meta);

    card.appendChild(criarLinkExterno("Ver prova", v.prova, "botao-link"));
    el.gradeVotacoes.appendChild(card);
  });
}

/* ---------------------------------------------------------------
   8. VISÃO GERAL DAS EMENDAS
   --------------------------------------------------------------- */

// Soma todas as emendas de todos os vereadores a partir da lista.
function somaEmendas() {
  let total = 0;
  const porSecretaria = {};
  dados.vereadores.forEach((v) => {
    (v.emendas_2026.lista || []).forEach((e) => {
      total += e.valor;
      porSecretaria[e.secretaria] = (porSecretaria[e.secretaria] || 0) + e.valor;
    });
  });
  return { total, porSecretaria };
}

function renderizarEmendasGeral() {
  const { total, porSecretaria } = somaEmendas();
  el.cardGeral.innerHTML = "";

  el.cardGeral.appendChild(criar(
    "h3", "emendas-geral__titulo",
    `Em 2026, os vereadores escolheram o destino de ${fmtCurto(total)}`
  ));
  el.cardGeral.appendChild(criar(
    "p", "emendas-geral__explicacao", "Dinheiro que o vereador escolheu para onde vai."
  ));
  el.cardGeral.appendChild(criar("p", "emendas-geral__texto", dados.textos_prontos.analogia_bolo));
  el.cardGeral.appendChild(criar("p", "emendas-geral__texto", dados.textos_prontos.cota_igual));

  const destaque = criar("p", "emendas-geral__destaque");
  const i = criar("i", "ti ti-heartbeat");
  i.setAttribute("aria-hidden", "true");
  destaque.append(i, criar("span", "", dados.textos_prontos.destaque_saude_educacao));
  el.cardGeral.appendChild(destaque);

  // Barra empilhada: cada fatia usa a cor da secretaria.
  const ordem = Object.keys(porSecretaria).sort((a, b) => porSecretaria[b] - porSecretaria[a]);
  const barra = criar("div", "barra barra--empilhada");
  barra.setAttribute("role", "img");
  barra.setAttribute("aria-label", "Divisão do dinheiro por secretaria");
  const legenda = criar("div", "legenda-secretarias");

  ordem.forEach((sigla) => {
    const valor = porSecretaria[sigla];
    const perc = (valor / total) * 100;
    const s = dados.secretarias[sigla];
    const cor = s && /^#[0-9a-fA-F]{6}$/.test(s.cor) ? s.cor : "#334155";

    const fatia = criar("span", "barra__fatia");
    fatia.style.width = perc + "%";
    fatia.style.background = cor;
    fatia.title = `${nomeSecretaria(sigla)}: ${fmtCurto(valor)}`;
    barra.appendChild(fatia);

    const item = criar("div", "legenda-item");
    item.appendChild(iconeSecretaria(sigla, "icone-secretaria"));
    const texto = criar("div", "legenda-item__texto");
    texto.appendChild(criar("strong", "", nomeSecretaria(sigla)));
    texto.appendChild(criar("span", "", `${fmtCurto(valor)} · ${fmtNumero2.format(perc)}%`));
    item.appendChild(texto);
    legenda.appendChild(item);
  });

  el.cardGeral.appendChild(barra);
  el.cardGeral.appendChild(legenda);
  el.cardGeral.appendChild(criarLinkExterno(
    "Ver na Prefeitura", dados.fonte_emendas.link, "botao-link"
  ));
}

/* ---------------------------------------------------------------
   9. EMENDAS QUE MUDARAM DE DESTINO
   --------------------------------------------------------------- */
function renderizarMudancas() {
  el.listaMudancas.innerHTML = "";

  (dados.emendas_que_mudaram_de_secretaria || []).forEach((m) => {
    const linha = criar("div", "cartao mudanca");
    const icone = criar("i", "ti ti-arrows-exchange mudanca__icone");
    icone.setAttribute("aria-hidden", "true");
    linha.appendChild(icone);
    linha.appendChild(criar("p", "",
      `Emenda ${m.emenda} (${fmtCurto(m.valor)}) saiu de ` +
      `${nomeSecretaria(m.antes)} e foi para ${nomeSecretaria(m.depois)}.`
    ));
    linha.appendChild(criar("span", "mudanca__data", fmtData(m.data_mudanca)));
    el.listaMudancas.appendChild(linha);
  });
}

/* ---------------------------------------------------------------
   10. FILTROS E ORDENAÇÃO
   --------------------------------------------------------------- */
function preencherPartidos() {
  const partidos = [...new Set(dados.vereadores.map((v) => v.partido))].sort((a, b) =>
    a.localeCompare(b, "pt-BR")
  );
  el.filtroPartido.innerHTML = "";
  const todos = criar("option", "", "Todos os partidos");
  todos.value = "todos";
  el.filtroPartido.appendChild(todos);
  partidos.forEach((p) => {
    const opcao = criar("option", "", p);
    opcao.value = p;
    el.filtroPartido.appendChild(opcao);
  });
}

function vereadoresFiltrados() {
  const termo = el.busca.value.trim().toLocaleLowerCase("pt-BR");
  const partido = el.filtroPartido.value;
  const ordem = el.ordem.value;

  let lista = dados.vereadores.filter((v) => {
    const nome = v.nome.toLocaleLowerCase("pt-BR");
    const completo = v.nome_completo.toLocaleLowerCase("pt-BR");
    const buscaOk = !termo || nome.includes(termo) || completo.includes(termo);
    const partidoOk = partido === "todos" || v.partido === partido;
    return buscaOk && partidoOk;
  });

  // Ordem neutra: por nome ou por quantidade de emendas. Sem "melhor/pior".
  lista = [...lista].sort((a, b) => {
    if (ordem === "emendas") {
      return (b.emendas_2026.lista || []).length - (a.emendas_2026.lista || []).length;
    }
    return a.nome.localeCompare(b.nome, "pt-BR");
  });
  return lista;
}

/* ---------------------------------------------------------------
   11. CARDS DOS VEREADORES (com foto redonda e fallback)
   --------------------------------------------------------------- */
function renderizarVereadores() {
  const lista = vereadoresFiltrados();
  el.grade.innerHTML = "";
  el.contagem.textContent =
    `${lista.length} ${lista.length === 1 ? "vereador encontrado" : "vereadores encontrados"}.`;

  if (lista.length === 0) {
    el.grade.appendChild(criar("p", "subtitulo", "Nenhum vereador com esse nome e partido."));
    return;
  }
  lista.forEach((v) => el.grade.appendChild(criarCardVereador(v)));
}

/*
  Foto redonda de 80px no lugar do círculo de iniciais.
  O que faz: se a imagem falhar (onerror), volta a mostrar as iniciais.
  Por que: um link quebrado da Câmara não pode deixar um buraco no card.
*/
function criarMidiaVereador(v) {
  const midia = criar("div", "vereador-foto");

  const colarIniciais = () => {
    midia.innerHTML = "";
    const circulo = criar("div", "vereador-iniciais", iniciais(v.nome));
    circulo.setAttribute("aria-hidden", "true");
    midia.appendChild(circulo);
  };

  if (ehLinkSeguro(v.foto)) {
    const imagem = criar("img", "vereador-foto__imagem");
    imagem.src = v.foto;
    imagem.alt = "Foto de " + v.nome;
    imagem.loading = "lazy";
    imagem.addEventListener("error", colarIniciais);
    midia.appendChild(imagem);
  } else {
    colarIniciais();
  }
  return midia;
}

function criarCardVereador(v) {
  const card = criar("article", "cartao cartao-vereador");

  const cabecalho = criar("div", "vereador-cabecalho");
  cabecalho.appendChild(criarMidiaVereador(v));

  const identidade = criar("div", "vereador-identidade");
  identidade.appendChild(criar("h3", "vereador-nome", v.nome));
  identidade.appendChild(criar("p", "vereador-nome-completo", v.nome_completo));
  identidade.appendChild(criar("span", "selo-partido", v.partido));
  if (v.foto && v.credito_foto) {
    identidade.appendChild(criar("small", "vereador-foto__credito", v.credito_foto));
  }
  cabecalho.appendChild(identidade);
  card.appendChild(cabecalho);

  // Contato: telefone, e-mail e página oficial (somente esta última é externa).
  const contatos = criar("div", "vereador-contatos");
  const tel = v.telefone
    ? "tel:" + v.telefone.replace(/[^\d+]/g, "")
    : "tel:" + dados.camara.telefone_central.replace(/[^\d+]/g, "");
  const ligar = criar("a", "botao-link", v.telefone ? "Ligar" : "Central da Câmara — peça o gabinete");
  ligar.href = tel;
  contatos.appendChild(ligar);

  if (v.email) {
    const email = criar("a", "botao-link", "E-mail");
    email.href = "mailto:" + v.email;
    contatos.appendChild(email);
  }
  contatos.appendChild(criarLinkExterno("Página oficial", v.pagina_oficial, "botao-link"));
  card.appendChild(contatos);

  const votos = votosComProva(v);
  card.appendChild(criar("p", "vereador-resumo", resumoVotos(votos)));
  card.appendChild(criarDetailsVotos(v, votos));
  card.appendChild(criarBlocoEmendas(v));

  const ouvir = criar("button", "botao-ouvir botao-ouvir--card");
  const iOuvir = criar("i", "ti ti-volume");
  iOuvir.setAttribute("aria-hidden", "true");
  ouvir.append(iOuvir, criar("span", "", "Ouvir"));
  ouvir.type = "button";
  configurarOuvir(ouvir, () => card.textContent);
  card.appendChild(ouvir);

  return card;
}

// "X sim · Y não · Z ausente nas votações acompanhadas".
function resumoVotos(votos) {
  if (votos.length === 0) return "Ainda não registramos votações deste vereador.";
  const conta = { sim: 0, nao: 0, ausente: 0, abstencao: 0 };
  votos.forEach((v) => { if (conta[v.voto] !== undefined) conta[v.voto] += 1; });
  let texto = `${conta.sim} sim · ${conta.nao} não · ${conta.ausente} ausente nas votações acompanhadas`;
  if (conta.abstencao > 0) texto += ` · ${conta.abstencao} abstenção`;
  return texto;
}

function criarDetailsVotos(vereador, votos) {
  const details = criar("details", "fonte vereador-details");
  details.appendChild(criar("summary", "", "Ver votos"));

  if (votos.length === 0) {
    details.appendChild(criar("p", "", "Ainda não registramos votações deste vereador."));
    return details;
  }

  const estilos = {
    sim: { texto: "✅ Sim", classe: "voto--sim" },
    nao: { texto: "❌ Não", classe: "voto--nao" },
    ausente: { texto: "⚪ Ausente", classe: "voto--ausente" },
    abstencao: { texto: "➖ Abstenção", classe: "voto--abstencao" }
  };

  votos.forEach((voto) => {
    const votacao = (dados.votacoes || []).find((x) => x.id === voto.votacao_id);
    const titulo = votacao ? votacao.titulo : "Votação acompanhada";
    const data = votacao ? fmtData(votacao.data) : "—";
    const estilo = estilos[voto.voto] || { texto: voto.voto, classe: "voto--ausente" };

    const item = criar("div", "voto-item");
    item.appendChild(criar("strong", "", titulo));
    item.appendChild(criar("span", "voto-item__data", data));
    item.appendChild(criar("span", "voto-item__voto " + estilo.classe, estilo.texto));
    item.appendChild(criarLinkExterno("Ver prova", voto.prova, "botao-link"));
    details.appendChild(item);
  });
  return details;
}

// "Para onde ele(a) mandou dinheiro": total, quantidade e mini-barras.
function criarBlocoEmendas(v) {
  const bloco = criar("div", "bloco-emendas");
  bloco.appendChild(criar("h4", "", "Para onde ele(a) mandou dinheiro"));

  const lista = v.emendas_2026.lista || [];
  const total = lista.reduce((soma, e) => soma + e.valor, 0);
  bloco.appendChild(criar("p", "bloco-emendas__total", fmtCurto(total)));
  bloco.appendChild(criar("p", "bloco-emendas__quantidade", `${lista.length} emendas`));

  const porSecretaria = {};
  lista.forEach((e) => { porSecretaria[e.secretaria] = (porSecretaria[e.secretaria] || 0) + e.valor; });
  const ordem = Object.keys(porSecretaria).sort((a, b) => porSecretaria[b] - porSecretaria[a]);

  ordem.forEach((sigla) => {
    const valor = porSecretaria[sigla];
    const perc = total ? (valor / total) * 100 : 0;
    const linha = criar("div", "mini-linha");
    linha.appendChild(iconeSecretaria(sigla, "icone-secretaria"));
    const texto = criar("div", "mini-linha__texto");
    texto.appendChild(criar("strong", "", nomeSecretaria(sigla)));
    texto.appendChild(criar("span", "", `${fmtCurto(valor)} · ${fmtNumero2.format(perc)}%`));
    linha.appendChild(texto);

    const barra = criar("div", "barra barra--mini");
    const preenchimento = criar("span", "barra__preenchimento");
    preenchimento.style.width = perc + "%";
    const s = dados.secretarias[sigla];
    if (s && /^#[0-9a-fA-F]{6}$/.test(s.cor)) preenchimento.style.background = s.cor;
    barra.appendChild(preenchimento);
    linha.appendChild(barra);
    bloco.appendChild(linha);
  });

  const details = criar("details", "fonte vereador-details");
  details.appendChild(criar("summary", "", "Ver todas as emendas"));
  lista.forEach((e) => {
    const item = criar("div", "emenda-item");
    const cabecalhoItem = criar("div", "emenda-item__cabecalho");
    cabecalhoItem.appendChild(criar("strong", "", `Emenda ${e.numero}`));
    cabecalhoItem.appendChild(criar("span", "", fmtCurto(e.valor)));
    item.appendChild(cabecalhoItem);

    const destino = criar("p", "emenda-item__destino");
    destino.appendChild(iconeSecretaria(e.secretaria));
    destino.appendChild(criar("span", "", nomeSecretaria(e.secretaria)));
    item.appendChild(destino);

    const tipo = textoDoTipo(e.tipo);
    if (tipo) item.appendChild(criar("p", "emenda-item__tipo", tipo));
    item.appendChild(criar("span", "emenda-item__data", "Atualizado em " + fmtData(e.atualizado_em)));
    details.appendChild(item);
  });
  details.appendChild(criarLinkExterno("Ver na Prefeitura", dados.fonte_emendas.link, "botao-link"));
  bloco.appendChild(details);
  return bloco;
}

/* ---------------------------------------------------------------
   12. RODAPÉ
   --------------------------------------------------------------- */
function renderizarRodape() {
  if (!el.rodape) return; // segurança: se o rodapé mudar, não quebra a página
  el.rodape.textContent =
    `Dados do site oficial da Câmara Municipal de Praia Grande, ` +
    `atualizados em ${fmtData(dados.atualizado_em)}. `;
  const link = criar("a", "", "Encontrou um erro? Fale com a gente.");
  link.href = "denuncia.html";
  el.rodape.appendChild(link);
}

/* ---------------------------------------------------------------
   13. INICIALIZAÇÃO
   --------------------------------------------------------------- */
async function iniciar() {
  configurarMenu();

  configurarOuvir(el.ouvirTopo, () => {
    const titulo = document.querySelector("#titulo-destaque-vereadores").textContent;
    const secao = el.ouvirTopo.closest("section");
    const sub = secao.querySelector(".subtitulo").textContent;
    return `${titulo}. ${sub}. ${el.cardGeral.textContent}`;
  });

  [el.busca, el.filtroPartido, el.ordem].forEach((campo) => {
    campo.addEventListener("input", renderizarVereadores);
    campo.addEventListener("change", renderizarVereadores);
  });

  try {
    const resposta = await fetch("data/vereadores.json");
    if (!resposta.ok) throw new Error("HTTP " + resposta.status);
    dados = await resposta.json();

    renderizarCamara();
    renderizarVotacoes();
    renderizarEmendasGeral();
    renderizarMudancas();
    preencherPartidos();
    renderizarVereadores();
    renderizarRodape();
  } catch (erro) {
    console.error("Erro ao carregar vereadores.json:", erro);
    el.grade.innerHTML =
      '<p class="erro">Não foi possível ler data/vereadores.json. ' +
      "Abra a página com o Live Server do VS Code.</p>";
  }
}

document.addEventListener("DOMContentLoaded", iniciar);
