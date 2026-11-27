/*
  app.js - Cérebro da home do "De Olho na PG".

  O que faz: lê data/cidades.json e data/agenda.json, monta os destaques,
             "Quanto custou?", feiras, shows, vídeos, o impostômetro e as obras.
  Por que: separar os dados (JSON) da lógica (JS) permite atualizar o site
           sem mexer no HTML — como trocar as peças de um quebra-cabeça.

  REGRAS SEGUIDAS (bloco _LEIA_PRIMEIRO_CODEX, que NÃO aparece na página):
  - Fiscalização + utilidade: quem vem ver a feira acaba vendo as contas.
  - Nunca inventar valor: só mostramos número quando existe fonte (fonte_link).
  - Sem valor, mostramos o selo amarelo de "não divulgado".
  - Vídeos: somente player oficial, com autor e link original.
  - Um filtro de BAIRRO já existe nas obras, pronto para o futuro.
*/

"use strict"; // modo rigoroso: erros de digitação viram erro visível no console

/* ---------------------------------------------------------------
   1. FORMADORES DE NÚÚMERO E DATA
   --------------------------------------------------------------- */

// Moeda completa, com centavos (ex.: "R$ 6,45 por morador").
const fmtMoeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL"
});

// Moeda sem centavos (números grandes ficam mais limpos no impostômetro).
const fmtMoedaSemCentavos = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0
});

// Duas casas fixas: usada em porcentagens e na população em milhares.
const fmtNumero2 = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

// Até duas casas, sem zeros extras ("97,7" e não "97,70").
const fmtNumeroCurto = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
});

/*
  Valor curto para os cards: "R$ 97,7 milhões".
  O que faz: escolhe o sufixo conforme o tamanho do número.
  Por que: é mais fácil de ler no celular do que 16 dígitos.
*/
function fmtCurto(valor) {
  const abs = Math.abs(valor);
  if (abs >= 1_000_000_000) {
    return "R$ " + fmtNumeroCurto.format(valor / 1_000_000_000) + " bilhões";
  }
  if (abs >= 1_000_000) {
    const palavra = abs < 2_000_000 ? "milhão" : "milhões";
    return "R$ " + fmtNumeroCurto.format(valor / 1_000_000) + " " + palavra;
  }
  if (abs >= 1_000) return "R$ " + fmtNumeroCurto.format(valor / 1_000) + " mil";
  return fmtMoeda.format(valor);
}

// "2026-11-20" vira "20/11/2026".
function fmtData(textoIso) {
  if (!textoIso) return "—";
  const partes = String(textoIso).split("-");
  if (partes.length !== 3) return String(textoIso);
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

/* ---------------------------------------------------------------
   2. CONSTANTES E ESTADO
   --------------------------------------------------------------- */

// Divisor fixo pedido para a conta "por morador" da seção Quanto custou?.
const MORADORES = 368539;

// Texto exato do selo amarelo. Nunca trocar por um número chutado.
const SELO_SEM_VALOR =
  "Valor não divulgado pela Prefeitura — pedimos via Lei de Acesso à Informação.";

// getDay(): 0 = domingo, 1 = segunda ... 6 = sábado.
const DIAS_SEMANA = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"];
const NOMES_DIAS = {
  domingo: "Domingo", segunda: "Segunda-feira", terca: "Terça-feira",
  quarta: "Quarta-feira", quinta: "Quinta-feira", sexta: "Sexta-feira", sabado: "Sábado"
};
const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

let dados = null;              // conteúdo de data/cidades.json
let agenda = null;             // conteúdo de data/agenda.json
let cidadeAtual = "praia-grande";
let animacaoId = null;         // ID do requestAnimationFrame, para poder cancelar
let diaFeiraSelecionado = null;

/* ---------------------------------------------------------------
   3. ATAJOS DE ELEMENTOS
   O que faz: pega cada elemento uma única vez.
   Por que: evita procurar o mesmo nó várias vezes no DOM.
   --------------------------------------------------------------- */
const $ = (seletor) => document.querySelector(seletor);

const el = {
  menuBotao: $("#menu-botao"),
  menu: $("#menu-principal"),

  gradeDestaques: $("#grade-destaques"),

  explicacaoQuantoCustou: $("#explicacao-quanto-custou"),
  gradeQuantoCustou: $("#grade-quanto-custou"),

  listaFeirasHoje: $("#lista-feiras-hoje"),
  showHoje: $("#show-hoje"),

  impostoCidade: $("#imposto-cidade"),
  impostoAno: $("#imposto-ano"),
  impostoValor: $("#imposto-valor"),
  impostoAviso: $("#imposto-aviso"),
  impostoPercentual: $("#imposto-percentual"),
  barraImposto: $("#barra-imposto"),
  barraImpostoPreenchimento: $("#barra-imposto-preenchimento"),
  impostoPorMorador: $("#imposto-por-morador"),
  impostoFonteLink: $("#imposto-fonte-link"),
  impostoFonteNome: $("#imposto-fonte-nome"),

  saudeAno: $("#saude-ano"),
  saudePorHabitante: $("#saude-por-habitante"),
  saudePorMes: $("#saude-por-mes"),
  saudeFonteTexto: $("#saude-fonte-texto"),
  saudeFonteLink: $("#saude-fonte-link"),

  merendaAno: $("#merenda-ano"),
  merendaPorAluno: $("#merenda-por-aluno"),
  merendaObs: $("#merenda-obs"),
  merendaFonteTexto: $("#merenda-fonte-texto"),

  obrasQuantidade: $("#obras-quantidade"),
  obrasTotal: $("#obras-total"),
  obrasFalta: $("#obras-falta"),
  obrasFonteTexto: $("#obras-fonte-texto"),
  obrasFonteLink: $("#obras-fonte-link"),

  filtroBairro: $("#filtro-bairro"),
  ordemObras: $("#ordem-obras"),
  obrasContagem: $("#obras-contagem"),
  listaObras: $("#lista-obras"),
  cardTotalObras: $("#card-total-obras"),

  diasFeiras: $("#dias-feiras"),
  feirasContagem: $("#feiras-contagem"),
  listaFeiras: $("#lista-feiras"),
  avisoFeiras: $("#aviso-feiras"),
  listaArtesanato: $("#lista-artesanato"),
  infoArtesanato: $("#info-artesanato"),

  infoShows: $("#info-shows"),
  contagemShows: $("#contagem-shows"),
  gradeShows: $("#grade-shows"),

  gradeVideos: $("#grade-videos"),

  form: $("#form-denuncia"),
  sucesso: $("#mensagem-sucesso")
};

/* ---------------------------------------------------------------
   4. AUXILIARES PEQUENOS (HTML seguro e links externos)
   --------------------------------------------------------------- */

// Cria um nó com classe e texto. textContent evita HTML malicioso vindo do JSON.
function criar(tag, classe, texto) {
  const no = document.createElement(tag);
  if (classe) no.className = classe;
  if (texto !== undefined) no.textContent = texto;
  return no;
}

// Só aceita links http(s): evita javascript: e outros esquemas perigosos.
function ehLinkSeguro(url) {
  return typeof url === "string" && /^https?:\/\//i.test(url.trim());
}

/*
  Foto do próprio site (pasta img/) ou de um link https.
  O que faz: aceita "img/natal.jpg" ou "https://...".
  Por que: assim a Jana só joga a foto na pasta img e ela aparece no card.
  O ".." é bloqueado para ninguém sair da pasta img.
*/
function ehImagemSegura(url) {
  if (typeof url !== "string") return false;
  const u = url.trim();
  return ehLinkSeguro(u) || (/^img\/[\w\-./]+\.(jpe?g|png|webp|gif)$/i.test(u) && !u.includes(".."));
}

/*
  Link externo padronizado.
  O que faz: cria <a> com target="_blank", rel="noopener noreferrer",
             ícone "abre fora" e texto para leitor de tela.
  Por que: a pessoa nunca perde o nosso site — ele continua na aba anterior.
*/
function criarLinkExterno(texto, href, classe) {
  const link = criar("a", classe || "botao-link", texto);
  link.href = ehLinkSeguro(href) ? href : "#";
  if (!ehLinkSeguro(href)) return link;

  link.target = "_blank";
  link.rel = "noopener noreferrer";
  const icone = criar("i", "ti ti-external-link link-externo__icone");
  icone.setAttribute("aria-hidden", "true");
  link.append(document.createTextNode(" "), icone, criar("span", "sr-only", "(abre em nova aba)"));
  return link;
}

// Link interno (ância ou outra página do site): não ganha ícone de "abre fora".
function criarLinkInterno(texto, href, classe) {
  const link = criar("a", classe || "botao-link", texto);
  link.href = href;
  return link;
}

// Botão "Ouvir" com ícone: usado em cada card de Quanto custou?.
function criarBotaoOuvir(obterTexto) {
  const botao = criar("button", "botao-ouvir botao-ouvir--card");
  botao.type = "button";
  const icone = criar("i", "ti ti-volume");
  icone.setAttribute("aria-hidden", "true");
  botao.append(icone, criar("span", "", "Ouvir"));
  configurarOuvir(botao, obterTexto);
  return botao;
}

/*
  Leitura em voz alta (Web Speech API).
  O que faz: lê o texto do card em português e permite parar com um 2º clique.
  Por que: ajuda quem tem dificuldade de leitura.
*/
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

// Remove acentos e pontuação para comparar nomes de obras com imagens do JSON.
function normalizar(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Monta a busca do Google Maps com local + bairro + cidade e estado.
function linkMaps(local, bairro) {
  const busca = `${local}, ${bairro}, Praia Grande SP`;
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(busca);
}

// Data de hoje no formato AAAA-MM-DD, sem fuso horário (evita "dia errado").
function dataLocalISO() {
  const hoje = new Date();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");
  return `${hoje.getFullYear()}-${mes}-${dia}`;
}

function diaDeHoje() {
  return DIAS_SEMANA[new Date().getDay()];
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
   6. LEITURA DA CIDADE (compatível com formato futuro com "dados")
   O que faz: devolve { nome, dados } mesmo que a cidade ainda não
              tenha números.
   Por que: deixa o código pronto para voltar a ter várias cidades depois.
   --------------------------------------------------------------- */
function obterCidade(chave) {
  const registro = dados.cidades[chave];
  if (!registro) return { nome: chave, dados: null };

  // Algumas versões do JSON guardam os números dentro de "dados".
  // O arquivo atual de Praia Grande é "chato" (nome e números no mesmo nível).
  // Devolvemos um objeto que funciona nos dois casos.
  const conteudo = Object.prototype.hasOwnProperty.call(registro, "dados")
    ? registro.dados
    : registro;
  return Object.assign({ nome: registro.nome || conteudo.nome }, conteudo, { dados: conteudo });
}

/* ---------------------------------------------------------------
   7. DESTAQUE DO TOPO (4 cards grandes)
   O que faz: usa a imagem das obras do agenda.json e fundo colorido
              + ícone grande nos cards sem imagem própria.
   Por que: cara de portal de notícias, sem usar foto de artista.
   --------------------------------------------------------------- */
function renderizarDestaques() {
  const cidade = obterCidade(cidadeAtual);
  const lista = cidade.obras ? cidade.obras.lista : [];
  const emAndamento = lista.filter((obra) => obra.status === "em andamento");
  const totalEmAndamento = emAndamento.reduce((soma, obra) => soma + obra.valor, 0);
  const fotoObra = (agenda.imagens_obras || [])[0] || null;

  const cards = [
    {
      etiqueta: "Vereadores",
      titulo: "Veja como o seu vereador está usando o seu dinheiro",
      subtitulo: "Cada vereador escolheu o destino de R$ 550 mil. Veja para onde foi.",
      href: "vereadores.html",
      icone: "ti-users",
      cor: "#7C3AED",
      estilo: "roxo"
    },
    {
      etiqueta: "Obras",
      titulo: `Obras: ${fmtCurto(totalEmAndamento)} em andamento na cidade`,
      subtitulo: "Veja onde a Prefeitura está aplicando o dinheiro.",
      href: "obras.html",
      icone: "ti-tool",
      cor: "#EA580C",
      estilo: "laranja",
      imagem: fotoObra
    },
    {
      etiqueta: "Estação Verão 2027",
      titulo: "Estação Verão 2027: veja os shows e as datas",
      subtitulo: "Confira a programação e a contagem regressiva.",
      href: "feiras-e-lazer.html#shows",
      icone: "ti-microphone-2",
      cor: "#F97316",
      estilo: "laranja"
    },
    {
      etiqueta: "Quanto custou?",
      titulo: "Natal, shows e publicidade: quanto custou?",
      subtitulo: "O que a cidade gastou — e o que ainda não foi divulgado.",
      href: "quanto-custou.html",
      icone: "ti-coin",
      cor: "#16A34A",
      estilo: "verde"
    }
  ];

  el.gradeDestaques.innerHTML = "";

  cards.forEach((item) => {
    const card = criar("a", `cartao destaque-card destaque-card--${item.estilo}`);
    card.href = item.href;

    if (item.imagem && ehLinkSeguro(item.imagem.url)) {
      // Imagem da obra: sempre com crédito da Prefeitura, como pede o JSON.
      const figura = criar("figure", "destaque-card__foto");
      const imagem = criar("img");
      imagem.src = item.imagem.url;
      imagem.alt = "Foto da obra: " + item.imagem.obra;
      imagem.loading = "lazy";
      figura.appendChild(imagem);
      if (item.imagem.credito) {
        figura.appendChild(criar("figcaption", "foto-credito", item.imagem.credito));
      }
      card.appendChild(figura);
    } else {
      // Sem imagem: fundo da cor do assunto + ícone gigante.
      const arte = criar("div", "destaque-card__arte");
      arte.style.setProperty("--cor-tema", item.cor);
      const icone = criar("i", "ti " + item.icone);
      icone.setAttribute("aria-hidden", "true");
      arte.appendChild(icone);
      card.appendChild(arte);
    }

    const corpo = criar("div", "destaque-card__corpo");
    corpo.appendChild(criar("span", "destaque-card__etiqueta", item.etiqueta));
    corpo.appendChild(criar("h3", "destaque-card__titulo", item.titulo));
    corpo.appendChild(criar("p", "destaque-card__subtitulo", item.subtitulo));
    corpo.appendChild(criar("span", "destaque-card__acao", "Ver mais"));
    card.appendChild(corpo);

    el.gradeDestaques.appendChild(card);
  });
}

/* ---------------------------------------------------------------
   8. QUANTO CUSTOU? (a seção mais importante da home)
   --------------------------------------------------------------- */
function renderizarQuantoCustou() {
  const bloco = agenda.quanto_custou;
  el.explicacaoQuantoCustou.textContent = bloco.explicacao;
  el.gradeQuantoCustou.innerHTML = "";

  bloco.itens.forEach((item) => {
    const card = criar("article", "cartao cartao-custo");
    if (/^#[0-9a-fA-F]{6}$/.test(item.cor)) card.style.setProperty("--cor-tema", item.cor);

    // Imagem quando existe; senão, fundo colorido com ícone gigante.
    // Fundo colorido com ícone: usado quando não tem foto ou a foto não carrega.
    const criarArteCusto = () => {
      const arte = criar("div", "custo-card__arte");
      const icone = criar("i", "ti " + (item.icone || "ti-coin"));
      icone.setAttribute("aria-hidden", "true");
      arte.appendChild(icone);
      return arte;
    };

    if (item.imagem && ehImagemSegura(item.imagem)) {
      const figura = criar("figure", "custo-card__foto");
      const imagem = criar("img");
      // Se a foto ainda não foi colocada na pasta img, volta para o ícone.
      imagem.onerror = () => figura.replaceWith(criarArteCusto());
      imagem.src = item.imagem;
      imagem.alt = "Imagem de " + item.titulo;
      imagem.loading = "lazy";
      figura.appendChild(imagem);
      if (item.credito_imagem) {
        figura.appendChild(criar("figcaption", "foto-credito", item.credito_imagem));
      }
      card.appendChild(figura);
    } else {
      const arte = criar("div", "custo-card__arte");
      const icone = criar("i", "ti " + (item.icone || "ti-coin"));
      icone.setAttribute("aria-hidden", "true");
      arte.appendChild(icone);
      card.appendChild(arte);
    }

    const corpo = criar("div", "custo-card__corpo");
    if (item.ano) corpo.appendChild(criar("span", "custo-card__ano", "Ano: " + item.ano));
    corpo.appendChild(criar("h3", "custo-card__titulo", item.titulo));

    // REGRA DOS GASTOS: valor só quando existe link de fonte.
    const comFonte = item.valor !== null && item.valor !== undefined && ehLinkSeguro(item.fonte_link);
    if (comFonte) {
      corpo.appendChild(criar("p", "custo-card__valor", fmtCurto(item.valor)));
      const porMorador = item.valor / MORADORES;
      corpo.appendChild(criar(
        "p", "custo-card__por-morador",
        `Isso dá ${fmtMoeda.format(porMorador)} por morador`
      ));
    } else {
      // Sem fonte ou sem valor publicado: selo amarelo, nunca um número inventado.
      corpo.appendChild(criar("p", "selo-sem-valor", SELO_SEM_VALOR));
    }

    corpo.appendChild(criar("p", "custo-card__texto", item.texto));
    if (item.aviso) corpo.appendChild(criar("p", "custo-card__aviso", item.aviso));

    if (ehLinkSeguro(item.fonte_link)) {
      corpo.appendChild(criarLinkExterno("Fonte: " + item.fonte_nome, item.fonte_link, "link-fonte"));
    }

    corpo.appendChild(criarBotaoOuvir(() => card.textContent));
    card.appendChild(corpo);
    el.gradeQuantoCustou.appendChild(card);
  });
}

/* ---------------------------------------------------------------
   9. O QUE TEM HOJE EM PG
   --------------------------------------------------------------- */

// Contagem regressiva until o próximo show (atualizada a cada minuto).
function textoContagem(iso) {
  const alvo = new Date(iso + "T00:00:00");
  const diferenca = alvo.getTime() - Date.now();
  if (diferenca <= 0) return "Este show já aconteceu.";
  const dias = Math.floor(diferenca / 86_400_000);
  const horas = Math.floor((diferenca % 86_400_000) / 3_600_000);
  const minutos = Math.floor((diferenca % 3_600_000) / 60_000);
  const pl = (n, s, p) => `${n} ${n === 1 ? s : p}`;
  return `Faltam ${pl(dias, "dia", "dias")}, ${pl(horas, "hora", "horas")} e ${pl(minutos, "minuto", "minutos")}.`;
}

function proximoShow() {
  const hojeISO = dataLocalISO();
  const shows = (agenda.estacao_verao_2027.shows || []);
  return shows.find((show) => show.data >= hojeISO) || null;
}

function atualizarContagens() {
  if (!agenda) return;
  const show = proximoShow();
  const texto = show ? textoContagem(show.data) : "Confira a agenda completa no site oficial.";
  const emHoje = document.getElementById("contagem-show-hoje");
  if (emHoje) emHoje.textContent = texto;
  if (el.contagemShows) el.contagemShows.textContent = texto;
}

function renderizarHoje() {
  const hoje = diaDeHoje();
  const feiras = (agenda.feiras_livres.dias || {})[hoje] || [];

  // --- Feiras de hoje ---
  el.listaFeirasHoje.innerHTML = "";
  el.listaFeirasHoje.appendChild(criar("h4", "", "Hoje é " + NOMES_DIAS[hoje]));

  if (feiras.length === 0) {
    el.listaFeirasHoje.appendChild(criar(
      "p", "", "Não encontramos feira livre registrada para hoje. Veja os outros dias mais abaixo."
    ));
  } else {
    el.listaFeirasHoje.appendChild(criar(
      "p", "hoje__horario", "Horário: " + agenda.feiras_livres.horario
    ));
    feiras.forEach((feira) => {
      const item = criar("div", "hoje__item");
      const icone = criar("i", "ti ti-map-pin");
      icone.setAttribute("aria-hidden", "true");
      const texto = criar("div", "hoje__item-texto");
      texto.appendChild(criar("strong", "", feira.bairro));
      texto.appendChild(criar("span", "", feira.local));
      item.append(icone, texto);
      el.listaFeirasHoje.appendChild(item);
      el.listaFeirasHoje.appendChild(
        criarLinkExterno("Como chegar", linkMaps(feira.local, feira.bairro), "botao-link botao-link--pequeno")
      );
    });
  }

  // Aviso obrigatório sobre feiras (veio do bloco _LEIA_PRIMEIRO_CODEX).
  el.listaFeirasHoje.appendChild(criar(
    "p", "aviso-fonte__texto", "Horários e locais podem mudar. Confirme com a Prefeitura."
  ));
  el.listaFeirasHoje.appendChild(criarLinkExterno(
    "Conferir na Prefeitura", agenda.feiras_livres.fonte_oficial_para_conferir, "link-fonte"
  ));

  // --- Próximo show ---
  el.showHoje.innerHTML = "";
  const show = proximoShow();
  if (show) {
    const cabecalho = criar("div", "hoje__show-topo");
    const icone = criar("i", "ti ti-microphone-2");
    icone.setAttribute("aria-hidden", "true");
    cabecalho.append(icone, criar("strong", "", fmtData(show.data)));
    el.showHoje.appendChild(cabecalho);
    el.showHoje.appendChild(criar("h4", "", show.artistas.join(" e ")));
    el.showHoje.appendChild(criar("p", "", agenda.estacao_verao_2027.local_shows));
    const contagem = criar("p", "contagem", "");
    contagem.id = "contagem-show-hoje";
    el.showHoje.appendChild(contagem);
  } else {
    el.showHoje.appendChild(criar("p", "", "Não há próxima data nesta lista. Confira o site oficial."));
  }
  el.showHoje.appendChild(criarLinkExterno(
    "Ver ingressos no site oficial", agenda.estacao_verao_2027.site_oficial, "botao-link"
  ));
  atualizarContagens();
}

/* ---------------------------------------------------------------
   10. IMPOSTÔMETRO
   --------------------------------------------------------------- */
function animarContador(valorFinal) {
  if (animacaoId !== null) cancelAnimationFrame(animacaoId);
  const duracao = 1200;
  let inicio = null;

  function passo(tempoAtual) {
    if (inicio === null) inicio = tempoAtual;
    const progresso = Math.min((tempoAtual - inicio) / duracao, 1);
    const suave = 1 - Math.pow(1 - progresso, 3); // começa rápido e desacelera
    el.impostoValor.textContent = fmtMoedaSemCentavos.format(valorFinal * suave);
    if (progresso < 1) {
      animacaoId = requestAnimationFrame(passo);
    } else {
      animacaoId = null;
      el.impostoValor.textContent = fmtMoedaSemCentavos.format(valorFinal);
    }
  }
  animacaoId = requestAnimationFrame(passo);
}

function renderizarImpostometro(cidade) {
  const a = cidade.arrecadacao;
  el.impostoCidade.textContent = cidade.nome;
  el.impostoAno.textContent = a.ano;
  el.impostoAviso.textContent =
    `Valor oficial atualizado em ${fmtData(dados.atualizado_em)}. ` +
    "A contagem animada é uma estimativa visual.";
  animarContador(a.arrecadado);

  const percentual = Math.min((a.arrecadado / a.previsto) * 100, 100);
  el.impostoPercentual.textContent = fmtNumero2.format(percentual) + "%";
  el.barraImpostoPreenchimento.style.width = percentual + "%";
  el.barraImposto.setAttribute("aria-valuenow", String(Math.round(percentual)));

  const porMorador = a.arrecadado / cidade.populacao;
  el.impostoPorMorador.textContent =
    `Isso dá ${fmtMoeda.format(porMorador)} por morador ` +
    `(${fmtNumero2.format(cidade.populacao / 1000)} mil habitantes).`;

  // Link de fonte: só um href. O site NÃO busca dados nesse endereço.
  el.impostoFonteLink.href = a.link;
  el.impostoFonteNome.textContent = a.fonte;
}

/* ---------------------------------------------------------------
   11. SAÚDE, MERENDA E CARDS DE OBRAS
   --------------------------------------------------------------- */
function renderizarSaude(s) {
  el.saudeAno.textContent = s.ano;
  el.saudePorHabitante.textContent = fmtMoeda.format(s.por_habitante);
  el.saudePorMes.textContent = `= ${fmtMoeda.format(s.por_habitante / 12)} por mês`;
  el.saudeFonteTexto.textContent = `${s.fonte} (${s.ano}).`;
  el.saudeFonteLink.href = s.link;
}

function renderizarMerenda(m) {
  el.merendaAno.textContent = m.ano;
  const porAlunoDia = m.pnae_federal_gasto / m.alunos_rede_municipal / m.dias_letivos;
  el.merendaPorAluno.textContent = fmtMoeda.format(porAlunoDia);
  el.merendaObs.textContent = m.obs;
  el.merendaFonteTexto.textContent =
    `${m.fonte}. Base: ${fmtNumero2.format(m.pnae_federal_gasto / 1_000_000)} ` +
    `milhões para ${m.alunos_rede_municipal.toLocaleString("pt-BR")} alunos ` +
    `em ${m.escolas_atendidas} escolas.`;
}

function renderizarCardsObras(o, lista) {
  const emAndamento = lista.filter((obra) => obra.status === "em andamento");
  const total = emAndamento.reduce((soma, obra) => soma + obra.valor, 0);
  const falta = emAndamento.reduce(
    (soma, obra) => soma + obra.valor * (1 - obra.execucao / 100), 0
  );
  el.obrasQuantidade.textContent = String(emAndamento.length);
  el.obrasTotal.textContent = fmtCurto(total);
  el.obrasFalta.textContent = fmtCurto(falta);
  el.obrasFonteTexto.textContent = `${o.fonte}.`;
  el.obrasFonteLink.href = o.link;
}

/* ---------------------------------------------------------------
   12. LISTA DE OBRAS (com filtro de bairro e foto quando houver)
   --------------------------------------------------------------- */

// Encontra a imagem do JSON pela obra + bairro (normalizando acentos).
function imagemDaObra(obra) {
  const nome = normalizar(obra.nome);
  const bairro = normalizar(obra.bairro);
  return (agenda.imagens_obras || []).find((registro) => {
    const alvo = normalizar(registro.obra);
    return alvo.includes(nome) && alvo.includes(bairro);
  }) || null;
}

function renderizarListaObras(lista) {
  const bairroEscolhido = el.filtroBairro.value;
  const ordem = el.ordemObras.value;

  // "todos" não filtra nada. Este é o filtro de BAIRRO pronto para o futuro.
  let obras = lista.filter(
    (obra) => bairroEscolhido === "todos" || obra.bairro === bairroEscolhido
  );

  // copy() evita modificar o array original do JSON.
  obras = [...obras].sort((a, b) => {
    if (ordem === "execucao") return b.execucao - a.execucao;
    return b.valor - a.valor;
  });

  el.obrasContagem.textContent =
    `${obras.length} ${obras.length === 1 ? "obra encontrada" : "obras encontradas"}.`;
  el.listaObras.innerHTML = "";

  if (obras.length === 0) {
    el.listaObras.appendChild(criar("p", "subtitulo", "Nenhuma obra nesse bairro."));
    return;
  }

  obras.forEach((obra) => {
    let classeBarra = "barra--vermelho";
    if (obra.execucao >= 70) classeBarra = "barra--verde";
    else if (obra.execucao >= 30) classeBarra = "barra--amarelo";

    const card = criar("article", "obra");
    const cabecalho = criar("div", "obra__cabecalho");
    const info = criar("div");
    info.appendChild(criar("h3", "obra__titulo", obra.nome));
    info.appendChild(criar("p", "obra__bairro", "📍 " +obra.bairro + " · " + obra.status));
    cabecalho.append(info, criar("span", "obra__valor", fmtCurto(obra.valor)));

    // Foto da Prefeitura, quando o agenda.json tiver imagem para esta obra.
    const imagem = imagemDaObra(obra);
    if (imagem && ehLinkSeguro(imagem.url)) {
      const figura = criar("figure", "obra__foto");
      const img = criar("img");
      img.src = imagem.url;
      img.alt = "Foto da obra " + obra.nome + " em " + obra.bairro;
      img.loading = "lazy";
      figura.appendChild(img);
      figura.appendChild(criar("figcaption", "foto-credito", imagem.credito));
      if (ehLinkSeguro(imagem.link_obra)) {
        figura.appendChild(criarLinkExterno(
          "Ver detalhes da obra", imagem.link_obra, "link-fonte"
        ));
      }
      card.appendChild(figura);
    }

    const progresso = criar("div", "obra__progresso");
    progresso.append(criar("span", "", "Execução"), criar("span", "", obra.execucao + "%"));

    const barra = criar("div", "barra");
    barra.setAttribute("role", "progressbar");
    barra.setAttribute("aria-label", "Execução da obra " + obra.nome);
    barra.setAttribute("aria-valuemin", "0");
    barra.setAttribute("aria-valuemax", "100");
    barra.setAttribute("aria-valuenow", String(obra.execucao));
    const preenchimento = criar("span", "barra__preenchimento " + classeBarra);
    preenchimento.style.width = obra.execucao + "%";
    barra.appendChild(preenchimento);

    card.append(
      cabecalho,
      criar("p", "obra__empresa", "Empresa: " + obra.empresa),
      progresso,
      barra
    );
    el.listaObras.appendChild(card);
  });
}

/*
  Card abaixo da lista: total de TODAS as obras.
  O que faz: soma todas as obras e separa executado e falta executar.
  Por que: a pessoa vê o conjunto sem fazer conta de cabeça.
*/
function renderizarTotalObras(lista) {
  const total = lista.reduce((soma, obra) => soma + obra.valor, 0);
  const executado = lista.reduce((soma, obra) => soma + obra.valor * (obra.execucao / 100), 0);
  const falta = total - executado;
  const percentual = total ? (executado / total) * 100 : 0;

  el.cardTotalObras.innerHTML = "";
  el.cardTotalObras.appendChild(criar("h3", "obra__titulo", "Valor total das obras"));
  el.cardTotalObras.appendChild(criar("p", "card-total-obras__valor", fmtCurto(total)));
  el.cardTotalObras.appendChild(criar(
    "p", "card-total-obras__detalhes",
    `${lista.length} obras · Já executado: ${fmtCurto(executado)} · Falta executar: ${fmtCurto(falta)}`
  ));

  const barra = criar("div", "barra");
  barra.setAttribute("role", "progressbar");
  barra.setAttribute("aria-label", "Percentual executado do total das obras");
  barra.setAttribute("aria-valuemin", "0");
  barra.setAttribute("aria-valuemax", "100");
  barra.setAttribute("aria-valuenow", String(Math.round(percentual)));
  const preenchimento = criar("span", "barra__preenchimento barra--verde");
  preenchimento.style.width = percentual + "%";
  barra.appendChild(preenchimento);
  el.cardTotalObras.appendChild(barra);
}

// Preenche o <select> de bairros com os bairros únicos da cidade.
function preencherBairros(lista) {
  const bairros = [...new Set(lista.map((obra) => obra.bairro))].sort((a, b) =>
    a.localeCompare(b, "pt-BR")
  );
  el.filtroBairro.innerHTML = '<option value="todos">Todos os bairros</option>';
  bairros.forEach((bairro) => {
    const opcao = criar("option", "", bairro);
    opcao.value = bairro;
    el.filtroBairro.appendChild(opcao);
  });
}

/* ---------------------------------------------------------------
   13. FEIRAS LIVRES E ARTESANATO
   --------------------------------------------------------------- */

// Botões dos dias: criados uma vez; o clique só troca o estado (melhor para teclado).
function renderizarDiasFeiras() {
  el.diasFeiras.innerHTML = "";
  Object.keys(agenda.feiras_livres.dias).forEach((chave) => {
    const botao = criar("button", "pilula", NOMES_DIAS[chave] || chave);
    botao.type = "button";
    botao.dataset.dia = chave;
    botao.addEventListener("click", () => {
      diaFeiraSelecionado = chave;
      atualizarBotoesDias();
      renderizarListaFeiras();
    });
    el.diasFeiras.appendChild(botao);
  });
  atualizarBotoesDias();
}

function atualizarBotoesDias() {
  el.diasFeiras.querySelectorAll("button").forEach((botao) => {
    botao.setAttribute("aria-pressed", String(botao.dataset.dia === diaFeiraSelecionado));
  });
}

// Card de feira com nome, local, horário e botão "Como chegar".
function criarCartaoFeira(nome, local, horario, icone) {
  const card = criar("article", "cartao cartao-feira");
  const topo = criar("div", "cartao-feira__topo");
  const ico = criar("i", "ti " + icone);
  ico.setAttribute("aria-hidden", "true");
  topo.appendChild(ico);
  topo.appendChild(criar("h4", "", nome));
  card.appendChild(topo);
  card.appendChild(criar("p", "cartao-feira__local", local));
  if (horario) card.appendChild(criar("p", "cartao-feira__horario", horario));
  card.appendChild(criarLinkExterno(
    "Como chegar", linkMaps(local, nome), "botao-link botao-link--pequeno"
  ));
  return card;
}

function renderizarListaFeiras() {
  const lista = agenda.feiras_livres.dias[diaFeiraSelecionado] || [];
  el.feirasContagem.textContent =
    `${lista.length} ${lista.length === 1 ? "feira encontrada" : "feiras encontradas"} ` +
    `para ${NOMES_DIAS[diaFeiraSelecionado] || diaFeiraSelecionado}.`;
  el.listaFeiras.innerHTML = "";

  if (lista.length === 0) {
    el.listaFeiras.appendChild(criar("p", "subtitulo", "Sem feira registrada neste dia."));
    return;
  }
  lista.forEach((feira) => {
    el.listaFeiras.appendChild(criarCartaoFeira(
      feira.bairro, feira.local, "Horário: " + agenda.feiras_livres.horario, "ti-basket"
    ));
  });
}

function renderizarAvisoFeiras() {
  el.avisoFeiras.innerHTML = "";
  el.avisoFeiras.appendChild(criar(
    "p", "aviso-fonte__texto", "Horários e locais podem mudar. Confirme com a Prefeitura."
  ));
  el.avisoFeiras.appendChild(criarLinkExterno(
    "Conferir na Prefeitura", agenda.feiras_livres.fonte_oficial_para_conferir, "link-fonte"
  ));
}

function renderizarArtesanato() {
  const feiras = agenda.feiras_artesanato;
  el.listaArtesanato.innerHTML = "";
  feiras.fixas.forEach((feira) => {
    el.listaArtesanato.appendChild(criarCartaoFeira(
      feira.nome, feira.local, "", "ti-gift"
    ));
  });

  el.infoArtesanato.innerHTML = "";
  el.infoArtesanato.appendChild(criar("p", "", feiras.horario_temporada));
  el.infoArtesanato.appendChild(criar("p", "", feiras.horario_resto_do_ano));
  el.infoArtesanato.appendChild(criar("p", "", feiras.itinerante));
}

/* ---------------------------------------------------------------
   14. ESTAÇÃO VERÃO 2027
   --------------------------------------------------------------- */
function renderizarShows() {
  const evento = agenda.estacao_verao_2027;

  // Cartão de informações + link oficial (sempre em nova aba).
  el.infoShows.innerHTML = "";
  el.infoShows.appendChild(criar("p", "shows-info__local", "Local: " + evento.local_shows));
  el.infoShows.appendChild(criar("p", "", "Programação: " + evento.periodo_programacao));
  el.infoShows.appendChild(criar("p", "", evento.ingresso_social));
  el.infoShows.appendChild(criar("p", "observacao", evento.obs));
  el.infoShows.appendChild(criarLinkExterno(
    "Ver ingressos no site oficial", evento.site_oficial, "botao-link"
  ));

  // Calendário: data grande + artistas. Shows passados ficam acinzentados.
  const hojeISO = dataLocalISO();
  el.gradeShows.innerHTML = "";
  evento.shows.forEach((show) => {
    const passou = show.data < hojeISO;
    const card = criar("article", "cartao cartao-show" + (passou ? " cartao-show--passou" : ""));
    const partes = show.data.split("-");

    const data = criar("div", "cartao-show__data");
    data.appendChild(criar("span", "cartao-show__dia", partes[2]));
    data.appendChild(criar("span", "cartao-show__mes", MESES_CURTOS[Number(partes[1]) - 1] || ""));

    const ico = criar("i", "ti ti-microphone-2 cartao-show__icone");
    ico.setAttribute("aria-hidden", "true");

    const texto = criar("div", "cartao-show__texto");
    show.artistas.forEach((artista) => texto.appendChild(criar("p", "cartao-show__artista", artista)));
    if (passou) texto.appendChild(criar("span", "cartao-show__selo", "Já passou"));
    else texto.appendChild(criar("span", "cartao-show__selo cartao-show__selo--proximo", "Próximo"));

    card.append(data, ico, texto);
    el.gradeShows.appendChild(card);
  });
  atualizarContagens();
}

/* ---------------------------------------------------------------
   15. VÍDEOS (somente player oficial embutido)
   --------------------------------------------------------------- */
function renderizarVideos() {
  const lista = (agenda.videos && agenda.videos.lista) || [];
  el.gradeVideos.innerHTML = "";

  if (lista.length === 0) {
    const card = criar("article", "cartao cartao-noticia cartao-noticia--unico");
    const ico = criar("i", "ti ti-video");
    ico.setAttribute("aria-hidden", "true");
    card.append(ico, criar("h3", "", "Em breve: vídeos sobre Praia Grande"));
    el.gradeVideos.appendChild(card);
    return;
  }

  lista.forEach((video) => {
    const card = criar("article", "cartao cartao-video");
    if (video.plataforma === "youtube" && /^[A-Za-z0-9_-]{6,}$/.test(video.id_ou_link)) {
      const player = criar("iframe", "cartao-video__player");
      player.src = "https://www.youtube.com/embed/" + encodeURIComponent(video.id_ou_link);
      player.title = "Vídeo: " + video.titulo;
      player.loading = "lazy";
      player.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
      player.allowFullscreen = true;
      card.appendChild(player);
    } else {
      card.appendChild(criar("p", "observacao", "Assista no link original."));
    }
    card.appendChild(criar("h3", "cartao-video__titulo", video.titulo));
    card.appendChild(criar("p", "cartao-video__autor", "Canal: " + video.autor));
    if (video.data) card.appendChild(criar("p", "cartao-video__data", fmtData(video.data)));
    card.appendChild(criarLinkExterno("Ver vídeo original", video.id_ou_link, "link-fonte"));
    el.gradeVideos.appendChild(card);
  });
}

/* ---------------------------------------------------------------
   16. FORMULÁRIO DE DENÚNCIA (validação no navegador)
   --------------------------------------------------------------- */
function configurarFormulario() {
  el.form.addEventListener("submit", (evento) => {
    evento.preventDefault(); // ainda não há servidor: nada é enviado

    const regras = [
      { id: "den-bairro", erro: "erro-bairro", mensagem: "Informe o bairro." },
      { id: "den-tipo", erro: "erro-tipo", mensagem: "Escolha o tipo de problema." },
      { id: "den-descricao", erro: "erro-descricao", mensagem: "Descreva o que aconteceu." }
    ];
    let tudoCerto = true;

    regras.forEach((regra) => {
      const campo = document.getElementById(regra.id);
      const mensagem = document.getElementById(regra.erro);
      const vazio = campo.value.trim() === "";
      mensagem.textContent = vazio ? regra.mensagem : "";
      campo.classList.toggle("invalido", vazio);
      campo.setAttribute("aria-invalid", String(vazio));
      if (vazio) tudoCerto = false;
    });

    if (!tudoCerto) {
      el.sucesso.hidden = true;
      return;
    }
    el.sucesso.hidden = false;
    el.form.reset();
    el.form.querySelectorAll(".invalido").forEach((campo) => {
      campo.classList.remove("invalido");
      campo.setAttribute("aria-invalid", "false");
    });
  });
}

/* ---------------------------------------------------------------
   17. INICIALIZAÇÃO
   --------------------------------------------------------------- */
async function iniciar() {
  configurarMenu();

  /*
    Agora o site tem uma página para cada assunto.
    O que faz: "existe('obras')" confere se a seção está NESTA página.
    Por que: o mesmo app.js serve para todas as páginas; ele só monta o
             que existe na página aberta, sem dar erro no console.
  */
  const existe = (id) => document.getElementById(id) !== null;

  // Roda uma parte; se der erro, avisa no console sem quebrar o resto.
  const montar = (nome, funcao) => {
    try { funcao(); } catch (erro) { console.warn("Não deu para montar " + nome + ":", erro); }
  };

  if (existe("denuncia")) montar("denúncia", configurarFormulario);

  if (existe("obras")) {
    // Filtros das obras: recalculam a lista a cada mudança.
    el.filtroBairro.addEventListener("change", () => {
      const cidade = obterCidade(cidadeAtual);
      if (cidade) renderizarListaObras(cidade.obras.lista);
    });
    el.ordemObras.addEventListener("change", () => {
      const cidade = obterCidade(cidadeAtual);
      if (cidade) renderizarListaObras(cidade.obras.lista);
    });
  }

  // Página só com denúncia não precisa baixar os dados.
  const precisaDados = ["destaque", "quanto-custou", "hoje", "impostometro", "dinheiro", "obras", "feiras", "shows", "videos"].some(existe);
  if (!precisaDados) return;

  try {
    const [respostaCidades, respostaAgenda] = await Promise.all([
      fetch("data/cidades.json"),
      fetch("data/agenda.json")
    ]);
    if (!respostaCidades.ok) throw new Error("cidades.json HTTP " + respostaCidades.status);
    if (!respostaAgenda.ok) throw new Error("agenda.json HTTP " + respostaAgenda.status);

    dados = await respostaCidades.json();
    agenda = await respostaAgenda.json();
    diaFeiraSelecionado = diaDeHoje();
    const cidade = obterCidade(cidadeAtual);

    if (existe("destaque")) montar("destaques", renderizarDestaques);
    if (existe("quanto-custou")) montar("quanto custou", renderizarQuantoCustou);
    if (existe("hoje")) montar("o que tem hoje", renderizarHoje);
    if (existe("impostometro")) montar("impostômetro", () => renderizarImpostometro(cidade));
    if (existe("dinheiro")) montar("dinheiro", () => {
      renderizarSaude(cidade.saude);
      renderizarMerenda(cidade.merenda);
      renderizarCardsObras(cidade.obras, cidade.obras.lista);
    });
    if (existe("obras")) montar("obras", () => {
      preencherBairros(cidade.obras.lista);
      renderizarListaObras(cidade.obras.lista);
      renderizarTotalObras(cidade.obras.lista);
    });
    if (existe("feiras")) montar("feiras", () => {
      renderizarDiasFeiras();
      renderizarListaFeiras();
      renderizarAvisoFeiras();
      renderizarArtesanato();
    });
    if (existe("shows")) montar("shows", renderizarShows);
    if (existe("videos")) montar("vídeos", renderizarVideos);

    // A contagem regressiva (hoje e shows) se atualiza a cada 30 segundos.
    if (existe("hoje") || existe("shows")) {
      montar("contagem", atualizarContagens);
      setInterval(() => montar("contagem", atualizarContagens), 30_000);
    }
  } catch (erro) {
    console.error("Erro ao carregar os dados:", erro);
    const alvo = document.querySelector("main .container");
    if (alvo) alvo.insertAdjacentHTML("afterbegin",
      '<p class="erro">Não foi possível ler os dados. Abra o site com o Live Server do VS Code (localhost).</p>');
  }
}

// Ponto de partida: quando o DOM estiver pronto, chamamos iniciar().
document.addEventListener("DOMContentLoaded", iniciar);
