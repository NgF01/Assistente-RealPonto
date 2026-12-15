# Assistente Escala 5x2 (RealPonto) – guia para o Claude Code

Ferramenta self-service em **um único HTML** (JS puro, PT-BR). O cliente define horários e funcionários da redução de jornada 5x2 (EC 141/2026: 44h para 42h) e o arquivo gera um Excel (abas Cliente, Horários criados, Funcionários) e um CSV de importação, que o suporte replica em RHiD, iPonto Plus, Secullum Ponto Offline ou Secullum RH.

Prioridade: correção e estabilidade (o resultado vira cadastro de ponto e folha).

## Arquivos
- `Escala_5x2_fonte.html`: código-fonte editável (sem PDFs, cerca de 200 KB).
- `build_embed.py`: incorpora os 4 PDFs de apoio em base64 (`pdfd-rhid|iponto|sof|srh`) e grava o HTML final (cerca de 29,6 MB com os PDFs atuais de `pdfs/`, 22 MB).
  - Uso: `python3 build_embed.py [fonte.html] [saida.html] [pasta_dos_pdfs]`. Padrões: o fonte, `dist/Escala_5x2_Assistente_RealPonto.html` e `pdfs/`.
  - Para com mensagem clara se faltar PDF. Contém asserts de strings exatas do fonte: se mudar esses trechos, atualize o script.
- `tests/`: suíte reutilizável (veja Testes). `shots/`, `dist/` e `tests/out/` são gerados e ficam fora do git.
- `CORRECOES.md`: problema, causa, correção, teste e resultado de cada item corrigido. `AUDITORIA.md`: auditoria inicial.
- `ENTREGA.md`: relatório da entrega. Traz o que mudou com os commits, o resultado da suíte no fonte e no build, o que não tem teste e as pendências.

## Arquitetura
- Estado global `S` salvo em `localStorage['e52b']`:
  - `emp{empresa,resp,contato,inicio,sis,bh,bhok,ac,obs}`, `vig`, `hor[]`, `fun[{mat,nome,h}]`;
  - `act` (aba escolhida na etapa Horários), `max`, `done`, `fname`, `gsig` (assinatura dos dados na última geração: se mudarem, `done` volta a 0 e o Conferir pede para gerar de novo);
  - `ana`: e-mail do analista escolhido no checklist (vazio ou um de `ANL`). Fica fora do `dsig`, porque é escolhido depois de gerar.
- Leitura: `normS()` normaliza estados antigos ou corrompidos (tipos, dias, ids repetidos, `ov`). Se precisou corrigir algo, guarda o texto original em `localStorage['e52b_bak']`. Falha ao gravar mostra o aviso `#svw`.
- Horário:
  - campos: `{fin,pg,id,apelido,ent,p1,p2,sai,semPausa,almoco('Livre'|'Compensado'),fech,tolE,tolF,limE,limF,art58,hx,hx1,hx2,vig,vigP,dias[7]('T'|'F'|'E'),folga('fixas'|'rotativas'),ov{dia:{ent,p1,p2,sai}},dv[7]{ent,p1,p2,sai}}`;
  - `dv` é a grade digitada do passo 1 (colunas Entrada 1, Saída 1, Entrada 2 e Saída 2). `ent/p1/p2/sai`, `ov` e `semPausa` saem dela em `dvSync(h)`: o padrão é o 1º dia de Trabalho, `ov` guarda os dias diferentes e sem pausa quer dizer nenhum dia com Entrada 2 nem Saída 2. Mude a grade sempre por `dv` e `dvSync`, nunca escrevendo em `ent/p1/p2/sai/ov`;
  - `ov` guarda horário diferente por dia;
  - `vigP` marca data própria (senão a vigência segue `emp.inicio`);
  - `art58` (padrão travado) usa a tolerância CLT 5/5 por marcação e 10/10 por dia.
- 3 etapas (Empresa, Horários, Conferir): seções `#s0 #s1 #s2`, containers `#c0 #c1 #c2`.
  - `rs(i)` redesenha (é um invólucro de `rs0(i)` que preserva o foco de quem usa teclado).
  - Wizard por horário: Grade, Configuração, Funcionários.
  - Horários em abas (`hTabs`: `#htl` com `role=tablist`, painel `#hp`). Só o horário escolhido (`S.act`, via `selIdx()`) aparece: concluído com o resumo (`sumRow`), pendente com o assistente (`card`). "+ Adicionar outro horário" (`#ah`) fica no fim da faixa. Ao mudar as abas, rode `t_30`.
  - Passo 1: só a grade (`pv_d`; no celular, `pv_m`, em cartões, com a legenda da coluna em cada campo, `.dtl`), cada dia digitado. Barra acima dela (`.gbar`): modelo pronto e "Limpar a grade" (`clr`). Coluna Ações: ↓ (`cpb`), ✕ (`fol`) e + (`trb`); no celular, "copiar para todos" (`cpd`). Embaixo, só o total (com `cmpT`), o aviso de limite e os avisos quando acontecem. Um estado antigo vira grade em `dvFrom`, e `dv` fica fora do `dsig`. Ao mudar o passo 1, rode `t_29` e `t_32`.
  - Passo 2: lista de configurações (`.cfg`, uma linha `.cfr` por configuração, com o valor atual e "Mudar"). `CFO` guarda a linha aberta (uma por vez). A pausa vem da grade: só Entrada 1 e Saída 1 quer dizer sem pausa. "Sem pausa" leva a saída final para a Saída 1; "Com pausa" leva a saída para a Saída 2 e pede a pausa. "Mudar" chama `toCfg`, que rola a tela até a linha aberta ficar inteira entre o cabeçalho fixo e os botões. Ao mudar o passo 2, rode `t_29` e `t_31`.
  - Os botões do assistente (`.wb`) ficam presos no pé da tela. `toCard(w)` rola até o cartão, logo abaixo do cabeçalho fixo `.stw`. Usa `offsetTop`, que ignora a animação de entrada, e espera dois quadros, porque os seletores `.cs` são redesenhados num `requestAnimationFrame`.
- Responsivo no mesmo arquivo: `MQ=matchMedia('(max-width:820px)')`.
  - `nav/show/pv` despacham para `*_d` (desktop) e `*_m` (mobile).
  - `mqc()` só redesenha quando o modo muda de fato, e nunca durante a impressão (`PRN`).
- Campos de hora: `<input type=text data-tm>` com teclado numérico, nunca `type=time` (sem risco de AM/PM).
  - `ptm()` aceita 8, 0800, 8:00, 8h30 e devolve `HH:MM`.
  - Máscara: enquanto se digita no fim do campo, `tmFmt()` (via `tmMask()`) já mostra a hora: 8 vira "08:" e 0830 vira "08:30". O 5º dígito é recusado. Letras como pm, ponto e vírgula ficam como foram digitados. Apagar e editar no meio não são formatados.
  - Enquanto se digita, grava quando o texto já é hora válida ("08:" vale 08:00). Ao sair ou com Enter, `tmCommit()` normaliza.
  - Inválida esvazia o campo, com a mensagem `TMSG` ao lado. Enter na grade desce para o próximo dia.
- Campos de data (início da escala e data própria do horário): `<input type=text data-tm="d">` (`dtA`), no mesmo mecanismo dos de hora.
  - `pdt()` aceita 16/12/2026, 16122026, 16-12-2026, 1/2/2027 e 2026-12-16 e devolve ISO. Ano com 2 dígitos vira 20aa só ao sair. Aceita de 2000 a 2099, só dia que existe.
  - `dtFmt()` põe as barras enquanto se digita. O estado fica em ISO; o campo mostra dd/mm/aaaa (`dt`), em qualquer idioma do navegador.
  - Data própria do horário vazia ou inválida volta a seguir a data da empresa.
- Controles:
  - seletor customizado `.cs` (ignorado em pointer:coarse), com ARIA listbox e teclado:
    - entra sozinho em todo `<select>` novo;
    - ao abrir a lista, `raise` sobe o `z-index` dos elementos acima dele e para em `SECTION`, `MAIN`, `.mb2` e `.fimw`;
    - Escape com a lista aberta fecha só a lista, não o diálogo em volta;
  - confirmações usam `askC()` (não usar `confirm()`/`alert()`/`prompt()`: bloqueados em visualizadores);
  - modais (`askC`, `#fim`, `#mat`, `#intro`) são diálogos: o foco entra, Tab fica preso, Escape fecha e o foco volta.
- XLSX escrito à mão (CRC32 + zip; `xesc()` remove caracteres inválidos para XML; linha até 409). Leitor de xlsx via `DecompressionStream('deflate-raw')`.
  - Fontes e estilos em `XFO`/`XXF` (a posição é o índice do estilo na célula).
  - A altura da linha é a maior entre a pedida em `sp(...)` e a que o texto precisa (`xht`: quebra por palavra na largura das colunas e na fonte do estilo). Ao mudar textos ou larguras, rode `t_24`.
- CSV com `;`, BOM e CRLF. Campos que começam com `=`, `+`, `-`, `@`, tab ou CR ganham `'` na frente. Colunas novas entram no fim (a última é `Folgas`).
- Nome dos arquivos baixados: `fnm(sufixo)` (Escala5x2_<empresa sem acentos> + `.xlsx` ou `_importacao.csv`).
- Envio (checklist `fim()`, passo 3): `MAIL` é o coordenador do suporte (lucas.primitz@realponto.com.br), e `ANL` traz os 11 analistas.
  - O cliente escolhe, se quiser, o analista que fechou a proposta (`#ana`). Com analista: Para é o analista e Cc é `MAIL`. Sem analista: Para é `MAIL`. Um endereço por campo, sem separador.
  - `mto(nm)` monta o link mailto: assunto e texto com os dados do cliente, em linhas CRLF. Contato, analista e sistema só entram se preenchidos. `fdst()` é o texto do passo 3.
  - O link fica com até 2.000 caracteres: no Windows, o Chrome e o Edge deixam de abrir link mailto perto de 2.048. Acima disso, os textos são encurtados com reticências (nome de arquivo, no meio).
  - Ao mudar o texto, rode `t_28`.
- Sem dependências externas: nada de Google Fonts, CDN ou imagens remotas (fonte do sistema). Sem emojis na interface.

## Regras de negócio
- Limite semanal pela vigência: 44h até 15/12/2026, 42h a partir de 16/12/2026, 40h a partir de 16/12/2027. Acima avisa; dentro mostra "Tudo certo" (prévia, Conferir e xlsx).
- Ordem entrada < pausa < volta < saída (aceita virada da meia-noite), no padrão e nos dias diferentes. Bloqueia.
- Fechamento padrão 03:00 (diurno) e 12:00 (noturno). Fechamento dentro da jornada bloqueia.
- DSR padrão.
- Hora extra padrão ou alterar, pela escala: `hx1` nos dias de Trabalho; `hx2` nos dias de Folga ou Extra e no feriado. Alterada: de 50% a 300%. No xlsx, cada percentual fica na sua célula (`hxV`/`hxD`).
- Hora noturna reduzida (CLT art. 73, resposta 13b): cada 52min30s trabalhado entre 22h e 5h conta como 1h (minuto noturno vale 8/7).
  - `nt(s,sp)` soma os minutos noturnos do dia, sem a pausa; `durR` é a carga de relógio e `dur` a carga com a redução, arredondada ao minuto.
  - `calc(h)`: `d` diária e `w` semanal com a redução (`w` soma os `dur`), `r`/`wr` de relógio, `nx` minutos noturnos da semana.
  - Vale na prévia, no Conferir, no aviso de limite e no xlsx (linha "Hora noturna" com o total de relógio). O aviso de pausa usa `c.r` (relógio).
  - Só 22h às 5h: sem prorrogação depois das 5h. Ordem inválida não soma hora noturna.
- Folga rotativa (`folga:'rotativas'`, pedido do cliente): o horário é cadastrado no sistema com expediente nos dias marcados como Trabalho, e o cliente marca as folgas de cada colaborador no sistema, toda semana. Cada colaborador precisa de 2 folgas por semana.
  - `calc`: a semana soma os 5 dias de Trabalho mais longos. Com dias de cargas diferentes (`vx`), `wk` mostra "até".
  - `frN`: folgas por semana marcadas no sistema (2 menos os dias fixos fora de Trabalho).
  - Onde aparece: informativo `frBox` na linha "Folgas" do passo 2 (com o botão "Marcar os 7 dias como Trabalho", que dá aos dias sem nada digitado o horário do 1º dia de Trabalho), composição na linha do total da grade (`cmpT`), lembrete no Conferir e no checklist (`frL`), linha "Folgas" no xlsx, coluna `Folgas` no fim do CSV.
  - A folga fixa fica fora do `dsig`.
- Pausa (CLT art. 71) e dias de Trabalho fora do esperado (`dOK`: 5 na folga fixa; mais de 5 na rotativa): só avisos.
- Matrícula e nome obrigatórios. Matrícula única em toda a lista, comparada sem zeros à esquerda (0123 = 123).
- Banco de horas Sim exige confirmar acordo/convenção (`bhok`).
- Gerar revalida todas as etapas.
- Sistemas aceitos: somente RHiD, iPonto Plus, Secullum Ponto Offline, Secullum RH.

## Pendências conhecidas
- Falta um exemplo do formato de importação de cada sistema para ajustar o CSV. Conferir também se o `'` de proteção contra fórmula é aceito.
- Arquivo final tem 29,6 MB por causa dos PDFs. O cliente quer um arquivo só, com os 4 PDFs (resposta 24): não separar versão leve por sistema sem novo pedido.
- Logo é um SVG vetorizado a partir de imagem pequena; trocar pelo original da marca, se houver.
- Revisar texto jurídico da introdução (datas, EC 141/2026, STF).
- Cabeçalho "No sistema ✔" da aba Funcionários do xlsx ainda usa U+2714 (o cliente pediu para manter, resposta 22b).
- Hora noturna (perguntas 26 a 28): decidir se os modelos Turno 2 e Turno 3 (agora acima de 42h) mudam de horário, se o aviso de pausa (art. 71) passa a usar a hora reduzida e se a prorrogação depois das 5h entra na redução.
- Indicador "Etapa X de 3": no desktop mostra a etapa mais avançada; no celular, a atual (pergunta 23, sem resposta).

## Testes
Playwright (chromium) e Python 3 com `openpyxl`. Sempre rodar a suíte inteira depois de cada mudança.
- `node tests/run.js` roda tudo em desktop (1366x900) e celular (390x844), uns 5 minutos.
  - Começa com `node --check` no script extraído.
  - Qualquer `pageerror`, `console.error` ou diálogo nativo reprova o teste.
- `node tests/run.js --only <texto>` roda só os testes cujo arquivo ou nome contém o texto.
- `open({ state, locale })` nos testes: `locale` muda o idioma do navegador (ex.: 'en-US').
- `node tests/run.js --html dist/Escala_5x2_Assistente_RealPonto.html` roda no build.
- Versão anterior: `git show HEAD:Escala_5x2_fonte.html > /tmp/antes.html` e `--html /tmp/antes.html` (um teste novo deve falhar nela).
- `node tests/shots.js <cenário...>` grava capturas em `shots/` (desktop e celular, escala 2). Com `HTML=/caminho/absoluto.html`, usa outro arquivo.
- `node tests/perf.js` mede a lista com 600 funcionários.
- O xlsx gerado é lido com `tests/xlsx_dump.py` (openpyxl) e o CSV com o módulo `csv` do Python.
- `tests/xlsx_texto.py` confere se o texto de cada célula do xlsx cabe (métricas da Arial, margens do Excel).
- O `body` tem `overflow-x:hidden`, então `scrollWidth <= innerWidth` não acusa o que sai de um cartão. Para isso, confira elemento por elemento (`vaza` no `t_29`).
