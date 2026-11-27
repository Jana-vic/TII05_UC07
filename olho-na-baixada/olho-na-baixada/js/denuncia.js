/* ===============================================================
   FORMULÁRIO DE DENÚNCIA
   O que faz: confere os campos, monta uma mensagem organizada e abre o
              WhatsApp ou o e-mail do De Olho na PG (data/config.json).
   Por que: o site é simples (sem servidor) e NÃO guarda dados. Quem
            recebe a mensagem é o número/e-mail escolhido pela Jana.
   =============================================================== */
(function () {
  var form = document.getElementById("form-denuncia");
  if (!form) return;
  var msg = document.getElementById("den-msg");
  var cfg = { whatsapp: "", email: "" };
  var via = "whatsapp";

  // Bairros oficiais na lista
  fetch("data/bairros.json").then(function (r) { return r.json(); }).then(function (b) {
    var sel = document.getElementById("den-bairro");
    b.out.map(function (x) { return x.nome; }).sort(function (a, c) { return a.localeCompare(c, "pt-BR"); }).forEach(function (n) {
      var o = document.createElement("option"); o.textContent = n.toLowerCase().replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); }); sel.appendChild(o);
    });
  }).catch(function () {});

  fetch("data/config.json").then(function (r) { return r.json(); }).then(function (c) { cfg = c.receber_denuncias || cfg; }).catch(function () {});

  // Prévia da foto (fica só no aparelho da pessoa)
  var foto = document.getElementById("den-foto"), previa = document.getElementById("den-foto-previa");
  foto.addEventListener("change", function () {
    var f = foto.files && foto.files[0];
    if (!f) { previa.hidden = true; return; }
    previa.src = URL.createObjectURL(f); previa.hidden = false;
  });

  form.querySelectorAll("button[type=submit]").forEach(function (b) {
    b.addEventListener("click", function () { via = b.dataset.via; });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var d = new FormData(form);
    var faltando = [];
    if (!d.get("assunto")) faltando.push("o assunto");
    if (!d.get("bairro")) faltando.push("o bairro");
    if (!String(d.get("texto") || "").trim()) faltando.push("o que aconteceu");
    if (!d.get("lgpd")) faltando.push("a caixinha de concordância");
    if (faltando.length) { msg.textContent = "Falta preencher: " + faltando.join(", ") + "."; msg.className = "form-denuncia__msg erro"; return; }

    var texto = "📣 DENÚNCIA - De Olho na PG\n" +
      "Assunto: " + d.get("assunto") + "\n" +
      "Bairro: " + d.get("bairro") + "\n" +
      "O que aconteceu: " + String(d.get("texto")).trim() + "\n" +
      "Nome: " + (String(d.get("nome") || "").trim() || "não informado") + "\n" +
      "Telefone: " + (String(d.get("telefone") || "").trim() || "não informado") + "\n" +
      "Pode publicar sem o nome: " + (d.get("publicar") ? "sim" : "não") + "\n" +
      (foto.files && foto.files[0] ? "📷 Vou anexar uma foto nesta conversa." : "");

    var num = String(cfg.whatsapp || "").replace(/\D/g, "");
    var mail = String(cfg.email || "").trim();
    if (via === "whatsapp" && num) {
      window.open("https://wa.me/" + num + "?text=" + encodeURIComponent(texto), "_blank", "noopener");
      msg.textContent = "Abrimos o WhatsApp com a sua mensagem pronta. " + (foto.files && foto.files[0] ? "Lá, toque no 📎 para anexar a foto e depois envie." : "É só tocar em enviar.");
      msg.className = "form-denuncia__msg ok";
    } else if (via === "email" && mail) {
      window.location.href = "mailto:" + mail + "?subject=" + encodeURIComponent("Denúncia - " + d.get("assunto") + " - " + d.get("bairro")) + "&body=" + encodeURIComponent(texto);
      msg.textContent = "Abrimos o seu e-mail com a mensagem pronta. " + (foto.files && foto.files[0] ? "Anexe a foto antes de enviar." : "");
      msg.className = "form-denuncia__msg ok";
    } else {
      msg.textContent = "Este canal ainda está sendo configurado. Enquanto isso, use os canais oficiais logo abaixo.";
      msg.className = "form-denuncia__msg erro";
    }
  });
})();
