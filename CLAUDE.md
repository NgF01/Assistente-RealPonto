# Assistente Escala 5x2 (RealPonto) – guia para o Claude Code

Ferramenta self-service em **um único HTML** (JS puro, PT-BR). O cliente define horários e funcionários da redução de jornada 5x2 (EC 141/2026: 44h para 42h) e o arquivo gera um Excel (abas Cliente, Horários criados, Funcionários) e um CSV de importação, que o suporte replica em RHiD, iPonto Plus, Secullum Ponto Offline ou Secullum RH.

## Arquivos
- `Escala_5x2_fonte.html`: código-fonte editável (sem PDFs, cerca de 170 KB).
- `build_embed.py`: lê o fonte, incorpora os 4 PDFs de apoio em base64 (`pdfd-rhid|iponto|sof|srh`) e grava o HTML final (cerca de 14,8 MB). Ajuste `src`, `dst` e a pasta dos PDFs (`Material_de_apoio-*.pdf`). Contém asserts de strings exatas do fonte: se mudar esses trechos, atualize o script.

## Arquitetura
- Estado global `S` salvo em `localStorage['e52b']`: `emp{empresa,resp,contato,inicio,sis,bh,bhok,ac,obs}`, `vig`, `hor[]`, `fun[{mat,nome,h}]`, `act`, `max`, `done`, `fname`. A leitura normaliza estados antigos ou corrompidos.
- Horário: `{fin,pg,id,apelido,ent,p1,p2,sai,semPausa,almoco('Livre'|'Compensado'),fech,tolE,tolF,hx,hx1,hx2,vig,dias[7]('T'|'F'|'E'),ov{dia:{ent,p1,p2,sai}}}`. `ov` guarda horário diferente por dia.
- 3 etapas (Empresa, Horários, Conferir): seções `#s0 #s1 #s2`, containers `#c0 #c1 #c2`, render por `rs(i)`. Wizard por horário: Grade, Configuração, Funcionários.
- Responsivo no mesmo arquivo: `MQ=matchMedia('(max-width:820px)')`; `nav/show/pv` despacham para `*_d` (desktop) e `*_m` (mobile).
- Seletor customizado `.cs` (ignorado em pointer:coarse). Confirmações usam `askC()` (não usar `confirm()`: bloqueado em visualizadores).
- XLSX escrito à mão (CRC32 + zip), CSV com `;` e BOM; leitor de xlsx via `DecompressionStream('deflate-raw')`.

## Regras de negócio
- Limite semanal pela data de início: 44h até 15/12/2026, 42h a partir de 16/12/2026, 40h a partir de 16/12/2027.
- Fechamento padrão 03:00 (diurno) e 12:00 (noturno). DSR padrão. Hora extra padrão ou alterar (`hx1` dias úteis, `hx2` fim de semana/folga/feriado).
- Matrícula única em toda a lista. Banco de horas Sim exige confirmar acordo/convenção (`bhok`).
- Sistemas aceitos: somente RHiD, iPonto Plus, Secullum Ponto Offline, Secullum RH.

## Pendências conhecidas
- `MAIL` (e-mail de destino do envio) está vazio.
- Falta um exemplo do formato de importação de cada sistema para ajustar o CSV.
- Decidir entre seletores 24h próprios e `<input type=time>` (risco de AM/PM conforme idioma do navegador).
- Arquivo final tem 14,8 MB por causa dos PDFs: considerar versão leve por sistema.
- Logo é um SVG vetorizado a partir de imagem pequena; trocar pelo original da marca, se houver.
- Revisar texto jurídico da introdução (datas, EC 141/2026, STF).

## Testes
Playwright (chromium) para fluxo completo e teste de cliques aleatórios; `openpyxl` para ler o xlsx gerado; `node --check` no script. Sempre validar desktop (1366x900) e mobile (390x844).
