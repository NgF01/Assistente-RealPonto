# Entrega: Assistente Escala 5x2 RealPonto

Situação em 08/12/2026:
- etapas 1 e 2 concluídas, testadas no fonte e no build;
- Etapa 3:
  - as respostas 13b, 21a e 25 viraram 5 mudanças, cada uma com o seu commit;
  - nas respostas 20a, 22b e 24, fica o que já existia;
- continuam com você as perguntas 16 a 19 e 23, e três decisões novas sobre a hora noturna (veja "Etapa 3: o que ainda depende de você", no fim).

## Arquivos
| Arquivo | O que é |
|---|---|
| `Escala_5x2_fonte.html` | Código-fonte editável (0,21 MB). |
| `dist/Escala_5x2_Assistente_RealPonto.html` | Arquivo para distribuir: um arquivo só, com os 4 PDFs de apoio embutidos (29,65 MB), como você pediu (resposta 24). É gerado com `python3 build_embed.py` e fica fora do git. |
| `AUDITORIA.md` | Auditoria da etapa 1: 30 achados, 27 reproduzidos na prática. |
| `CORRECOES.md` | Problema, causa, correção, teste e resultado de cada item. |
| `CLAUDE.md` | Guia do projeto: arquitetura, regras de negócio, pendências e como testar. |
| `tests/` | Suíte de testes reutilizável. |

## O que mudou (Etapa 2)

### Críticos
| Item | O que mudou | Commit |
|---|---|---|
| C1 | A ordem entrada < pausa < volta < saída é validada no horário padrão e nos dias diferentes, aceitando a virada da meia-noite. Antes, o xlsx saía com carga "-14:-36". | a1308dc |
| C2 | Gerar o xlsx ou o csv revalida todas as etapas, e o Conferir mostra a pendência. Antes, dava erro de JS sem mensagem. | f71407f |
| C3 | Os horários seguem a data de início da empresa, exceto os que têm data própria. | 86a877d |
| C4 | Hora extra alterada é obrigatória, de 50% a 300%. A tolerância do Art. 58 vem marcada e travada (5/5 por marcação, 10/10 por dia). | ad770c4 |
| C5 | Matrícula e nome obrigatórios; 0123 é a mesma matrícula que 123. | 3748d3c, 67269c4 |
| C6 | Colar e importar lista (.csv/.xlsx) aceita aspas, cabeçalho em qualquer ordem e colunas extras, e informa as linhas ignoradas. | 0a36579 |

### Médios
| Item | O que mudou | Commit |
|---|---|---|
| M1 | Fechamento (virada do dia) dentro da jornada bloqueia. | db54d1a |
| M2 | Dias de trabalho diferentes de 5 só geram aviso, inclusive no Conferir. | 9814088 |
| M3 | Remover um horário pede confirmação. | 8b8cb00 |
| M4 | A busca de funcionários vale só no horário onde foi feita. | c72b912 |
| M5 | Com busca ativa, "Selecionar todos" marca só os encontrados. | 05927c5 |
| M6 | Estado salvo antigo ou corrompido é normalizado, com cópia de segurança. | ce07d7f |
| M7 | A impressão mostra o Conferir, sem página em branco. | 54d8394 |
| M8 | O CSV protege campos que o Excel leria como fórmula. | d32579c |
| M9 | Mudança feita depois de gerar volta a "pendente". | e5af543 |
| M10 | Lista com 600 funcionários: de 160–230 ms para 12–26 ms por caixa marcada. | 7b95bd3 |
| M11 | Aviso quando o navegador não grava o progresso. | c7bfe76 |
| M12 | Acessibilidade: teclado, ARIA, diálogos, foco e nomes dos campos. | e580617, 4dcd94e, c751c88, 2e34e61, 5d77e10 e o ajuste de foco |

### Baixos
| Item | O que mudou | Commit |
|---|---|---|
| B1 | O seletor de quantidade de horários mostra o valor real. | 91c2203 |
| B3 | O xlsx não leva caracteres inválidos, e a altura de linha fica em até 409. | f1a079b |
| B5 | Código morto removido. | 1f12f33 |
| B12 | `build_embed.py` sem caminhos fixos, com argumentos e checagem dos PDFs. | 479f5ec |

### Pedidos seus e extras
| Item | O que mudou | Commit |
|---|---|---|
| Limite semanal | Aviso acima do limite da vigência (44h, 42h ou 40h) e "Tudo certo" dentro dele, na prévia, no Conferir e no xlsx. | 9814088 |
| Pausa (art. 71) | Só avisos. | e7560ad |
| Hora como no Excel | 8, 0800, 8:00 ou 8h30 viram HH:MM. Enter desce na grade. Hora inválida esvazia o campo e explica o motivo. | 294dd85 |
| Fonte do sistema | Sem Google Fonts; nada é buscado fora do arquivo. | a676dbc |
| Sem emojis | Na interface e no visualizador do build. | 69556ae |
| Extra: redesenho | Mudar o tamanho da tela sem trocar de modo não apaga mais mensagens nem o foco. | 2ec53e3 |
| Extra: foco | Remover funcionário pelo teclado não deixa o foco no ✕ do próximo. | 06539e2 |
| Hora extra em células | No xlsx, "HE dias de trabalho" e "HE descanso e feriado" ficam em células separadas. Na tela, o 2º campo é "Descanso/feriado (%)". A regra segue a escala: dia de Trabalho usa o 1º percentual; Folga, Extra e feriado usam o 2º. | bfc0a70 |
| Hora já formatada | Ao digitar, 8 vira "08:" e 0830 vira "08:30". O 5º dígito é recusado. pm, ponto e vírgula são recusados ao sair, com a mensagem. Mudança: "123" agora mostra "12:3" e é recusado (antes virava 01:23 sem aparecer no campo). | 190776b |
| Extra: avisos da prévia | O quadro "Tudo certo" ou "Atenção" do limite semanal e os avisos de pausa e de ordem acompanham a edição na grade. Antes, ao passar de célula em célula, o quadro dizia "Tudo certo... 42:00" com 50:00 na semana. | 04702b6 |
| Extra: xlsx sem texto cortado | A altura de cada linha do xlsx acompanha o texto: tolerâncias, jornada com dias diferentes, 3 folgas, nomes longos e observações. Os cabeçalhos de Funcionários cabem numa linha. | 17dcf4c |

## O que mudou (Etapa 3)
| Resposta | O que mudou | Commit |
|---|---|---|
| 13b. Hora noturna reduzida | Cada 52min30s trabalhado entre 22h e 5h conta como 1h (CLT art. 73). Vale na carga do dia e da semana, no aviso de limite, no Conferir e no xlsx, que ganha a linha "Hora noturna" com o total de relógio. O aviso de pausa continua pela hora de relógio. Exemplo: o modelo Turno 3 (22:00 às 07:24) passou de 42:00 para 46:15 por semana. | 38bf828 |
| 21a. Datas digitadas | A data de início e a data própria do horário são digitadas como dd/mm/aaaa, e as barras entram sozinhas: 16122026 vira 16/12/2026. Em navegador em inglês também aparece dd/mm/aaaa. Data que não existe, como 31/02, é recusada com mensagem. | 3be33a8 |
| 25a. Leitor de tela na lista | A caixa de seleção e o botão de remover de cada linha levam o nome da pessoa ("Selecionar Maria Conceição"); sem nome, a matrícula. | 233bad7 |
| 25b. "tem?" no celular | O seletor "Quantos horários" fica abaixo da pergunta inteira. | 3964592 |
| 25c. "neste navegador" | A etapa Empresa e o guia da primeira visita dizem que o preenchimento fica salvo "neste navegador", e não "neste aparelho". | 5e35250 |

Sem mudança, como você respondeu:
- 20a: o limite semanal segue a vigência (44h, 42h, 40h);
- 22b: o cabeçalho "No sistema ✔" da aba Funcionários fica como está;
- 24: um arquivo só, com os 4 PDFs.

## Testes
São 95 testes em 26 arquivos de `tests/`:
- 88 rodam no desktop (1366x900) e no celular emulado (390x844), e 7 só no desktop;
- antes de todos, há a checagem de sintaxe do script;
- no total, 184 verificações;
- qualquer `pageerror`, `console.error` ou diálogo nativo (`alert`, `confirm`, `prompt`) reprova o teste;
- os arquivos gerados são lidos com openpyxl (xlsx) e com o módulo `csv` do Python;
- `tests/xlsx_texto.py` confere se o texto de cada célula do xlsx cabe, com as métricas da Arial.

| Onde | Resultado | Tempo |
|---|---|---|
| Fonte (`Escala_5x2_fonte.html`, 0,21 MB) | 184 de 184 | 3 min 58 s |
| Build (`dist/Escala_5x2_Assistente_RealPonto.html`, 29,65 MB) | 184 de 184 | 5 min 02 s |

O `CORRECOES.md` registra, em cada item, se o teste novo também foi rodado na versão anterior e falhou lá.

### Como rodar
```bash
node tests/run.js
```
```bash
python3 build_embed.py
```
```bash
node tests/run.js --html dist/Escala_5x2_Assistente_RealPonto.html
```
- `--only <texto>` roda só os testes cujo arquivo ou nome contém o texto.
- `node tests/shots.js <cenário>` grava capturas de tela em `shots/`.
- `node tests/perf.js` mede a lista com 600 funcionários.

## O que não tem cobertura de teste

Automatizado aqui significa: Playwright com Chromium, em desktop (1366x900) e celular emulado (390x844), e os arquivos lidos com openpyxl e com o módulo `csv` do Python.

### Funções da tela sem teste próprio
Algumas só passam pelos cliques aleatórios de `t_03`, que conferem a ausência de erro mas não o resultado.
1. **Guia da primeira visita (tour):** não há teste. Nem os botões Próximo e Pular nem a gravação de `e52tour` são testados.
2. **Duplicar horário:** não há teste.
3. **Dias da grade:** marcar um dia como folga e voltar a ser dia de trabalho não têm teste próprio. Restaurar o padrão do dia passou a ser testado no `t_25`.
4. **Seleção em lote:** "Remover selecionados" (com confirmação) e "Limpar seleção" não têm teste. "Mover selecionados" tem.
5. **Ordenar a lista de funcionários** por nome ou matrícula: não há teste.
6. **"Mover para este horário"**, que aparece ao cadastrar uma matrícula que já está em outro horário: não há teste.
7. **Banco de horas "Sim":** a exigência de confirmar o acordo ou a convenção não é testada pela tela.

### Conteúdo do xlsx não conferido
Na aba Cliente, os testes conferem:
- empresa;
- responsável;
- início;
- "Horários valem a partir de";
- sistema;
- total de funcionários;
- carga semanal de cada horário (no `t_25`, com a hora noturna).

Não conferem:
- contato;
- banco de horas;
- acordo ou convenção;
- observações (só a validade do XML e a altura da linha);
- total de horários.

### Fora do que a suíte alcança
1. **E-mail de retorno:** o endereço (`MAIL`) está vazio e o conteúdo do link `mailto:` não é testado.
2. **Hora noturna reduzida:** a conta é conferida com 17 casos calculados à mão, mas não foi comparada com a apuração do RHiD, do iPonto Plus e dos Secullum, que podem arredondar de outro jeito.
3. **Importação real** no RHiD, no iPonto Plus, no Secullum Ponto Offline e no Secullum RH: o CSV é conferido no formato que a própria ferramenta define, não no formato de cada sistema, porque faltam exemplos.
4. **Outros navegadores:** os testes usam o Chromium, o mesmo motor do Chrome e do Edge. Ficam de fora:
   - Safari no iPhone e no Mac (WebKit), onde o download de arquivos e o teclado numérico podem se comportar de outro jeito;
   - Firefox.
5. **Excel e LibreOffice:**
   - o xlsx é lido com openpyxl, e o `t_24` estima com as métricas da Arial se cada texto cabe;
   - nesta entrega, o arquivo foi aberto no LibreOffice e conferido a olho;
   - no Excel, ele não foi aberto.
6. **Aparência:** as capturas de tela são conferidas a olho, sem comparação automática de imagem.
7. **Desempenho:** `tests/perf.js` mede a lista com 600 funcionários, mas não faz parte da suíte e não reprova.
8. **Leitores de tela reais** (NVDA, VoiceOver, TalkBack): os testes conferem papéis ARIA, nomes, foco e teclado, mas não a fala.
9. **Impressão em papel ou PDF:** os testes conferem a página em modo de impressão emulado, não o resultado impresso.
10. **Teclados reais de celular na máscara de hora e de data:**
    - os testes digitam com o teclado do Playwright;
    - teclados que compõem o texto antes de entregar (alguns do Android) passam pelo `compositionend`, que não é testado;
    - colar é simulado com o evento de entrada, sem a área de transferência real.

## Etapa 3: o que ainda depende de você
### Perguntas ainda sem resposta
1. **E-mail de retorno (16):** falta o endereço de destino (`MAIL` está vazio).
2. **Formato de importação (17):** falta um exemplo de cada sistema para ajustar o CSV.
   - Também é preciso confirmar se o `'` de proteção contra fórmula é aceito.
   - Os cabeçalhos de hora extra do CSV (`HoraExtraDiasTrabalho`, `HoraExtraFolgaDomFeriado`) não mudaram com a separação das células no xlsx; podem ser ajustados junto com o formato.
3. **Logo (18):** falta o arquivo original da marca.
4. **Texto jurídico da introdução (19):** precisa de revisão (datas, EC 141/2026, decisão do STF).
5. **Indicador "Etapa X de 3" (23):** no desktop mostra a etapa mais avançada; no celular, a atual. Sem resposta, ficou como está.

### Decisões novas sobre a hora noturna (vieram da resposta 13b)
6. **Modelos Turno 2 e Turno 3 (26):** com a hora reduzida, o Turno 2 (14:00 às 23:24) soma 43:00 e o Turno 3 (22:00 às 07:24) soma 46:15 por semana, e os dois mostram o aviso de limite. Os modelos não mudaram.
   - Para ficar abaixo de 42h, o Turno 2 terminaria às 23:13 e o Turno 3 às 06:32: 08:23 por dia e 41:55 por semana.
   - Com saída às 06:33, o Turno 3 mostraria 42:00, mas sem o arredondamento ao minuto seriam 42:02.
7. **Aviso de pausa, art. 71 (27):** o aviso usa a hora de relógio. Falta decidir se passa a usar a hora reduzida.
8. **Depois das 5h (28):** só conta como noturno o que fica entre 22h e 5h. Falta decidir se o trabalho que continua depois das 5h, numa jornada que cobre a noite inteira, também entra na redução (prorrogação: art. 73, § 5º, da CLT e Súmula 60 do TST).

### Fora da ferramenta
9. **Repositório git remoto:** os commits estão só neste repositório local.
