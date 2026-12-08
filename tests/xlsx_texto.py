"""Confere se o texto de cada célula cabe na célula, no .xlsx gerado (lido com openpyxl).

Estima a largura com as métricas da Arial (iguais às da Helvetica e da Liberation Sans do LibreOffice),
quebra o texto por palavra na largura das colunas (somando as mescladas) e compara a altura necessária
com a altura da linha. Também aponta palavra mais larga que a célula (o Excel quebra no meio dela).
Margens do Excel, um pouco maiores que as do LibreOffice (que junta mais as linhas): 1,15 × o tamanho da
fonte por linha (Arial: ascendente + descendente + espaço entre linhas), mais 2 pt; 5 px de respiro na largura.
Conferido na renderização do LibreOffice: "5 min por marcação" em 2 linhas numa linha de 22 pt fica cortado;
"Fechamento" na coluna de largura 12 quebra no meio da palavra.
Imprime JSON: lista dos problemas.
Uso: python3 -I xlsx_texto.py arquivo.xlsx [aba ...]
"""
import json
import math
import sys
import unicodedata

import openpyxl
from openpyxl.utils import get_column_letter

# larguras por 1000 em (AFM da Helvetica e da Helvetica-Bold)
_R = dict(zip(' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~',
              [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278] + [556] * 10 +
              [278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
               667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556,
               278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334,
               260, 334, 584]))
_B = dict(zip(' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~',
              [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278] + [556] * 10 +
              [333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
               667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556,
               333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389,
               280, 389, 584]))
_X = {'·': 278, '–': 556, '—': 1000, '“': 500, '”': 500, '’': 278, '•': 350, '…': 1000, 'º': 365, 'ª': 370}


def largura(txt, sz, b):
    """largura em pixels (96 dpi) do texto em Arial sz pt."""
    t = _B if b else _R
    em = 0
    for ch in txt:
        if ch in t:
            em += t[ch]
            continue
        if ch in _X:
            em += _X[ch]
            continue
        base = unicodedata.normalize('NFD', ch)[0]
        em += t.get(base, 600)
    return em / 1000 * sz * 96 / 72


def linhas(txt, sz, b, px):
    """(linhas, palavra quebrada): quebra por palavra (como o Excel) na largura útil px."""
    n = 0
    quebrada = ''
    for par in str(txt).split('\n'):
        n += 1
        atual = ''
        for p in par.split(' '):
            if largura(p, sz, b) > px and not quebrada:
                quebrada = p
            tent = p if not atual else atual + ' ' + p
            if largura(tent, sz, b) <= px or not atual:
                atual = tent
                # palavra sozinha maior que a largura: quebra por caractere
                while largura(atual, sz, b) > px and len(atual) > 1:
                    k = len(atual)
                    while k > 1 and largura(atual[:k], sz, b) > px:
                        k -= 1
                    n += 1
                    atual = atual[k:]
            else:
                n += 1
                atual = p
    return n, quebrada


def col_px(w):
    # largura de coluna do Excel (unidades do dígito da fonte padrão, Arial 10: 7 px) em pixels
    return math.floor(w * 7 + 5)


def main():
    wb = openpyxl.load_workbook(sys.argv[1])
    abas = sys.argv[2:] or wb.sheetnames
    ruins = []
    for nome in abas:
        ws = wb[nome]
        merg = {}
        for r in ws.merged_cells.ranges:
            merg[(r.min_row, r.min_col)] = (r.min_col, r.max_col, r.min_row, r.max_row)
        for row in ws.iter_rows():
            for c in row:
                if c.value is None or c.value == '':
                    continue
                if not (c.alignment and c.alignment.wrap_text):
                    continue
                c0, c1, r0, r1 = merg.get((c.row, c.column), (c.column, c.column, c.row, c.row))
                px = sum(col_px(ws.column_dimensions[get_column_letter(k)].width or 8.43) for k in range(c0, c1 + 1)) - 5
                sz = float(c.font.sz or 10)
                b = bool(c.font.b)
                n, quebrada = linhas(c.value, sz, b, px)
                precisa = n * sz * 1.15 + 2
                ht = sum((ws.row_dimensions[k].height or 12.75) for k in range(r0, r1 + 1))
                if precisa > ht:
                    ruins.append({'aba': nome, 'celula': c.coordinate, 'texto': str(c.value)[:60], 'linhas': n,
                                  'precisa': round(precisa, 1), 'altura': ht})
                if quebrada:
                    ruins.append({'aba': nome, 'celula': c.coordinate, 'texto': str(c.value)[:60],
                                  'palavra_quebrada': quebrada})
    print(json.dumps(ruins, ensure_ascii=False))


main()
