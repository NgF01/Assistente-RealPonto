# Auditoria – Escala_5x2_fonte.html (Etapa 1, sem alteração de código)

Base: commit `5df3980` (arquivo como recebido). `node --check` no script extraído: OK.
Cada item marcado **[confirmado]** foi reproduzido com Playwright (chromium) ou node; a saída real está no fim do arquivo.
Itens marcados **[leitura]** vêm só da leitura do código.
Os números de linha referem-se a `Escala_5x2_fonte.html`.

---

## CRÍTICO: dado errado no arquivo que vai para a folha, ou falha ao gerar

### C1. Ordem dos horários não é validada: carga negativa ou pausa fora da jornada vão para o xlsx [confirmado]
```js
// 358  hOK só verifica se os campos estão preenchidos
const hOK=h=>h.ent&&h.sai&&(h.semPausa||(h.p1&&h.p2&&h.almoco))&&ovOK(h);
// 362  dur() desconta a pausa sem verificar se ela cabe entre a entrada e a saída
let d=(f-e+1440)%1440;if(!h.semPausa){...d-=(b-a+1440)%1440}
```
Reprodução:
- Entrada 08:00, pausa 13:00 → 12:00 (invertida), saída 17:00: carga diária **-14:00**, semanal **-70:00**, e o horário pode ser concluído. No xlsx gerado: `Carga diária '-14:-36'`, `Carga semanal '-68:00'`.
- Entrada 08:00, pausa 18:00–19:00, saída 17:00 (pausa depois da saída): carga de 08:00 aceita e exportada.
- Entrada = saída (08:00/08:00) com pausa: carga **-1:00**, aceita.
- `hm()` não trata negativos (gera "-14:-36").

### C2. "Gerar arquivo" não revalida nada: falha ou exporta dados inválidos [confirmado]
```js
// 454  o stepper leva direto ao Conferir; 507 gen() não chama check()
if(d.g!=null){if(+d.g<=S.max)show(+d.g);return}
// 521  calc(h) devolve null se o horário estiver incompleto
[5,5,hm(calc(h).w),z]
```
Reprodução: fluxo completo até o Conferir → Horários → **Editar** no Horário 1 → apagar a Entrada → clicar em **Conferir** no stepper → **Gerar arquivo**: `pageerror: Cannot read properties of null (reading 'w')`, nenhum arquivo é gerado e nenhuma mensagem aparece.
O mesmo vale para os dados da empresa (é possível apagar o nome da empresa depois e gerar), para matrícula duplicada criada depois e para horário com `fin=false`.

### C3. Mudar a data de início depois não atualiza a vigência dos horários; o limite semanal fica errado [confirmado]
```js
// 455  S.vig só é preenchido uma vez, ao passar da etapa 2
if(n==1&&!S.vig)S.vig=S.emp.inicio||'';
// 480  h.vig só é preenchido ao concluir o horário
if(!h.vig)h.vig=S.vig||S.emp.inicio||'';
// 394  o limite usa h.vig primeiro
(h.vig||S.vig||S.emp.inicio||'')
```
Reprodução: início 01/12/2026 com tudo concluído, depois a Empresa muda o início para 20/12/2026. Estado: `inicio=2026-12-20`, `S.vig=2026-12-01`, `h.vig=2026-12-01`. O Conferir e o xlsx mostram "Início da escala: 20/12/2026 · Horários valem a partir de: 01/12/2026", e o aviso de limite usa **44h** em vez de **42h**.

### C4. Percentual de hora extra vazio vira "0%" no xlsx; HE e tolerâncias sem validação de faixa [confirmado]
```js
// 512
h.hx=='alterar'?`Dias úteis ${h.hx1||0}% ...`  /  ((t=='T'?h.hx1:h.hx2)||0)+'%'
```
Reprodução: "Haverá alteração" com os campos de % vazios: o xlsx sai com `Dias úteis 0% · Fim de semana/folga/feriado 0%` e cada dia com `0%`, enquanto o CSV sai vazio. Os campos `min/max` (0–60, 0–300) não são aplicados: aceita -5, 999 ou vazio (o xlsx mostra " min").

### C5. Funcionário com matrícula e sem nome some do arquivo sem aviso [confirmado]
```js
// 439 rowsF = nome OU matrícula (Conferir);  507/542 gen()/csv() = só com nome
const R=rowsF().filter(f=>f.nome)
```
Reprodução: funcionário `{mat:'003', nome:''}` (basta apagar o nome na lista do passo 3). O Conferir mostra **3 funcionário(s)**, mas a aba Funcionários do xlsx só tem 001 e 002. O CSV também perde a pessoa.

### C6. Colar ou importar lista corrompe nomes e matrículas [confirmado]
```js
// 460 (addP) e 594 (addPG, código duplicado)
let mat='',nome=x; if(m.length>1){ if(mt(m[1])&&!mt(m[0])){...} else {mat=m[0];nome=m.slice(1).join(' ')} }
```
Reprodução (colar no passo 3):

| Linha colada | Resultado salvo |
|---|---|
| `Maria da Silva;` | nome = `Maria da Silva;` (o `;` entra no nome) |
| `0123;João Souza;Setor Compras;Ativo` | nome = `João Souza Setor Compras Ativo` |
| `Souza;Carlos` | **matrícula = `Souza`**, nome = `Carlos` |
| `Matrícula;Nome` (cabeçalho) | vira funcionário |

Na importação de .csv, `replace(/"/g,'')` remove todas as aspas, e um `;` dentro de um campo entre aspas quebra a coluna.

---

## MÉDIO

### M1. Fechamento (virada do dia) dentro da jornada não é validado [confirmado]
Um horário 02:00–11:24 com fechamento 03:00 conclui e gera: a entrada cai no cartão do dia anterior. Para 22:00–07:24 com fechamento 03:00 só aparece uma dica (linha 412). Um horário diurno com fechamento 12:00 nem recebe aviso. **Regra a confirmar com vocês.**

### M2. Escala com quantidade de dias de trabalho diferente de 5 conclui e gera [confirmado]
Seis dias de trabalho, ou nenhum (todos folga, carga 00:00), geram o arquivo normalmente; só aparece um aviso amarelo (391). **Regra a confirmar.**

### M3. "Remover" horário apaga o horário e todos os funcionários dele, sem confirmação [leitura]
```js
// 483
if(a=='rh'){...S.hor.splice(i,1);S.fun=S.fun.filter(f=>f.h!=id)}
```

### M4. A busca de funcionários vale para todos os horários e esconde pessoas sem deixar como limpar [confirmado]
`QF` é global (397) e o campo de busca só aparece com 3 ou mais funcionários (426). Reprodução: buscar "zzz" no Horário 1, concluir, abrir o Horário 2 (2 funcionários): **0 de 2 visíveis** e nenhum campo de busca na tela.

### M5. "Selecionar todos" também seleciona quem está escondido pelo filtro [confirmado]
Com 5 funcionários e a busca "maria" (1 visível), "Selecionar todos" deixa **5 selecionados**, e **Remover** apaga os 5. O askC mostra o número, mas não deixa claro que inclui ocultos.

### M6. Estado salvo corrompido ou antigo: falhas e tela em branco [confirmado]
A normalização (351–352) não valida `fun[].h`, os tipos de `mat` e `nome`, o conteúdo de `dias`, `max`, ids duplicados nem `ov[j]`.
- Funcionário com `h:'99'` (horário inexistente): fica invisível na interface e, ao gerar: `Cannot read properties of undefined (reading 'vig')`.
- `max:-1`: **nenhuma seção aparece** (tela em branco).
- `max:2` com horário incompleto: abre no Conferir e gerar falha (mesma causa do C2).
- `hor:[]` com dados de empresa: tudo é descartado e sobrescrito no próximo `save()`, sem cópia.

### M7. "Salvar cópia em PDF" imprime uma página em branco [confirmado]
```css
/* 260  não existe #s3; todas as seções ficam ocultas */
@media print{... .sec:not(#s3) ... {display:none!important}}
```
No modo de impressão, `s0/s1/s2` ficam com `display:none` e o texto visível fica vazio.

### M8. Injeção de fórmula no CSV [confirmado]
Um nome `=1+1` sai como `"=1+1"`. Ao abrir o CSV no Excel, o conteúdo é interpretado como fórmula (risco com `=`, `+`, `-`, `@`, por exemplo `=HYPERLINK(...)`). O escape de `;` e aspas está correto (`"Ana ""Tuca""; Lima"`), e o xlsx não tem esse problema.

### M9. Depois de gerar, continua "Concluído 100%" mesmo editando os dados [leitura]
`S.done` só volta a 0 ao passar da etapa 2 (455). Quem edita depois de gerar continua vendo 100% e pode enviar o arquivo antigo, já desatualizado.

### M10. Desempenho com 500+ funcionários [confirmado]
Com 600 funcionários em um horário (e um segundo horário existindo): **517 ms** por clique em um único checkbox e **386 ms** para concluir, com **605 seletores customizados** criados (um "Mover para…" por linha). Cada ação re-renderiza a etapa 2 inteira e o Conferir (489). Isso fica pior em celulares mais simples.

### M11. localStorage indisponível ou cheio: falha silenciosa [confirmado em parte]
Sem localStorage, a página abre sem erro (OK), mas `save()` engole a exceção (353) enquanto o texto diz "o que foi preenchido fica salvo neste aparelho" (311). O usuário perde tudo ao fechar sem ter recebido aviso.

### M12. Acessibilidade básica [confirmado]
- O stepper e o menu lateral (`<a>` sem `href`) **não são alcançáveis pelo Tab** (60 Tabs nunca passaram por eles).
- O seletor customizado `.cs` não tem `aria-label`, `aria-expanded` nem `aria-haspopup`, as opções são `<div>` sem `role`, e o `<label>` aponta para o `<select>` oculto.
- `askC`, a modal de conclusão e o material de apoio não têm `role="dialog"`, o foco fica no `BODY`, e Escape não fecha o askC nem a modal de conclusão.
- Cada clique recria o HTML da etapa (`innerHTML`), e quem usa teclado perde a posição do foco.
- As células de horário têm `aria-label` = "ent", "p1", "p2", "sai".

---

## BAIXO

- **B1** O seletor "Quantos horários" mostra **1** quando há 11 horários (só existem as opções 1–10, 15, 20…), e também quando a redução é bloqueada em silêncio (497). [confirmado]
- **B2** A fonte vem do Google Fonts (linha 10): é dependência externa e requisição à internet, o que contradiz "Nada é enviado pela internet". Sem rede, cai na fonte do sistema. [confirmado]
- **B3** `esc()` não remove caracteres de controle: um nome com `\x0B` (vindo de colagem) gera XML inválido, e o Excel pede "reparar". A altura de linha de Observações não tem teto (Excel: 409). [leitura]
- **B4** Nome do arquivo: sem limite de tamanho; uma empresa só com símbolos gera `Escala5x2__.xlsx`. [leitura]
- **B5** Código morto ou duplicado: `paste`, `bulk`, `t_old`, `addf`, `frow`, `opts`, `ropt`, `hdr`, `cnt`, e `addP` igual a `addPG`. [leitura]
- **B6** O modelo pronto sobrescreve a grade e as exceções sem confirmação. No celular, "copiar para todos" apaga as exceções dos outros dias sem confirmação, e o comportamento difere do botão "↓" do desktop. [leitura]
- **B7** Exceção por dia (`ov`) copia os 4 campos: se depois mudar o padrão, o dia alterado não acompanha nem nos campos não editados. Trocar o dia para Folga pelo `select` mantém a exceção, que "ressuscita" ao voltar para Trabalho. [leitura]
- **B8** `nid()` reutiliza o id de um horário removido. [leitura]
- **B9** Matrícula "0123" e "123" são tratadas como diferentes. Uma planilha do Excel com matrícula numérica perde o zero à esquerda. [leitura]
- **B10** A ordenação de nomes no xlsx não usa locale `pt`. O leitor de xlsx pega `sheet1.xml` por ordem alfabética, não a primeira aba do workbook. [leitura]
- **B11** O xlsx não declara `cellStyles` (o openpyxl avisa "no default style"). O arquivo abre, mas é bom completar. [confirmado]
- **B12** `build_embed.py` tem caminhos fixos (`/home/claude/...`, `/mnt/user-data/...`) e **os 4 PDFs não vieram no upload**. [confirmado]

---

## Saída real das sondagens (resumo literal)
```
[P1 pausa invertida] [-840,"-14:00","-70:00",true]
[P1 entrada=saida] ["-1:00",true]
xlsx: ['Config. do horário','Almoço livre','Fechamento','03:00','Carga diária','-14:-36'], [... 'Carga semanal','-68:00']
[P2 errs] ["pageerror: Cannot read properties of null (reading 'w')"]
[P3 conferir mostra] 3 funcionário(s)   ->  aba Funcionários: ['Matrícula','002','001']
[P4] ['Dias úteis 0% · Fim de semana/folga/feriado 0%','0%','0%','0%']
[P5b] ["2026-12-20","2026-12-01","2026-12-01"]
[P6 errs] ["pageerror: Cannot read properties of undefined (reading 'vig')"]
[P16 6 dias gera?] true   [P16 0 dias gera?] true
[P15 02:00-11:24 com fechamento 03:00 gera?] true
[P7 seções visíveis na impressão] ["s0:none","s1:none","s2:none"]
[P8 horário 2: linhas / visíveis / campo de busca] [2,0,false]
[P9] [["","Maria da Silva;"],["0123","João Souza Setor Compras Ativo"],["Souza","Carlos"],["Matrícula","Nome"],...]
[P11 visíveis x selecionados] [1,5]
CSV: "005";"=1+1";...   "006";"Ana ""Tuca""; Lima";...
[P13 select mostra] [11,"1"]
[P18 max:-1] secoes: []
[P14] checkbox 517 ms · rs(1) 31 ms · 605 seletores · concluir 386 ms
Tab: [ 'BUTTON', 'INPUT', 'SUMMARY', 'BODY' ]  (stepper/menu nunca recebem foco)
mobile 390x844: gera xlsx, 0 erros, sem rolagem horizontal
```
