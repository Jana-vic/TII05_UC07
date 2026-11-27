/* ===============================================================
   PRAIAS: DÁ PARA ENTRAR NO MAR? (CETESB)
   O que faz: mostra as 12 praias com bandeira verde (própria) ou
              vermelha (imprópria) e o histórico das últimas semanas.
              Também preenche o cartão da home, se existir.
   Por que: informação útil para morador e turista, toda semana.
   Dados: data/praias.json (atualizar toda quinta-feira).
   =============================================================== */
(function () {
  fetch("data/praias.json").then(function (r) { return r.json(); }).then(function (d) {
    var total = d.praias.length;
    var imp = d.praias.filter(function (p) { return p.status === "impropria"; }).length;
    // Cartão da home
    var hc = document.getElementById("praias-home-texto");
    if (hc) hc.textContent = imp === total ? "Todas as " + total + " praias estão impróprias para banho" : (total - imp) + " de " + total + " praias próprias para banho";
    var box = document.getElementById("praias-lista");
    if (!box) return;
    document.getElementById("praias-semana").textContent = d.semana;
    var resumo = document.getElementById("praias-resumo");
    resumo.textContent = imp === total ? "🚫 Nenhuma praia própria para banho nesta semana" : "✅ " + (total - imp) + " própria(s) • 🚫 " + imp + " imprópria(s)";
    resumo.className = "praias-resumo " + (imp === total ? "praias-resumo--ruim" : imp > total / 2 ? "praias-resumo--atencao" : "praias-resumo--bom");
    d.praias.forEach(function (p) {
      var li = document.createElement("li");
      var ok = p.status === "propria";
      li.className = "praia " + (ok ? "praia--ok" : "praia--nao");
      li.innerHTML = '<span class="praia__bandeira" aria-hidden="true"></span><strong></strong><span class="praia__status"></span>';
      li.querySelector(".praia__bandeira").textContent = ok ? "🟩" : "🟥";
      li.querySelector("strong").textContent = p.nome;
      li.querySelector(".praia__status").textContent = ok ? "Própria" : "Imprópria";
      box.appendChild(li);
    });
    var h = document.getElementById("praias-historico");
    (d.historico || []).slice().reverse().forEach(function (s) {
      var col = document.createElement("div");
      col.className = "hist";
      col.innerHTML = '<span class="hist__barra"><span class="hist__cheio"></span></span><span class="hist__num"></span><span class="hist__data"></span>';
      col.querySelector(".hist__cheio").style.height = (s.improprias / total * 100) + "%";
      col.querySelector(".hist__num").textContent = s.improprias + "/" + total;
      col.querySelector(".hist__data").textContent = s.data;
      col.title = s.improprias + " de " + total + " impróprias em " + s.data;
      h.appendChild(col);
    });
    var f = document.getElementById("praias-fonte");
    f.innerHTML = 'Fonte: <a href="' + d.link_fonte + '" target="_blank" rel="noopener noreferrer">CETESB — boletim semanal (sai toda quinta-feira)<span class="sr-only"> (abre em nova aba)</span></a>. Histórico compilado de notícias que reproduziram os boletins.';
  }).catch(function (e) { console.error("Erro ao ler as praias:", e); });
})();
