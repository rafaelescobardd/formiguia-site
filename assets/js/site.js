/* Formiguia Editorial — comportamento do site (menu, seção ativa, copiar, formulários). */
(function () {
  "use strict";
  var CFG = window.FORMIGUIA || {};

  /* ---------- Ano do rodapé ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Menu do celular ---------- */
  var btn = document.querySelector(".menu-btn"), nav = document.getElementById("menu");
  function setMenu(open) {
    if (!btn || !nav) return;
    btn.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
  }
  if (btn && nav) {
    btn.addEventListener("click", function () { setMenu(btn.getAttribute("aria-expanded") !== "true"); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") { setMenu(false); btn.focus(); } });
    document.addEventListener("click", function (e) { if (!e.target.closest(".header")) setMenu(false); });
  }

  /* ---------- Seção ativa no menu ---------- */
  var links = nav ? Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]')) : [];
  if (links.length && "IntersectionObserver" in window) {
    var map = {};
    links.forEach(function (a) { var s = document.querySelector(a.getAttribute("href")); if (s) map[s.id] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.removeAttribute("aria-current"); });
        if (map[en.target.id]) map[en.target.id].setAttribute("aria-current", "true");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main > section").forEach(function (s) { io.observe(s); });
  }

  /* ---------- Copiar e-mail ---------- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy]"); if (!b) return;
    var txt = b.getAttribute("data-copy");
    var done = function () { b.textContent = "Copiado!"; setTimeout(function () { b.textContent = "Copiar"; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, function () {}); else done();
  });

  /* ---------- Card de serviço -> marca o serviço no formulário ---------- */
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-servicos]"); if (!a) return;
    var form = document.querySelector('form[data-form="orcamento"]'); if (!form) return;
    a.getAttribute("data-servicos").split("|").forEach(function (v) {
      var box = form.querySelector('input[name="servicos"][value="' + v + '"]');
      if (box && !box.checked) {
        box.checked = true;
        var lab = box.closest("label"); lab.classList.remove("is-flash"); void lab.offsetWidth; lab.classList.add("is-flash");
      }
    });
  });

  /* ---------- Formulários ---------- */
  var started = Date.now();

  function fieldOf(el) { return el.closest(".field"); }
  function invalidMsg(el) { var f = fieldOf(el); return f ? f.querySelector(".error") : null; }

  function check(el) {
    var f = fieldOf(el); if (!f) return true;
    var ok;
    if (el.type === "radio") ok = !el.required || !!el.form.querySelector('input[name="' + el.name + '"]:checked');
    else if (el.type === "checkbox") ok = !el.required || el.checked;
    else ok = el.checkValidity() && (!el.required || el.value.trim() !== "");
    f.classList.toggle("is-invalid", !ok);
    el.setAttribute("aria-invalid", String(!ok));
    var err = invalidMsg(el);
    if (err) {
      if (!err.id) err.id = (el.id || el.name) + "-erro";
      var ids = (el.getAttribute("aria-describedby") || "").split(" ").filter(function (x) { return x && x !== err.id; });
      if (!ok) ids.push(err.id);
      if (ids.length) el.setAttribute("aria-describedby", ids.join(" ")); else el.removeAttribute("aria-describedby");
    }
    return ok;
  }

  function collect(form) {
    var data = {}, fd = new FormData(form);
    fd.forEach(function (v, k) {
      v = String(v).trim();
      if (data[k]) data[k] += ", " + v; else data[k] = v;
    });
    return data;
  }

  function status(form, kind, html) {
    var s = form.querySelector(".status");
    s.setAttribute("data-kind", kind);
    s.innerHTML = "<div>" + html + "</div>";
    s.setAttribute("tabindex", "-1");
    s.focus({ preventScroll: true });
    s.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function waLink(type, d) {
    var t = type === "orcamento"
      ? "Olá! Gostaria de um orçamento.\nNome: " + (d.nome || "") + "\nLivro: " + (d.titulo || "") + (d.genero ? "\nGênero: " + d.genero : "") + (d.paginas ? "\nPáginas: " + d.paginas : "") + (d.servicos ? "\nServiços: " + d.servicos : "") + "\nSobre o livro: " + (d.sinopse || "")
      : "Olá! Quero deixar minha avaliação da Formiguia.";
    return "https://wa.me/" + (CFG.whatsapp || "") + "?text=" + encodeURIComponent(t);
  }

  var SUCCESS = {
    orcamento: "<strong>Pedido recebido!</strong><br>Obrigada por confiar sua história à Formiguia. Vamos ler com carinho e responder por e-mail ou WhatsApp com os próximos passos.",
    avaliacao: "<strong>Obrigada pela avaliação!</strong><br>Cada resposta ajuda a Formiguia a cuidar melhor dos próximos livros."
  };

  document.querySelectorAll("form[data-form]").forEach(function (form) {
    var type = form.getAttribute("data-form");
    var controls = form.querySelectorAll("input, select, textarea");
    controls.forEach(function (el) {
      if (el.name === "site") return;
      el.addEventListener("blur", function () { if (el.dataset.touched || el.value) { el.dataset.touched = "1"; check(el); } });
      el.addEventListener("change", function () { if (fieldOf(el) && fieldOf(el).classList.contains("is-invalid")) check(el); });
      el.addEventListener("input", function () { if (fieldOf(el) && fieldOf(el).classList.contains("is-invalid")) check(el); });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var firstBad = null;
      controls.forEach(function (el) { if (el.name === "site") return; if (!check(el) && !firstBad) firstBad = el; });
      if (firstBad) { firstBad.focus(); return; }

      var data = collect(form);
      if (data.site) { form.classList.add("is-done"); status(form, "ok", SUCCESS[type]); return; } /* robô */
      data.tipo = type;
      data.pagina = location.pathname;
      data.segundos_na_pagina = Math.round((Date.now() - started) / 1000);
      delete data.site;

      if (!CFG.endpoint) {
        status(form, "error", "O envio automático ainda está sendo configurado. Você pode mandar estas mesmas informações pelo WhatsApp:<br><a class=\"btn btn--primary btn--sm\" style=\"margin-top:12px\" href=\"" + waLink(type, data) + "\" target=\"_blank\" rel=\"noopener\">Enviar pelo WhatsApp</a>");
        return;
      }

      var sub = form.querySelector('button[type="submit"]'), label = sub.querySelector(".label"), old = label.textContent;
      sub.disabled = true; sub.classList.add("is-loading"); label.textContent = "Enviando…";
      fetch(CFG.endpoint, { method: "POST", body: JSON.stringify(data), redirect: "follow" })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (!res || !res.ok) throw new Error((res && res.error) || "falha");
          form.classList.add("is-done");
          status(form, "ok", SUCCESS[type]);
        })
        .catch(function () {
          status(form, "error", "Não conseguimos enviar agora. Tente de novo em instantes ou mande pelo WhatsApp:<br><a class=\"btn btn--primary btn--sm\" style=\"margin-top:12px\" href=\"" + waLink(type, data) + "\" target=\"_blank\" rel=\"noopener\">Enviar pelo WhatsApp</a>");
        })
        .then(function () { sub.disabled = false; sub.classList.remove("is-loading"); label.textContent = old; });
    });
  });
})();

/* Faixa de lançamento: no celular, mostra só o começo da sinopse até a pessoa pedir o resto. */
(function () {
  var syn = document.querySelector(".launch__syn"), btn = document.querySelector(".launch__more");
  if (!syn || !btn) return;
  var mq = window.matchMedia("(max-width: 860px)");
  function sync() {
    var aberto = btn.getAttribute("aria-expanded") === "true";
    btn.hidden = !mq.matches || aberto;
    syn.classList.toggle("is-closed", mq.matches && !aberto);
  }
  btn.addEventListener("click", function () { btn.setAttribute("aria-expanded", "true"); sync(); });
  (mq.addEventListener ? mq.addEventListener("change", sync) : mq.addListener(sync));
  sync();
})();
