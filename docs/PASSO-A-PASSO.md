# Formiguia no ar: passo a passo

O site está no repositório **github.com/rafaelescobardd/formiguia-site** (privado por enquanto). No dia de publicar: deixar o repositório público, ligar o GitHub Pages (Settings → Pages → branch `main`, pasta `/ (root)`) e preencher o domínio `formiguia.com.br`. Depois disso faltam três coisas:

1. **Domínio:** apontar o `formiguia.com.br` para o GitHub no registro.br. Leva uns 10 minutos.
2. **Formulários:** criar a planilha que recebe os pedidos e as avaliações. Leva uns 15 minutos, na conta Google da Formiguia.
3. **HTTPS:** ligar o cadeado no GitHub, depois que o domínio funcionar.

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

A planilha tem três abas:
- **Orçamentos:** data, nome, e-mail, WhatsApp, livro, gênero, páginas, serviços, sinopse e uma coluna **Situação** para vocês marcarem (Novo, Respondido, Fechado…).
- **Avaliações:** nota de 0 a 10, o grupo calculado automaticamente (Promotor, Neutro ou Detrator), notas de 1 a 5 por aspecto, comentários e se a pessoa autoriza o depoimento.
- **Resumo:** número de respostas, **NPS** e médias. Atualiza sozinho.

Enquanto esta parte não estiver pronta, o site continua funcionando: ao enviar o formulário, a pessoa vê um botão para mandar tudo pelo WhatsApp.

### Montar (fazer logado na conta Google da Formiguia)

1. Acesse **sheets.new** e dê o nome **Formiguia – Site** à planilha.
2. No menu, clique em **Extensões**, depois em **Apps Script**.
3. Apague o que estiver no editor. Cole todo o conteúdo do arquivo [`backend/Code.gs`](../backend/Code.gs) e clique no ícone de disquete para **salvar**.
4. Na barra de cima, escolha a função **`configurar`** e clique em **Executar**.
   - O Google pede autorização. Escolha a conta da Formiguia.
   - Se aparecer "O Google não verificou este app", clique em **Avançado** e depois em **Acessar (não seguro)**. O aviso é normal: o script é de vocês mesmos.
   - Permita os acessos (planilha e envio de e-mail).
   - Volte à planilha: as abas **Orçamentos**, **Avaliações** e **Resumo** foram criadas.
5. No Apps Script, clique em **Implantar**, depois em **Nova implantação**.
   - Clique na engrenagem ao lado de "Selecionar tipo" e escolha **App da Web**.
   - **Executar como:** Eu (contatoformiguia@gmail.com).
   - **Quem pode acessar:** Qualquer pessoa.
   - Clique em **Implantar** e **copie o URL do app da Web**. Ele termina em `/exec`.
6. Coloque esse endereço no site:
   - **Opção fácil:** me mande o endereço e eu atualizo.
   - **Opção manual:** no GitHub, abra `assets/js/config.js` e clique no lápis (✏️). Cole o endereço entre as aspas de `endpoint: ""`, assim: `endpoint: "https://script.google.com/macros/s/…/exec"`. Depois clique em **Commit changes**. O site se atualiza em cerca de 1 minuto.
7. **Teste:** envie um pedido de orçamento de mentira pelo site. Confira se a linha apareceu na planilha e se o e-mail chegou. Depois apague a linha de teste.

**Se mudar o código depois:** use **Implantar** → **Gerenciar implantações** → lápis → **Versão: Nova versão** → **Implantar**. Assim o endereço continua o mesmo. Se você criar uma *nova implantação*, o endereço muda e precisa ser atualizado no `config.js`.

O Gmail gratuito envia até 100 e-mails por dia por script. É bem mais do que o site deve receber.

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
