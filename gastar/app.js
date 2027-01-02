const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const R=(n,c)=>(n<0&&Math.round(n*(c?100:1))?'-':'')+'R$ '+Math.abs(n).toLocaleString('pt-BR',{minimumFractionDigits:c?2:0,maximumFractionDigits:c?2:0});
const li=(a,b,c)=>{const d=el('div','li');d.append(el('span','',a),el('span','n '+(c||''),b));return d};
const hojeISO=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const apelido=c=>bruto?.apelidos?.[c]||c;
const hora=t=>new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const valor=s=>{const n=Number(s.replace(/[^\d,.]/g,'').replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.'));return n>0&&n<1e6?Math.round(n*100)/100:0};
let bruto=null,fila=[],pref={},calc=null,ocupado=false,rel=null,cenario='plano';
// Cada mudança é aplicada na hora no aparelho e entra na fila até o servidor confirmar.
function aplicar(d,o){
 if(o.acao==='lancar')d.pend=[...d.pend.filter(p=>p.id!==o.gasto.id),o.gasto];
 if(o.acao==='apagar')d.pend=d.pend.filter(p=>p.id!==o.id);
 if(o.acao==='dispensar')d.disp=o.volta?d.disp.filter(x=>x.ym!==o.ym||x.nome!==o.nome):[...d.disp,{ym:o.ym,nome:o.nome}];
 if(o.acao==='categoria'){const c=d.lanc[0];d.lanc=d.lanc.map(r=>r[c.indexOf('id')]===o.id?r.map((x,i)=>c[i]==='categoria'?o.categoria:c[i]==='grupo'?o.grupo:x):r)}
 if(o.acao==='dividir')d.div=[...(d.div||[]).filter(x=>x!==o.id),...(o.sim?[o.id]:[])];
 return d}
async function mudar(...o){fila.push(...o);desenhar();await gravar('fila',fila);enviar()}
async function enviar(){
 if(ocupado||!navigator.onLine)return;ocupado=true;let erro='';
 while(fila.length){try{await chamar(fila[0].acao,fila[0])}catch(e){if(e.status===401){ocupado=false;return login('Sua sessão terminou. Entre de novo: o que você lançou está guardado.')}if(e.rede)break;erro='Uma alteração foi recusada: '+(e.texto||'erro '+e.status)+'.';fila.shift();await gravar('fila',fila);continue}
  bruto=aplicar({...bruto},fila.shift());await gravar('dados',bruto);await gravar('fila',fila)}
 ocupado=false;desenhar();if(erro)faixa(erro)}
async function carregar(){
 if(!navigator.onLine){desenhar();return false}
 $('atual').disabled=true;
 try{await enviar();if(fila.length)throw{rede:true};
  bruto=await buscar(bruto);desenhar();return true}
 catch(e){if(e.status===401){login();return false}if(!e.rede&&!e.texto)console.error(e);desenhar();faixa(e.texto||'Sem resposta do servidor.'+(bruto?' Números de '+hora(bruto.quando)+'.':''));return false}
 finally{$('atual').disabled=false}}
const faixa=t=>{$('faixa').textContent=t||'';$('faixa').hidden=!t};
function desenhar(){
 $('entrar').hidden=true;$('app').hidden=false;
 if(!bruto){$('livre').textContent='...';$('porDia').textContent='Buscando seus números.';return}
 const d=fila.reduce(aplicar,{...bruto});d.hoje=hojeISO();const ym=d.hoje.slice(0,7),disp=d.disp.filter(x=>x.ym===ym).map(x=>x.nome),k=conciliar(d,d.pend),op={dispensados:disp,repasse:!!pref.repasse,habito:pref.plano};
 const r=analisar(k.dados,op),folga=Math.max(pref.folga||r.folga||Math.ceil(Math.max(r.diario.media,r.diario.limite*1.1)/50)*50,r.diario.limite);calc={r,d:k.dados};const g=r.agora,dv=divisao(d,k);
 faixa(!navigator.onLine?'Sem internet. Números de '+hora(bruto.quando)+'.':bruto.velho?'Bancos fora do ar. Saldos de '+hora(bruto.quando)+'.':fila.length?'Enviando alterações.':Date.now()-new Date(bruto.quando)>432e5?'Números de '+hora(bruto.quando)+'.':'');
 $('hero').className=g.livre>0?'ok':'';$('ate').textContent='Posso gastar até '+dm(g.ate);$('livre').textContent=R(Math.max(0,Math.floor(g.livre)));
 $('porDia').textContent=g.livre>0?R(Math.floor(g.livre/Math.max(1,g.dias)))+' por dia':'Faltam '+R(Math.ceil(-g.livre));
 $('conta').replaceChildren(...g.linhas.map(([a,b])=>{const x=el('div');x.append(el('dt','',a),el('dd','n',R(b,1)));return x}));
 previsto(r);limites(r,folga);meses(cenario==='folga'?analisar(k.dados,{...op,habito:folga}):r,r.diario.limite,folga);simular();
 const m=r.mes;$('ondeT').textContent='Comprado em '+nomeMes(ym).toLowerCase();$('mes').replaceChildren(li('Até hoje, com cartão',R(m.saiu)));
 const mx=Math.max(...r.onde.map(o=>Math.max(o.v,o.media)),1);
 $('onde').replaceChildren(...(r.onde.length?[el('p','soft','Traço: média de 3 meses. Vermelho: acima dela.')]:[]),...r.onde.map(o=>{const b=el('button','b'+(o.v>o.media*1.1?' alto':'')),i=el('i');b.type='button';b.onclick=()=>{filtro=o.nome==='Sem classificação'?'Revisar':o.nome;quantas=15;location.hash='lancar';desenhar();$('filtro').scrollIntoView()};b.append(el('span','',apelido(o.nome)),el('b','n',R(o.v)));i.style.setProperty('--p',o.v/mx*100+'%');i.style.setProperty('--a',Math.min(99,o.media/mx*100)+'%');i.setAttribute('role','img');i.setAttribute('aria-label','Média '+R(o.media));b.append(i);return b}));
 listas(d,k,r,disp,dv);dividido(d,dv);$('lido').textContent='Saldos lidos em '+hora(bruto.quando)+'. Último lançamento do banco: '+dm(r.ultimo)+'. A conta PJ não entra.'}
function previsto(r){
 const p=r.previsto;$('prev').hidden=!p;if(!p)return;
 const mx=Math.max(p.total,p.entrada,1),partes=[['Fixos',p.fixos,'s1'],['Cartões',p.cartoes,'s2'],['Dia a dia',p.dia,'s3']];
 $('prevT').textContent='Gasto previsto em '+nomeMes(r.ym).toLowerCase();$('prevV').textContent=R(p.total);
 const u=el('u');u.style.setProperty('--b','min('+p.entrada/mx*100+'%,100% - 3px)');
 $('prevB').replaceChildren(...partes.map(([,v,c])=>{const i=el('i',c);i.style.setProperty('--h',v/mx*100+'%');return i}),u);
 $('prevL').replaceChildren(...partes.map(([n,v,c])=>{const x=li(n,R(v));x.classList.add(c);return x}),li('Já pago',R(p.pago)),li('Ainda vai sair',R(Math.max(0,p.total-p.pago))));
 const falta=p.sobra<0;$('prevS').replaceChildren('Entram '+R(p.entrada)+'. ',el('b',falta?'neg':'pos',(falta?'Faltam ':'Sobram ')+R(Math.abs(p.sobra))+'.'))}
// Acompanhamento: quanto já foi, quanto resta e quanto dá por dia. A marca azul é o plano; a barra inteira é o segundo limite.
function limites(r,folga){
 const linha=(nome,x,teto)=>{
  const d=el('div','lt'+(x.gasto>x.limite?' alto':'')),resta=x.limite-x.gasto-(x.comprometido||0),a=el('p'),i=el('i'),b=el('p'),fim=teto||x.limite;
  a.append(el('b','',nome),el('span','n',R(x.gasto)+' de '+R(x.limite)));i.style.setProperty('--p',Math.min(100,x.gasto/Math.max(1,fim)*100)+'%');
  if(teto>x.limite){const u=el('u');u.style.setProperty('--a',x.limite/teto*100+'%');i.append(u)}
  if(resta>=0)b.append(el('span','','Restam '+R(Math.floor(resta))),el('b','n',R(Math.floor(resta/Math.max(1,x.dias)))+' por dia'));
  else b.append(el('span','neg','Passou '+R(-resta)),el('b','n'+(teto&&x.gasto>teto?' neg':''),!teto?'':x.gasto>teto?'Acima do segundo limite':'Restam '+R(Math.floor(teto-x.gasto))+' até '+R(teto)));
  d.append(a,i,b);if(x.comprometido>=1)d.append(el('p','soft','Já separados '+R(x.comprometido)+' de parcelas e assinaturas.'));return d};
 $('limL').replaceChildren(linha('Débito e Pix',r.diario,folga),...(r.cartao.limite?[linha('Cartão Itaú, até '+dm(r.cartao.fecha),r.cartao)]:[]));
 if(!$('fLim').contains(document.activeElement)){$('lPlano').value=Math.round(r.diario.limite);$('lFolga').value=Math.round(folga)}
 $('limD').textContent='Planilha: '+R(r.habito)+'. Sua média de 3 meses em débito e Pix: '+R(r.diario.media)+'.'}
function meses(r,plano,folga){
 const F=r.futuros;$('cenP').textContent='Plano: '+R(plano);$('cenF').textContent='Se passar: '+R(folga);
 const lim=Math.max(0,Math.floor(Math.min(...F.map(f=>f.limite))/50)*50);
 $('habD').textContent=F.length?lim?'Até '+R(lim)+', nenhum mês falta.':'Falta mesmo sem gastar nada no dia a dia.':'';
 $('repT').textContent='Contar com o repasse de '+R(r.repasse);$('rep').checked=!!pref.repasse;
 const topo=Math.max(...F.map(f=>Math.max(f.entrada,f.fixos+f.cartoes+f.habito)),1)*1.1;
 $('graf').replaceChildren(...F.map(f=>{
  const b=el('button','m'),col=el('span','col'),neg=f.sobra<0;b.type='button';let sobra=f.entrada,falta=0;
  // O que passa da linha de entrada vira vermelho.
  [['f1',f.fixos],['f2',f.cartoes],['f3',f.habito]].forEach(([c,v])=>{v=Math.max(0,v);const cabe=Math.min(v,Math.max(0,sobra));sobra-=v;falta+=v-cabe;if(cabe>0){const i=el('i',c);i.style.setProperty('--h',cabe/topo*100+'%');col.append(i)}});
  const x=el('i',neg?'f4':'f5');x.style.setProperty('--h',(neg?falta:Math.max(0,f.sobra))/topo*100+'%');col.append(x);
  const u=el('u');u.style.setProperty('--b',f.entrada/topo*100+'%');col.append(u);
  const t=el('span');t.append(el('span','rot',neg?'Falta':'Sobra'),el('span','big n '+(neg?'neg':'pos'),R(Math.abs(f.sobra)).replace('R$ ','')));
  t.append(el('span','tot n','Gasto '+R(f.total).replace('R$ ','')));b.append(el('span','nome',nomeMes(f.ym)),col,t);b.setAttribute('aria-label',nomeMes(f.ym)+': gasto previsto '+R(f.total)+', '+(neg?'falta ':'sobra ')+R(Math.abs(f.sobra))+'. Ver detalhes');
  b.onclick=()=>abrir(nomeMes(f.ym),'',[li('Entra',R(f.entrada)),li('Fixos',R(-f.fixos)),li('Cartões',R(-f.cartoes)),li('Dia a dia',R(-f.habito)),li('Gasto previsto',R(f.total)),li(neg?'Falta':'Sobra',R(Math.abs(f.sobra)),neg?'neg':'pos')]);return b}));
 if(!F.length)$('graf').replaceChildren(el('p','','A aba Projeção da planilha não tem meses à frente.'))}
function simular(){
 const v=valor($('v').value),o=$('ver');if(!v||!calc){o.replaceChildren();return}
 const s=simularCompra(calc.r,calc.d,v,+$('c').value);
 o.replaceChildren(el('div','big '+(s.cabe?'pos':'neg'),!s.linhas.length?'Sem projeção':s.cabe?'Cabe':'Não cabe'),...s.linhas.map(l=>li(l.nome,R(l.antes)+' → '+R(l.depois),l.depois<0?'neg':'pos')),...(s.fora?[el('p','soft',s.fora+(s.fora===1?' parcela':' parcelas')+' além da projeção.')]:[]))}
function categorias(d){const c=d.lanc[0],a=c.indexOf('categoria'),g=c.indexOf('grupo'),n={};d.lanc.slice(1).forEach(r=>{const k=r[a];if(k&&!FORA.test(normaliza(r[g]))&&!/^(revisar|ajuste|reembolso)$/.test(normaliza(r[g])))(n[k]??={categoria:k,grupo:r[g],n:0}).n++});return Object.values(n).sort((x,y)=>y.n-x.n)}
let assinatura='',filtro='',quantas=15;
// Nome da loja sem data, parcela e meio de pagamento. Marketplace vende de tudo: lá cada compra é uma.
function loja(s){s=String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/^(COMPRA DEBITO|PAGAMENTO DE|PAY -?|PIX (QRS|ENVIADO|TRANSF|CARTAO))\s*/,'').replace(/\s*\d{2}\/\s?\d{2}$/,'').replace(/[^A-Z]/g,'').slice(0,14);return s.length<4||/AMAZON|MERCADO|MELI|PAGAR|MARKETP|PAGALEVE|MAGALU|SHOPEE|QRCODE/.test(s)?'':s}
// Nome novo vira categoria na hora. Se já existe igual, usa a que existe.
function nomeCategoria(t,cs){t=t.trim().replace(/\s+/g,' ');if(!t)return null;const k=normaliza(t),j=cs.find(c=>normaliza(c.categoria)===k||normaliza(apelido(c.categoria))===k);return j||{categoria:t[0].toUpperCase()+t.slice(1),grupo:'Variável'}}
// Com quem divide, desde quando e as categorias de repasse chegam do servidor.
function dividido(d,dv){
 const q=d.divide;$('div').hidden=!(dv?.total>=1);$('ldvL').hidden=$('divD').hidden=!q;if(!q)return;
 $('divT').textContent=q.nome+' te deve';$('divV').textContent=R(dv.total);$('ldvT').textContent='Dividir com '+q.nome;$('divD').textContent='Toque em ÷2 nas compras que você divide com '+q.nome+'.';
 $('divB').onclick=()=>{const nome=x=>x.nome?x.nome.replace(/^(compra débito|pix enviado|pix qrs|pay)\s+/i,''):apelido(x.cat),b=el('button','forte','Pedir a '+q.nome);b.type='button';
  b.onclick=async()=>{const text='Sua metade das nossas compras:\n'+dv.abertos.map(x=>dm(x.data)+' '+nome(x)+': '+R(x.falta,1)).join('\n')+'\nTotal: '+R(dv.total,1);
   try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);b.textContent='Mensagem copiada'}}catch(e){if(e.name!=='AbortError')b.textContent='Não consegui abrir. Tente de novo.'}};
  abrir(q.nome+' te deve '+R(dv.total,1),dv.recebido?'Já descontei '+R(dv.recebido,1)+' recebidos desde '+dm(q.desde)+'.':'Metade de cada compra marcada desde '+dm(q.desde)+'.',[b,...dv.abertos.map(x=>li(dm(x.data)+' '+nome(x),R(x.falta,1)))])}}
function listas(d,k,r,disp,dv){
 const q=d.divide,ENTRADAS=[...(q?[{categoria:q.repasse,grupo:'Reembolso'},{categoria:q.emprestimo,grupo:'Empréstimo'}]:[]),{categoria:'Entradas a identificar',grupo:'Terceiros'}],emp=q&&normaliza(q.emprestimo);
 const cs=categorias(d),sg=cs.map(c=>c.categoria).join('|');
 if(sg!==assinatura){assinatura=sg;$('cats').replaceChildren(...cs.slice(0,24).map((c,i)=>{const l=el('label'),x=el('input');x.type='radio';x.name='cat';x.value=JSON.stringify([c.categoria,c.grupo]);x.required=true;l.append(x,el('span','',apelido(c.categoria)));return l}),(()=>{const l=el('label'),x=el('input');x.type='radio';x.name='cat';x.value='nova';l.append(x,el('span','','+ Nova'));return l})())}
 const ym=r.ym,L=$('listas'),bloco=(t,f)=>f.length?[(()=>{const x=el('div');x.append(el('h2','',t),...f);return x})()]:[];
 const linha=(a,s,b)=>{const x=el('div','li'),t=el('span','',a);t.append(el('small','',s));x.append(t,b);return x},bt=(t,f)=>{const b=el('button','q',t);b.type='button';b.onclick=f;return b};
 const pend=p=>linha((p.descricao||apelido(p.categoria))+', '+R(p.valor,1),dm(p.data)+(p.parcelas>1?', '+p.parcelas+'x':'')+(p.dividir?', dividida':''),bt('Apagar',()=>mudar({acao:'apagar',id:p.id})));
 const c=d.lanc[0],i=x=>c.indexOf(x),G=x=>normaliza(x[i('grupo')]),rec=d.lanc.slice(1).filter(x=>num(x[i('valor')])<0&&x[i('data')]<=d.hoje&&!/^(transferencia|movimentacao)$/.test(G(x))||num(x[i('valor')])>0&&x[i('data')]<=d.hoje&&/^(reembolso|terceiros)$/.test(G(x))||emp&&normaliza(x[i('categoria')])===emp).sort((a,b)=>a[i('data')]<b[i('data')]?1:-1);
 const tx=x=>{const b=el('button','li'),t=el('span','',x[i('descricao')]),v=-num(x[i('valor')]);b.type='button';t.append(el('small','',dm(x[i('data')])+', '+(G(x)==='revisar'?'Sem classificação':apelido(x[i('categoria')]))));b.append(t,el('span','n'+(v<0?' pos':''),(v<0?'+':'')+R(Math.abs(v),1)));
  b.onclick=()=>{const l=v>0?loja(x[i('descricao')]):'',irmas=l?rec.filter(y=>y!==x&&num(y[i('valor')])<0&&loja(y[i('descricao')])===l):[];
   const usar=q=>{$('dlg').close();mudar(...[x,...($('dTc').checked?irmas:[])].filter(y=>y[i('categoria')]!==q.categoria||y[i('grupo')]!==q.grupo).map(y=>({acao:'categoria',id:y[i('id')],categoria:q.categoria,grupo:q.grupo})))};
   const op=v<0?ENTRADAS:[...cs,...(q&&normaliza(x[i('descricao')]).includes(normaliza(q.nome))?[ENTRADAS[1]]:[])];
   $('dTo').hidden=!irmas.length;$('dTc').checked=false;$('dTt').textContent='Mudar também '+(irmas.length===1?'a outra compra':'as outras '+irmas.length+' compras')+' desta loja';$('dNi').value='';$('dNm').textContent='';
   $('dNb').onclick=()=>{const q=nomeCategoria($('dNi').value,cs);if(!q){$('dNm').textContent='Escreva o nome da categoria.';$('dNi').focus();return}usar(q)};
   abrir(R(Math.abs(v),1),x[i('descricao')]+', '+dm(x[i('data')]),op.filter((q,n)=>op.findIndex(z=>z.categoria===q.categoria)===n).map(q=>{const z=el('button',q.categoria===x[i('categoria')]?'atual':'',apelido(q.categoria));z.type='button';z.onclick=()=>usar(q);return z}));$('dN').hidden=v<0};
  const w=el('div','par');w.append(b);
  if(q&&v>0&&x[i('data')]>=q.desde&&!/^(divida|emprestimo|terceiros|reserva)$/.test(G(x))){const id=x[i('id')],sim=dv.marca.has(id),m=el('button','meia','÷2'),p=k.casados.find(c=>c.id===id)?.p;m.type='button';m.setAttribute('aria-pressed',sim);m.setAttribute('aria-label','Dividir '+x[i('descricao')]+' com '+q.nome);
   m.onclick=()=>mudar(p?{acao:'lancar',gasto:{...p,dividir:!sim}}:{acao:'dividir',id,sim:!sim});w.append(m)}
  return w};
 const rev=rec.filter(x=>G(x)==='revisar'),nomes=[...new Set(rec.map(x=>x[i('categoria')]))].filter(n=>n!=='Revisar').sort((a,b)=>apelido(a).localeCompare(apelido(b),'pt-BR'));
 const divs=dv?rec.filter(x=>dv.marca.has(x[i('id')])&&x[i('data')]>=q.desde):[];
 if(filtro==='÷2'?!divs.length:filtro&&filtro!=='Revisar'&&!nomes.includes(filtro)||filtro==='Revisar'&&!rev.length)filtro='';
 $('filtro').replaceChildren(...[['','Todas'],...(divs.length?[['÷2','Divididas com '+q.nome+' ('+divs.length+')']]:[]),...(rev.length?[['Revisar','Sem classificação ('+rev.length+')']]:[]),...nomes.map(n=>[n,apelido(n)])].map(([v,t])=>{const o=el('option','',t);o.value=v;return o}));$('filtro').value=filtro;
 const ver=filtro==='÷2'?divs:filtro?rec.filter(x=>x[i('categoria')]===filtro):rec;$('compras').replaceChildren(...ver.slice(0,quantas).map(tx));$('mais').hidden=ver.length<=quantas;
 L.replaceChildren(...bloco('Não apareceram no banco',k.perdidos.map(pend)),...bloco('Esperando o banco',k.espera.map(pend)),
  ...bloco('Fixos a pagar',r.mes.pendentes.map(p=>linha(p.nome,R(p.valor),bt('Já paguei',()=>mudar({acao:'dispensar',ym,nome:p.nome}))))),
  ...bloco('Marcados como pagos',disp.map(n=>linha(n,'',bt('Desfazer',()=>mudar({acao:'dispensar',ym,nome:n,volta:true}))))))}
function abrir(t,s,f){$('dT').textContent=t;$('dS').textContent=s;$('dS').hidden=!s;$('dC').replaceChildren(...f);$('dN').hidden=true;$('dlg').showModal()}
function login(t){$('app').hidden=true;$('entrar').hidden=false;$('eMsg').textContent=t||''}
function aba(){const a=['hoje','meses','lancar','ajustes'],h=a.includes(location.hash.slice(1))?location.hash.slice(1):'hoje';a.forEach(x=>$(x).hidden=x!==h);document.querySelectorAll('nav a').forEach(x=>x.hash==='#'+h?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current'));scrollTo(0,0);if(h==='ajustes')mostrarAvisos()}
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function mostrarAvisos(){
 const s=await rel?.pushManager?.getSubscription();$('ligar').textContent=s?'Desligar avisos':'Ligar avisos';
 try{const a=(await chamar('avisos')).avisos||[];$('avL').replaceChildren(...a.map(x=>el('li','',x.titulo+'. '+x.texto)))}catch{}}
$('ligar').onclick=async()=>{const m=$('avMsg'),b=$('ligar');b.disabled=true;m.textContent='';
 try{if(!rel?.pushManager)throw{texto:'Este navegador não recebe avisos. Instale o app pelo Chrome.'};
  let s=await rel.pushManager.getSubscription();
  if(s){await chamar('avisar',{endereco:s.endpoint,desligar:true});await s.unsubscribe();m.textContent='Avisos desligados.'}
  else{if(await Notification.requestPermission()!=='granted')throw{texto:'O Android bloqueou. Libere em Configurações, Apps, Posso gastar?, Notificações.'};
   const{chave}=await chamar('chave');s=await rel.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(chave)});
   try{await chamar('avisar',{endereco:s.endpoint})}catch(e){await s.unsubscribe();throw e}m.textContent='Avisos ligados.'}}
 catch(e){m.textContent=e.texto||'Não consegui mudar os avisos agora.'}b.disabled=false;mostrarAvisos()};
$('pedirCod').onclick=async()=>{const b=$('pedirCod');b.disabled=true;$('eMsg').textContent='Enviando.';try{await chamar('codigo');$('fCod').hidden=false;$('eMsg').textContent='Código enviado para o seu Gmail.';$('cod').focus()}catch(e){$('eMsg').textContent=e.texto||'O servidor não respondeu. Confira se o n8n está no ar.'}setTimeout(()=>b.disabled=false,60000);if(!$('fCod').hidden)b.textContent='Enviar outro código';else b.disabled=false};
$('fCod').onsubmit=async e=>{e.preventDefault();$('eMsg').textContent='Conferindo.';try{const{token}=await chamar('entrar',{codigo:$('cod').value.toUpperCase().replace(/[^A-Z0-9]/g,'')});await gravar('token',token);$('cod').value='';desenhar();carregar()}catch(e){$('eMsg').textContent=e.texto||'O servidor não respondeu. Tente de novo.'}};
$('sair').onclick=async()=>{if(fila.length&&!confirm('Há '+fila.length+' alteração ainda não enviada. Sair apaga.'))return;try{const s=await rel?.pushManager?.getSubscription();if(s){await chamar('avisar',{endereco:s.endpoint,desligar:true}).catch(()=>{});await s.unsubscribe()}await chamar('sair')}catch{}await limpar();bruto=null;fila=[];location.hash='';login('Você saiu. Os dados foram apagados deste aparelho.')};
$('atual').onclick=()=>carregar();$('fSim').onsubmit=e=>{e.preventDefault();$('v').blur()};$('v').oninput=$('c').onchange=simular;
$('cen').onchange=()=>{cenario=document.querySelector('[name=cen]:checked').value;desenhar()};
$('fLim').onsubmit=async e=>{e.preventDefault();const a=valor($('lPlano').value),b=valor($('lFolga').value),m=$('limMsg');if(!a||!b||b<a){m.textContent='O segundo valor precisa ser igual ou maior que o plano.';return}
 pref.plano=a;pref.folga=b;delete pref.habito;document.activeElement?.blur();desenhar();await gravar('pref',pref);m.textContent='Limites salvos.'};
$('rep').onchange=()=>{pref.repasse=$('rep').checked;gravar('pref',pref);desenhar()};
for(let i=1;i<=12;i++){const o=el('option','',i===1?'À vista':i+'x');o.value=i;$('lp').append(o)}
$('meio').onchange=()=>{const c=document.querySelector('[name=meio]:checked').value;$('lpc').hidden=c==='conta'};
$('fL').onsubmit=e=>{e.preventDefault();const v=valor($('lv').value),c=document.querySelector('[name=cat]:checked'),meio=document.querySelector('[name=meio]:checked').value;if(!v){$('lv').focus();return}
 const q=c.value==='nova'?nomeCategoria($('ln').value,categorias(calc?.d||bruto)):null;if(c.value==='nova'&&!q){$('ln').focus();return}
 const[categoria,grupo]=q?[q.categoria,q.grupo]:JSON.parse(c.value);mudar({acao:'lancar',gasto:{id:crypto.randomUUID(),data:$('ldt').value,descricao:$('ld').value.trim(),valor:v,meio,parcelas:meio==='conta'?1:+$('lp').value,categoria,grupo,dividir:!$('ldvL').hidden&&$('ldv').checked}});
 $('fL').reset();$('lnc').hidden=true;$('lpc').hidden=true;$('ldt').value=hojeISO();location.hash='hoje'};
$('cats').onchange=()=>{const n=document.querySelector('[name=cat]:checked')?.value==='nova';$('lnc').hidden=!n;if(n)$('ln').focus()};
$('filtro').onchange=()=>{filtro=$('filtro').value;quantas=15;desenhar()};$('mais').onclick=()=>{quantas+=30;desenhar()};
$('dNi').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('dNb').click()}};
$('dlg').onclick=e=>{if(e.target===$('dlg'))$('dlg').close()};
addEventListener('hashchange',aba);addEventListener('online',carregar);addEventListener('offline',()=>desenhar());
// Voltou para a tela: redesenha (o dia pode ter virado) e busca se passou de 10 minutos. Aberto direto, confere de hora em hora.
const renovar=ms=>{if(document.hidden||!bruto||$('app').hidden)return;if(Date.now()-new Date(bruto.quando)>ms)carregar();else desenhar()};
document.addEventListener('visibilitychange',()=>renovar(6e5));setInterval(()=>renovar(36e5),6e5);
// Busca diária com o app fechado. O Android escolhe a hora e só permite com o app instalado.
const diaria=async r=>{try{if((await navigator.permissions.query({name:'periodic-background-sync'})).state==='granted')await r.periodicSync.register('numeros',{minInterval:432e5})}catch{}};
(async()=>{$('ldt').value=hojeISO();$('ldt').max=hojeISO();aba();
 if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(r=>{rel=r;diaria(r);if(!$('ajustes').hidden)mostrarAvisos()}).catch(()=>{});
 navigator.storage?.persist?.();
 let t;[t,bruto,fila,pref]=await Promise.all([ler('token'),ler('dados'),ler('fila'),ler('pref')]);bruto??=null;fila??=[];pref??={};
 if(!t)return login();desenhar();carregar()})();
