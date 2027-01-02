// Contas do app. Nenhum valor pessoal fica aqui: tudo chega do servidor depois do login.
const FECHA=1,VENCE_ITAU=9,VENCE_C6=5; // Itaú: compra a partir do dia 2 cai na fatura do mês seguinte
const NOMES=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'],CURTO=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const nomeMes=ym=>NOMES[+ym.slice(5)-1],dm=d=>d?d.slice(8,10)+'/'+d.slice(5,7):'?';
const num=s=>{if(typeof s==='number')return s;s=String(s??'').replace(/R\$|\s|\u00a0/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^-?\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');const n=Number(s);return Number.isFinite(n)?n:0};
const normaliza=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const somaMes=(ym,n)=>{let [a,m]=ym.split('-').map(Number);m+=n-1;a+=Math.floor(m/12);m=((m%12)+12)%12;return a+'-'+String(m+1).padStart(2,'0')};
const diasNoMes=ym=>new Date(+ym.slice(0,4),+ym.slice(5),0).getDate();
const entre=(a,b)=>Math.round((Date.UTC(...b.split('-').map((x,i)=>i===1?x-1:+x))-Date.UTC(...a.split('-').map((x,i)=>i===1?x-1:+x)))/864e5);
function lerProjecao(v){
 const i=v.findIndex(r=>normaliza(r[0])==='item'),cab=v[i]||[],meses={};
 cab.forEach((c,k)=>{const m=/^([a-z]{3})\/(\d{2})$/.exec(normaliza(c));if(m)meses['20'+m[2]+'-'+String(CURTO.indexOf(m[1])+1).padStart(2,'0')]=k});
 const linha=re=>v.slice(i+1).find(r=>re.test(normaliza(r[0])))||[],topo=re=>num((v.slice(0,i).find(r=>re.test(normaliza(r[0])))||[])[1]);
 const pos=(re,de)=>v.findIndex((r,k)=>k>de&&re.test(normaliza(r[0]))),a=pos(/^fixos/,i),b=pos(/^cartoes/,a),c=pos(/^dia a dia/,b),e=pos(/^entradas/,i);
 // Entradas do mês: retirada da PJ e extras (FGTS, 13º). O repasse fica de fora porque é opcional no app.
 const extras=e>0&&e<a?v.slice(e+1,a).filter(r=>r[0]&&!/^(retirada pj|repasse|total)/.test(normaliza(r[0]))):[];
 return{meses,entrada:ym=>num(linha(/^retirada pj/)[meses[ym]])+extras.reduce((s,r)=>s+num(r[meses[ym]]),0),val:(re,ym)=>num(linha(re)[meses[ym]]),fixos:v.slice(a+1,b).filter(r=>r[0]),noCartao:v.slice(b+1,c).filter(r=>r[0]&&!/^fatura/.test(normaliza(r[0]))),teto:topo(/^teto do cartao/),habito:topo(/^debito e pix/),repasse:topo(/^repasse/),folga:topo(/^segundo limite/)};
}
function faturaItau(T,ym){const de=somaMes(ym,-1)+'-0'+(FECHA+1),ate=ym+'-0'+FECHA;return T.filter(t=>{const d=t.date.slice(0,10);return d>=de&&d<=ate&&!/pagamento/i.test(t.description)}).reduce((s,t)=>s+(t.type==='CREDIT'?-Math.abs(t.amount):Math.abs(t.amount)),0)}
function faturaPaga(T,ym){return T.some(t=>t.type==='CREDIT'&&/pagamento/i.test(t.description)&&t.date.slice(0,10)>ym+'-0'+FECHA&&t.date.slice(0,10)<=ym+'-28')}
const FORA=/^(transferencia|movimentacao|terceiros|emprestimo|reserva|receita|custo pj)$/;
// Gasto lançado no app vale até o banco trazer o mesmo lançamento. Casou, sai de cena: nada conta duas vezes.
const ESPERA=10,CONTA={itau:/ita.*cart/,c6:/c6.*cart/,conta:/conta$/};
function conciliar(d,pend){
 const c=Object.fromEntries(d.lanc[0].map((x,i)=>[x,i])),lanc=[...d.lanc],contas=d.contas.map(x=>({...x})),itau=[...d.itau],usados=new Set(),usadosT=new Set(),espera=[],casados=[],perdidos=[];
 const perto=(a,b)=>{const n=entre(a,b);return n>=-1&&n<=6};
 for(const p of [...pend].sort((a,b)=>a.data<b.data?-1:1)){
  const n=Math.max(1,p.parcelas||1),parc=p.valor/n,igual=v=>Math.abs(Math.abs(v)-parc)<0.02;
  const k=d.lanc.findIndex((r,i)=>i>0&&!usados.has(i)&&num(r[c.valor])<0&&igual(num(r[c.valor]))&&perto(p.data,r[c.data])&&CONTA[p.meio].test(normaliza(r[c.conta])));
  if(k>0){usados.add(k);casados.push({p,id:d.lanc[k][c.id],categoria:d.lanc[k][c.categoria]});continue}
  if(entre(p.data,d.hoje)>ESPERA){perdidos.push(p);continue}
  espera.push(p);
  const r=d.lanc[0].map(()=>'');Object.assign(r,{[c.id]:'app:'+p.id,[c.data]:p.data,[c.mes]:p.data.slice(0,7),[c.conta]:p.meio==='conta'?'App conta':'App cartão',[c.descricao]:p.descricao||p.categoria,[c.valor]:-parc,[c.categoria]:p.categoria,[c.grupo]:p.grupo});lanc.push(r);
  if(p.meio==='itau'){
   const t=d.itau.findIndex((t,i)=>!usadosT.has(i)&&t.type!=='CREDIT'&&igual(t.amount)&&perto(p.data,t.date.slice(0,10)));
   if(t>=0)usadosT.add(t);else for(let i=0;i<n;i++){const m=somaMes(p.data.slice(0,7),i);itau.push({date:m+'-'+String(Math.min(+p.data.slice(8),diasNoMes(m))).padStart(2,'0'),description:'App',amount:parc,type:'DEBIT'})}
  }else if(p.meio==='c6'){const a=contas.find(a=>a.type==='CREDIT'&&/c6/i.test(a.institution));if(a)a.balance+=parc}
  else{const a=contas.find(a=>a.type==='BANK');if(a)a.balance-=p.valor}
 }
 return{dados:{...d,lanc,contas,itau},espera,casados,perdidos};
}
// Compras divididas: metade de cada uma, menos o que a outra pessoa já devolveu. O pagamento quita primeiro a mais antiga.
function divisao(d,casa){
 const q=d.divide;if(!q)return null;
 const c=Object.fromEntries(d.lanc[0].map((x,i)=>[x,i])),marca=new Set(d.div||[]),cent=v=>Math.round(v*50)/100,vale=x=>x>=q.desde&&x<=d.hoje,rep=normaliza(q.repasse);
 for(const{p,id}of casa.casados)if(p.dividir)marca.add(id);
 const L=d.lanc.slice(1).map(r=>({id:r[c.id],data:r[c.data],nome:r[c.descricao],cat:r[c.categoria],v:num(r[c.valor])})).filter(r=>vale(r.data));
 const itens=[...L.filter(r=>r.v<0&&marca.has(r.id)).map(r=>({...r,parte:cent(-r.v)})),...casa.espera.filter(p=>p.dividir&&vale(p.data)).map(p=>({id:'app:'+p.id,data:p.data,nome:p.descricao,cat:p.categoria,parte:cent(p.valor/Math.max(1,p.parcelas||1))}))].sort((a,b)=>a.data<b.data?-1:a.data>b.data?1:0);
 const recebido=L.filter(r=>r.v>0&&normaliza(r.cat)===rep).reduce((s,r)=>s+r.v,0);let pago=recebido;const abertos=[];
 for(const x of itens){const u=Math.min(pago,x.parte);pago-=u;const falta=Math.round((x.parte-u)*100)/100;if(falta>0)abertos.push({...x,falta})}
 return{marca,abertos,recebido,total:Math.round(abertos.reduce((s,x)=>s+x.falta,0)*100)/100}}
function analisar(d,op){
 const hoje=d.hoje,ym=hoje.slice(0,7),cab=d.lanc[0],R=d.lanc.slice(1).map(r=>Object.fromEntries(cab.map((c,i)=>[c,r[i]??'']))).map(r=>({...r,v:num(r.valor),g:normaliza(r.grupo),c:normaliza(r.categoria),mes:r.data.slice(0,7)}));
 const P=lerProjecao(d.proj),doMes=R.filter(r=>r.mes===ym&&r.data<=hoje),colFixo=P.meses[ym]?ym:Object.keys(P.meses).sort()[0],habito=op.habito??P.habito;
 const ehFixo=[];
 // Pagamento parcial (ou um Pix de teste) não quita o fixo: só dá por pago com 90% do valor. Falta o resto.
 const fixos=P.fixos.map(f=>{const nome=String(f[0]),k=normaliza(nome.split('(')[0]).trim(),re=new RegExp('\\b'+k.replace(/[^a-z0-9 ]/g,'')+'\\b');ehFixo.push(re);
  const total=num(f[P.meses[colFixo]]),pago=Math.max(0,-doMes.filter(r=>re.test(r.c)&&!/repasse/.test(r.c)).reduce((s,r)=>s+r.v,0)),quitado=op.dispensados.includes(nome)||pago>=total*.9;
  return{nome,total:quitado&&pago?pago:total,valor:quitado?0:total-pago}}).filter(f=>f.total>0);
 const pendentes=fixos.filter(f=>f.valor>0),pendente=pendentes.reduce((s,p)=>s+p.valor,0);
 const soma=f=>doMes.filter(f).reduce((s,r)=>s+r.v,0),receita=soma(r=>r.g==='receita'),entrou=receita||(P.meses[ym]?P.val(/^retirada pj/,ym):0);
 const saiu=-soma(r=>!FORA.test(r.g)),resultado=entrou-saiu-pendente;
 // próxima retirada: o dia mais tarde das últimas três, para não contar com dinheiro antes da hora
 const ret=R.filter(r=>/retirada pj/.test(r.c)&&r.v>0).map(r=>r.data).sort(),dia=Math.max(...ret.slice(-3).map(x=>+x.slice(8,10)),5);
 const noDia=m=>m+'-'+String(Math.min(dia,diasNoMes(m))).padStart(2,'0');
 let ate=noDia(receita?somaMes(ym,1):ym);if(ate<=hoje)ate=noDia(somaMes(ym,1));
 const banco=d.contas.filter(a=>a.type==='BANK').reduce((s,a)=>s+a.balance,0),c6=d.contas.find(a=>a.type==='CREDIT'&&/c6/i.test(a.institution)),linhas=[['Em conta agora',banco]],faturas=[];let livre=banco;
 for(const m of[ym,somaMes(ym,1)]){
  const vi=m+'-0'+VENCE_ITAU,vc=m+'-0'+VENCE_C6,fi=faturaItau(d.itau,m);
  if(vi>=hoje&&fi>0&&!faturaPaga(d.itau,m)){faturas.push({banco:'Itaú',vence:vi,valor:fi});if(vi<ate){linhas.push(['Fatura Itaú, vence '+dm(vi),-fi]);livre-=fi}}
  if(vc>=hoje&&c6&&c6.balance>0&&!faturas.some(f=>f.banco==='C6')){faturas.push({banco:'C6',vence:vc,valor:c6.balance});if(vc<ate){linhas.push(['Fatura C6, vence '+dm(vc),-c6.balance]);livre-=c6.balance}}
 }
 if(pendente){linhas.push(['Fixos a pagar em '+nomeMes(ym).toLowerCase(),-pendente]);livre-=pendente}
 // Gasto previsto do mês: o que sai da conta. Compra no cartão entra pela fatura, no mês em que ela vence.
 const c6Pago=R.some(r=>/c6.*cart/.test(normaliza(r.conta))&&r.v>0&&/pagamento de fatura/.test(r.c)&&r.data>=somaMes(ym,-1)+'-25'&&r.data<=hoje)||hoje>ym+'-0'+VENCE_C6,c6Mes=P.val(/^fatura c6/,ym)||(c6Pago||!c6?0:c6.balance);
 // Dia a dia: débito e Pix que não são fixos. O cartão é acompanhado à parte, pelo ciclo da fatura aberta.
 const noDebito=r=>r.v<0&&!/cart/.test(normaliza(r.conta))&&!FORA.test(r.g)&&r.g!=='reembolso'&&!ehFixo.some(re=>re.test(r.c)),gasto=-doMes.filter(noDebito).reduce((s,r)=>s+r.v,0)||0;
 const tres=[1,2,3].map(n=>somaMes(ym,-n)),media=-R.filter(r=>tres.includes(r.mes)&&noDebito(r)).reduce((s,r)=>s+r.v,0)/3;
 const mc=+hoje.slice(8)>FECHA?somaMes(ym,1):ym,fecha=mc+'-0'+FECHA;
 const diario={gasto,limite:habito,media,dias:diasNoMes(ym)-+hoje.slice(8)+1},cartao={gasto:Math.max(0,faturaItau(d.itau,mc)),limite:P.teto,fecha,dias:entre(hoje,fecha)+1,comprometido:0};
 // Já tem dono no cartão: próximas parcelas e assinaturas do ciclo passado que ainda não caíram neste.
 const ciclo=(x,m)=>x>=somaMes(m,-1)+'-0'+(FECHA+1)&&x<=m+'-0'+FECHA,ma=somaMes(mc,-1),parc=m=>d.itau.reduce((s,t)=>{const k=/(\d{2})\/(\d{2})$/.exec(t.description.trim());return k&&t.type!=='CREDIT'&&ciclo(t.date.slice(0,10),m)&&(m===mc?+k[1]>1:+k[1]<+k[2])&&+k[2]<=24?s+Math.abs(t.amount):s},0);
 const assin=m=>-R.filter(r=>r.g==='assinaturas'&&r.v<0&&/ita.*cart/.test(normaliza(r.conta))&&ciclo(r.data,m)).reduce((s,r)=>s+r.v,0);
 cartao.comprometido=Math.max(0,parc(ma)-parc(mc))+Math.max(0,assin(ma)-assin(mc));
 let previsto=null;
 if(P.meses[ym]){
  const fi=faturaItau(d.itau,ym),itau=hoje<=ym+'-0'+FECHA?Math.max(fi,P.teto):fi||P.val(/^fatura itau/,ym),outros=P.noCartao.reduce((s,f)=>s+num(f[P.meses[ym]]),0);
  const fixo=fixos.reduce((s,f)=>s+f.total,0),cartoes=itau+c6Mes+outros,dia=Math.max(habito,gasto),total=fixo+cartoes+dia,entrada=Math.max(receita,P.entrada(ym))+(op.repasse?P.repasse:0);
  previsto={total,fixos:fixo,cartoes,dia,entrada,sobra:entrada-total,pago:fixo-pendente+(faturaPaga(d.itau,ym)?itau:0)+(c6Pago?c6Mes:0)+gasto};
 }
 const futuros=Object.keys(P.meses).sort().filter(m=>m>ym).slice(0,3).map((m,i)=>{
  const aberta=hoje>=somaMes(m,-1)+'-0'+(FECHA+1),ja=faturaItau(d.itau,m),itau=Math.max(ja,P.teto);
  const cC6=Math.max(P.val(/^fatura c6/,m),i===0&&m===somaMes(ym,1)&&c6?c6.balance-(c6Pago?0:c6Mes):0),cartoes=itau+cC6+P.noCartao.reduce((s,f)=>s+num(f[P.meses[m]]),0),fixos=P.fixos.reduce((s,f)=>s+num(f[P.meses[m]]),0);
  const entrada=P.entrada(m)+(op.repasse?P.repasse:0),limite=entrada-fixos-cartoes;return{ym:m,entrada,fixos,cartoes,total:fixos+cartoes+habito,aberta,limite,habito,sobra:limite-habito,dias:diasNoMes(m)}});
 const ant=[1,2,3].map(n=>somaMes(ym,-n)),cat={};R.filter(r=>!FORA.test(r.g)&&r.g!=='reembolso').forEach(r=>{const o=cat[r.categoria]??={nome:r.categoria==='Revisar'?'Sem classificação':r.categoria,v:0,media:0};if(r.mes===ym&&r.data<=hoje)o.v-=r.v;else if(ant.includes(r.mes))o.media-=r.v/3});
 const onde=Object.values(cat).filter(o=>o.v>0).sort((a,b)=>b.v-a.v).slice(0,10);
 return{ym,agora:{livre,ate,dias:entre(hoje,ate),linhas},faturas,mes:{entrou,saiu,pendentes,pendente,resultado},previsto,diario,cartao,futuros,onde,repasse:P.repasse,habito:P.habito,folga:P.folga,ultimo:R.map(r=>r.data).filter(x=>x<=hoje).sort().pop()};
}
function simularCompra(r,d,v,n){
 const linhas=[];let fora=0;
 if(!n)linhas.push({nome:'Livre até '+dm(r.agora.ate),antes:r.agora.livre,depois:r.agora.livre-v});
 else{const h=d.hoje,p0=+h.slice(8)>FECHA?somaMes(r.ym,1):r.ym;
  for(let i=0;i<n;i++){const m=somaMes(p0,i),f=r.futuros.find(x=>x.ym===m);if(f)linhas.push({ym:m,nome:nomeMes(m),antes:f.sobra,depois:f.sobra-v/n});else fora++}}
 return{cabe:linhas.length>0&&linhas.every(l=>l.depois>=0),jaVermelho:linhas.some(l=>l.antes<0),linhas,fora};
}
if(typeof module!=='undefined')module.exports={conciliar,divisao,analisar,simularCompra,faturaItau,num,somaMes,lerProjecao,entre,normaliza};
