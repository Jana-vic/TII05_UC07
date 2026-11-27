/* ===============================================================
   FEIRAS DA SEMANA (página Feiras e Lazer)
   O que faz: monta um cartão por dia (segunda a domingo). O dia de hoje
              vem aberto e destacado. Em cada dia, a feira "maior" fica
              grande; as outras aparecem embaixo, menores.
   Por que: a pessoa entra e já vê onde tem feira HOJE.
   Para marcar a maior feira: no agenda.json, coloque "maior": true.
   =============================================================== */
(function () {
  var alvo = document.getElementById("dias-feiras");
  if (!alvo) return;
  var DIAS = [["segunda", "Segunda"], ["terca", "Terça"], ["quarta", "Quarta"], ["quinta", "Quinta"], ["sexta", "Sexta"], ["sabado", "Sábado"], ["domingo", "Domingo"]];
  var hojeIdx = (new Date().getDay() + 6) % 7; // segunda = 0

  function mapa(f) {
    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(f.local + ", " + f.bairro + ", Praia Grande SP");
  }
  function linkMapa(f, texto) {
    var a = document.createElement("a");
    a.href = mapa(f); a.target = "_blank"; a.rel = "noopener noreferrer";
    a.className = "feira__mapa"; a.textContent = texto || "📍 Como chegar";
    return a;
  }

  fetch("data/agenda.json").then(function (r) { return r.json(); }).then(function (ag) {
    var fl = ag.feiras_livres || {};
    document.getElementById("feiras-horario").textContent = "Horário: " + (fl.horario || "pela manhã") + ". Confira sempre com a Prefeitura.";
    alvo.innerHTML = "";
    DIAS.forEach(function (d, i) {
      var lista = (fl.dias && fl.dias[d[0]]) || [];
      var det = document.createElement("details");
      det.className = "dia" + (i === hojeIdx ? " dia--hoje" : "") + (lista.length ? "" : " dia--vazio");
      if (i === hojeIdx) det.open = true;
      var sum = document.createElement("summary");
      sum.innerHTML = '<span class="dia__nome"></span><span class="dia__qtd"></span>';
      sum.querySelector(".dia__nome").textContent = d[1] + (i === hojeIdx ? " • HOJE" : "");
      sum.querySelector(".dia__qtd").textContent = lista.length ? lista.length + (lista.length > 1 ? " feiras" : " feira") : "sem feira";
      det.appendChild(sum);
      var corpo = document.createElement("div");
      corpo.className = "dia__corpo";
      if (!lista.length) {
        corpo.innerHTML = "<p>Não tem feira livre neste dia.</p>";
      } else {
        var maiorIdx = lista.findIndex(function (f) { return f.maior; });
        if (maiorIdx < 0) maiorIdx = 0;
        var maior = lista[maiorIdx];
        var big = document.createElement("div");
        big.className = "feira-destaque";
        big.innerHTML = '<span class="feira-destaque__selo"></span><p class="feira-destaque__bairro"></p><p class="feira-destaque__local"></p>';
        big.querySelector(".feira-destaque__selo").textContent = maior.maior ? "⭐ Maior feira do dia" : "⭐ Em destaque";
        big.querySelector(".feira-destaque__bairro").textContent = maior.bairro;
        big.querySelector(".feira-destaque__local").textContent = maior.local;
        big.appendChild(linkMapa(maior));
        corpo.appendChild(big);
        var outras = lista.filter(function (_, k) { return k !== maiorIdx; });
        if (outras.length) {
          var ul = document.createElement("ul");
          ul.className = "feiras-outras";
          outras.forEach(function (f) {
            var li = document.createElement("li");
            li.innerHTML = "<strong></strong><span></span>";
            li.querySelector("strong").textContent = f.bairro;
            li.querySelector("span").textContent = f.local;
            li.appendChild(linkMapa(f, "📍 Mapa"));
            ul.appendChild(li);
          });
          corpo.appendChild(ul);
        }
      }
      det.appendChild(corpo);
      alvo.appendChild(det);
    });

    var art = ag.feiras_artesanato || {};
    var ga = document.getElementById("artes");
    (art.fixas || []).forEach(function (f) {
      var c = document.createElement("article");
      c.className = "arte-card";
      c.innerHTML = "<p class='arte-card__nome'></p><p class='arte-card__local'></p>";
      c.querySelector(".arte-card__nome").textContent = "🎨 " + f.nome;
      c.querySelector(".arte-card__local").textContent = f.local;
      var a = document.createElement("a");
      a.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(f.local + ", Praia Grande SP");
      a.target = "_blank"; a.rel = "noopener noreferrer"; a.className = "feira__mapa"; a.textContent = "📍 Como chegar";
      c.appendChild(a);
      ga.appendChild(c);
    });
    document.getElementById("artes-info").textContent = [art.horario_temporada, art.itinerante].filter(Boolean).join(" ");
  }).catch(function (e) {
    console.error("Erro ao ler as feiras:", e);
    alvo.innerHTML = "<p>Não foi possível carregar as feiras.</p>";
  });
})();
