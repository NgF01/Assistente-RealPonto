# Correções (Etapa 2)

Cada item traz: problema, causa, correção, teste que prova e resultado. Os testes ficam em `tests/` e rodam com `node tests/run.js` (desktop 1366x900 e mobile 390x844; qualquer `pageerror`, `console.error` ou `alert/confirm/prompt` reprova o teste).

## C2. Gerar arquivo sem revalidar (commit f71407f)
- **Problema:** depois de chegar ao Conferir, era possível editar e deixar um horário incompleto, apagar o nome da empresa etc., e "Gerar" falhava (`Cannot read properties of null`) ou exportava dados inválidos.
- **Causa:** `gen()` e `csv()` não chamavam `check()`; o stepper permite voltar ao Conferir sem passar pelo "Continuar".
- **Correção:** `preGen()` roda `check(0)` e `check(1)` antes de gerar o xlsx e o csv; se houver pendência, mostra a mensagem com um botão para a etapa. O Conferir mostra a pendência no topo.
- **Teste:** `t_04_gerar.js` (3 cenários) e `t_03_aleatorio.js` (a semente 2026 achava o erro sozinha).
- **Resultado:** os testes passam; na versão anterior o primeiro cenário falha.

## C1. Ordem entrada/pausa/saída não validada (commit a1308dc)
- **Problema:** uma pausa invertida gerava carga "-14:-36" no xlsx; uma pausa depois da saída e entrada = saída eram aceitas.
- **Causa:** `hOK()` só verificava se os campos estavam preenchidos; `dur()` subtraía a pausa sem conferir a posição; `hm()` não tratava negativos.
- **Correção:** `seqErr()`/`hSeq()` medem tudo a partir da entrada (aceitam a virada da meia-noite) e exigem entrada < saída para pausa < volta < saída, no padrão e em cada dia diferente. Com erro, aparece um aviso vermelho na prévia e o horário não avança, não conclui e não gera. `hm()` passa a formatar negativos.
- **Teste:** `t_05_calculo.js` (tabela de casos com noturno e pausa na meia-noite; passo 1; dia diferente; estado salvo).
- **Resultado:** os testes passam.

## C3. Data de início alterada não propagava (commit 86a877d)
- **Problema:** com o início mudado de 01/12 para 20/12, o xlsx dizia "horários valem a partir de 01/12" e o limite semanal usado era 44h, e não 42h.
- **Causa:** `S.vig` e `h.vig` eram gravados uma única vez.
- **Correção:** `syncVig()` mantém `S.vig` igual à data de início e os horários sem data própria (`vigP=false`) acompanham a mudança. Alterar a data no passo 3 marca a data como própria, e um link volta a seguir a empresa. Estados antigos: data igual à vigência antiga segue a empresa; data diferente vira data própria.
- **Teste:** `t_06_vigencia.js`.
- **Resultado:** os testes passam; na versão anterior o teste principal falha.

## C4. Hora extra vazia virava 0% e tolerâncias sem limite (commit ad770c4)
- **Problema:** com "Haverá alteração" e os campos vazios, o xlsx saía com 0%; as tolerâncias aceitavam -5, 999 ou vazio.
- **Correção, conforme a sua regra:** a hora extra alterada é obrigatória, de 50% a 300%. A tolerância **CLT Art. 58** vem marcada e travada (5 min por marcação na extra e na falta, limite diário de 10/10). Desmarcada, aceita inteiros de 0 a 60. Tudo é validado no passo 2 e antes de gerar. O xlsx ganhou a linha "Tolerância / Limite diário" e o csv as colunas `ToleranciaArt58`, `LimiteDiarioExtra` e `LimiteDiarioFalta` (no fim, sem mudar a posição das demais). Estados antigos com tolerância personalizada mantêm o valor.
- **Teste:** `t_07_config.js`.
- **Resultado:** os testes passam.

## Extra. Redesenho indevido ao "mudar" o tamanho da tela (commit 2ec53e3)
- **Problema:** o evento `change` do `matchMedia` redesenhava as 3 etapas mesmo sem trocar entre celular e desktop, apagando mensagens e tirando o foco do campo.
- **Correção:** redesenhar só quando o modo muda de fato.
- **Teste:** `t_08_layout.js`.

## C5. Matrícula e nome obrigatórios; 0123 = 123 (commits 3748d3c, 67269c4)
- **Problema:** um funcionário sem nome sumia do arquivo; a matrícula era opcional; "0123" e "123" eram tratadas como pessoas diferentes.
- **Correção:** `mkey()` ignora zeros à esquerda, maiúsculas e espaços. Adicionar exige matrícula. Funcionário sem matrícula ou sem nome fica em vermelho e bloqueia concluir o horário e gerar.
- **Bug antigo encontrado pelo teste:** editar uma matrícula na lista para uma já existente disparava `ReferenceError: dm is not defined`; `dm()` passou para o escopo global.
- **Teste:** `t_09_funcionarios.js`.
- **Resultado:** os testes passam.

## C6. Colar e importar lista (commit 0a36579)
- **Problema:** `Souza;Carlos` virava matrícula "Souza"; o `;` sobrando entrava no nome; colunas extras eram coladas ao nome; o cabeçalho virava funcionário; aspas eram removidas do CSV.
- **Correção:** `parseList()` única (substitui `addP` e a lógica de `addPG`/`readImp`):
  - separa colunas respeitando aspas (separador por linha na colagem, único no arquivo);
  - reconhece o cabeçalho e usa a posição de "Matrícula" e "Nome" em qualquer ordem;
  - ignora colunas extras, com aviso;
  - uma linha só com texto vira nome (fica em vermelho para completar a matrícula);
  - ignora, com aviso, as linhas sem matrícula identificável e as matrículas repetidas.
  O leitor de xlsx passa a entregar todas as colunas.
- **Teste:** `t_10_importar.js` (colagem com 10 casos, csv com cabeçalho em outra ordem e vírgula no nome, xlsx com matrícula numérica).
- **Resultado:** os testes passam; na versão anterior os 3 falham.

## M1. Virada do dia (fechamento) dentro da jornada (commit db54d1a)
- **Problema:** o fechamento (03:00 diurno ou 12:00 noturno) podia cair entre a entrada e a saída. O sistema de ponto dividiria as marcações do mesmo turno em duas linhas do cartão.
- **Correção:** `fechIn()`/`fechErr()` conferem todos os dias de trabalho, no horário padrão e nos dias diferentes. Se o fechamento escolhido cai dentro da jornada, o passo 2 não avança e o arquivo não é gerado. A mensagem indica a outra opção de fechamento ou, se nenhuma serve, pede para confirmar o horário com a RealPonto.
- **Teste:** `t_11_fechamento.js` (M1, 2 cenários):
  - tabela de casos: diurno, noturno, madrugada e dia diferente;
  - noturno com fechamento diurno não avança e não gera.

## Limite semanal (commit 9814088)
- **Pedido:** avisar quando o horário passa do limite e confirmar quando está dentro.
- **Correção:** `limInfo()`/`limBox()` usam o limite da vigência do horário: 44h até 15/12/2026, 42h a partir de 16/12/2026 e 40h a partir de 16/12/2027. Só avisa, não bloqueia.
  - Dentro do limite: "Tudo certo com o cadastro deste horário" (verde).
  - Acima: "Atenção", com o total e o limite, pedindo confirmação com o contador ou jurídico.
  - Aparece na prévia, no Conferir e no xlsx (linhas "Limite semanal" e "Situação").
- **Teste:** `t_12_limite.js`:
  - 42h mostra "tudo certo"; 43h mostra o aviso; o xlsx traz a situação;
  - 44h até 15/12/2026 e 40h a partir de 16/12/2027.

## M2. Dias de trabalho diferentes de 5 (commit 9814088)
- **Problema:** o aviso aparecia só na prévia do horário.
- **Correção:** aparece também no Conferir. Só avisa (decisão: avisar).
- **Teste:** `t_12_limite.js` (M2).

## Pausa, CLT art. 71 (commit e7560ad)
- **Problema:** os avisos de pausa cobriam só a jornada acima de 6h, e o código estava repetido no desktop e no celular.
- **Correção:** `pauseWarn()`, um só código para os dois. Só avisos, nos casos:
  - jornada acima de 6h com pausa menor que 1h;
  - jornada acima de 6h sem pausa;
  - jornada acima de 4h e até 6h sem pausa de 15 minutos;
  - pausa acima de 2h (só com acordo escrito ou convenção coletiva).
- **Teste:** `t_05_calculo.js` (avisos do art. 71, sem bloquear).

## M3. Remover horário sem confirmação (commit 8b8cb00)
- **Problema:** "Remover" apagava na hora o horário e os funcionários vinculados a ele.
- **Correção:** confirmação com `askC()`, que diz quantos funcionários serão removidos. Cancelar mantém tudo.
- **Teste:** `t_14_lista.js` (M3).

## M4. Busca de funcionários valia para todos os horários (commit c72b912)
- **Problema:** o texto digitado na busca de um horário escondia funcionários dos outros horários. O campo de busca também podia sumir com a busca ainda ativa, deixando a lista escondida sem explicação.
- **Correção:** a busca pertence ao horário onde foi digitada (`QFH`). O campo continua visível enquanto houver busca ativa.
- **Teste:** `t_14_lista.js` (M4).

## B12. build_embed.py com caminhos fixos de outra máquina (commit 479f5ec)
- **Problema:** o script usava caminhos absolutos (`/home/claude/...`, `/mnt/user-data/...`) e não conferia os PDFs.
- **Correção:**
  - caminhos relativos à pasta do script, com argumentos opcionais: `python3 build_embed.py [fonte.html] [saida.html] [pasta_dos_pdfs]`, com padrões `Escala_5x2_fonte.html`, `dist/` e `pdfs/`;
  - para com mensagem clara se um PDF falta ou não é PDF;
  - mostra o tamanho final.
- **Teste:** `t_13_material.js`. No fonte, confere os links para a pasta de materiais. No build:
  - os 4 PDFs abrem no visualizador;
  - o download entrega um PDF;
  - o foco funciona pelo teclado.

## M5. "Selecionar todos" marcava quem estava escondido pela busca (commit 05927c5)
- **Problema:** com a busca "maria", "Selecionar todos" marcava também os funcionários escondidos, e "Mover"/"Remover" em lote atingia pessoas que o cliente não via.
- **Causa:** o handler `selall` percorria todos os funcionários do horário, sem olhar a busca.
- **Correção:** `fq()` diz se o funcionário aparece com a busca ativa. Com busca, o rótulo vira "Selecionar todos os encontrados" e marca só os encontrados. Mudar a busca tira da seleção quem ficou escondido (o campo mantém o foco e o texto). Sem resultados, a caixa fica desabilitada.
- **Teste:** `t_14_lista.js` (M5), incluindo mover em lote só os encontrados.
- **Resultado:** passa; na versão anterior reprova.

## M6. Estado salvo corrompido ou antigo (commit ce07d7f)
- **Problema:** números no lugar de texto (matrícula 123, nome nulo), `dias` em texto, ids de horário repetidos, `ov` com chaves inválidas, `max`/`done` fora da faixa e funcionários apontando para um horário inexistente passavam direto e podiam travar a tela ou sumir do arquivo. Uma lista de horários vazia descartava empresa e funcionários; um JSON inválido era perdido sem cópia.
- **Correção:** `normS()` converte cada campo para o tipo esperado e descarta valores inválidos:
  - horas fora de HH:MM viram vazio, e o horário fica incompleto e bloqueia;
  - dias inválidos viram folga;
  - ids repetidos são renumerados, e os funcionários ficam com o primeiro horário;
  - `max` fica entre 0 e 2, e `done` só vale com `max` 2.
  
  Lista de horários vazia mantém empresa e funcionários. Sempre que algo é corrigido, ou o JSON é inválido, o texto original fica em `localStorage['e52b_bak']`. Funcionários sem horário aparecem num aviso no topo da etapa Horários, onde é possível escolher o horário ou remover cada um, e bloqueiam a geração.
- **Teste:** `t_02_estado.js` (7 cenários novos).
- **Resultado:** os testes passam; na versão anterior os 6 primeiros falham.

## M7. "Salvar cópia em PDF" imprimia página em branco (commit 54d8394)
- **Problema:** a impressão escondia as três etapas.
- **Causa:** o CSS de impressão usava `.sec:not(#s3)`, mas `#s3` não existe.
- **Mais dois problemas encontrados ao gerar o PDF real com o Chromium:**
  - os cartões dos horários saíam em branco, porque a animação de entrada começa com opacidade 0;
  - a largura do A4 (cerca de 794px) ativa o modo celular, e o app redesenhava as etapas no meio da impressão, fechando a lista de funcionários e apagando a mensagem "Arquivo gerado!".
- **Correção:**
  - a impressão mostra só o Conferir (`#s2`), sem botões e sem animações;
  - antes de imprimir, as listas de funcionários são abertas e, depois, voltam a ficar fechadas;
  - durante a impressão, a troca de modo é ignorada e reavaliada ao terminar.
- **Teste:** `t_15_impressao.js` (2 cenários). O PDF real foi conferido página a página.
- **Resultado:** os testes passam; na versão anterior os 2 falham.

## M8. Fórmula no CSV (commit d32579c)
- **Problema:** um nome como `=HYPERLINK(...)` ou `-Maria` virava fórmula ao abrir o CSV no Excel.
- **Correção:** campos que começam com `=`, `+`, `-`, `@`, tab ou CR recebem um apóstrofo na frente (`'=1+1`). As aspas e o `;` continuam escapados como antes. O xlsx não muda, porque grava texto puro.
- **Observação:** se algum sistema de ponto importar o apóstrofo como parte do nome, isso aparece no exemplo de importação de cada sistema (pendência da Etapa 3).
- **Teste:** `t_16_csv.js`.
- **Resultado:** passa; na versão anterior falha.

## M9. "Concluído 100%" continuava depois de editar (commit e5af543)
- **Problema:** depois de gerar, editar a empresa, um horário ou um funcionário mantinha "Concluído 100%", e o cliente podia enviar o arquivo antigo.
- **Correção:**
  - ao gerar, o app guarda uma assinatura dos dados (`gsig`: empresa, vigência, horários e funcionários; a página atual do assistente não conta);
  - a cada gravação, compara a assinatura: se mudou, a conclusão volta a pendente, o progresso sai de 100% e o Conferir avisa que o arquivo (com o nome) está desatualizado;
  - desfazer a mudança volta a concluído;
  - estados antigos já concluídos partem dos dados atuais.
- **Teste:** `t_17_regerar.js` (3 cenários).
- **Resultado:** os testes passam; na versão anterior os 3 falham.

## M10. Lista lenta com muitos funcionários (commit 7b95bd3)
- **Problema:** com 600 funcionários, cada caixa marcada redesenhava a lista inteira, inclusive 600 seletores "Mover para…" (um por linha).
- **Correção:** o seletor de cada linha foi removido (mover fica só na ação em lote, como aprovado). Marcar caixas, "Selecionar todos" e a busca atualizam só a barra de seleção, que mantém o destino escolhido. A lista não é redesenhada.
- **Medição** (`node tests/perf.js`, 600 funcionários):

  | Ação | Antes | Depois |
  |---|---|---|
  | Marcar uma caixa | 158–232 ms | 12–26 ms |
  | Selecionar todos | 202–225 ms | 16–26 ms |
  | Redesenhar a lista | 175–300 ms | 93–131 ms |

- **Teste:** `t_14_lista.js` (M10: sem seletor por linha, linha é o mesmo elemento depois de marcar, destino mantido, mover em lote).
- **Resultado:** passa; na versão anterior falha.

## M11. Falha ao salvar era silenciosa (commit c7bfe76)
- **Problema:** em modo anônimo, com o armazenamento bloqueado ou cheio, o progresso não era salvo e o cliente não sabia. O texto da etapa 1 diz que "fica salvo neste aparelho".
- **Correção:** `save()` mostra um aviso no topo quando a gravação falha ("Seu progresso não está sendo salvo neste navegador… Não feche nem recarregue esta página até gerar e baixar o arquivo."). O aviso some quando a gravação volta a funcionar. No desktop ele fica fixo no topo; no celular rola com a página e usa uma versão curta do texto. O aviso entra antes do tour, para não deslocar o destaque, e fica abaixo dos modais.
- **Teste:** `t_18_salvar.js` (armazenamento bloqueado; espaço cheio e recuperação).
- **Resultado:** os testes passam; na versão anterior falham.

## M12. Acessibilidade (em partes)
### M12a. Stepper e menu pelo teclado (commit e580617)
- **Problema:** o stepper e o menu lateral (`<a>` sem `href`) não eram alcançáveis pelo Tab.
- **Correção:** `stAx()`, chamado em `nav()`:
  - os itens viram `role="button"` com `tabindex`;
  - `aria-label` "Etapa 2: Horários", com "concluída" ou "bloqueada" quando for o caso;
  - `aria-current="step"` na etapa atual e `aria-disabled` nas bloqueadas (fora do Tab);
  - Enter e Espaço navegam.
  
  Também ganharam contorno de foco visível (`:focus-visible`) os botões, `summary`, as caixas de seleção e os itens do stepper.
- **Teste:** `t_19_acess.js` (M12a).

### M12b. Seletor customizado `.cs` (commit 4dcd94e)
- **Problema:** o seletor não tinha nome, `aria-expanded` nem `aria-haspopup`, e as opções eram `<div>` sem papel. Os seletores Trabalho/Folga da grade não tinham nome nem no `select` nativo (celular).
- **Correção:**
  - o botão recebe o nome do campo (texto do `<label>` ou `aria-label` do `select`) mais o valor atual, por exemplo "Qual sistema de ponto você utiliza?: RHiD", além de `aria-haspopup="listbox"`, `aria-expanded` e `aria-controls`;
  - a lista é `role="listbox"` e as opções são `role="option"` com `aria-selected`;
  - com a lista aberta: setas, Home e End movem o item ativo (`aria-activedescendant`, com destaque visual), Enter ou Espaço escolhem, e Escape ou Tab fecham sem mudar;
  - os seletores do tipo do dia ganharam o `aria-label` "Segunda-feira: tipo do dia".
- **Teste:** `t_19_acess.js` (M12b: atributos e teclado; nenhum seletor visível sem nome em todas as etapas).

### M12c. Modais (commit c751c88)
- **Problema:** `askC`, a modal de conclusão, o material de apoio e as orientações não tinham `role="dialog"`. O foco ficava no `BODY`, o Tab saía para a página de trás, e Escape não fechava o `askC` nem a conclusão.
- **Correção:** um mecanismo único detecta, por observação do DOM, quando cada modal abre ou fecha. Assim vale para qualquer caminho, inclusive o visualizador de PDF injetado pelo `build_embed.py`. Ao abrir:
  - `role="dialog"`, `aria-modal` e `aria-labelledby` (o título);
  - o foco entra: no `askC`, vai para "Cancelar" (opção segura); nas demais, para o conteúdo;
  - Tab e Shift+Tab ficam dentro;
  - Escape fecha (no `askC`, equivale a Cancelar);
  - ao fechar, o foco volta ao botão que abriu, ou ao equivalente se a tela foi redesenhada;
  - se um painel interno troca (escolher o sistema abre o visualizador), o foco vai para o painel visível.
- **Teste:** `t_19_acess.js` (M12c, 3 cenários) e `t_13_material.js` (fluxo do visualizador no build, pelo teclado).
- **Resultado:** os testes passam; na versão anterior os 3 falham.

### M12d. Foco depois de redesenhar (commit 2e34e61)
- **Problema:** cada ação recria o HTML da etapa (`innerHTML`), e quem usa teclado perdia a posição: o foco caía no `BODY`.
- **Correção:** `rs()` guarda uma chave do controle focado (id ou atributos `data-*`; no seletor customizado, a chave do `select`) e o refoca no HTML novo. Se o controle não existe mais, o foco vai para a pergunta do passo, o título do cartão ou o título da etapa. Navegar entre etapas (Continuar, stepper, Voltar) leva o foco ao título da etapa de destino.
  - Só age quando a última interação foi pelo teclado, então mouse e toque não mudam.
  - Campos de texto ficam de fora, para não atrapalhar o Tab.
  - Foco explícito do app (por exemplo, voltar ao campo matrícula depois de adicionar) é respeitado.
- **Teste:** `t_19_acess.js` (M12d, 2 cenários: avançar/voltar, passo 3, adicionar, remover, concluir, Continuar, stepper, e o mouse sem mudança).
- **Resultado:** os testes passam; na versão anterior os 2 falham.

### M12e. Nomes dos campos (commit 5d77e10)
- **Problema:** as células de hora da grade se chamavam "ent", "p1", "p2" e "sai" para leitores de tela. O campo de colar lista não tinha nome.
- **Correção:** cada célula se chama "Segunda-feira, Entrada", "Segunda-feira, Pausa", "Segunda-feira, Volta" ou "Segunda-feira, Saída" (e assim nos outros dias), no desktop e no celular. O campo de colar usa como nome a instrução logo acima dele. Não há mudança visual.
- **Teste:** `t_19_acess.js` (M12e): nomes da grade, e nenhum campo visível sem nome em todas as etapas e passos.
- **Resultado:** passa; na versão anterior falha.

## B1. Seletor "Quantos horários" (commit 91c2203)
- **Problema:** com 11 horários o seletor mostrava 1, porque só existiam as opções 1–10, 15, 20 etc. Reduzir a quantidade quando o último horário tinha dados não fazia nada e não avisava.
- **Correção:** a quantidade atual entra na lista quando não está nela. Quando a redução é bloqueada, aparece uma mensagem com o horário, o motivo (grade preenchida e/ou número de funcionários) e como removê-lo ("Remover" no horário).
- **Teste:** `t_20_baixos.js` (B1).
- **Resultado:** passa; na versão anterior falha.
- **Observação (visual, já existia):** no celular, o fim do rótulo ("tem?") fica ao lado do seletor.

## B3. xlsx com caracteres inválidos e linha alta demais (commit f1a079b)
- **Problema:** um nome colado com `\x0B` (ou outro caractere de controle, ou um surrogate sozinho) gerava XML inválido, e o Excel pedia para "reparar" o arquivo. A altura da linha de Observações não tinha teto (o Excel aceita até 409).
- **Correção:** `xesc()` remove do texto das células os caracteres que o XML não aceita (controles, U+FFFE/FFFF, surrogates sozinhos) e mantém emojis e acentos válidos. A altura de linha é limitada a 409.
- **Teste:** `t_20_baixos.js` (B3): todas as partes do xlsx passam num parser XML estrito, a altura fica em no máximo 409 e o openpyxl lê os nomes limpos.
- **Resultado:** passa; na versão anterior o `sheet3.xml` sai "not well-formed".

## B5. Código morto (commit 1f12f33)
- **Problema:** trechos que nenhum elemento da página aciona: as ações `paste`, `bulk`, `addf` e `t_old` (versões antigas de colar lista, atribuir horário em lote e adicionar funcionário) e as funções `frow`, `opts`, `ropt`, `hdr` e `cnt` (lista antiga de funcionários, cabeçalho e contador por horário). Além de pesar na manutenção, `paste` e `t_old` aceitavam funcionário sem matrícula: se alguém religasse esses trechos, a regra da C5 seria furada.
- **Correção:** removidos (cerca de 2,2 KB), sem mudança de comportamento. Antes de remover, conferi que nenhum `data-a`/`data-l` é montado com valor dinâmico e que os elementos que esses trechos liam (`#pst`, `#bulk`, `#hh*`, `#ct*`) não existem. Ficam o CSS e o HTML de `.addf` e `.cnt` e a ação `pasteh`, que estão em uso.
- **Teste:** suíte completa, no fonte e no build.
- **Resultado:** 137 de 137 passam no fonte, sem erros no navegador; no build (29,64 MB), o teste do visualizador passa no desktop e no celular.

## Melhoria. Hora digitada como numa célula do Excel (commit 294dd85)
- **Pedido:** na tabela, digitar a hora direto, sem selecionar as casas de hora e minuto do `<input type=time>`.
- **O que mudou:** todos os campos de hora (a grade no desktop e no celular e os campos Entrada, Saída final, Saída para pausa e Volta da pausa do passo 1) viraram campos de texto (`data-tm`, teclado numérico no celular). Isso também resolve a pendência do CLAUDE.md sobre o risco de AM/PM conforme o idioma do navegador.
  - Formatos aceitos (24h): `8`, `08`, `800`, `0800`, `8:00`, `8h`, `8h30`, `08:30:00`. Viram `08:00`/`08:30` ao sair do campo ou com Enter. `24:00` vira `00:00`.
  - Recusados: hora acima de 23, minuto acima de 59, minuto com 1 dígito (`8:3`), AM/PM e ponto ou vírgula (`8,50` pode ser 8h50 ou 8,5 horas).
  - Clicar ou entrar com Tab seleciona a hora toda: digitar substitui, como no Excel. O clique duplo põe o cursor no fim, para editar parte da hora.
  - Enter grava e, na grade, desce para a mesma coluna do próximo dia de trabalho.
  - Enquanto se digita, a prévia (cargas e avisos) acompanha quando o texto já é uma hora válida, como antes. Ao sair, o campo só é normalizado e a página só é redesenhada se o valor gravado mudar, para não mexer na página no meio de um clique.
  - Hora inválida: o campo fica vazio e uma mensagem ao lado diz qual campo, o que foi digitado e os formatos aceitos (o campo fica marcado em vermelho, com `aria-invalid`). Vazio, o Próximo bloqueia como em qualquer hora não preenchida, então a hora antiga nunca continua valendo escondida.
  - Os botões gravam antes de agir a hora que ainda está no campo, porque alguns celulares não tiram o foco do campo ao tocar num botão.
- **Teste:** `t_21_hora.js` (5 cenários):
  - tabela de formatos;
  - grade: clique, Tab, Enter e clique duplo;
  - hora inválida na grade, com a prévia redesenhada e o Próximo bloqueado até corrigir;
  - passo 1, inclusive hora inválida seguida de clique em Próximo;
  - botão acionado sem o campo perder o foco.

  O teste de cliques aleatórios já usava valores de hora inválidos (`25:99`, `0800`, `8`) nos campos `data-tm`.
- **Resultado:** os 9 testes novos falham na versão anterior; suíte completa com 146 de 146 no fonte, sem erros no navegador; no build (29,64 MB), o teste do visualizador e os testes de hora passam no desktop e no celular.

## Fonte do sistema no lugar do Google Fonts, Q14 (commit a676dbc)
- **Problema:** a página carregava a fonte Poppins de `fonts.googleapis.com`, uma dependência externa: sem internet (ou com bloqueio de rede no cliente) a fonte não vinha, e a página avisava ao Google que foi aberta.
- **Correção:** removido o `<link>` do Google Fonts. As duas regras `body{font...}` usam a fonte do sistema (`system-ui`): Segoe UI no Windows, San Francisco no Mac e no iPhone, Roboto no Android. Nas capturas deste ambiente (Linux) a fonte do sistema é a Inter; o layout não mudou (comparação antes/depois das 3 etapas no desktop e no celular).
- **Teste:** `t_22_externo.js`: depois de abrir e percorrer as etapas, nenhuma requisição a outro endereço, nenhuma fonte da web, nenhum `src`/`href` externo e nenhum `@import`/`url()` externo no CSS.
- **Resultado:** o teste novo falha na versão anterior (requisição a `fonts.googleapis.com`); suíte completa com 148 de 148 no fonte, sem erros no navegador; no build, o teste do visualizador e o de dependências externas passam no desktop e no celular.

## Emojis na interface, regra 6 (commit 69556ae)
- **Problema:** o botão "✔ Concluir este horário" usava U+2714, que é emoji (alguns celulares mostram colorido). No build, o visualizador de PDF tinha "⬇ Baixar PDF", "↗ Abrir em tela cheia" e a nota "💡 No celular…".
- **Correção:**
  - o botão passa a usar "✓" (U+2713), o mesmo do selo "✓ Concluído";
  - no `build_embed.py`: "↓ Baixar PDF", "Abrir em tela cheia" (sem ícone) e a nota começa com "**Dica:**", como as outras dicas do app.
- **Ficou de fora, para você decidir:** o cabeçalho "No sistema ✔" da aba Funcionários do xlsx (é o arquivo que o suporte usa, não a tela).
- **Teste:** `t_23_emoji.js`. Junta o texto visível e os rótulos de todas as etapas, dos 3 passos do horário, do material de apoio e, no build, do visualizador, e não encontra nenhum caractere com a propriedade Unicode `Emoji` (fora ASCII, ©, ® e ™).
- **Resultado:** o teste novo falha na versão anterior (✔ no fonte; ⬇, ↗ e 💡 no build); suíte completa com 150 de 150 no fonte, sem erros no navegador; no build, os testes do visualizador, de dependências externas e de emojis passam no desktop e no celular.

## M12d (ajuste). Remover funcionário pelo teclado (commit 06539e2)
- **Problema:** a M12d devolvia o foco ao mesmo botão depois de redesenhar. Ao remover um funcionário pelo ✕ com o teclado, o foco ia para o ✕ de quem passava a ocupar o mesmo índice do cadastro. Outro Enter apagava esse funcionário, sem confirmação.
- **Agravante:** na lista "funcionários sem horário", com um horário aberto, esse ✕ podia ser o de um funcionário de outra lista (na versão anterior, o da Bia, no horário 1, depois de remover o Órfão A).
- **Causa:** o foco era procurado pelo índice do funcionário no cadastro, que não é a posição na tela quando há funcionários de outros horários entre eles, lista ordenada ou busca ativa.
- **Correção (`rs()`):** antes de redesenhar, guarda a lista (a do horário ou a "sem horário") e a posição visível da linha. Depois, o foco vai para a linha que ficou nessa posição na mesma lista (ou para a nova última):
  - na lista do horário: a caixa de seleção (nela, Enter não faz nada e Espaço só marca);
  - na lista "sem horário": o seletor de horário;
  - lista vazia: a pergunta do passo, ou o título da etapa se a lista "sem horário" sumiu.
- **Teste:** `t_19_acess.js`, dois testes M12d:
  - primeira linha, Enter de novo, última linha e lista vazia;
  - outro horário intercalado no cadastro e lista "sem horário" com o horário aberto.
- **Resultado:**
  - os dois testes falham na versão anterior: foco no ✕ (`BUTTON.x`) e, na lista "sem horário", no ✕ da Bia (`rf`, `wc0`);
  - suíte completa no fonte: 152 de 152, sem erros no navegador;
  - no build: os testes de foco e do material de apoio passam.

## Pedido. Hora extra em células separadas (commit bfc0a70)
- **Pedido:** separar as células de percentual de hora extra. Opção escolhida: pela escala, como já era. Os dias de trabalho usam um percentual; descanso (Folga ou Extra) e feriado usam o outro.
- **Antes:**
  - no xlsx, uma célula só: "Dias úteis 60% · Fim de semana/folga/feriado 100%";
  - "Dias úteis" e "Fim de semana" não batiam com a regra (um sábado de trabalho usa o 1º percentual; uma folga na quarta, o 2º) nem com a tela ("Dias de trabalho" e "Folga, domingo e feriado");
  - no celular, o rótulo longo quebrava e desalinhava os campos.
- **Agora:**
  - no xlsx, a linha tem os pares "HE dias de trabalho | 60%", "HE descanso e feriado | 100%" e "DSR | Padrão do sistema";
  - no padrão, as duas células dizem "Padrão do sistema";
  - na tela, os campos são "Dias de trabalho (%)" e "Descanso/feriado (%)", com uma dica do que entra em cada um;
  - a coluna "Hora extra" por dia e o CSV não mudaram (os cabeçalhos do CSV ficaram iguais, porque o formato de importação ainda está pendente).
- **Teste:** `t_07_config.js`:
  - o teste C4 confere os rótulos, os campos na mesma altura, a linha inteira do xlsx e a coluna por dia;
  - um teste novo cobre folga na segunda, Extra no sábado, domingo de trabalho e um horário no padrão.
- **Resultado:** os dois testes falham na versão anterior (rótulo antigo; a linha "HE dias de trabalho" não existe).
  - Suíte inteira no fonte: 154 de 154 (3 min 38 s).
  - Build: `t_07` com 11 de 11.

## Pedido. Hora já formatada enquanto se digita (commit 190776b)
- **Pedido:** nas células de entrada, pausa e saída, a hora deve aparecer no formato de hora enquanto é digitada. Na captura enviada, "000000" ficava no campo e a carga mostrava 16:24.
- **Antes:**
  - o campo mostrava o texto como foi digitado ("0800", "000000") e só virava HH:MM ao sair;
  - "000000" não é hora: o campo não gravava, mas a carga já mostrava 16:24, de quando o texto ainda era "0";
  - ao sair, o campo esvaziava com a mensagem de erro.
- **Causa:** não havia máscara; só a validação ao sair (`ptm` no `tmCommit`).
- **Agora:**
  - `tmFmt()` formata o texto enquanto se digita no fim do campo:
    - "8" vira "08:"; "0" a "2" esperam o 2º dígito; "17" vira "17:"; "0830" vira "08:30";
    - "h" e os dois-pontos digitados viram o separador: "17h30" e "8:30" mostram "17:30" e "08:30"; "8hs" mostra "08:";
  - o 5º dígito é recusado: "000000" fica "00:00", e a carga é a de 00:00;
  - letras que mudam a hora (pm, am) e ponto ou vírgula ficam como foram digitados, e a validação ao sair recusa e explica;
  - apagar, desfazer e editar no meio do texto ficam como estão; o Backspace não trava nos dois-pontos;
  - colar uma hora válida já mostra HH:MM; fora do padrão, fica como veio;
  - `ptm` passa a aceitar "08:" (o que aparece depois de digitar 8): vale 08:00.
- **Mudança de comportamento:** 3 dígitos começando por 0, 1 ou 2 agora seguem a máscara. "123" mostra "12:3", que é recusado ao sair (antes virava 01:23 sem que o campo mostrasse isso). Para 01:23, digite 0123 ou 1:23. Com 3 a 9 na frente nada muda: "730" continua 07:30.
- **Teste:** `t_21_hora.js`:
  - a tabela do `ptm` ganhou "08:", "17:", "0:", "24:" e "25:";
  - uma tabela nova do `tmFmt`;
  - dois testes de digitação no desktop e no celular:
    - "000000" e a carga 16:24 da captura;
    - Backspace;
    - "7" no passo 1, que grava 07:00 ao vivo;
    - o 5º dígito;
    - "18" com Tab;
    - "17h30", "18hs", "7:" e "1:";
    - colar "0715" e "8.30";
    - "8pm" e "123" recusados com a mensagem;
  - o teste do passo 1 agora espera a mensagem com “17:73”, que é o que o campo mostra.
- **Resultado:** os testes novos e os alterados falham na versão anterior (8 de 15 no `t_21`).
  - Suíte inteira no fonte: 159 de 159 (3 min 46 s).
  - Build: `t_21` com 15 de 15.
  - Capturas `shots/mask-*.png`: "000000" na Entrada de segunda mostra 00:00 com carga 16:24; "17" na Saída de terça mostra "17:" ainda com o foco.

## Extra. Limite semanal e avisos da prévia desatualizados durante a edição na grade (commit 04702b6)
- **Problema (encontrado na captura da máscara):** ao editar uma célula da grade e passar para outra, o quadro da prévia continuava "Tudo certo com o cadastro deste horário: 42:00 por semana", com o total já em 49:36 ou 50:00. O aviso de ordem e o de pausa também ficavam com o valor antigo.
- **Causa:**
  - enquanto se digita na grade, o tratador de `input` atualiza só a carga do dia, o total e o resumo;
  - a prévia inteira só é redesenhada quando o foco sai da grade (`focusout` com `rePv`);
  - de célula em célula, o bloco de avisos não era refeito.
- **Correção:**
  - os avisos (ordem, 5 dias, pausa, limite semanal) saíram de `pv_d`/`pv_m` para `pvW()`, dentro de `#pw<n>`;
  - o ramo da grade no tratador de `input` refaz esse bloco a cada hora válida digitada, como já fazem os campos do passo 1;
  - só troca o conteúdo se ele mudou, para um aviso igual não ser anunciado de novo pelo leitor de tela;
  - as marcas "diferente" e "restaurar" do dia continuam a aparecer quando o foco sai da grade, para a linha não mudar de altura enquanto se digita.
- **Teste:** `t_12_limite.js`, no desktop e no celular:
  - "0000" na Entrada de segunda mostra o aviso de 50:00 sem sair do campo, com o foco e o texto preservados;
  - Tab para a célula ao lado mantém o aviso certo;
  - "08" volta ao "Tudo certo";
  - uma pausa antes da entrada mostra a mensagem de ordem.
- **Resultado:**
  - o teste falha na versão anterior: mostra "Tudo certo... 42:00" com 50:00 na semana;
  - as capturas da prévia parada (`lim_ok`, `lim_alto`, `f1`) ficaram idênticas pixel a pixel antes e depois;
  - a captura `mask` mostra o aviso de 49:36.
  - Suíte inteira no fonte: 161 de 161 (3 min 40 s).
  - Build: `t_12` com 9 de 9.

## Extra. Texto cortado no xlsx (altura de linha fixa) (commit 17dcf4c)
- **Problema (encontrado ao abrir o xlsx no LibreOffice):**
  - em Horários criados, "5 min por marcação" quebrava em 2 linhas numa linha de 22 pt e ficava cortado em cima e embaixo;
  - em Funcionários, o cabeçalho "Fechamento" quebrava no meio da palavra ("Fechament / o");
  - com dados comuns, outros textos também passavam de uma linha em linhas de altura fixa:
    - a jornada com "(+ dias diferentes)";
    - um horário com 3 dias de folga ("Seg: Folga | Sáb: Extra | Dom: Folga");
    - nomes longos, apelido longo e observações em várias linhas.
- **Causa:** cada linha tinha altura fixa (22 ou 24 pt), escolhida para uma linha de texto. Só "Observações" estimava a altura, pelo número de caracteres, sem contar as quebras de linha.
- **Correção:**
  - fontes e estilos do xlsx ficam em `XFO`/`XXF`, usados no `styles.xml` (que saiu idêntico byte a byte) e na estimativa de altura;
  - o construtor `sp` usa a maior entre a altura pedida e a que o texto precisa (`xht`):
    - quebra por palavra na largura das colunas mescladas, na fonte do estilo;
    - larguras de Arial um pouco acima das reais;
    - 1,25 × o tamanho da fonte por linha;
  - colunas um pouco mais largas, para os cabeçalhos caberem numa linha: Funcionários G 18→20, H 12→14 e I 13→15; Cliente F 16→17.
- **Teste:** `t_24_xlsx_cabe.js`, com o checador novo `tests/xlsx_texto.py`:
  - o checador usa as métricas da Arial e margens do Excel, e lê o xlsx com openpyxl;
  - aponta texto que não cabe na altura da linha e palavra quebrada no meio;
  - um teste com o horário padrão;
  - outro com:
    - tolerância personalizada;
    - dias diferentes;
    - 3 folgas;
    - nome, empresa e apelido longos;
    - observações em 3 linhas.
- **Resultado:**
  - os dois testes falham na versão anterior;
  - com o horário padrão, só a linha de tolerâncias mudou de altura (22 para 33 pt);
  - nos dados longos, mudaram só as linhas cujo texto ocupa mais de uma linha;
  - os valores das células são os mesmos;
  - conferido na renderização do LibreOffice: tolerância inteira, cabeçalhos numa linha, linhas longas com espaço.
  - Suíte inteira no fonte: 165 de 165 (3 min 46 s).
  - Build: os testes com "xlsx" no nome, 23 de 23; `t_04`, 7 de 7.

## Pedido 13b. Hora noturna reduzida na carga, no limite e no xlsx (commit 38bf828)
- **Pedido (resposta 13b):** a ferramenta passa a contar cada 52min30s trabalhado entre 22h e 5h como uma hora (CLT art. 73): na carga semanal, no aviso de limite e no xlsx.
- **Antes:** a carga era só a de relógio. O Turno 3 (22:00–02:00 / 03:00–07:24) mostrava 08:24 por dia e 42:00 por semana, "dentro do limite".
- **Agora:**
  - `nt()` soma os minutos de relógio trabalhados entre 22h e 5h. A pausa não entra. Cada minuto noturno vale 8/7: 7h de relógio entre 22h e 5h viram 8h.
  - `dur()` é a carga do dia com a redução, arredondada ao minuto; `durR()` é a de relógio.
    - A semana soma os dias já arredondados, então a tabela fecha (5 × 09:15 = 46:15).
    - O arredondamento muda no máximo 30 segundos por dia.
  - `calc()` também devolve a carga de relógio (`r` do dia, `wr` da semana) e os minutos noturnos da semana (`nx`).
  - Na prévia (desktop e celular, também enquanto se digita na grade), a carga de cada dia, o total e o resumo já contam a redução. Quando há minuto noturno, uma nota explica a regra e mostra o total de relógio.
  - O aviso de limite, o Conferir, o resumo do horário e o cabeçalho do passo acrescentam "(com hora noturna reduzida)".
  - No xlsx, as cargas das abas Cliente e Horários criados contam a redução. A linha nova "Hora noturna" explica a regra e traz o total de relógio. O CSV não muda, porque não tem carga.
  - Horário com ordem inválida não soma hora noturna, porque já fica bloqueado.
- **Ficou como estava (falta a sua decisão):**
  - o aviso de pausa (art. 71) continua pela hora de relógio;
  - só conta o que fica entre 22h e 5h: o trabalho depois das 5h, mesmo emendado numa noite inteira, conta pelo relógio;
  - os modelos Turno 2 (14:00 às 23:24) e Turno 3 (22:00 às 07:24) agora somam 43:00 e 46:15 por semana e mostram o aviso de limite.
- **Teste:**
  - `t_25_noturna.js` (novo):
    - tabela de 17 casos calculados à mão (desktop):
      - 7h noturnas sem pausa = 08:00; Turno 3 = 09:15; Turno 2 = 08:36;
      - pausa na meia-noite; saída depois das 5h; pausa toda dentro da noite, fora da conta;
      - entrada às 5h e saída às 22h, sem acréscimo;
      - 1 e 4 minutos noturnos (arredondamento); quase 24h;
      - ordem inválida; folga e extra; dia diferente;
    - prévia, grade e aviso (desktop e celular):
      - Turno 3 com a nota e o aviso de 46:15;
      - saída de segunda às 06:00 digitada na grade: 07:51 no dia e 44:51 na semana, ao vivo;
      - restaurar a segunda e trocar para o comercial tira a nota;
    - Conferir e xlsx (desktop e celular):
      - cargas e situação;
      - linha "Hora noturna" só no horário noturno;
      - resumo da aba Cliente;
      - todo texto cabe na célula (`xlsx_texto.py`);
    - aviso de pausa pela hora de relógio (desktop).
  - Valores esperados atualizados pela regra nova, com a conta no comentário:
    - `t_01`: Turno 3 com 46:15 e 09:15;
    - `t_05`: os 3 casos noturnos;
    - `t_12`: 00:00 na segunda dá 50:43, com a nota;
    - `t_21`: 00:00 na segunda dá 17:07.
- **Resultado:**
  - os 6 testes novos falham na versão anterior;
  - suíte inteira no fonte: 171 de 171 (4 min);
  - no build: `t_25` com 7 de 7 e `t_01` com 5 de 5;
  - capturas `shots/not-*.png` (prévia) e `shots/notc-*.png` (Conferir);
  - xlsx conferido no LibreOffice: a linha "Hora noturna" ocupa 2 linhas e aparece inteira.

## Pedido 21a. Campos de data digitados (dd/mm/aaaa) (commit 3be33a8)
- **Pedido (resposta 21a):** trocar o calendário do navegador por um campo digitado dd/mm/aaaa, como os de hora.
- **Antes:** a data de início da escala e a data própria de cada horário usavam `<input type="date">`. Em navegador em inglês, o campo mostrava mm/dd/aaaa: 05/01/2027 podia ser lido como 1º de maio.
- **Agora:**
  - campo de texto com teclado numérico e "dd/mm/aaaa" de exemplo (`dtA`). Usa o mecanismo dos campos de hora (`data-tm="d"`):
    - seleciona tudo ao entrar;
    - grava quando a data está completa;
    - normaliza ao sair ou com Enter;
    - mostra mensagem ao lado quando a data é inválida;
  - `dtFmt()`, enquanto se digita:
    - as barras entram sozinhas: 16122026 vira 16/12/2026; 4 vira "04/"; 16/3 vira "16/03/";
    - barra repetida é ignorada, e ponto e hífen viram barra;
    - o 9º dígito é recusado;
  - `pdt()`, ao gravar:
    - aceita 16/12/2026, 16122026, 16-12-2026, 16.12.2026, 1/2/2027 e 2026-12-16 (colado);
    - ano com 2 dígitos vira 20aa ao sair; enquanto se digita, espera os 4;
    - aceita anos de 2000 a 2099 e só dias que existem (29/02 só em ano bissexto); recusa 31/02, mês 13 e texto;
  - o estado continua em ISO: xlsx, CSV, limite semanal e estados salvos não mudam;
  - data inválida:
    - no início da escala, o campo fica vazio, com a mensagem; o Próximo pede a data, como antes;
    - na data própria do horário, o horário volta a seguir a data da empresa, e o campo mostra essa data;
  - `tmMask`, `tmCommit` e `tmShow` tratam hora e data. A mensagem da etapa Empresa não some quando a etapa Horários é redesenhada, e vice-versa.
- **Teste:**
  - `t_26_data.js` (novo):
    - tabela do `pdt` (29 casos) e do `dtFmt` (25 casos);
    - data de início (desktop e celular):
      - máscara e gravação ao completar;
      - 9º dígito recusado;
      - ano de 2 dígitos com Enter;
      - 31/02 com mensagem e `aria-invalid`;
      - barras digitadas;
    - data própria do horário (desktop e celular): própria, inválida, própria de novo e apagada;
    - navegador em inglês (en-US): mostra e aceita dd/mm/aaaa;
  - `tests/lib.js`: `open()` aceita `locale`;
  - `t_01` e `t_06` passam a digitar dd/mm/aaaa no lugar do formato do calendário (aaaa-mm-dd); `t_06` espera o campo mostrando 20/12/2026;
  - `t_03` (aleatório) sorteia, nos campos de data, datas digitadas válidas e inválidas.
- **Resultado:**
  - os 7 testes novos falham na versão anterior;
  - suíte inteira no fonte: 178 de 178;
  - no build: `t_26` com 8 de 8, `t_06` com 7 de 7 e `t_01` com 5 de 5;
  - capturas: `shots/dat-*.png` (31/02/2027 recusada) e `shots/datv-*.png` (máscara enquanto se digita a data própria).

## Pedido 25a. Nome da pessoa nos botões de cada linha da lista de funcionários (commit 233bad7)
- **Pedido (resposta 25: "verifique a melhor opção e inclua"):** o leitor de tela anunciava a caixa de seleção de cada funcionário só como "Selecionar".
- **Problema:** o botão de remover de cada linha também era só "Remover". Navegando com Tab ou pela lista de controles, as linhas ficavam iguais: não dava para saber quem seria selecionado ou removido.
- **Correção (a melhor opção):**
  - a caixa e o botão levam o nome da pessoa: "Selecionar Maria Conceição", "Remover Maria Conceição";
  - sem nome, levam a matrícula ("Selecionar matrícula 789"); sem os dois, o número da linha ("Selecionar funcionário 1");
  - os rótulos acompanham a edição do nome e da matrícula na própria linha, sem redesenhar a lista;
  - a lista de funcionários sem horário usa a mesma regra (`fLb`), que já trazia o nome.
- **Teste:** `t_19_acess.js` (desktop e celular):
  - rótulos das 3 linhas (nome, nome, só matrícula);
  - o nome acessível calculado pelo navegador (`getByRole`);
  - a lista de sem horário;
  - edição do nome e da matrícula na linha, até ficar sem os dois.
- **Resultado:**
  - o teste falha na versão anterior;
  - suíte inteira no fonte: 180 de 180;
  - no build: `t_19` com 22 de 22;
  - nada muda na tela (só o que o leitor de tela anuncia).

## Pedido 25b. Seletor "Quantos horários" abaixo da pergunta, no celular (commit 3964592)
- **Pedido (resposta 25):** no celular, o "tem?" de "Quantos horários diferentes a sua empresa tem?" ficava sozinho na 2ª linha, ao lado do seletor.
- **Causa:**
  - no celular, o seletor é o `select` nativo, com no máximo 120 px;
  - como elemento em linha dentro do rótulo, ele seguia o texto e dividia a linha com o fim da pergunta;
  - no computador, o seletor customizado (`.cs`) já é um bloco e ficava embaixo.
- **Correção:** `.qc label>select{display:block}`. O seletor fica numa linha só dele, abaixo da pergunta, com a mesma largura.
- **Teste:** `t_08_layout.js` (desktop e celular): o controle começa abaixo da última linha do texto, alinhado à esquerda, com até 120 px.
- **Resultado:**
  - o teste falha na versão anterior só no celular, onde estava o problema;
  - captura `shots/b1-mobile.png`: a pergunta inteira em cima e o seletor embaixo;
  - `shots/b1-desktop.png` ficou idêntica pixel a pixel à de antes;
  - suíte inteira no fonte: 182 de 182;
  - no build: `t_08` com 4 de 4.

## Pedido 25c. "Fica salvo neste navegador" (commit 5e35250)
- **Pedido (resposta 25):** a etapa Empresa e o tour diziam que o preenchimento "fica salvo neste aparelho". O dado fica no armazenamento do navegador (`localStorage`): em outro navegador do mesmo aparelho, ou no modo anônimo, ele não aparece.
- **Correção:** "neste navegador" nos dois textos:
  - etapa Empresa: "o que foi preenchido fica salvo neste navegador. Nada é enviado pela internet.";
  - tour, passo "Preencha por aqui": "O que você digita fica salvo neste navegador.".
  - O "guardar no aparelho" do visualizador de PDF do build continua: ali se trata de baixar o PDF.
- **Teste:** `t_20_baixos.js` (desktop e celular):
  - abre as orientações e percorre o tour até o passo "Preencha por aqui";
  - confere o texto do passo e o da etapa Empresa;
  - confere que "neste aparelho" não aparece em nenhum lugar da página, script incluído.
- **Resultado:**
  - o teste falha na versão anterior;
  - captura `shots/f0-*.png` com o texto novo;
  - suíte inteira no fonte: 184 de 184;
  - no build: `t_20` com 7 de 7.

## Pedido. Folga rotativa (commit 5541854)
- **Pedido:** nos horários com folgas que não são fixas (rotativas), um informativo de como configurar a folga: o cliente marca manualmente no sistema a folga desses colaboradores, e cada colaborador precisa ter 2 folgas por semana (obrigatório).
- **Respostas do cliente (perguntas desta mudança):**
  - pergunta no passo 1;
  - dias com expediente: os dias marcados como Trabalho são cadastrados no sistema com o horário, e a carga semanal conta 5 dias;
  - sem texto sobre o domingo;
  - também no xlsx, no Conferir, no checklist de envio e numa coluna nova no fim do CSV.
- **Antes:** a ferramenta só tinha folga fixa, nos dias marcados como Folga ou Extra na grade. Para um horário com folga rotativa, o cliente tinha duas saídas, e as duas davam errado:
  - marcar 5 dias de Trabalho, e o suporte cadastrava folgas fixas que não existem;
  - marcar 7 dias, e a carga semanal aparecia como 58:48, com o aviso da escala 5x2.
- **Agora:**
  - Campo `folga` do horário: `'fixas'` (padrão) ou `'rotativas'`.
    - `normS` aceita só esses dois valores; qualquer outro vira `'fixas'`.
    - A folga fixa fica fora da assinatura dos dados (`dsig`). Assim, um arquivo gerado antes deste campo continua concluído.
  - Passo 1 (Grade do horário): nova pergunta "Folgas deste horário", com Fixas e Rotativas.
  - Na rotativa, aparece o informativo de como cadastrar (`frBox`):
    - no sistema de ponto, o horário é cadastrado com expediente em todos os dias marcados como Trabalho;
    - toda semana, o cliente marca manualmente no sistema as 2 folgas de cada colaborador. Se um dia é fixo (por exemplo, domingo como Folga), ele marca a outra;
    - "É obrigatório que cada colaborador tenha 2 folgas por semana.";
    - com 5 dias de Trabalho ou menos, não sobra dia para a folga mudar. O informativo pede para marcar como Trabalho os dias em que o colaborador pode trabalhar e traz o botão "Marcar os 7 dias como Trabalho". Depois do clique, o foco vai para o informativo;
    - o informativo acompanha a troca do tipo de dia na grade.
  - Carga semanal da rotativa (`calc`): soma os 5 dias de Trabalho mais longos, que é a semana mais pesada possível.
    - Quando os dias têm cargas diferentes, o valor vem com "até" (por exemplo, "até 42:36"), e a prévia traz uma nota explicando.
    - O aviso de limite usa esse mesmo valor.
  - Avisos dos dias (`dOK`): na folga fixa, nada muda (o aviso aparece quando não são 5 dias de Trabalho). Na rotativa, o aviso aparece com 5 dias de Trabalho ou menos. Continua só aviso.
  - Modelo pronto aplicado a um horário com folga rotativa deixa os 7 dias como Trabalho.
  - Conferir: "folga rotativa" no resumo do horário, e um lembrete para marcar as folgas no sistema.
  - Checklist de envio: lembrete com os horários de folga rotativa (`frL`).
  - xlsx:
    - aba Horários criados: linha "Folgas" só nos horários com folga rotativa, dizendo o que cadastrar e o que o cliente marca. A carga semanal leva "até" quando for o caso;
    - aba Funcionários: a coluna Folga / Extra diz "Rotativa: 2 por semana, marcadas no sistema". Com um dia fixo, o dia vem antes e a rotativa passa a 1 por semana;
    - aba Cliente: a carga semanal de cada horário segue a mesma regra.
  - CSV: nova coluna "Folgas" no fim, com Fixas ou Rotativas. As outras colunas não mudam de lugar.
- **Teste:**
  - `t_27_folga.js` (novo):
    - tabela de cálculo (desktop), com 10 casos:
      - fixa com 5 e 7 dias;
      - rotativa com 7, 6, 5 e 4 dias;
      - domingo como Extra;
      - sábado curto;
      - sexta longa;
      - noturno;
      - confere também os textos, o estado salvo (`normS`), a assinatura e o horário novo;
    - passo 1 (desktop e celular), nesta ordem:
      - padrão Fixas;
      - Rotativas com 5 dias: informativo com o botão, aviso e sem a dica da folga fixa;
      - botão dos 7 dias: foco no informativo, 42:00 e sem aviso;
      - domingo como Folga pelo seletor do dia;
      - segunda até 18:00 digitada na grade: "até 42:36" e aviso de limite;
      - modelo pronto;
      - volta para Fixas;
    - Conferir, xlsx, CSV e checklist (desktop e celular), com 4 horários:
      - fixo;
      - rotativo com 7 dias;
      - rotativo com domingo fixo e sábado curto;
      - rotativo com 5 dias;
      - todo texto do xlsx cabe na célula;
    - sem folga rotativa, sem lembrete (desktop).
  - `t_07_config.js`: as 3 colunas da tolerância continuam conferidas, agora antes da coluna nova "Folgas", que também passa a ser conferida.
- **Resultado:**
  - 5 dos 6 testes novos falham na versão anterior. O que confere que não há lembrete sem folga rotativa passa lá, como esperado, porque lá não havia lembrete;
  - suíte inteira no fonte: 190 de 190;
  - no build: `t_27` com 7 de 7 e `t_07` com 11 de 11;
  - capturas:
    - `shots/fr-*.png`: passo 1 com 7 dias;
    - `shots/fr5-*.png`: passo 1 com 5 dias e o botão;
    - `shots/frp-*.png`: prévia;
    - `shots/frc-*.png`: Conferir;
    - `shots/frf-*.png`: checklist.

## Pedido. E-mail de envio (commit b728290)
- **Pedido:** no checklist de envio, o botão do e-mail deve abrir a mensagem já endereçada a lucas.primitz@realponto.com.br, com o assunto do envio da planilha dos novos horários e um texto pronto com os dados do cliente ("Olá, segue planilha criada referente aos novos horários..."). Isso responde a pergunta 16 (o destinatário estava vazio).
- **Antes:**
  - o link `mailto:` não tinha destinatário (`MAIL` vazio): o cliente precisava digitar o endereço, que não aparecia em lugar nenhum;
  - o assunto era "Escala 5x2 – <empresa>", e o texto tinha só a saudação, a empresa e o responsável;
  - as quebras de linha iam como `%0A`, e o padrão do link mailto (RFC 6068) pede CRLF (`%0D%0A`).
- **Agora:**
  - `MAIL='lucas.primitz@realponto.com.br'`.
  - Assunto: "Envio da planilha dos novos horários (escala 5x2) – <empresa>".
  - Texto (`mto()`), em linhas CRLF:
    - "Olá, equipe RealPonto!";
    - "Segue em anexo a planilha criada referente aos novos horários da escala 5x2 da empresa <empresa>, junto com o arquivo de importação para o sistema de ponto.";
    - empresa, responsável, contato, sistema de ponto, início da nova escala 5x2, total de horários e total de funcionários. Os rótulos são os da aba Cliente do xlsx. Contato e sistema só aparecem se preenchidos;
    - "Arquivos em anexo:", com o nome do xlsx e do csv, iguais aos baixados;
    - "Fico à disposição para qualquer dúvida." e a assinatura (responsável e empresa).
  - Tamanho do link: até 2.000 caracteres.
    - No Windows, o Chrome e o Edge deixam de abrir um link mailto perto de 2.048 caracteres: o clique não faz nada. Os relatos medem 2.042 no Chrome e 2.046 no Edge.
    - Um caso comum fica em cerca de 1.100 caracteres; uma empresa com nome longo e realista, contato e sistema, em cerca de 1.700.
    - Acima de 2.000, os textos longos são encurtados com reticências. Nos nomes de arquivo, o corte é no meio, para manter o `.xlsx` e o `_importacao.csv`. Em último caso, vão o assunto sem a empresa e um texto curto.
  - Passo 3 do checklist: "O e-mail abre com o destinatário, o assunto e o texto já preenchidos. Anexe os dois arquivos da pasta Downloads e envie para lucas.primitz@realponto.com.br." O endereço fica à vista para quem não tem programa de e-mail configurado.
  - Celular: no checklist, o botão de cada passo fica abaixo do texto, alinhado com ele. Antes, o botão ficava ao lado, e o texto do passo 3 ia para uma coluna de uns 100 px, com o endereço quebrado em 3 linhas.
  - O nome dos arquivos baixados vem de uma função só (`fnm`), usada no xlsx, no csv e no e-mail.
- **Teste:** `t_28_email.js` (novo):
  - desktop e celular: gera o xlsx e lê o link do botão "Abrir e-mail":
    - destinatário, assunto e o texto inteiro, linha a linha;
    - quebras só em CRLF e link com até 2.000 caracteres;
    - nomes dos arquivos no texto iguais aos baixados (xlsx e csv);
    - texto do passo 3 com o endereço, que cabe no cartão;
    - no celular, botão abaixo do texto e endereço numa linha; no computador, botão ao lado do texto;
    - clicar no botão marca o passo 3, e reabrir o checklist mantém o mesmo link;
  - desktop:
    - sem contato e sem sistema, as linhas somem;
    - contagem com 3 horários e 4 funcionários;
    - empresa e responsável muito longos: encurtados, com os nomes de arquivo cortados no meio;
    - nomes só com emoji: texto curto;
    - sempre com até 2.000 caracteres.
- **Resultado:**
  - os 3 testes novos falham na versão anterior: o destinatário vem vazio, e `mto` não existe;
  - sem a regra nova do CSS, o teste falha no celular: endereço em 3 linhas e botão ao lado;
  - suíte inteira no fonte: 193 de 193;
  - no build: `t_28` com 4 de 4;
  - capturas:
    - `shots/mail-*.png`: checklist;
    - `shots/frf-*.png`: checklist com folga rotativa.

## Extra. Clique duplo no "Próximo" do tour (commit 8790a6c)
- **Achado:** numa rodada da suíte, o teste do 25c (`t_20`) falhou no computador com o erro de JavaScript `Cannot read properties of undefined (reading 's')`. Nas rodadas anteriores, o mesmo teste tinha passado.
- **Causa:**
  - no tour da primeira visita, o "Próximo" avança o passo, rola a tela e agenda o desenho do passo para 60 ms depois (`setTimeout(pos,60)`);
  - um 2º clique antes disso que encerre o tour (clique duplo no penúltimo passo, por exemplo) remove o tour, mas o desenho agendado continua;
  - 60 ms depois, `pos()` procura o passo seguinte ao último, que não existe, e dá erro;
  - o teste do 25c clicava no "Próximo" sem esperar o passo seguinte aparecer. Quando os cliques saíam mais rápidos que 60 ms, ele caía nessa corrida.
- **Correção (`tour()`):**
  - o desenho agendado fica guardado (`tmo`). Um novo clique cancela o anterior, e encerrar o tour cancela o pendente;
  - `pos()` não desenha se o passo não existe, se o tour já saiu da página ou se o elemento do passo sumiu.
- **Teste:** `t_20_baixos.js`:
  - novo (desktop e celular): avança um passo de cada vez até o penúltimo e dá clique duplo no "Próximo". O tour fecha, grava que já foi visto, e não há erro no navegador;
  - 25c: depois de cada "Próximo", espera o contador do passo mudar (ou o tour fechar) antes de ler o texto, e confere que cada passo foi lido uma vez. As checagens do texto continuam as mesmas.
- **Resultado:**
  - o teste novo falha na versão anterior nas 3 rodadas, no computador e no celular, com o mesmo erro;
  - suíte inteira no fonte: 195 de 195;
  - no build: `t_20` com 9 de 9.

## Pedido. Analista que fechou a proposta, no e-mail de envio (commit 66037c6)
- **Pedido:** na opção de envio por e-mail, o cliente informa qual analista fechou a proposta, e o e-mail do analista entra junto com o do coordenador do suporte, Lucas Primitz, que vai sempre.
  - Lista de 11 analistas, cada um com o seu e-mail @realponto.com.br.
- **Respostas do cliente (perguntas desta mudança):**
  - o analista vai como destinatário principal (Para), e o Lucas Primitz em cópia (Cc);
  - a escolha é opcional: sem analista, o e-mail vai só para o Lucas Primitz, em Para;
  - o texto do e-mail ganha a linha "Analista: Nome".
- **Agora:**
  - `ANL`: os 11 analistas, em ordem alfabética, com nome e e-mail.
  - Passo 3 do checklist: seletor "Analista que fechou a proposta com você (opcional)".
    - Começa em "Não sei ou não lembro".
    - No computador, usa o seletor customizado da ferramenta; no celular, o nativo.
  - Com um analista escolhido:
    - o link fica `mailto:<analista>?cc=lucas.primitz@realponto.com.br&subject=…&body=…`. Há um endereço em cada campo e nenhum separador: com 2 endereços no mesmo campo, o Outlook no Windows espera ponto e vírgula, e o iPhone, vírgula;
    - o texto do passo 3 diz "envie para <analista>, com cópia para lucas.primitz@realponto.com.br";
    - a linha "Analista: Nome" entra no texto do e-mail, depois do contato.
  - A troca atualiza na hora o texto do passo 3 e o link, sem redesenhar o checklist. O foco fica no seletor.
  - A escolha fica salva (`S.ana`).
    - `normS` só aceita um e-mail da lista; qualquer outro valor vira vazio.
    - Fica fora da assinatura dos dados (`dsig`): escolher o analista depois de gerar não pede para gerar de novo.
  - Seletor customizado dentro do checklist: ao abrir a lista, `raise` subia o `z-index` de todos os elementos acima dele até o `<body>`, e o fundo do checklist (`#fim`) caía de 200 para 75.
    - Numa janela estreita com mouse, a barra do topo (`.tb`, 120) ficava por cima do checklist.
    - Agora a subida para no fundo do checklist (`.fimw`), como já parava no `.mb2`.
  - Escape com a lista do seletor aberta, dentro do checklist: fechava a lista e também o checklist inteiro.
    - O diálogo já deixava a tecla para a lista quando ela estava aberta, mas o seletor customizado fechava a lista antes, e o diálogo não a via mais aberta.
    - Agora o Escape com a lista aberta fecha só a lista, e o foco fica no seletor; outro Escape fecha o checklist. Vale para qualquer seletor customizado dentro de um diálogo.
- **Teste:** `t_28_email.js`:
  - novo (desktop e celular):
    - a lista de analistas, com nome, e-mail e a ordem;
    - o rótulo do seletor;
    - escolher Tarcisio Lucas pela tela: no computador, pelo seletor customizado, com o checklist acima de tudo enquanto a lista está aberta; no celular, pelo nativo;
    - Para, Cc, assunto e o texto inteiro, com a linha Analista;
    - o texto do passo 3;
    - a escolha salva, sem pedir para gerar de novo;
    - reabrir o checklist mantém a escolha;
    - voltar a "Não sei ou não lembro" tira o Cc e a linha;
    - no computador, pelo teclado: Enter abre a lista; Escape fecha só a lista, com o checklist aberto e o foco no seletor; outro Escape fecha o checklist;
  - desktop, no teste das linhas opcionais:
    - analista com nomes longos e só com emoji: Para e Cc certos, com até 2.000 caracteres;
    - `normS` com o analista ausente, vazio, da lista, fora da lista e número;
    - assinatura dos dados sem o analista;
  - "passo 3 cabe na tela": passa a ignorar o que não aparece na tela (opções da lista fechada), que tem retângulo vazio em (0,0). O que aparece continua conferido, e a falha agora diz qual elemento saiu do cartão.
- **Resultado:**
  - os 3 testes com analista falham na versão anterior, e o teste sem analista passa lá, como esperado;
  - sem a correção do `raise`, o teste falha no computador (`z-index` 75 em vez de 200) e passa no celular, que usa o seletor nativo;
  - sem a correção do Escape, o teste falha no computador (o checklist fechava junto com a lista) e passa no celular;
  - suíte inteira no fonte: 197 de 197;
  - no build: `t_28` com 6 de 6;
  - capturas:
    - `shots/ana-*.png`: checklist com o analista escolhido;
    - `shots/anao-desktop.png`: lista aberta;
    - `shots/mail-*.png`: checklist sem analista.

## Pedido. Horários sem descer a tela, parte 1: passo 1 (Grade) em duas colunas no computador (commit fefdabd)
- **Pedido (do chefe, repassado pelo cliente):** no preenchimento do horário, não precisar descer a tela, preencher e voltar para cima. Manter visíveis a tabela de criação e o horário sendo criado. Deixar fácil de entender, sem tanto informativo.
- **Respostas do cliente (perguntas desta mudança):**
  - no computador, campos à esquerda e a tabela da semana à direita;
  - com mais de um horário, abas no topo (parte 2);
  - informativos: "mantenha". Todos os textos ficam; só o espaço foi reorganizado;
  - passo 2 em duas colunas (parte 3).
- **Antes (1366x900):**
  - no passo 1, o atalho do modelo e a tabela da semana (735 px de altura) ficavam em cima, e os campos (entrada, saída, pausa, folgas) embaixo;
  - a entrada ficava 1.133 px abaixo do topo da tabela, e o cartão tinha 1.988 px de altura;
  - quem digitava a entrada não via a tabela, e para conferir a tabela precisava subir.
- **Agora:**
  - computador com 1240 px de largura ou mais: o passo 1 tem duas colunas:
    - esquerda (400 px): atalho do modelo pronto, nome, horário de trabalho e pausa (num quadro só) e folgas;
    - direita: prévia da semana, com a linha do tempo (a legenda fica ao lado do título), a dica, a tabela compacta, o resumo e os avisos;
    - o cartão do passo 1 caiu de 1.988 para 799 px. Na tela de 1366x900, os campos, a tabela inteira, o resumo, o aviso de limite e o "Próximo passo" aparecem juntos;
    - continuam passando da tela: o informativo da folga rotativa (o texto é longo) e, no horário noturno acima do limite, parte do aviso;
  - os textos são os mesmos (resposta "mantenha"). Mudaram só os espaçamentos, os tamanhos e a posição;
  - os botões do assistente (Voltar, Próximo passo, Concluir) ficam presos no pé da tela enquanto o cartão aparece, como já era no celular;
  - janela de computador mais estreita (821 a 1239 px): os campos vêm antes da semana, como no celular. Antes vinham depois;
  - ao avançar, voltar, concluir, editar, duplicar ou adicionar um horário, a tela para com o cartão logo abaixo do cabeçalho fixo (`toCard`).
    - Antes, o título do horário e os passos ficavam escondidos atrás do cabeçalho: 119 px no computador e 86 px no celular.
    - A posição vem do `offsetTop`, que ignora a animação de entrada do cartão (16 px), e é calculada no quadro seguinte, quando os seletores já foram redesenhados;
  - correção junto: o "+" da tabela (voltar a ser dia de trabalho) herdava a margem e o espaçamento da caixa `.ok`. O botão ficava torto, e as linhas de folga ficavam mais altas (58 px contra 44).
- **Teste:** `t_29_tela.js` (novo):
  - computador 1366x900, depois de "← Voltar" no passo 2:
    - todos os campos, as 9 linhas da tabela, o resumo, o aviso de limite e o título do horário ficam entre o cabeçalho fixo e o rodapé;
    - os campos ficam à esquerda da tabela, na mesma altura;
    - o "Próximo passo" fica na tela;
    - as 7 linhas da semana têm a mesma altura;
    - digitar a entrada atualiza a segunda-feira, e a tela não rola;
  - janela de 1100 px e celular: modelo, nome, horário e folgas antes da semana, sem rolagem lateral;
  - computador e celular: ao avançar para o passo 2, o título do horário fica até 40 px abaixo do cabeçalho fixo.
- **Resultado:**
  - na versão anterior, 4 dos 6 falham. O do celular na janela estreita passa lá, porque a ordem no celular não mudou;
  - suíte inteira no fonte: 202 de 202;
  - no build: `t_29` com 6 de 6;
  - capturas:
    - `shots/g1-*.png`: passo 1 preenchido;
    - `shots/g1v-*.png`: passo 1 vazio.

## Pedido. Horários sem descer a tela, parte 2: abas dos horários (commit 0d7367d)
- **Pedido:** ao adicionar um horário novo, começar no topo de novo, com só o horário em criação na tela. Resposta do cliente: abas no topo.
- **Antes:**
  - os horários ficavam um embaixo do outro: os concluídos como resumo, e o que estava em criação com o assistente, na posição dele na lista;
  - o "+ Adicionar outro horário" ficava no fim da etapa, e o horário novo aparecia no fim da lista, depois dos resumos.
- **Agora:**
  - uma faixa de abas acima dos horários (`hTabs`), uma aba por horário, com número, nome (ou "Horário N") e situação ("✓ Concluído" ou "Pendente"). O "+ Adicionar outro horário" fica no fim da faixa;
  - só o horário da aba escolhida aparece, no painel `#hp`:
    - pendente: com o assistente;
    - concluído: com o resumo e o "Editar". Ver a aba de um horário concluído não o reabre;
  - a aba escolhida fica salva em `S.act`. Sem escolha válida, `selIdx()` escolhe o primeiro pendente, ou o primeiro;
  - adicionar ou duplicar abre o horário novo na sua aba, no passo 1, com o cartão logo abaixo do cabeçalho fixo;
  - concluir passa para a aba do próximo horário pendente. Se não houver, fica no que acabou de ser concluído, com o resumo;
  - remover deixa escolhido um horário que existe;
  - acessibilidade:
    - `tablist`, `tab` e `tabpanel`;
    - cada aba tem `aria-selected` e `aria-controls`, e só a escolhida entra no Tab;
    - setas, Home e End escolhem a aba e levam o foco a ela;
  - celular: as abas quebram linha, sem rolagem lateral;
  - `toCard` passa a esperar dois quadros. Os seletores customizados são redesenhados num `requestAnimationFrame`, e o seletor "Quantos horários" diminuía 11 px depois da conta, deixando o cartão novo 3 px atrás do cabeçalho;
  - campo sem `data-i` dentro do cartão: o horário vem do id do cartão (`wc<i>`), e não da posição dele na lista. Com as abas, só há um cartão na tela.
- **Teste:** `t_30_abas.js` (novo):
  - desktop e celular:
    - as abas e o painel (papéis, `aria-selected`, `tabindex`, `aria-controls`, `aria-labelledby`), com número, nome e situação;
    - só o horário escolhido aparece;
    - o "+ Adicionar" fica na faixa;
    - a aba de um horário concluído mostra o resumo e não o reabre, e a escolha fica salva;
    - "+ Adicionar outro horário" abre o novo na sua aba, no passo 1, com o cartão até 30 px abaixo do cabeçalho fixo. Concluir esse horário, sem outro pendente, deixa a aba nele, com o resumo;
    - concluir um horário passa para o próximo pendente, no passo 1;
    - remover o horário da aba escolhida deixa escolhido um que existe;
  - desktop: setas, Home e End, com o foco acompanhando;
  - testes ajustados para escolher antes a aba do horário 2, com as mesmas checagens: `t_14` (M3 e M4) e `t_19` (M12c).
- **Resultado:**
  - na versão anterior, os 9 testes de abas falham;
  - suíte inteira no fonte: 211 de 211;
  - no build: `t_30` com 10 de 10, `t_29` com 6 de 6, `t_14` com 9 de 9 e `t_19` com 22 de 22;
  - capturas:
    - `shots/ab-*.png`: abas com o horário 2 em criação;
    - `shots/abr-*.png`: aba do horário 1, concluído, com o resumo.

## Pedido. Horários sem descer a tela, parte 3: passo 2 (Configuração) em duas colunas no computador (commit 797b056)
- **Pedido:** o mesmo da parte 1. Resposta do cliente: passo 2 em duas colunas.
- **Antes (1366x900):**
  - o passo 2 ficava numa coluna central de 720 px: almoço, virada do dia, tolerâncias e hora extra, uma pergunta embaixo da outra;
  - o cartão tinha 1.716 px de altura, e para chegar ao "Próximo passo" era preciso descer a tela.
- **Agora:**
  - computador com 1240 px de largura ou mais: o passo 2 usa a largura toda do cartão, em duas colunas:
    - esquerda: almoço (livre ou compensado), virada do dia e, embaixo, a linha do DSR;
    - direita: tolerâncias e percentual de hora extra;
  - o cartão caiu de 1.716 para 779 px. Na tela de 1366x900, todas as perguntas e os botões aparecem juntos;
  - continuam passando da tela, com os botões visíveis no pé dela:
    - a dica de jornada noturna, quando aparece;
    - os percentuais de hora extra, quando "Haverá alteração" está marcado;
  - os textos são os mesmos (resposta "mantenha");
  - janela estreita e celular: sem mudança. Uma coluna, na mesma ordem e com a mesma altura: 1.756 px em 1100 px de largura e 2.036 px no celular.
- **Teste:** `t_29_tela.js`:
  - computador 1366x900, depois do "Próximo passo":
    - o título, as opções de almoço e de virada do dia, a tolerância do art. 58, os 4 campos de tolerância e a explicação deles, as opções de hora extra e a linha do DSR ficam entre o cabeçalho fixo e o rodapé;
    - o almoço fica à esquerda da tolerância do art. 58, na mesma altura;
    - "Voltar" e "Próximo passo" ficam na tela;
  - janela de 1100 px e celular: almoço, virada do dia, tolerâncias, hora extra e DSR, nessa ordem, sem rolagem lateral.
- **Resultado:**
  - na versão anterior, o teste do computador falha: a virada do dia, as tolerâncias, a hora extra e o DSR ficavam fora da tela. O teste da janela estreita e do celular passa lá, porque a ordem não mudou;
  - suíte inteira no fonte: 214 de 214;
  - no build: `t_29` com 9 de 9;
  - capturas: `shots/g2-*.png`.

## Pedido. Nova criação do horário, parte 1: passo 2 em lista ("Deseja acrescentar ou mudar as configurações do horário?") (commit 4d970ba)
- **Pedido (com imagem de exemplo):**
  - no passo 1, só a planilha, preenchida direto;
  - no passo 2, "Deseja acrescentar/mudar as configurações do horário?", com o percentual de hora extra, folga fixa ou rotativa, horário com ou sem pausa e as outras configurações;
  - a tela de criação fica fixa, sem precisar descer, e sem excesso de informação.
- **Respostas do cliente (perguntas desta mudança):**
  - passo 2 em lista, com o padrão de cada configuração e "Mudar";
  - a linha do almoço se chama "Configuração do horário", com "Almoço livre" e "Compensado";
  - na grade do passo 1, cada dia é digitado, e a coluna Ações fica na lateral (parte 2);
  - no passo 1, só a grade e os avisos quando houver problema (parte 2).
- **Antes:**
  - o passo 1 tinha o nome do horário, a opção "Este horário não possui pausa" e as folgas;
  - o passo 2 mostrava todas as perguntas abertas: almoço, virada do dia, tolerâncias, hora extra e DSR.
- **Agora, no passo 2:**
  - título "Deseja acrescentar ou mudar as configurações do horário?", com "Já vem com o padrão. Mude só o que for diferente.";
  - uma linha por configuração, com o valor atual: Nome do horário, Pausa, Configuração do horário, Folgas, Hora extra, Tolerâncias, Virada do dia e DSR;
  - "Mudar" abre só aquela configuração (`CFO`): abrir outra fecha a anterior, e "Fechar" fecha. Trocar de passo, de aba ou de horário fecha a que estiver aberta;
  - Configuração do horário: "Almoço livre" e "Compensado" ficam sempre à vista, porque a escolha é obrigatória quando há pausa. A explicação de cada opção fica em "O que é cada opção?";
  - Pausa: "Com pausa, das 12:00 às 13:00" ou "Sem pausa":
    - pausa em branco no passo 1 quer dizer horário sem pausa;
    - "Sem pausa" tira a pausa do horário, também dos dias diferentes;
    - "Com pausa" sem os horários da pausa mostra um aviso na linha, com "Voltar ao passo 1", e o "Próximo passo" não avança;
    - digitar a pausa no passo 1 faz o horário voltar a ter pausa;
  - Folgas: "Fixas (sábado e domingo)" ou "Rotativas: 2 por semana, marcadas no sistema de ponto". O informativo da folga rotativa, com o botão dos 7 dias, fica dentro da linha;
  - Hora extra, Tolerâncias e Virada do dia: os mesmos campos e textos de antes, dentro da linha. A dica da jornada noturna aparece embaixo da Virada do dia, sem precisar abrir;
  - erro de hora extra, de tolerância ou de virada do dia no "Próximo passo" reabre a linha certa;
  - o nome do horário muda a aba enquanto se digita;
  - no computador, a lista inteira cabe na tela de 1366x900, com os botões.
- **Passo 1 (até a parte 2):** saem o nome, o "sem pausa" e as folgas, e a pausa não fica mais travada. Com só uma das duas horas da pausa, a mensagem diz para deixar as duas em branco se não houver pausa.
- **Teste:**
  - `t_29_tela.js`:
    - passo 2 no computador: as 8 linhas com o valor atual e "Mudar", tudo na tela com os botões, e uma configuração aberta por vez;
    - janela estreita e celular: as linhas na ordem, sem rolagem lateral;
  - `t_31_config.js` (novo, desktop e celular):
    - pausa em branco vira "Sem pausa";
    - "Com pausa" sem os horários avisa, não avança e volta ao passo 1;
    - com a pausa, a configuração do horário é obrigatória;
    - "Sem pausa" tira a pausa, também do dia diferente;
    - o nome muda a aba;
    - erro de hora extra reabre a linha;
  - ajustados para o novo caminho, com as mesmas checagens:
    - `t_01`: sem pausa pela pausa em branco, conferido no passo 2;
    - `t_07`: hora extra e tolerâncias abertas com "Mudar";
    - `t_21`: o foco sai para a entrada, porque o nome foi para o passo 2;
    - `t_27`: a pergunta das folgas e o informativo no passo 2.
- **Resultado:**
  - na versão anterior, os 4 testes do `t_31` falham, e também os do passo 2 do `t_29`;
  - suíte inteira no fonte: 218 de 218;
  - no build: `t_31` com 5 de 5, `t_29` com 9 de 9, `t_07` com 11 de 11, `t_27` com 7 de 7 e `t_01` com 5 de 5;
  - capturas:
    - `shots/g2-*.png`: passo 2 em lista;
    - `shots/fr-*.png` e `shots/fr5-*.png`: linha "Folgas" com o informativo da folga rotativa;
    - `shots/he-*.png`: linha "Hora extra" aberta.

## Pedido. Nova criação do horário, parte 2: passo 1 só com a grade (planilha), cada dia digitado (commit 1338a2b)
- **Pedido:** como na imagem de exemplo, o passo 1 é a planilha preenchida direto, podendo ter funções para a criação. A tela fica fixa, sem descer e sem excesso de informação.
- **Respostas do cliente (perguntas desta mudança):**
  - cada dia é digitado: o horário de um dia não se repete sozinho nos outros;
  - a coluna Ações continua na lateral;
  - só a grade e os avisos quando houver problema.
- **Antes:**
  - o passo 1 tinha campos (entrada, saída e pausa) que valiam para todos os dias, e a tabela da semana era uma prévia: editar uma célula criava um "dia diferente", com "restaurar";
  - havia também a linha do tempo, as dicas, o texto do modelo pronto e o resumo da carga.
- **Agora:**
  - o passo 1 é só a grade, na largura do cartão:
    - os dias ficam nas linhas, com o tipo do dia;
    - as colunas são Entrada 1, Saída 1, Entrada 2, Saída 2, Carga e Ações;
    - o cabeçalho e a coluna dos dias ficam em azul, com células brancas para digitar, como na imagem;
  - cada dia é digitado (`dv`), e nenhum dia pega sozinho o horário de outro;
  - funções de criação:
    - acima da grade: "Modelo pronto", que preenche os dias de Trabalho, e "Limpar a grade", com confirmação;
    - na coluna Ações: ↓ copia o dia para os dias de Trabalho abaixo, ✕ marca folga, e + volta a ser dia de trabalho, com os horários que já estavam digitados;
    - no celular: "copiar para todos";
  - horário sem pausa: só Entrada 1 e Saída 1, como nas marcações do ponto. Se algum dia tiver Entrada 2 ou Saída 2, o horário tem pausa, e todos os dias precisam das 4 colunas;
  - embaixo da grade ficam só:
    - o total da semana, na própria grade, com a composição da folga rotativa ("5 dias de trabalho e 2 folgas rotativas") e o "até" quando os dias têm cargas diferentes;
    - o aviso de limite (42h);
    - quando acontecem, os avisos de ordem, de pausa (art. 71) e de dias de Trabalho;
  - saíram a linha do tempo, as dicas, o texto do modelo pronto e o resumo da carga;
  - "Próximo passo": cita os dias incompletos ("Preencha as 4 colunas de Segunda-feira e Terça-feira…") e pede pelo menos um dia de Trabalho. O erro de ordem cita o dia, também quando é o primeiro;
  - o aviso de duração da pausa só aparece com a ordem certa. Com a ordem errada, o aviso da ordem basta;
  - "Com pausa" e "Sem pausa", no passo 2, mudam a grade:
    - sem pausa: a saída final vai para a Saída 1, e a pausa sai;
    - com pausa: a saída vai para a Saída 2, e o "Próximo passo" pede a pausa no passo 1;
  - "Marcar os 7 dias como Trabalho" (folga rotativa): os dias que viram Trabalho sem nada digitado recebem o horário do 1º dia de Trabalho;
  - por dentro:
    - o padrão (`ent`, `p1`, `p2` e `sai`), os dias diferentes (`ov`) e o "sem pausa" saem da grade (`dvSync`), então o Conferir, o xlsx e o CSV continuam iguais;
    - um estado salvo antes da grade é convertido ao abrir (`dvFrom`), sem contar como correção;
    - a grade fica fora da assinatura dos dados (`dsig`): um arquivo gerado antes continua concluído;
    - saiu o CSS das duas colunas antigas do passo 1 (`.gw`, `.gc` e `.pn2`), que ficou sem uso;
  - celular:
    - os mesmos dias em cartões, com o total embaixo;
    - cada campo com a legenda da coluna em cima (Entrada 1, Saída 1, Entrada 2 e Saída 2). Antes os cartões eram só a prévia, e as horas eram digitadas nos campos com nome; agora os cartões são o único lugar de digitar;
    - "Modelo pronto" com o nome em cima e o seletor na largura do cartão. Com a largura mínima de 300 px do computador, o seletor saía do cartão.
- **Teste:**
  - `t_32_grade.js` (novo):
    - estado antigo convertido (com dia diferente e sem pausa), grade inválida refeita e assinatura sem a grade;
    - derivação: dias iguais, sexta diferente, só Entrada 1 e Saída 1, saída na Saída 2, dia vazio e segunda de folga;
    - desktop e celular: cada dia digitado, copiar, folga e trabalho (coluna Ações; no celular, o seletor e "copiar para todos"), limpar com confirmação, modelo pronto e dias incompletos citados;
  - `t_29_tela.js`, passo 1:
    - só a grade, na largura do cartão, com as colunas, tudo na tela;
    - digitar muda só aquele dia, sem a tela rolar;
    - janela estreita e celular: a barra de criação antes da grade, cada campo com o nome visível (a coluna da grade ou a legenda do cartão) e nada saindo do cartão;
  - `t_29_tela.js`, passo 2 em janela estreita e celular: nada saindo do cartão;
  - checagem nova `vaza` (`t_29`): confere, elemento por elemento, se algo sai da largura do cartão. A checagem anterior (`scrollWidth` da página) continua, mas não acusa isso, porque o `body` tem `overflow-x:hidden`;
  - ajustados, com as mesmas checagens:
    - `t_01`, `t_04`, `t_05` e `t_12`: a grade no lugar dos campos;
    - `t_19`: os nomes das células passam a ser Entrada 1, Saída 1, Entrada 2 e Saída 2, como as colunas;
    - `t_21`: as células da grade no lugar dos campos, e o estado conferido na grade;
    - `t_25` e `t_27`: o total da grade no lugar do resumo;
    - `t_31`: a pausa pela grade.
- **Resultado:**
  - na versão anterior, os 3 testes do `t_32` e os 3 do passo 1 do `t_29` falham;
  - sem a correção do celular, o `t_29` acusa:
    - o seletor de modelo e o nome dele saindo do cartão (seletor de 94 a 394 px, cartão de 16 a 374 px);
    - os 8 campos conferidos sem nome visível;
  - suíte inteira no fonte: 221 de 221;
  - no build: `t_32` com 4 de 4, `t_29` com 9 de 9, `t_31` com 5 de 5, `t_21` com 15 de 15, `t_27` com 7 de 7, `t_01` com 5 de 5, `t_25` com 7 de 7 e `t_19` com 22 de 22;
  - gerado pela grade (segunda digitada, ↓ e sexta com saída às 16:24): o xlsx traz a sexta com 07:24 e a semana com 41:00, e o CSV traz a exceção "Sex 08:00–12:00 / 13:00–16:24";
  - capturas:
    - `shots/g1-*.png`: grade preenchida;
    - `shots/g1v-*.png`: grade vazia.

## Pedido. Nova criação do horário, parte 3: "Mudar" mostra a configuração inteira
- **Pedido:** a tela de criação sem precisar descer. Medido depois da parte 2: no passo 2, em 1366x900, a configuração aberta com "Mudar" ficava com o fim atrás dos botões presos no pé da tela, e a tela não se mexia.
  - Virada do dia noturna, com a dica: 61 px.
  - Hora extra com os percentuais: 91 px.
  - Folgas com o informativo da rotativa: 102 px.
  - Tolerâncias: 192 px.
- **Causa:** abrir uma linha só redesenhava a lista; nada levava a linha aberta para a área visível.
- **Correção:** `toCfg(linha)`, chamado depois de "Mudar" (`cfm`) abrir uma linha:
  - espera dois quadros, como o `toCard`, para medir a linha já desenhada;
  - se o fim da linha passa dos botões (`.wb`), rola a tela o necessário, com 8 px de folga;
  - se a linha não couber inteira, o topo dela para logo abaixo do cabeçalho fixo (`.stw`);
  - a linha que já cabe não mexe na tela. Fechar não rola.
- **Teste:** `t_29_tela.js`, novo, no computador (1366x900): Folgas (rotativa), Hora extra (alterar), Tolerâncias e Virada do dia (noturna) abertas ficam inteiras entre o cabeçalho e os botões, e a tela rolou; Pausa, que já cabia, não mexe na tela.
- **Resultado:**
  - na versão anterior, o teste novo falha (Folgas aberta fora da tela);
  - medido de novo: as 4 linhas abertas ficam inteiras na tela em 1366x900 e em 1280x800;
  - suíte inteira no fonte: 222 de 222;
  - suíte inteira no build: 222 de 222;
  - captura: `shots/tol-*.png`, Tolerâncias aberta (computador e celular).
