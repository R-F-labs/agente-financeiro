# Configuração inicial

Há dois caminhos. Escolha pelo que o usuário trouxe na mensagem:

| O usuário... | Caminho |
|---|---|
| Mandou documentos, uma pergunta sobre gastos ou um pedido concreto ("quanto gastei com comida?", "registra esse extrato") | **Configuração expressa**: responder primeiro, configurar o resto depois |
| Pediu para configurar ("Configurar meu Agente Financeiro") ou ainda não trouxe nada | **Configuração completa**: as etapas 1 a 6 abaixo |

## Configuração expressa

O objetivo é entregar a resposta com os números conferidos pelo conector já na primeira conversa, sem fazer o usuário responder perfil e metas antes de ver valor.

1. **Uma pergunta só.** Leia o cabeçalho de cada documento (instituição, tipo, final da conta ou cartão, período) e peça uma confirmação única, neste espírito:

   > "Para responder com os números conferidos, vou guardar seus dados em `<suggestedDataDir>` e cadastrar a conta Santander (final 1234) e o cartão Nubank (final 5678) que aparecem nos arquivos. Posso? Se preferir outra pasta, me diga qual (uma pasta do Google Drive ou OneDrive deixa uma cópia na nuvem)."

2. **Com o "sim":**
   - `setup_workspace` com a pasta confirmada;
   - `upsert_account` para cada conta dos documentos (apelido curto, só os 4 últimos dígitos, `tolerance_cents: 5` para cartões);
   - registre cada documento seguindo `leitura-de-documentos.md`.
3. **Categorize só o que a pergunta precisa.** Se a pergunta for sobre uma categoria ("comida", "transporte"), sugira categoria apenas para os lançamentos sem categoria que podem pertencer a ela, mostre a lista curta e confirme com o usuário em bloco (`categorize_transactions`, `source: "user"`). O restante fica sem categoria para depois; avise quantos são.
4. **Responda pelas ferramentas** (`list_transactions` com o campo `sum`, `get_month_summary`), seguindo "Como responder" no `SKILL.md`.
5. **No fim, em uma linha**, ofereça completar a configuração quando o usuário quiser: perfil, metas e revisão das categorias. Leva uns 10 minutos e só é necessária para o fechamento mensal e a análise de investimentos.
6. Na mesma conversa ou na próxima, ofereça ligar a atualização automática (seção "Atualização automática" abaixo).

Se o usuário recusar a pasta e não quiser configurar agora, explique em uma frase que sem isso nada fica registrado e ofereça a leitura avulsa (`instalacao-do-node.md`, seção 9) como último recurso, com os avisos daquela seção.

Nunca some valores por conta própria quando o conector estiver disponível, mesmo antes da configuração.

## Configuração completa

Conduza como uma conversa curta, uma etapa por vez. Não peça tudo de uma vez. Pule as etapas que a configuração expressa já cobriu (pasta, contas, documentos já registrados).

## 1. Pasta de dados

1. Explique em uma frase: os dados ficam numa pasta do computador do usuário; nada vai para servidores.
2. Pergunte onde guardar. Sugira o `suggestedDataDir` retornado por `get_status` e recomende uma pasta dentro do Google Drive, OneDrive ou iCloud Drive: assim há cópia na nuvem e as planilhas podem ser abertas no celular.
3. Chame `setup_workspace` com o caminho completo escolhido.
4. Informe onde ficam a base, os backups, a pasta de planilhas e a pasta `entrada` (onde o usuário pode deixar extratos e faturas, inclusive os protegidos por senha).

Se o agente já estiver configurado em outra pasta, `setup_workspace` pede confirmação antes de trocar. Os dados da pasta antiga não são apagados nem movidos.

Se o usuário já usou o agente antes e reinstalou o plugin, aponte `setup_workspace` para a mesma pasta: os dados existentes são reaproveitados.

## 2. Perfil

Pergunte e registre com `update_profile`:

- Nome completo como aparece nos extratos (usado para reconhecer transferências entre as próprias contas).
- Dia do mês para o fechamento (1 a 28).
- Perfil de investidor: conservador, moderado ou arrojado. Se o usuário não souber, faça 2 ou 3 perguntas simples sobre reação a perdas e prazo e sugira um perfil, deixando a decisão com ele.
- Horizonte de investimento em anos.
- Quantos meses de despesas a reserva de emergência deve cobrir (sugestão comum: 6).
- Restrições (ex.: "não quero ações").
- Limite de alerta de gastos: avisar quando uma categoria passar X% da média (sugestão: 30%).
- Opcional: token gratuito da brapi.dev para cotações de ações e FIIs.

## 3. Contas

Para cada banco, cartão e corretora, chame `upsert_account`:

- `checking` para conta corrente, `savings` para poupança, `credit_card` para cartão, `investment` para corretora.
- Apelido curto e claro ("Santander conta", "Nubank cartão").
- Apenas os 4 últimos dígitos.
- Cartões com mais de um final (físico e virtual): informe todos em `card_last4s`.
- Faturas de cartão: `tolerance_cents: 5` (as administradoras arredondam IOF e juros linha a linha).

## 4. Categorias

As categorias padrão já foram criadas. Mostre os grupos com `list_categories` e pergunte se o usuário quer ajustar algo. Crie ou renomeie com `upsert_category`.

## 5. Metas

Para cada meta: nome, valor alvo, prazo, quanto já tem guardado e prioridade (`upsert_goal`). Se o usuário não tiver metas, sugira começar pela reserva de emergência.

## 6. Primeiro documento

Peça o extrato mais recente de cada conta e siga `leitura-de-documentos.md`. Se algum documento tiver senha, o usuário pode escrever a senha junto com o pedido (veja `documentos-protegidos.md`). Explique que extratos com períodos sobrepostos podem ser enviados sem problema: o agente ignora lançamentos repetidos.

## 7. Encerrar

Ao terminar, resuma o que foi configurado em uma lista curta e ofereça ligar a atualização automática, seguindo a seção abaixo.

## Atualização automática

O plugin recebe correções e melhorias. Sem a atualização automática, o usuário continua na versão instalada até atualizar à mão. Ofereça uma vez, em duas ou três frases: o que é, por que vale a pena e que leva um minuto. Se ele recusar, não volte ao assunto.

### Claude Code

1. **Ligar a atualização do catálogo.** Só o usuário faz isso: peça para ele digitar `/plugin`, abrir a aba **Marketplaces**, escolher `agente-financeiro` e ligar o **auto-update**. Não edite arquivos de configuração do Claude para isso.
2. **Acesso ao GitHub sem senha.** O repositório é privado e a verificação roda em segundo plano, sem poder pedir senha. Se não conseguir acessar, ela falha em silêncio e o usuário fica na versão antiga. Para evitar isso:
   - Rode `gh auth status`.
   - Se o comando `gh` não existir, explique que é a ferramenta oficial do GitHub para o terminal e oriente a instalação em https://cli.github.com (no Windows, `winget install --id GitHub.cli -e` funciona; avise antes e peça autorização, como no `instalacao-do-node.md`).
   - Se não estiver logado, peça ao usuário para rodar ele mesmo `gh auth login` (o login abre o navegador e é dele; não peça nem digite senhas ou códigos).
   - Logado, proponha `gh auth setup-git` e explique: faz o git usar o login do `gh` para acessar o GitHub, inclusive na verificação em segundo plano. Rode só com o "sim" do usuário.
3. **Como fica:** a verificação acontece alguns minutos depois da primeira mensagem de cada sessão. Quando houver versão nova, aparece "Plugin updated… Run /reload-plugins": `/reload-plugins` aplica na hora; senão, a nova versão entra na próxima vez que o Claude abrir.

Se o usuário tiver `DISABLE_AUTOUPDATER` ou `DISABLE_UPDATES` no ambiente, a atualização de plugins fica desligada; ela volta com `FORCE_AUTOUPDATE_PLUGINS=1`. Só mencione se a atualização não acontecer.

### Aplicativo Claude (Cowork)

Oriente a conferir em Personalizar → Plugins se há atualização do Agente Financeiro, de vez em quando ou quando avisarmos de uma versão nova. Não afirme que ela acontece sozinha.
