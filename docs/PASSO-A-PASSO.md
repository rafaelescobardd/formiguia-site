# Formiguia no ar: passo a passo

O site está no ar em **formiguia.com.br**, servido pelo GitHub Pages a partir do repositório público **github.com/rafaelescobardd/formiguia-site** (branch `main`, pasta raiz).

Situação em 18/12/2026:

1. **Domínio:** ✅ feito. As entradas de DNS estão no registro.br e já respondem.
2. **Formulários:** ✅ feito. Planilha, e-mails de aviso e app da Web publicados na conta da Formiguia, testados pelo site.
3. **HTTPS:** ⏳ esperando o GitHub gerar o certificado (até 24 h depois que o DNS funcionou). Veja a parte 3.
4. **E-mail automático para quem pede orçamento:** ✅ ligado, com o modelo **carta**. Veja a parte 2.

---

## Parte 1. Domínio no registro.br

Hoje o `formiguia.com.br` usa o DNS do próprio registro.br (`a.auto.dns.br` e `b.auto.dns.br`) e a zona está vazia. É só criar as entradas abaixo.

1. Entre em **registro.br** e abra o domínio **formiguia.com.br**.
2. Na seção **DNS** (onde aparece "Você está utilizando os servidores DNS do Registro.br"), clique em **Configurar zona DNS**.
   - Se aparecer o aviso "servidores DNS em transição", tudo bem: ele só diz que ainda não dá para trocar para servidores **externos**. A zona do próprio registro.br pode ser editada normalmente.
3. Crie estas **9 entradas** com **Nova entrada** ou **Adicionar entrada**:

| Tipo  | Nome (deixe vazio = domínio raiz) | Valor |
|-------|-----------------------------------|-------|
| A     | *(vazio)* | `185.199.108.153` |
| A     | *(vazio)* | `185.199.109.153` |
| A     | *(vazio)* | `185.199.110.153` |
| A     | *(vazio)* | `185.199.111.153` |
| AAAA  | *(vazio)* | `2606:50c0:8000::153` |
| AAAA  | *(vazio)* | `2606:50c0:8001::153` |
| AAAA  | *(vazio)* | `2606:50c0:8002::153` |
| AAAA  | *(vazio)* | `2606:50c0:8003::153` |
| CNAME | `www`     | `rafaelescobardd.github.io` |

Atenção:
- No CNAME vai **só** `rafaelescobardd.github.io`, sem `/formiguia-site`.
- Se o painel pedir ponto final, use `rafaelescobardd.github.io.`.
- **Não** crie entrada com `*` (curinga). O GitHub desaconselha.
- Se um dia a Formiguia quiser e-mail com o domínio (ex.: contato@formiguia.com.br), as entradas MX entram nessa mesma zona sem atrapalhar o site.

4. **Salve** a zona. O registro.br costuma publicar em minutos, mas pode levar até 24 horas.

### Conferir se funcionou

No PowerShell do Windows:

```powershell
Resolve-DnsName formiguia.com.br -Type A -Server 8.8.8.8
```

```powershell
Resolve-DnsName www.formiguia.com.br -Server 8.8.8.8
```

O primeiro deve mostrar os quatro IPs `185.199.x.153`. O segundo deve mostrar `rafaelescobardd.github.io`.

### Proteger o domínio (recomendado)

Isso impede que outra conta do GitHub use o `formiguia.com.br` se o repositório for apagado um dia.

1. No GitHub, clique na sua foto, depois em **Settings**, depois em **Pages**. É a página do seu perfil, não a do repositório.
2. Clique em **Add a domain**, digite `formiguia.com.br` e confirme.
3. O GitHub mostra uma entrada **TXT**, com um nome parecido com `_github-pages-challenge-rafaelescobardd` e um código.
4. No registro.br, crie essa entrada TXT na mesma zona:
   - Nome: `_github-pages-challenge-rafaelescobardd`. Copie exatamente o que o GitHub mostrar.
   - Valor: o código.
5. Volte ao GitHub e clique em **Verify**. Pode levar alguns minutos. Depois **não apague** essa entrada TXT.

---

## Parte 2. Formulários → planilha + e-mail

### Para onde vão os dados

Quem pede orçamento ou responde à pesquisa gera uma **linha numa planilha do Google**, na conta da Formiguia. Ao mesmo tempo chega um **e-mail para contatoformiguia@gmail.com**.

- No e-mail de orçamento, é só clicar em **Responder** para escrever direto para a pessoa.
- Só a Formiguia tem acesso à planilha. Nada fica guardado no GitHub.

A planilha **Formiguia · Site (orçamentos e avaliações)** fica no Google Drive da conta contatoformiguia@gmail.com, com as cores e fontes da marca. Ela tem três abas:
- **Painel:** pedidos no total e no mês, quantos estão em cada situação, taxa de fechamento, NPS e médias da pesquisa. Atualiza sozinho.
- **Avaliações:** nota de 0 a 10, o grupo calculado automaticamente (Promotor, Neutro ou Detrator), notas de 1 a 5 por aspecto, comentários e se a pessoa autoriza o depoimento.
- **Orçamentos:** data, nome, e-mail, WhatsApp, livro, gênero, páginas, serviços, sinopse, uma coluna **Situação** com lista colorida (Novo, Em conversa, Orçamento enviado, Fechado, Não seguiu) e uma coluna livre de **Anotações**.

Não apague as linhas 1 a 3 de cada aba (título e cabeçalho). Para limpar um pedido de teste, selecione as células e aperte Delete.

### Onde fica o código

O código está em [`backend/Code.gs`](../backend/Code.gs) e num projeto do Apps Script chamado **Formiguia - Formulários do site**, na mesma conta (script.google.com → Meus projetos). O projeto abre a planilha pelo ID que está no começo do código e já está publicado como **app da Web** (executa como a Formiguia, acesso de qualquer pessoa). O endereço que termina em `/exec` está em `assets/js/config.js`.

Funções que dá para rodar no editor (escolha na barra de cima e clique em **Executar**):
- `configurar`: refaz a formatação das abas e o Painel. Não apaga dados.
- `testar`: manda um pedido e uma avaliação de mentira. Apague as linhas depois.
- `enviarPrevias`: manda os três modelos do e-mail automático para contatoformiguia@gmail.com, para ver como ficam no Gmail.

### E-mail automático para quem pede orçamento

Quando ligado, quem pede orçamento recebe na hora um e-mail com a cara da Formiguia, confirmando o pedido. Há três modelos (as prévias estão no Artifact, aba **E-mails**):
- **recibo:** confirma o pedido e explica os três próximos passos;
- **carta:** texto mais pessoal, assinado pela equipe;
- **vitrine:** confirma e mostra três livros feitos pela Formiguia.

Está ligado com o modelo **carta**. Para desligar, no começo do código troque `var RESPOSTA_AUTOMATICA = true;` por `false`. Para trocar de modelo, mude `MODELO_RESPOSTA` para `"recibo"` ou `"vitrine"`. Os textos ficam na função `respostaHtml_`. Depois salve e publique uma nova versão (abaixo).

**Se mudar o código:** **Implantar** → **Gerenciar implantações** → lápis → **Versão: Nova versão** → **Implantar**. Assim o endereço continua o mesmo. Se você criar uma *nova implantação*, o endereço muda e precisa ser atualizado no `config.js`.

O Gmail gratuito envia até 100 e-mails por dia por script. Cada pedido gasta 1 (aviso) ou 2 (aviso + resposta automática). É bem mais do que o site deve receber.

Se o app da Web parar de responder, o site não perde pedidos: a pessoa vê um botão para mandar tudo pelo WhatsApp.

### Painel interno

Além da planilha, a Formiguia tem um **painel só dela**: uma página com os números do período, gráficos de pedidos por mês, situação de cada pedido, serviços e gêneros mais pedidos, NPS, notas por aspecto, comentários e depoimentos autorizados.

- **Como abrir:** na planilha, menu **✦ Formiguia → Abrir painel**. Ele abre numa janela por cima da planilha, usando a mesma conta que abriu a planilha, então funciona mesmo com várias contas Google logadas no navegador. O código fica no projeto **Formiguia - Painel na planilha** (Extensões → Apps Script, dentro da planilha), copiado de [`backend/painel/`](../backend/painel/).
- Também existe um endereço próprio (projeto **Formiguia - Painel interno**, acesso **Somente eu**), mas ele só abre quando a conta da Formiguia é a primeira conta logada no navegador.
- Aberto pela planilha, o painel é **só para ver**: a situação e as anotações de cada pedido se mudam nas colunas **Situação** e **Anotações** da aba Orçamentos. Para ver os números atualizados, feche e abra o painel de novo. (Com várias contas Google logadas, o Google não deixa o painel falar com a planilha depois de aberto, por isso os dados vão junto quando ele abre.)
- A planilha continua sendo o arquivo de verdade. O painel só lê e escreve nela.

### Para o e-mail automático não cair no spam

O e-mail sai de uma conta @gmail.com gratuita, então os provedores de e-mail tratam com mais desconfiança. O que já foi feito: assunto simples com o título do livro, só uma imagem, versão em texto puro junto, e a mensagem de sucesso do site pede para a pessoa conferir o spam. O que ajuda com o tempo: quando alguém responde ou marca "não é spam", o Gmail aprende. A solução definitiva é um e-mail no próprio domínio (por exemplo contato@formiguia.com.br, com Google Workspace ou Zoho), com as entradas SPF, DKIM e DMARC no registro.br.

---

## Parte 3. HTTPS (cadeado)

1. Depois que `formiguia.com.br` abrir o site, vá ao repositório no GitHub: **Settings**, depois **Pages**.
2. Em **Custom domain** deve aparecer `formiguia.com.br` com a mensagem "DNS check successful".
3. Marque **Enforce HTTPS**.
   - Se a opção estiver cinza, o GitHub ainda está gerando o certificado. Isso pode levar até 24 horas depois que o DNS propagar. Volte mais tarde.

---

## Pesquisa de satisfação: como usar

- **Link fixo:** **https://formiguia.com.br/avaliacao**
- No site ela também aparece numa faixa antes do rodapé ("Já publicou com a Formiguia?") e no menu do rodapé.
- **Fora do site:** envie o link pelo WhatsApp ou e-mail quando entregar um trabalho. Mensagem sugerida:

  > Oi, [nome]! Seu livro ficou lindo, foi um prazer fazer parte disso ✦ Se puder, conta pra gente como foi a experiência? Leva 2 minutinhos: https://formiguia.com.br/avaliacao

- Também vale colocar o link nos destaques do Instagram ou num QR code no marca-páginas.
- **Como ler o NPS** (na aba Resumo):
  - Notas 9 e 10 são **promotores**; 7 e 8, **neutros**; 0 a 6, **detratores**.
  - NPS = % de promotores − % de detratores. Vai de −100 a 100.
  - Com poucas respostas o número oscila muito. Dê mais atenção aos comentários até juntar umas 30 respostas.
- **Depoimentos:** só publiquem no site comentários de quem marcou "Sim, com meu nome" ou "Sim, sem meu nome".

---

## LGPD: o que já está feito e o que é com vocês

Já está no site:
- Caixa de consentimento obrigatória no orçamento, com link para a página de privacidade.
- A política de privacidade em **/privacidade**.
- A pesquisa não exige nome.
- Nenhum cookie de rastreamento.

É com vocês:
- **Apagar pedidos antigos:** pedidos que não viraram projeto devem ser apagados em até 12 meses. A política promete isso.
- **Pedidos de apagar dados:** se alguém pedir para apagar os próprios dados, apaguem a linha da planilha e o e-mail.
- **Razão social e CNPJ:** se a Formiguia tiver, acrescente na política. Há um comentário marcando o lugar em `privacidade.html`.

---

## Como editar o site depois

- **Textos pequenos:** no GitHub, abra o arquivo (`index.html`), clique no lápis, edite e clique em **Commit changes**. O site atualiza em cerca de 1 minuto.
- **Novos livros no portfólio:** coloque a capa em `.webp` dentro de `assets/img/`, copie um bloco `<li class="book">` em `index.html` e troque título, autor e cores.
- **O site antigo do Canva:** quando o novo estiver no ar, atualizem o link na bio do Instagram para **formiguia.com.br**.

### Trocar o livro da faixa de lançamento

A faixa fica em `index.html`, na seção `id="lancamento"`, logo depois da abertura. Para destacar outro livro:
1. Troque a capa em `assets/img/capa-cancao-das-harpias.webp` (ou crie outro arquivo e ajuste o `src`) e o fundo desfocado `assets/img/cancao-fundo.webp`.
2. No HTML, troque título, autora, sinopse, link da Amazon, as seis cores da paleta e o crédito da capa.
3. As cores da faixa (fundo, texto, dourado) ficam no começo do bloco `.launch` em `assets/css/site.css`. Mude para a paleta do novo livro.
4. Se o título pedir outra fonte, troque `Cinzel` na regra `.launch__title` e no link das fontes do Google no `<head>`.
