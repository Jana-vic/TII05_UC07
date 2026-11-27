/* ===============================================================
   MAPA DOS BAIRROS (home)
   O que faz: desenha os 32 bairros oficiais (data/bairros.json).
              Tocar num bairro mostra: obras, feiras e roubos registrados.
              Modo "roubos": pinta de vermelho os bairros com registros.
   Por que: cada bairro com a sua "fichinha".
   =============================================================== */
(function () {
  var box = document.getElementById("mapa-bairros-svg");
  if (!box) return;
  var info = document.getElementById("mapa-bairros-info");
  var CORES = ["#93c5fd", "#c4b5fd", "#86efac", "#fde68a", "#fdba74", "#f9a8d4", "#67e8f9", "#a5b4fc", "#bef264", "#fca5a5"];
  // Roubos registrados (SSP-SP, 1º semestre de 2025, via Diário do Litoral)
  var ROUBOS = {
    "CAIÇARA": { celular: 96 },
    "TUPI": { veiculos: 95 },
    "NOVA MIRIM": { veiculos: 66 },
    "OCIAN": { veiculos: 43 }
  };
  var norm = function (s) { return (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase(); };
  var modo = "cores", dados = {}, paths = [];

  function corRoubo(nome) {
    var r = ROUBOS[nome]; if (!r) return "#e2e8f0";
    var n = (r.celular || 0) + (r.veiculos || 0);
    return n >= 90 ? "#b91c1c" : n >= 60 ? "#ef4444" : "#fca5a5";
  }
  function pintar() {
    paths.forEach(function (p, i) {
      p.setAttribute("fill", modo === "roubos" ? corRoubo(p.dataset.nome) : CORES[i % CORES.length]);
    });
  }
  function titulo(s) { return s.toLowerCase().replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); }); }
  function mostrar(nome) {
    var n = norm(nome);
    var obras = (dados.obras || []).filter(function (o) { return norm(o.bairro) === n; });
    var feiras = [];
    Object.keys(dados.feiras || {}).forEach(function (dia) {
      (dados.feiras[dia] || []).forEach(function (f) { if (norm(f.bairro).indexOf(n) === 0) feiras.push(dia + ": " + f.local); });
    });
    var r = ROUBOS[nome];
    var html = "<h3>" + titulo(nome) + "</h3>";
    html += "<p><strong>🚧 Obras:</strong> " + (obras.length ? "" : "nenhuma obra na lista oficial.") + "</p>";
    if (obras.length) html += "<ul>" + obras.map(function (o) { return "<li>" + o.nome + " — R$ " + (o.valor / 1e6).toFixed(1).replace(".", ",") + " mi (" + o.execucao + "% pronta)</li>"; }).join("") + "</ul>";
    html += "<p><strong>🧺 Feiras:</strong> " + (feiras.length ? "" : "nenhuma feira livre cadastrada.") + "</p>";
    if (feiras.length) html += "<ul>" + feiras.map(function (f) { return "<li>" + f.charAt(0).toUpperCase() + f.slice(1) + "</li>"; }).join("") + "</ul>";
    html += "<p><strong>🚨 Roubos registrados:</strong> " + (r ? [r.celular ? r.celular + " de celular" : "", r.veiculos ? r.veiculos + " de veículos" : ""].filter(Boolean).join(" e ") + " (1º semestre de 2025)" : "sem número divulgado para este bairro.") + "</p>";
    info.innerHTML = html;
    paths.forEach(function (p) { p.classList.toggle("ativo", p.dataset.nome === nome); });
  }

  Promise.all([
    fetch("data/bairros.json").then(function (r) { return r.json(); }),
    fetch("data/cidades.json").then(function (r) { return r.json(); }),
    fetch("data/agenda.json").then(function (r) { return r.json(); })
  ]).then(function (res) {
    var b = res[0];
    var pg = (res[1].cidades && res[1].cidades["praia-grande"]) || {};
    dados.obras = (pg.obras && pg.obras.lista) || [];
    dados.feiras = (res[2].feiras_livres && res[2].feiras_livres.dias) || {};
    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 " + b.W + " " + b.H);
    svg.setAttribute("role", "img");
    b.out.forEach(function (bairro) {
      var p = document.createElementNS(NS, "path");
      p.setAttribute("d", bairro.d);
      p.dataset.nome = bairro.nome;
      p.setAttribute("tabindex", "0");
      p.setAttribute("role", "button");
      p.setAttribute("aria-label", "Bairro " + titulo(bairro.nome));
      var t = document.createElementNS(NS, "title"); t.textContent = titulo(bairro.nome); p.appendChild(t);
      p.addEventListener("click", function () { mostrar(bairro.nome); });
      p.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); mostrar(bairro.nome); } });
      svg.appendChild(p); paths.push(p);
    });
    // nomes dos bairros grandes da orla
    b.out.forEach(function (bairro) {
      if (bairro.nome === "SERRA DO MAR") return;
      var tx = document.createElementNS(NS, "text");
      tx.setAttribute("x", bairro.cx); tx.setAttribute("y", bairro.cy);
      tx.setAttribute("class", "mapa-bairros__nome");
      tx.textContent = titulo(bairro.nome);
      svg.appendChild(tx);
    });
    box.appendChild(svg);
    pintar();
    document.querySelectorAll(".mapa-bairros__botoes button").forEach(function (bt) {
      bt.addEventListener("click", function () {
        modo = bt.dataset.modo; pintar();
        document.querySelectorAll(".mapa-bairros__botoes button").forEach(function (o) { o.classList.toggle("ativo", o === bt); });
      });
    });
  }).catch(function (e) { console.error("Erro no mapa dos bairros:", e); box.textContent = "Não foi possível carregar o mapa."; });
})();
