/* ===============================================================
   HOME: cartões laterais que mudam sozinhos
   O que faz: "Feira hoje" (pelo dia da semana) e "Próximo show"
              (com quantos dias faltam), lidos do agenda.json.
              Também mostra posts públicos do Facebook, se houver.
   =============================================================== */
(function () {
  var DIAS = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"];
  fetch("data/agenda.json").then(function (r) { return r.json(); }).then(function (ag) {
    // Feira de hoje
    var hoje = DIAS[new Date().getDay()];
    var lista = (ag.feiras_livres && ag.feiras_livres.dias && ag.feiras_livres.dias[hoje]) || [];
    var el = document.getElementById("feira-hoje-texto");
    if (el) {
      if (!lista.length) el.textContent = "Hoje não tem feira livre. Veja os outros dias.";
      else {
        var maior = lista.find(function (f) { return f.maior; }) || lista[0];
        el.textContent = maior.bairro + " — " + maior.local + (lista.length > 1 ? " (+" + (lista.length - 1) + " outras)" : "");
      }
    }
    // Próximo show
    var shows = (ag.estacao_verao_2027 && ag.estacao_verao_2027.shows) || [];
    var agora = new Date(); agora.setHours(0, 0, 0, 0);
    var prox = shows.map(function (s) { return { s: s, d: new Date(s.data + "T00:00:00") }; })
      .filter(function (x) { return x.d >= agora; })
      .sort(function (a, b) { return a.d - b.d; })[0];
    var st = document.getElementById("show-texto"), sf = document.getElementById("show-falta");
    if (st) {
      if (!prox) { st.textContent = "Programação em breve"; }
      else {
        var dias = Math.round((prox.d - agora) / 86400000);
        st.textContent = prox.s.artistas.join(" + ") + " — " + prox.d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
        sf.textContent = dias === 0 ? "É hoje! →" : "Faltam " + dias + " dias →";
      }
    }
    // Posts públicos do Facebook (botão oficial de incorporar)
    var posts = (ag.posts_facebook || []).filter(function (u) { return /^https:\/\/(www\.)?facebook\.com\//.test(u); });
    if (posts.length) {
      var sec = document.getElementById("moradores"), box = document.getElementById("posts-fb");
      posts.slice(0, 6).forEach(function (u) {
        var f = document.createElement("iframe");
        f.src = "https://www.facebook.com/plugins/post.php?href=" + encodeURIComponent(u) + "&show_text=true&width=500";
        f.width = "500"; f.height = "600"; f.loading = "lazy"; f.title = "Post público do Facebook";
        f.setAttribute("allow", "encrypted-media; picture-in-picture; web-share");
        f.className = "post-fb";
        box.appendChild(f);
      });
      sec.hidden = false;
    }
  }).catch(function (e) { console.error("Erro nos cartões da home:", e); });
})();
