/**
 * Formiguia Editorial — recebe os formulários do site.
 *
 * O que faz:
 *  - Pedido de orçamento  -> grava uma linha na aba "Orçamentos" e manda e-mail para AVISAR_EMAIL.
 *  - Pesquisa de satisfação -> grava uma linha na aba "Avaliações" e manda e-mail para AVISAR_EMAIL.
 *
 * Como instalar: veja docs/PASSO-A-PASSO.md, parte 2.
 * Este script fica DENTRO da planilha (Extensões > Apps Script), na conta Google da Formiguia.
 */

var AVISAR_EMAIL = "contatoformiguia@gmail.com";

var ABAS = {
  orcamento: {
    nome: "Orçamentos",
    colunas: ["Data", "Nome", "E-mail", "WhatsApp", "Título", "Gênero", "Páginas", "Serviços", "Sobre o livro", "Consentimento LGPD", "Situação"],
    campos:  ["_data", "nome", "email", "whatsapp", "titulo", "genero", "paginas", "servicos", "sinopse", "consentimento", "_situacao"]
  },
  avaliacao: {
    nome: "Avaliações",
    colunas: ["Data", "Nota (0-10)", "Grupo", "Por que essa nota", "Qualidade", "Comunicação", "Prazos", "Custo-benefício", "Serviços", "O que melhorar", "Depoimento", "Nome", "Livro"],
    campos:  ["_data", "nps", "_grupo", "motivo_nota", "nota_qualidade", "nota_comunicacao", "nota_prazos", "nota_custo", "servicos", "melhorar", "depoimento", "nome", "titulo"]
  }
};

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var d = lerDados_(e);
    var tipo = d.tipo;
    if (!ABAS[tipo]) return json_({ ok: false, error: "tipo inválido" });
    if (d.site) return json_({ ok: true }); // armadilha anti-robô preenchida

    // Validação mínima no servidor
    if (tipo === "orcamento" && (!d.nome || !d.email || !d.titulo || !d.sinopse)) return json_({ ok: false, error: "campos obrigatórios" });
    if (tipo === "avaliacao" && (d.nps === undefined || d.nps === "")) return json_({ ok: false, error: "nota obrigatória" });

    d._data = new Date();
    d._situacao = "Novo";
    if (tipo === "avaliacao") {
      var n = Number(d.nps);
      d._grupo = n >= 9 ? "Promotor" : n >= 7 ? "Neutro" : "Detrator";
    }
    if (d.consentimento) d.consentimento = "Sim";

    var aba = abaDe_(tipo);
    var cfg = ABAS[tipo];
    aba.appendRow(cfg.campos.map(function (c) { return limpar_(d[c]); }));

    avisar_(tipo, d);
    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: "erro interno" });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

/* Abrir o endereço no navegador mostra que está no ar. */
function doGet() {
  return json_({ ok: true, servico: "Formiguia formulários" });
}

/* Rode esta função uma vez pelo editor (botão Executar) para criar as abas e autorizar o e-mail. */
function configurar() {
  Object.keys(ABAS).forEach(function (t) { abaDe_(t); });
  resumoAvaliacoes_();
  MailApp.getRemainingDailyQuota(); // pede a permissão de e-mail
}

/* ---------- auxiliares ---------- */

function lerDados_(e) {
  var d = {};
  if (e && e.postData && e.postData.contents) {
    try { d = JSON.parse(e.postData.contents); } catch (x) { d = {}; }
  }
  if (e && e.parameter) Object.keys(e.parameter).forEach(function (k) { if (d[k] === undefined) d[k] = e.parameter[k]; });
  Object.keys(d).forEach(function (k) { if (typeof d[k] === "string") d[k] = d[k].slice(0, 5000); });
  return d;
}

function abaDe_(tipo) {
  var cfg = ABAS[tipo];
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var aba = ss.getSheetByName(cfg.nome);
  if (!aba) {
    aba = ss.insertSheet(cfg.nome);
    aba.appendRow(cfg.colunas);
    aba.setFrozenRows(1);
    aba.getRange(1, 1, 1, cfg.colunas.length).setFontWeight("bold").setBackground("#ecc8f8");
    aba.getRange("A:A").setNumberFormat("dd/mm/yyyy hh:mm");
  }
  return aba;
}

/* Impede que um texto vire fórmula na planilha (ex.: começando com =). */
function limpar_(v) {
  if (v === undefined || v === null) return "";
  if (v instanceof Date) return v;
  v = String(v);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function avisar_(tipo, d) {
  var url = SpreadsheetApp.getActiveSpreadsheet().getUrl();
  var assunto, corpo;
  if (tipo === "orcamento") {
    assunto = "Novo pedido de orçamento: " + (d.titulo || "") + " (" + (d.nome || "") + ")";
    corpo = [
      "Chegou um pedido de orçamento pelo site.", "",
      "Nome: " + (d.nome || ""), "E-mail: " + (d.email || ""), "WhatsApp: " + (d.whatsapp || "não informado"),
      "Livro: " + (d.titulo || ""), "Gênero: " + (d.genero || "não informado"), "Páginas: " + (d.paginas || "não informado"),
      "Serviços: " + (d.servicos || "não informado"), "", "Sobre o livro:", d.sinopse || "", "",
      "Responda direto a este e-mail para falar com a pessoa.", "Planilha: " + url
    ].join("\n");
    MailApp.sendEmail({ to: AVISAR_EMAIL, subject: assunto, body: corpo, replyTo: d.email || AVISAR_EMAIL, name: "Site Formiguia" });
  } else {
    assunto = "Nova avaliação: nota " + d.nps + " (" + d._grupo + ")";
    corpo = [
      "Chegou uma avaliação pela pesquisa de satisfação.", "",
      "Nota de 0 a 10: " + d.nps + " (" + d._grupo + ")", "Por quê: " + (d.motivo_nota || "-"),
      "Qualidade: " + (d.nota_qualidade || "-") + " | Comunicação: " + (d.nota_comunicacao || "-") + " | Prazos: " + (d.nota_prazos || "-") + " | Custo-benefício: " + (d.nota_custo || "-"),
      "Serviços: " + (d.servicos || "-"), "O que melhorar: " + (d.melhorar || "-"),
      "Depoimento: " + (d.depoimento || "Não") + (d.nome ? " | Nome: " + d.nome : "") + (d.titulo ? " | Livro: " + d.titulo : ""), "",
      "Planilha: " + url
    ].join("\n");
    MailApp.sendEmail({ to: AVISAR_EMAIL, subject: assunto, body: corpo, name: "Site Formiguia" });
  }
}

/* Aba "Resumo" com NPS e médias, atualizada sozinha por fórmulas. */
function resumoAvaliacoes_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss.getSheetByName("Resumo")) return;
  var r = ss.insertSheet("Resumo");
  var A = "'Avaliações'!";
  r.getRange("A1:B9").setValues([
    ["Indicador", "Valor"],
    ["Respostas", "=COUNTA(" + A + "B2:B)"],
    ["Promotores (9-10)", "=COUNTIF(" + A + "C2:C,\"Promotor\")"],
    ["Neutros (7-8)", "=COUNTIF(" + A + "C2:C,\"Neutro\")"],
    ["Detratores (0-6)", "=COUNTIF(" + A + "C2:C,\"Detrator\")"],
    ["NPS (-100 a 100)", "=IF(B2=0,\"\",ROUND((B3-B5)/B2*100))"],
    ["Média qualidade (1-5)", "=IFERROR(ROUND(AVERAGE(" + A + "E2:E),1),\"\")"],
    ["Média comunicação (1-5)", "=IFERROR(ROUND(AVERAGE(" + A + "F2:F),1),\"\")"],
    ["Média prazos (1-5)", "=IFERROR(ROUND(AVERAGE(" + A + "G2:G),1),\"\")"]
  ]);
  r.getRange("A10:B10").setValues([["Média custo-benefício (1-5)", "=IFERROR(ROUND(AVERAGE(" + A + "H2:H),1),\"\")"]]);
  r.getRange("A1:B1").setFontWeight("bold").setBackground("#ecc8f8");
  r.setColumnWidth(1, 240);
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
