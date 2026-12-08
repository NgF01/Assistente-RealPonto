"""Gera o HTML final com os 4 PDFs de apoio embutidos em base64.

Uso: python3 build_embed.py [fonte.html] [saida.html] [pasta_dos_pdfs]
Padrões (relativos a esta pasta): Escala_5x2_fonte.html, dist/Escala_5x2_Assistente_RealPonto.html, pdfs/
"""
import base64, os, sys
HERE=os.path.dirname(os.path.abspath(__file__))
arg=lambda i,d: sys.argv[i] if len(sys.argv)>i else os.path.join(HERE,d)
src=arg(1,'Escala_5x2_fonte.html')
dst=arg(2,'dist/Escala_5x2_Assistente_RealPonto.html')
pdfdir=arg(3,'pdfs')
s=open(src,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:70]); s=s.replace(a,b)
fn={'rhid':'rhid','iponto':'iponto-plus','sof':'secullum-offline','srh':'secullum-rh'}
# SIS: trocar caminho por nome de arquivo
for k,v in fn.items():
    rep(f"f:'materiais/Material_de_apoio-{v}.pdf'",f"f:'Material_de_apoio-{v}.pdf'")
# modal
rep('<p class="hint">Se o PDF não abrir, confirme que a pasta <b>materiais</b> está junto deste arquivo.</p></div></div>',
    '<p class="hint">Os guias já estão dentro deste arquivo: funcionam sem internet e sem nenhuma pasta junto.</p></div><div class="mb2 vwr" id="vwr" style="display:none"></div></div>')
css='''
.mb2.vwr{max-width:1100px;height:92vh;display:flex;flex-direction:column;padding:18px 20px}
.vh{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding-right:70px}.vh b{font-size:20px;color:var(--az)}.vh span{color:var(--mt);font-size:14px}
.vb{background:#eef2f8;color:var(--az);box-shadow:none;border-radius:10px;padding:8px 14px;font-size:14px}
.va{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0}
.vbtn{display:inline-block;background:var(--am);color:#fff;text-decoration:none;font-weight:700;border-radius:12px;padding:12px 18px;font-size:15px}.vbtn.dl{background:var(--rd)}
.vwr iframe{flex:1;width:100%;min-height:0;border:1px solid var(--bd);border-radius:12px;background:#eef2f8}
.vwr .vn{background:#EAF2FD;border-radius:12px;padding:14px;color:var(--az);font-size:14px;margin:0}
@media(max-width:820px){.mb2.vwr{height:auto;max-height:92vh;padding:18px!important}.vh{padding-right:60px}.vbtn{flex:1;text-align:center}}
'''
rep("@media print{.stw,",css+"@media print{.stw,")
# abrir cartões como botões
rep('''SIS.map(x=>`<a class="mc${S.emp.sis==x.id?' me':''}" href="${x.f}" target="_blank" rel="noopener">${x.n}<small>${x.d} · ${x.pg} páginas</small></a>`).join('');$('#mat').classList.add('on')};''',
'''SIS.map(x=>`<button type="button" class="mc${S.emp.sis==x.id?' me':''}" data-pdf="${x.id}">${x.n}<small>${x.d} · ${x.pg} páginas</small></button>`).join('');$('#mg').parentNode.style.display='';$('#vwr').style.display='none';$('#mat').classList.add('on')};
const PDFU={};
function pdfUrl(id){if(PDFU[id])return PDFU[id];const b=atob($('#pdfd-'+id).textContent.replace(/\\s/g,'')),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return PDFU[id]=URL.createObjectURL(new Blob([u],{type:'application/pdf'}))}
function openPdf(id){const x=SIS.find(q=>q.id==id),u=pdfUrl(id),cel=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||matchMedia('(max-width:820px)').matches;
 $('#vwr').innerHTML=`<button class="mx" id="vx" aria-label="Fechar">✕</button><div class="vh"><button class="vb" id="vbk" type="button">← Trocar sistema</button><b>${x.n}</b><span>${x.pg} páginas</span></div><div class="va"><a class="vbtn dl" href="${u}" download="${x.f}">↓ Baixar PDF</a><a class="vbtn" href="${u}" target="_blank" rel="noopener">Abrir em tela cheia</a></div>`+(cel?'<p class="vn"><b>Dica:</b> no celular, use <b>Abrir em tela cheia</b> para ler o guia, ou <b>Baixar PDF</b> para guardar no aparelho.</p>':`<iframe src="${u}#view=FitH" title="${x.n}"></iframe><p class="vn" style="margin-top:10px">Se o guia não aparecer acima, use <b>Abrir em tela cheia</b> ou <b>Baixar PDF</b>.</p>`);
 document.querySelector('#mat .mb2:not(.vwr)').style.display='none';$('#vwr').style.display='flex';
 $('#vbk').onclick=openMat;$('#vx').onclick=()=>$('#mat').classList.remove('on')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pdf]');if(b)openPdf(b.dataset.pdf)});''')
rep("$('#mg').parentNode.style.display='';","document.querySelector('#mat .mb2:not(.vwr)').style.display='';")
# dados
tags=''
for k,v in fn.items():
    f=os.path.join(pdfdir,f'Material_de_apoio-{v}.pdf')
    if not os.path.isfile(f): sys.exit(f'PDF não encontrado: {f}')
    raw=open(f,'rb').read()
    if raw[:5]!=b'%PDF-': sys.exit(f'Arquivo não é PDF: {f}')
    b=base64.b64encode(raw).decode()
    tags+=f'<script type="application/octet-stream" id="pdfd-{k}">{b}</script>\n'
i=s.rfind('<script>');s=s[:i]+tags+s[i:]
os.makedirs(os.path.dirname(os.path.abspath(dst)),exist_ok=True)
open(dst,'w',encoding='utf-8').write(s);print(f'{dst}: {len(s.encode("utf-8"))/1e6:.2f} MB')
