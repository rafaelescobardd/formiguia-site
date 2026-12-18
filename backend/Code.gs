/**
 * Formiguia Editorial — recebe os formulários do site e organiza na planilha.
 *
 *  - Pedido de orçamento    -> linha na aba "Orçamentos"  + e-mail para AVISAR_EMAIL
 *  - Pesquisa de satisfação -> linha na aba "Avaliações"  + e-mail para AVISAR_EMAIL
 *  - Aba "Painel": números do mês, NPS e médias, atualizados sozinhos.
 *
 * Projeto do Apps Script na conta Google da Formiguia, ligado à planilha PLANILHA_ID.
 * Como instalar ou reinstalar: veja docs/PASSO-A-PASSO.md, parte 2.
 */

var AVISAR_EMAIL = "contatoformiguia@gmail.com";
/* ID da planilha (o trecho entre /d/ e /edit no endereço dela). */
var PLANILHA_ID = "1pYWfOzo1zegvwCR1obbZ557tJLGSgT1qvKA03lRdUU0";
function planilha_() { return SpreadsheetApp.openById(PLANILHA_ID); }

/* Identidade visual da Formiguia */
var COR = {
  tinta: "#1a0d33", violeta: "#8c52ff", violetaEsc: "#5b23d1", lilas: "#ecc8f8", lilasClaro: "#f7ecfc",
  papel: "#fffdf9", lima: "#ecff8a", rosa: "#ff8fde", ciano: "#7fd8ff", pessego: "#ffd29a", cinza: "#6b5d86", branco: "#ffffff"
};
var FONTE_TITULO = "Unbounded";
var FONTE_TEXTO = "Bricolage Grotesque";
var LINHA_CABECALHO = 3;   // linhas 1-2: título; linha 3: nomes das colunas; dados a partir da 4
var LINHAS_FORMATADAS = 1000;

var ABAS = {
  orcamento: {
    nome: "Orçamentos",
    titulo: "Pedidos de orçamento",
    subtitulo: "Cada pedido enviado pelo site entra aqui. Atualize a coluna Situação conforme a conversa avança.",
    colunas: ["Recebido em", "Nome", "E-mail", "WhatsApp", "Título do livro", "Gênero", "Páginas", "Serviços de interesse", "Sobre o livro", "LGPD", "Situação", "Anotações"],
    campos:  ["_data", "nome", "email", "whatsapp", "titulo", "genero", "paginas", "servicos", "sinopse", "consentimento", "_situacao", ""],
    larguras:[130, 170, 220, 140, 200, 130, 80, 230, 380, 60, 150, 260],
    quebrar: [8, 9, 12]
  },
  avaliacao: {
    nome: "Avaliações",
    titulo: "Pesquisa de satisfação",
    subtitulo: "Respostas de formiguia.com.br/avaliacao. Só publique como depoimento quem autorizou na coluna Depoimento.",
    colunas: ["Recebida em", "Nota 0-10", "Grupo", "Por que essa nota", "Qualidade", "Comunicação", "Prazos", "Custo-benefício", "Serviços contratados", "O que melhorar", "Depoimento", "Nome", "Livro"],
    campos:  ["_data", "nps", "_grupo", "motivo_nota", "nota_qualidade", "nota_comunicacao", "nota_prazos", "nota_custo", "servicos", "melhorar", "depoimento", "nome", "titulo"],
    larguras:[130, 90, 110, 320, 90, 110, 80, 120, 220, 320, 160, 160, 180],
    quebrar: [4, 9, 10]
  }
};

/* E-mail automático para quem pede orçamento.
   RESPOSTA_AUTOMATICA: true liga, false desliga.
   MODELO_RESPOSTA: "recibo", "carta" ou "vitrine" (veja as prévias com enviarPrevias()). */
var RESPOSTA_AUTOMATICA = false;
var MODELO_RESPOSTA = "recibo";
var SITE = "https://formiguia.com.br";
var WHATSAPP = "5561995723201";
var INSTAGRAM = "https://www.instagram.com/formiguia.editorial/";

var SITUACOES = ["Novo", "Em conversa", "Orçamento enviado", "Fechado", "Não seguiu"];

/* ================= Recebimento ================= */

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var d = lerDados_(e);
    var tipo = d.tipo;
    if (!ABAS[tipo]) return json_({ ok: false, error: "tipo inválido" });
    if (d.site) return json_({ ok: true }); // armadilha anti-robô preenchida

    if (tipo === "orcamento" && (!d.nome || !d.email || !d.titulo || !d.sinopse)) return json_({ ok: false, error: "campos obrigatórios" });
    if (tipo === "avaliacao" && (d.nps === undefined || d.nps === "" || isNaN(Number(d.nps)))) return json_({ ok: false, error: "nota obrigatória" });

    d._data = new Date();
    d._situacao = "Novo";
    if (tipo === "avaliacao") {
      d.nps = Number(d.nps);
      d._grupo = d.nps >= 9 ? "Promotor" : d.nps >= 7 ? "Neutro" : "Detrator";
      ["nota_qualidade", "nota_comunicacao", "nota_prazos", "nota_custo"].forEach(function (k) { if (/^[1-5]$/.test(d[k] || "")) d[k] = Number(d[k]); });
    }
    if (tipo === "orcamento") {
      d.consentimento = d.consentimento ? "Sim" : "";
      if (/^\d+$/.test(d.paginas || "")) d.paginas = Number(d.paginas);
    }

    var aba = abaDe_(tipo);
    var cfg = ABAS[tipo];
    var linha = Math.max(aba.getLastRow(), LINHA_CABECALHO) + 1;
    aba.getRange(linha, 1, 1, cfg.campos.length).setValues([cfg.campos.map(function (c) { return c ? limpar_(d[c]) : ""; })]);

    try { avisar_(tipo, d); } catch (mailErr) { console.error(mailErr); }
    if (tipo === "orcamento" && RESPOSTA_AUTOMATICA && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email || "")) {
      try { responderCliente_(d, MODELO_RESPOSTA); } catch (mailErr2) { console.error(mailErr2); }
    }
    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: "erro interno" });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

function doGet() {
  return json_({ ok: true, servico: "Formiguia formulários" });
}

/* ================= Instalação ================= */

/* Rode uma vez pelo editor (Executar). Cria e formata as abas e pede as permissões. */
function configurar() {
  var ss = planilha_();
  ss.rename("Formiguia · Site (orçamentos e avaliações)");
  ss.setSpreadsheetTimeZone("America/Sao_Paulo");
  Object.keys(ABAS).forEach(function (t) { abaDe_(t); });
  painel_();
  // remove a aba vazia padrão
  ss.getSheets().forEach(function (s) {
    if (["Página1", "Sheet1", "Página 1"].indexOf(s.getName()) >= 0 && s.getLastRow() === 0) ss.deleteSheet(s);
  });
  ss.setActiveSheet(ss.getSheetByName("Painel"));
  ss.moveActiveSheet(1);
  Logger.log("Planilha pronta: " + ss.getUrl() + " | conta: " + Session.getEffectiveUser().getEmail());
  MailApp.getRemainingDailyQuota(); // garante a permissão de e-mail
}

/* Envia um pedido e uma avaliação de teste (aparecem na planilha e no e-mail). Apague as linhas depois. */
function testar() {
  doPost({ postData: { contents: JSON.stringify({ tipo: "orcamento", nome: "Teste do site", email: AVISAR_EMAIL, whatsapp: "(61) 90000-0000", titulo: "Livro de teste", genero: "Romance", paginas: "200", servicos: "Capa, Diagramação", sinopse: "Pedido de teste. Pode apagar esta linha.", consentimento: "on" }) } });
  doPost({ postData: { contents: JSON.stringify({ tipo: "avaliacao", nps: "10", motivo_nota: "Avaliação de teste. Pode apagar esta linha.", nota_qualidade: "5", nota_comunicacao: "5", nota_prazos: "4", nota_custo: "Não se aplica", depoimento: "Não" }) } });
}

function abaDe_(tipo) {
  var cfg = ABAS[tipo];
  var ss = planilha_();
  var aba = ss.getSheetByName(cfg.nome);
  if (aba) return aba;

  aba = ss.insertSheet(cfg.nome);
  var n = cfg.colunas.length;
  if (aba.getMaxColumns() > n) aba.deleteColumns(n + 1, aba.getMaxColumns() - n);
  if (aba.getMaxRows() < LINHAS_FORMATADAS) aba.insertRowsAfter(aba.getMaxRows(), LINHAS_FORMATADAS - aba.getMaxRows());
  aba.setHiddenGridlines(true);
  aba.setTabColor(tipo === "orcamento" ? COR.violeta : COR.rosa);

  var tudo = aba.getRange(1, 1, aba.getMaxRows(), n);
  tudo.setFontFamily(FONTE_TEXTO).setFontSize(10).setFontColor(COR.tinta).setVerticalAlignment("middle");

  // Título
  aba.getRange(1, 1, 1, n).merge().setValue("formiguia  ·  " + cfg.titulo)
    .setBackground(COR.tinta).setFontColor(COR.branco).setFontFamily(FONTE_TITULO).setFontSize(15).setFontWeight("bold");
  aba.getRange(2, 1, 1, n).merge().setValue(cfg.subtitulo)
    .setBackground(COR.lilas).setFontColor(COR.cinza).setFontStyle("italic").setFontSize(10);
  aba.setRowHeight(1, 46); aba.setRowHeight(2, 28);
  aba.getRange(1, 1, 2, n).setHorizontalAlignment("left").setVerticalAlignment("middle");

  // Cabeçalho das colunas
  aba.getRange(LINHA_CABECALHO, 1, 1, n).setValues([cfg.colunas])
    .setBackground(COR.violeta).setFontColor(COR.branco).setFontWeight("bold").setFontSize(10)
    .setHorizontalAlignment("left").setVerticalAlignment("middle").setWrap(true)
    .setBorder(null, null, true, null, null, null, COR.tinta, SpreadsheetApp.BorderStyle.SOLID_THICK);
  aba.setRowHeight(LINHA_CABECALHO, 34);
  aba.setFrozenRows(LINHA_CABECALHO);

  cfg.larguras.forEach(function (w, i) { aba.setColumnWidth(i + 1, w); });

  // Área de dados: listras lilás, datas, quebra de texto
  var dados = aba.getRange(LINHA_CABECALHO + 1, 1, LINHAS_FORMATADAS - LINHA_CABECALHO, n);
  dados.setVerticalAlignment("top").setWrap(false);
  var band = dados.applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, false, false);
  band.setFirstRowColor(COR.branco).setSecondRowColor(COR.lilasClaro);
  aba.getRange(LINHA_CABECALHO + 1, 1, LINHAS_FORMATADAS - LINHA_CABECALHO, 1).setNumberFormat("dd/mm/yyyy hh:mm");
  cfg.quebrar.forEach(function (c) { aba.getRange(LINHA_CABECALHO + 1, c, LINHAS_FORMATADAS - LINHA_CABECALHO, 1).setWrap(true); });

  var regras = [];
  var faixa = function (col) { return aba.getRange(LINHA_CABECALHO + 1, col, LINHAS_FORMATADAS - LINHA_CABECALHO, 1); };

  if (tipo === "orcamento") {
    var sit = faixa(11);
    sit.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(SITUACOES, true).setAllowInvalid(false).build())
       .setFontWeight("bold").setHorizontalAlignment("center");
    var cores = { "Novo": COR.lima, "Em conversa": COR.ciano, "Orçamento enviado": COR.pessego, "Fechado": "#b9f5c8", "Não seguiu": "#e4dcef" };
    Object.keys(cores).forEach(function (s) {
      regras.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(s).setBackground(cores[s]).setFontColor(COR.tinta).setRanges([sit]).build());
    });
    faixa(10).setHorizontalAlignment("center");
    faixa(7).setHorizontalAlignment("center");
  } else {
    var nps = faixa(2), grupo = faixa(3);
    nps.setHorizontalAlignment("center").setFontWeight("bold").setFontSize(12);
    grupo.setHorizontalAlignment("center").setFontWeight("bold");
    [["Promotor", "#b9f5c8"], ["Neutro", COR.pessego], ["Detrator", "#ffc9d6"]].forEach(function (g) {
      regras.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(g[0]).setBackground(g[1]).setRanges([grupo]).build());
    });
    var notas = aba.getRange(LINHA_CABECALHO + 1, 5, LINHAS_FORMATADAS - LINHA_CABECALHO, 4);
    notas.setHorizontalAlignment("center");
    regras.push(SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThanOrEqualTo(4).setFontColor("#11734b").setBold(true).setRanges([notas]).build());
    regras.push(SpreadsheetApp.newConditionalFormatRule().whenNumberLessThanOrEqualTo(2).setFontColor("#c4113a").setBold(true).setRanges([notas]).build());
    regras.push(SpreadsheetApp.newConditionalFormatRule().whenTextStartsWith("Sim").setBackground(COR.lima).setRanges([faixa(11)]).build());
  }
  aba.setConditionalFormatRules(regras);
  return aba;
}

/* Painel com os números principais (fórmulas; atualiza sozinho) */
function painel_() {
  var ss = planilha_();
  if (ss.getSheetByName("Painel")) return;
  var p = ss.insertSheet("Painel");
  p.setTabColor(COR.tinta);
  p.setHiddenGridlines(true);
  if (p.getMaxColumns() > 8) p.deleteColumns(9, p.getMaxColumns() - 8);
  p.getRange(1, 1, p.getMaxRows(), 8).setFontFamily(FONTE_TEXTO).setFontColor(COR.tinta).setVerticalAlignment("middle");
  [24, 220, 140, 24, 220, 140, 24, 24].forEach(function (w, i) { p.setColumnWidth(i + 1, w); });

  p.getRange("A1:H1").merge().setValue("formiguia  ·  painel do site").setBackground(COR.tinta).setFontColor(COR.branco)
    .setFontFamily(FONTE_TITULO).setFontSize(16).setFontWeight("bold");
  p.getRange("A2:H2").merge().setValue("Atualiza sozinho com as abas Orçamentos e Avaliações.").setBackground(COR.lilas).setFontColor(COR.cinza).setFontStyle("italic");
  p.setRowHeight(1, 50); p.setRowHeight(2, 28);
  p.getRange("A1:H2").setHorizontalAlignment("left");

  var O = "'Orçamentos'!", A = "'Avaliações'!", ini = LINHA_CABECALHO + 1;
  var blocoTitulo = function (cel, txt, cor) {
    p.getRange(cel).merge().setValue(txt).setBackground(cor).setFontFamily(FONTE_TITULO).setFontWeight("bold").setFontSize(11)
      .setBorder(true, true, true, true, null, null, COR.tinta, SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
  };
  blocoTitulo("B4:C4", "Orçamentos", COR.lima);
  blocoTitulo("E4:F4", "Satisfação", COR.rosa);

  var orc = [
    ["Pedidos no total", "=COUNTA(" + O + "B" + ini + ":B)"],
    ["Pedidos neste mês", "=COUNTIFS(" + O + "A" + ini + ":A,\">=\"&EOMONTH(TODAY(),-1)+1," + O + "A" + ini + ":A,\"<\"&EOMONTH(TODAY(),0)+1)"],
    ["Aguardando resposta (Novo)", "=COUNTIF(" + O + "K" + ini + ":K,\"Novo\")"],
    ["Em conversa", "=COUNTIF(" + O + "K" + ini + ":K,\"Em conversa\")"],
    ["Orçamento enviado", "=COUNTIF(" + O + "K" + ini + ":K,\"Orçamento enviado\")"],
    ["Fechados", "=COUNTIF(" + O + "K" + ini + ":K,\"Fechado\")"],
    ["Taxa de fechamento", "=IFERROR(C10/C5,\"\")"]
  ];
  var sat = [
    ["Respostas", "=COUNT(" + A + "B" + ini + ":B)"],
    ["NPS (-100 a 100)", "=IF(F5=0,\"\",ROUND((COUNTIF(" + A + "C" + ini + ":C,\"Promotor\")-COUNTIF(" + A + "C" + ini + ":C,\"Detrator\"))/F5*100))"],
    ["Nota média (0-10)", "=IFERROR(ROUND(AVERAGE(" + A + "B" + ini + ":B),1),\"\")"],
    ["Qualidade (1-5)", "=IFERROR(ROUND(AVERAGE(" + A + "E" + ini + ":E),1),\"\")"],
    ["Comunicação (1-5)", "=IFERROR(ROUND(AVERAGE(" + A + "F" + ini + ":F),1),\"\")"],
    ["Prazos (1-5)", "=IFERROR(ROUND(AVERAGE(" + A + "G" + ini + ":G),1),\"\")"],
    ["Custo-benefício (1-5)", "=IFERROR(ROUND(AVERAGE(" + A + "H" + ini + ":H),1),\"\")"]
  ];
  p.getRange(5, 2, orc.length, 2).setValues(orc);
  p.getRange(5, 5, sat.length, 2).setValues(sat);
  p.getRange("C11").setNumberFormat("0%");
  [p.getRange(5, 2, orc.length, 2), p.getRange(5, 5, sat.length, 2)].forEach(function (r) {
    r.setBackground(COR.papel).setBorder(true, true, true, true, null, true, COR.tinta, SpreadsheetApp.BorderStyle.SOLID);
  });
  p.getRange(5, 3, orc.length, 1).setFontFamily(FONTE_TITULO).setFontSize(13).setFontWeight("bold").setHorizontalAlignment("center");
  p.getRange(5, 6, sat.length, 1).setFontFamily(FONTE_TITULO).setFontSize(13).setFontWeight("bold").setHorizontalAlignment("center");
  p.getRange("F6").setBackground(COR.lilas).setFontColor(COR.violetaEsc);
  for (var r = 5; r <= 11; r++) p.setRowHeight(r, 32);

  p.getRange("B13:F13").merge().setValue("Como ler o NPS: notas 9-10 são promotores, 7-8 neutros e 0-6 detratores. NPS = % promotores − % detratores. Com menos de ~30 respostas o número oscila bastante; leia os comentários.")
    .setWrap(true).setFontColor(COR.cinza).setFontSize(9).setFontStyle("italic").setVerticalAlignment("top");
  p.setRowHeight(13, 44);
  p.getRange("B15:F15").merge().setValue("Pesquisa para enviar aos clientes: https://formiguia.com.br/avaliacao")
    .setFontWeight("bold").setFontColor(COR.violetaEsc);
}

/* ================= Auxiliares ================= */

function lerDados_(e) {
  var d = {};
  if (e && e.postData && e.postData.contents) {
    try { d = JSON.parse(e.postData.contents); } catch (x) { d = {}; }
  }
  if (e && e.parameter) Object.keys(e.parameter).forEach(function (k) { if (d[k] === undefined) d[k] = e.parameter[k]; });
  Object.keys(d).forEach(function (k) { if (typeof d[k] === "string") d[k] = d[k].trim().slice(0, 5000); });
  return d;
}

/* Impede que um texto vire fórmula na planilha (ex.: começando com =). */
function limpar_(v) {
  if (v === undefined || v === null) return "";
  if (v instanceof Date || typeof v === "number") return v;
  v = String(v);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function esc_(s) {
  return String(s === undefined || s === null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
}

function emailHtml_(titulo, linhas, rodape) {
  var rows = linhas.map(function (l) {
    return '<tr><td style="padding:8px 12px;color:#6b5d86;font-size:13px;width:150px;vertical-align:top;border-bottom:1px solid #eee3f7">' + esc_(l[0]) +
      '</td><td style="padding:8px 12px;font-size:14px;color:#1a0d33;border-bottom:1px solid #eee3f7;white-space:pre-wrap">' + esc_(l[1] || "—") + '</td></tr>';
  }).join("");
  return '<div style="background:#ecc8f8;padding:24px;font-family:Arial,sans-serif">' +
    '<div style="max-width:620px;margin:0 auto;background:#fffdf9;border:2px solid #1a0d33;box-shadow:5px 5px 0 #1a0d33">' +
    '<div style="background:#1a0d33;color:#fff;padding:16px 20px;font-size:18px;font-weight:bold">formiguia · ' + esc_(titulo) + '</div>' +
    '<table style="width:100%;border-collapse:collapse;margin:8px 0">' + rows + '</table>' +
    '<div style="padding:14px 20px;font-size:13px;color:#4a3a6b;background:#f7ecfc">' + rodape + '</div></div></div>';
}

function avisar_(tipo, d) {
  var url = planilha_().getUrl();
  var link = '<a href="' + url + '" style="color:#5b23d1;font-weight:bold">Abrir a planilha</a>';
  if (tipo === "orcamento") {
    var linhas = [["Nome", d.nome], ["E-mail", d.email], ["WhatsApp", d.whatsapp], ["Livro", d.titulo], ["Gênero", d.genero], ["Páginas", d.paginas], ["Serviços", d.servicos], ["Sobre o livro", d.sinopse]];
    MailApp.sendEmail({
      to: AVISAR_EMAIL,
      subject: "Novo pedido de orçamento: " + (d.titulo || "") + " (" + (d.nome || "") + ")",
      body: linhas.map(function (l) { return l[0] + ": " + (l[1] || "-"); }).join("\n") + "\n\nPlanilha: " + url,
      htmlBody: emailHtml_("novo pedido de orçamento", linhas, "Responda este e-mail para falar direto com a pessoa. · " + link),
      replyTo: d.email || AVISAR_EMAIL,
      name: "Site Formiguia"
    });
  } else {
    var l2 = [["Nota 0-10", d.nps + " (" + d._grupo + ")"], ["Por quê", d.motivo_nota], ["Qualidade", d.nota_qualidade], ["Comunicação", d.nota_comunicacao], ["Prazos", d.nota_prazos], ["Custo-benefício", d.nota_custo], ["Serviços", d.servicos], ["O que melhorar", d.melhorar], ["Depoimento", d.depoimento], ["Nome", d.nome], ["Livro", d.titulo]];
    MailApp.sendEmail({
      to: AVISAR_EMAIL,
      subject: "Nova avaliação: nota " + d.nps + " (" + d._grupo + ")",
      body: l2.map(function (l) { return l[0] + ": " + (l[1] || "-"); }).join("\n") + "\n\nPlanilha: " + url,
      htmlBody: emailHtml_("nova avaliação", l2, link),
      name: "Site Formiguia"
    });
  }
}

/* ================= E-mail para quem pediu orçamento ================= */

var RESPOSTA_ASSUNTO = {
  recibo: "Recebemos seu pedido de orçamento ✦ Formiguia Editorial",
  carta: "Seu livro chegou até a gente ✦",
  vitrine: "Pedido recebido! Enquanto isso, conheça alguns livros ✦"
};

function responderCliente_(d, modelo) {
  modelo = RESPOSTA_ASSUNTO[modelo] ? modelo : "recibo";
  MailApp.sendEmail({
    to: d.email,
    subject: RESPOSTA_ASSUNTO[modelo],
    body: respostaTexto_(d),
    htmlBody: respostaHtml_(modelo, d),
    replyTo: AVISAR_EMAIL,
    name: "Formiguia Editorial"
  });
}

/* Envia os três modelos para o e-mail da Formiguia, com dados de exemplo, para comparar no Gmail. */
function enviarPrevias() {
  var exemplo = { nome: "Ana Souza", email: AVISAR_EMAIL, titulo: "O jardim das horas", servicos: "Revisão e preparação, Capa, Diagramação", genero: "Romance" };
  Object.keys(RESPOSTA_ASSUNTO).forEach(function (m) {
    MailApp.sendEmail({ to: AVISAR_EMAIL, subject: "[Prévia " + m + "] " + RESPOSTA_ASSUNTO[m], body: respostaTexto_(exemplo), htmlBody: respostaHtml_(m, exemplo), name: "Formiguia Editorial" });
  });
}

function primeiroNome_(n) { return String(n || "").trim().split(/\s+/)[0] || "autor(a)"; }

function respostaTexto_(d) {
  return "Oi, " + primeiroNome_(d.nome) + "!\n\nRecebemos seu pedido de orçamento" + (d.titulo ? " para \"" + d.titulo + "\"" : "") +
    ". Vamos ler com carinho e responder por escrito, sem compromisso.\n\nSe quiser adiantar a conversa, fale com a gente no WhatsApp: https://wa.me/" + WHATSAPP +
    "\n\nFormiguia Editorial\n" + SITE;
}

function respostaHtml_(modelo, d) {
  var F = "font-family:'Trebuchet MS',Arial,Helvetica,sans-serif;";
  var nome = esc_(primeiroNome_(d.nome));
  var livro = d.titulo ? "<b>“" + esc_(d.titulo) + "”</b>" : "seu livro";
  var img = SITE + "/assets/img/email/";
  var zap = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent("Oi! Acabei de pedir um orçamento pelo site" + (d.titulo ? " (" + d.titulo + ")" : "") + ".");
  var botao = function (txt, href, fundo, cor) {
    return '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto"><tr><td style="background:' + fundo + ';border:2px solid #1a0d33;border-radius:12px;box-shadow:3px 3px 0 #1a0d33">' +
      '<a href="' + href + '" style="display:inline-block;padding:13px 22px;white-space:nowrap;' + F + 'font-size:15px;font-weight:bold;color:' + cor + ';text-decoration:none">' + txt + '</a></td></tr></table>';
  };
  var topo = '<tr><td style="background:#1a0d33;padding:18px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>' +
    '<td style="' + F + 'color:#ffffff;font-size:22px;font-weight:bold;letter-spacing:-0.5px">formiguia<span style="display:block;font-size:10px;letter-spacing:3px;color:#ecff8a">EDITORIAL</span></td>' +
    '<td align="right"><img src="' + img + 'formiga.png" width="34" alt="" style="display:block;border:0"></td></tr></table></td></tr>';
  var resumo = (d.titulo || d.servicos) ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7ecfc;border:2px solid #1a0d33;border-radius:14px;margin:22px 0"><tr><td style="padding:16px 20px;' + F + 'font-size:14px;color:#1a0d33;line-height:1.6">' +
    '<span style="font-size:11px;letter-spacing:2px;color:#5b23d1;font-weight:bold">SEU PEDIDO</span><br>' +
    (d.titulo ? "Livro: <b>" + esc_(d.titulo) + "</b><br>" : "") + (d.servicos ? "Serviços: " + esc_(d.servicos) : "") + '</td></tr></table>' : "";
  var rodape = '<tr><td style="padding:20px 28px;background:#ecc8f8;' + F + 'font-size:12px;color:#4a3a6b;line-height:1.6;text-align:center">' +
    'Formiguia Editorial · <a href="' + SITE + '" style="color:#5b23d1">formiguia.com.br</a> · <a href="' + INSTAGRAM + '" style="color:#5b23d1">@formiguia.editorial</a><br>' +
    'Você recebeu este e-mail porque pediu um orçamento no nosso site. É só responder para falar com a gente.</td></tr>';
  var miolo;

  if (modelo === "carta") {
    miolo = '<tr><td style="padding:34px 32px 8px;' + F + 'color:#1a0d33">' +
      '<p style="margin:0 0 6px;font-size:13px;letter-spacing:2px;color:#5b23d1;font-weight:bold">PEDIDO RECEBIDO</p>' +
      '<h1 style="margin:0 0 18px;font-size:30px;line-height:1.15;letter-spacing:-0.5px">Oi, ' + nome + '! Seu livro chegou até a gente <span style="color:#8c52ff">✦</span></h1>' +
      '<p style="margin:0 0 14px;font-size:16px;line-height:1.65">Que alegria receber ' + livro + '. Sabemos o quanto custa tirar uma história da gaveta, e queremos que você se sinta acompanhado(a) em cada passo daqui pra frente.</p>' +
      '<p style="margin:0 0 14px;font-size:16px;line-height:1.65">Agora a gente lê o que você mandou com calma e volta com um orçamento por escrito, explicando cada serviço. Sem compromisso, sem letras miúdas.</p>' +
      '<p style="margin:0 0 26px;font-size:16px;line-height:1.65">Se quiser contar mais sobre o livro antes disso, é só responder este e-mail.</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="vertical-align:middle;padding-right:14px"><img src="' + img + 'formiga.png" width="58" alt="" style="display:block;border:0"></td>' +
      '<td style="vertical-align:middle;' + F + 'font-size:15px;line-height:1.4"><b>Com carinho,</b><br>Equipe Formiguia</td></tr></table></td></tr>' +
      '<tr><td style="padding:26px 32px 34px">' + botao("Conversar no WhatsApp", zap, "#ecff8a", "#1a0d33") + '</td></tr>';
  } else if (modelo === "vitrine") {
    var capa = function (arq, alt) { return '<td width="33%" style="padding:0 6px" align="center"><a href="' + SITE + '/#livros"><img src="' + img + arq + '" width="150" alt="' + alt + '" style="display:block;width:100%;max-width:150px;height:auto;border:2px solid #1a0d33;border-radius:6px"></a></td>'; };
    miolo = '<tr><td style="padding:32px 32px 0;' + F + 'color:#1a0d33">' +
      '<h1 style="margin:0 0 14px;font-size:28px;line-height:1.15;letter-spacing:-0.5px">Pedido recebido, ' + nome + '! <span style="color:#8c52ff">✦</span></h1>' +
      '<p style="margin:0;font-size:16px;line-height:1.65">Obrigado por pensar na Formiguia para ' + livro + '. Vamos analisar seu material e responder com um orçamento por escrito.</p>' + resumo +
      '<p style="margin:0 0 4px;font-size:12px;letter-spacing:2px;color:#5b23d1;font-weight:bold">ENQUANTO ISSO</p>' +
      '<p style="margin:0 0 16px;font-size:20px;font-weight:bold;line-height:1.3">Alguns livros que saíram da gaveta com a gente</p></td></tr>' +
      '<tr><td style="padding:0 26px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>' +
      capa("capa-desagua-em-mim.jpg", "Deságua em Mim") + capa("capa-cravo-e-rosa.jpg", "Se eu fosse cravo e você rosa") + capa("capa-strandy-woody.jpg", "Strandy Woody") +
      '</tr></table></td></tr>' +
      '<tr><td style="padding:26px 32px 34px"><table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto"><tr><td style="padding:0 6px">' + botao("Ver todos os livros", SITE + "/#livros", "#8c52ff", "#ffffff") +
      '</td><td style="padding:0 6px">' + botao("WhatsApp", zap, "#ecff8a", "#1a0d33") + '</td></tr></table></td></tr>';
  } else {
    var passo = function (n, cor, tit, txt) {
      return '<tr><td width="44" style="vertical-align:top;padding:0 14px 16px 0"><div style="width:36px;height:36px;line-height:36px;text-align:center;border-radius:50%;background:' + cor + ';border:2px solid #1a0d33;' + F + 'font-weight:bold;font-size:16px;color:#1a0d33">' + n + '</div></td>' +
        '<td style="vertical-align:top;padding:0 0 16px;' + F + 'font-size:15px;line-height:1.55;color:#1a0d33"><b>' + tit + '</b><br><span style="color:#4a3a6b">' + txt + '</span></td></tr>';
    };
    miolo = '<tr><td style="padding:32px 32px 6px;' + F + 'color:#1a0d33">' +
      '<span style="display:inline-block;background:#ecff8a;border:2px solid #1a0d33;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:bold;letter-spacing:1px">✓ PEDIDO RECEBIDO</span>' +
      '<h1 style="margin:16px 0 12px;font-size:28px;line-height:1.15;letter-spacing:-0.5px">Obrigado, ' + nome + '!</h1>' +
      '<p style="margin:0;font-size:16px;line-height:1.65">Recebemos seu pedido de orçamento para ' + livro + '. Veja o que acontece agora:</p>' + resumo +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' +
      passo(1, "#ff8fde", "A gente lê seu material", "Olhamos com atenção o que você contou sobre o livro e os serviços que escolheu.") +
      passo(2, "#7fd8ff", "Você recebe um orçamento por escrito", "Com cada serviço explicado, o valor e o prazo. Se faltar alguma informação, a gente pergunta.") +
      passo(3, "#ecff8a", "Você decide, sem pressa", "Não há compromisso. Se fizer sentido, combinamos os próximos passos juntos.") +
      '</table></td></tr>' +
      '<tr><td style="padding:10px 32px 34px;' + F + 'text-align:center"><p style="margin:0 0 14px;font-size:14px;color:#4a3a6b">Ficou com alguma dúvida? Responda este e-mail ou chame a gente:</p>' + botao("Conversar no WhatsApp", zap, "#ecff8a", "#1a0d33") + '</td></tr>';
  }

  return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>' +
    '<body style="margin:0;padding:0;background:#ecc8f8"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ecc8f8"><tr><td align="center" style="padding:28px 12px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fffdf9;border:2px solid #1a0d33;border-radius:18px;overflow:hidden;box-shadow:6px 6px 0 #1a0d33">' +
    topo + miolo + rodape + '</table></td></tr></table></body></html>';
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
