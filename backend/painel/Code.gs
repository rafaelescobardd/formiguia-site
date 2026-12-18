/**
 * Formiguia Editorial — Painel interno (só a conta da Formiguia abre).
 * Lê a planilha dos formulários do site e mostra números, gráficos, pedidos e avaliações.
 * Abre pelo menu "✦ Formiguia → Abrir painel" da planilha (projeto ligado à planilha).
 * Também pode ser publicado como App da Web: Executar como "Eu", acesso "Somente eu".
 */
var PLANILHA_ID = "1pYWfOzo1zegvwCR1obbZ557tJLGSgT1qvKA03lRdUU0";
var LINHA_CABECALHO = 3;
var SITUACOES = ["Novo", "Em conversa", "Orçamento enviado", "Fechado", "Não seguiu"];

/* Menu "Formiguia" dentro da planilha: abre o painel numa janela por cima dela.
   Assim ele usa a mesma conta que abriu a planilha (bom para quem tem várias contas Google). */
function onOpen() {
  SpreadsheetApp.getUi().createMenu("✦ Formiguia").addItem("Abrir painel", "abrirPainel").addToUi();
}

function abrirPainel() {
  var t = HtmlService.createTemplateFromFile("Painel");
  t.modo = "planilha";
  /* Os dados vão junto com a janela: com várias contas Google logadas, o painel
     não consegue chamar o servidor depois de aberto (erro PERMISSION_DENIED). */
  t.dadosB64 = Utilities.base64Encode(JSON.stringify(getDados()), Utilities.Charset.UTF_8);
  var html = t.evaluate().setWidth(1500).setHeight(900);
  SpreadsheetApp.getUi().showModalDialog(html, "Painel · Formiguia Editorial");
}

function doGet() {
  var t = HtmlService.createTemplateFromFile("Painel");
  t.modo = "web";
  t.dadosB64 = "";
  return t.evaluate()
    .setTitle("Painel · Formiguia Editorial")
    .addMetaTag("viewport", "width=device-width, initial-scale=1")
    .setFaviconUrl("https://formiguia.com.br/assets/img/favicon.png");
}

function linhas_(nomeAba, nCols) {
  var aba = SpreadsheetApp.openById(PLANILHA_ID).getSheetByName(nomeAba);
  if (!aba) return [];
  var ultima = aba.getLastRow();
  if (ultima <= LINHA_CABECALHO) return [];
  var v = aba.getRange(LINHA_CABECALHO + 1, 1, ultima - LINHA_CABECALHO, nCols).getValues();
  var out = [];
  for (var i = 0; i < v.length; i++) if (v[i][0] !== "" || v[i][1] !== "") out.push({ linha: LINHA_CABECALHO + 1 + i, v: v[i] });
  return out;
}

function data_(x) { return x instanceof Date ? x.getTime() : (x ? new Date(x).getTime() || null : null); }

function getDados() {
  var orc = linhas_("Orçamentos", 12).map(function (r) {
    var v = r.v;
    return { linha: r.linha, data: data_(v[0]), nome: String(v[1]), email: String(v[2]), whatsapp: String(v[3]), titulo: String(v[4]), genero: String(v[5]),
      paginas: v[6] === "" ? "" : String(v[6]), servicos: String(v[7]), sinopse: String(v[8]), situacao: String(v[10] || "Novo"), anotacoes: String(v[11]) };
  });
  var ava = linhas_("Avaliações", 13).map(function (r) {
    var v = r.v, n = function (x) { return x === "" || isNaN(Number(x)) ? null : Number(x); };
    return { data: data_(v[0]), nps: n(v[1]), grupo: String(v[2]), motivo: String(v[3]), qualidade: n(v[4]), comunicacao: n(v[5]), prazos: n(v[6]), custo: n(v[7]),
      servicos: String(v[8]), melhorar: String(v[9]), depoimento: String(v[10]), nome: String(v[11]), titulo: String(v[12]) };
  });
  return { orcamentos: orc, avaliacoes: ava, situacoes: SITUACOES, planilha: "https://docs.google.com/spreadsheets/d/" + PLANILHA_ID + "/edit", agora: Date.now() };
}

/* Muda a situação ou as anotações de um pedido direto do painel. */
function salvarPedido(linha, situacao, anotacoes) {
  linha = Number(linha);
  if (!(linha > LINHA_CABECALHO)) throw new Error("linha inválida");
  var aba = SpreadsheetApp.openById(PLANILHA_ID).getSheetByName("Orçamentos");
  if (situacao !== null && situacao !== undefined) {
    if (SITUACOES.indexOf(situacao) < 0) throw new Error("situação inválida");
    aba.getRange(linha, 11).setValue(situacao);
  }
  if (anotacoes !== null && anotacoes !== undefined) aba.getRange(linha, 12).setValue(String(anotacoes).slice(0, 5000));
  return true;
}
