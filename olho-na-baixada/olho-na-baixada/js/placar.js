/* ===============================================================
   PLACAR DE TRABALHO DOS VEREADORES
   O que faz: lê data/placar.json e data/vereadores.json e monta a tabela.
   Por que: mostrar o que cada vereador apresentou na Câmara, com prova.
   O leitor escolhe a ordem. Não damos nota nem medalha: só os números.
   =============================================================== */
(function () {
  var corpo = document.getElementById("placar-corpo");
  if (!corpo) return;

  var COLUNAS = ["leis_aprovadas", "projetos_lei", "requerimentos", "indicacoes", "mocoes"];
  var dados = null;
  var fotos = {};

  function fmt(n) { return n === null || n === undefined ? null : Number(n).toLocaleString("pt-BR"); }

  function linkSeguro(u) { return typeof u === "string" && /^https:\/\//.test(u); }

  function celula(v, col) {
    var td = document.createElement("td");
    td.className = col === "leis_aprovadas" ? "placar__destaque" : "";
    td.setAttribute("data-rotulo", { leis_aprovadas: "⭐ Leis aprovadas (2025)", projetos_lei: "📝 Projetos de lei", requerimentos: "🙋 Requerimentos", indicacoes: "📍 Indicações", mocoes: "🏅 Moções" }[col]);
    var n = v[col];
    if (n === null || n === undefined) {
      td.innerHTML = '<span class="placar__levantamento">em levantamento</span>';
      return td;
    }
    if (col === "leis_aprovadas") {
      // Ao tocar, mostra a lista das leis (prova de cada uma).
      var det = document.createElement("details");
      var sum = document.createElement("summary");
      sum.textContent = fmt(n);
      det.appendChild(sum);
      var ul = document.createElement("ul");
      (v.lista_leis || []).forEach(function (l) { var li = document.createElement("li"); li.textContent = l; ul.appendChild(li); });
      if (!(v.lista_leis || []).length) { var li = document.createElement("li"); li.textContent = "Nenhuma lei de 2025 encontrada."; ul.appendChild(li); }
      det.appendChild(ul);
      if (v.links && linkSeguro(v.links.leis_aprovadas)) {
        var a0 = document.createElement("a"); a0.href = v.links.leis_aprovadas; a0.target = "_blank"; a0.rel = "noopener noreferrer";
        a0.textContent = "Ver leis de 2025 na Câmara"; det.appendChild(a0);
      }
      td.appendChild(det);
      return td;
    }
    if (v.links && linkSeguro(v.links[col])) {
      var a = document.createElement("a");
      a.href = v.links[col]; a.target = "_blank"; a.rel = "noopener noreferrer";
      a.textContent = fmt(n);
      a.setAttribute("aria-label", fmt(n) + " — ver lista na Câmara (abre em nova aba)");
      td.appendChild(a);
    } else {
      td.textContent = fmt(n);
    }
    return td;
  }

  function desenhar() {
    var ordem = document.getElementById("placar-ordem").value;
    var lista = dados.vereadores.slice();
    lista.sort(function (a, b) {
      if (ordem === "nome") return a.nome.localeCompare(b.nome, "pt-BR");
      return (b[ordem] || 0) - (a[ordem] || 0) || a.nome.localeCompare(b.nome, "pt-BR");
    });
    corpo.innerHTML = "";
    lista.forEach(function (v) {
      var tr = document.createElement("tr");
      var th = document.createElement("th");
      th.scope = "row";
      var f = fotos[v.id] || {};
      th.innerHTML = '<span class="placar__pessoa">' +
        (f.foto && linkSeguro(f.foto) ? '<img src="' + f.foto + '" alt="" loading="lazy" onerror="this.remove()">' : "") +
        '<span><strong></strong><small></small></span></span>';
      th.querySelector("strong").textContent = v.nome;
      th.querySelector("small").textContent = f.partido || "";
      tr.appendChild(th);
      COLUNAS.forEach(function (c) { tr.appendChild(celula(v, c)); });
      corpo.appendChild(tr);
    });
  }

  Promise.all([fetch("data/placar.json").then(function (r) { return r.json(); }),
               fetch("data/vereadores.json").then(function (r) { return r.json(); })])
    .then(function (res) {
      dados = res[0];
      (res[1].vereadores || []).forEach(function (v) { fotos[v.id] = { foto: v.foto, partido: v.partido }; });
      document.getElementById("placar-explicacao").textContent = dados.explicacao + " Período: " + dados.periodo + ".";
      var cur = document.getElementById("placar-curiosidades");
      (dados.curiosidades || []).forEach(function (c) { var p = document.createElement("p"); p.textContent = "💡 " + c; cur.appendChild(p); });
      var como = document.getElementById("placar-como");
      (dados.como_contamos || []).forEach(function (c) { var li = document.createElement("li"); li.textContent = c; como.appendChild(li); });
      var fonte = document.getElementById("placar-fonte");
      fonte.textContent = "Fonte: " + dados.fonte + " (atualizado em 21/11/2026). ";
      if (linkSeguro(dados.link_fonte)) {
        var a = document.createElement("a"); a.href = dados.link_fonte; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = "Abrir o sistema da Câmara"; fonte.appendChild(a);
      }
      document.getElementById("placar-ordem").addEventListener("change", desenhar);
      desenhar();

      var ouvir = document.getElementById("placar-ouvir");
      if (!("speechSynthesis" in window)) { ouvir.hidden = true; }
      else ouvir.addEventListener("click", function () {
        speechSynthesis.cancel();
        var f = new SpeechSynthesisUtterance("Placar de trabalho dos vereadores. " + dados.explicacao);
        f.lang = "pt-BR"; speechSynthesis.speak(f);
      });
    })
    .catch(function (e) {
      console.error("Erro ao ler o placar:", e);
      corpo.innerHTML = '<tr><td colspan="6">Não foi possível carregar o placar.</td></tr>';
    });
})();
