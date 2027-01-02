const q=$('Pedido do app').first().json.body||{},E={};for(const r of $('Ler estado').all())if(r.json.chave)E[r.json.chave]=r.json.valor;
const sorte=$input.first().json.data,agora=Date.now(),J=k=>{try{return JSON.parse(E[k]||'null')}catch{return null}};
if(!/^[0-9a-f]{64}$/.test(sorte))throw Error('Sorteio inválido');
const fim=(rota,resposta,x={})=>[{json:{rota,status:200,resposta,grava:[],...x}}],nao=(status,erro)=>fim('responder',{erro},{status}),guarda=(resposta,...grava)=>fim('gravar',resposta,{grava:grava.map(([chave,valor])=>({chave,valor}))});
const cod=J('codigo')||{},dia=new Date(agora).toISOString().slice(0,10),S=(x,n)=>typeof x==='string'&&x.length>0&&x.length<=n;
if(q.acao==='codigo'){
 if(agora-(cod.enviado||0)<60000)return nao(429,'Espere um minuto para pedir outro código.');
 const n=cod.dia===dia?cod.n:0;if(n>=10)return nao(429,'Muitos códigos hoje. Tente amanhã.');
 const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',c=sorte.slice(0,16).match(/../g).map(x=>A[parseInt(x,16)&31]).join('');
 const r=guarda({ok:true},['codigo',JSON.stringify({h:hash(c),ate:agora+600000,erros:0,enviado:agora,dia,n:n+1})]);r[0].json.email=c.slice(0,4)+'-'+c.slice(4);return r}
if(q.acao==='entrar'){
 if(!cod.h||cod.ate<agora||cod.erros>=5)return nao(403,'Código vencido. Peça outro.');
 if(!S(q.codigo,12)||hash(q.codigo)!==cod.h){const r=guarda({erro:'Código errado.'},['codigo',JSON.stringify({...cod,erros:cod.erros+1})]);r[0].json.status=403;return r}
 return guarda({token:sorte},['tok:'+hash(sorte),JSON.stringify({em:agora})],['codigo',JSON.stringify({...cod,h:null})])}
const chaveTok=S(q.token,64)?'tok:'+hash(q.token):'',tk=chaveTok&&J(chaveTok);
if(!tk||agora-tk.em>180*864e5)return nao(401,'Entre de novo.');
const ID=/^[0-9a-f-]{36}$/;
switch(q.acao){
 case'dados':return fim('dados',null);
 case'avisos':return fim('responder',{avisos:J('avisos')||[]});
 case'sair':return guarda({ok:true},[chaveTok,'']);
 case'lancar':{const g=q.gasto||{};
  if(!ID.test(g.id)||!/^\d{4}-\d\d-\d\d$/.test(g.data)||!(g.valor>0&&g.valor<1e6)||!['conta','itau','c6'].includes(g.meio)||!(Number.isInteger(g.parcelas)&&g.parcelas>=1&&g.parcelas<=12)||!S(g.categoria,80)||!S(g.grupo,40))return nao(400,'Lançamento inválido.');
  const{id,data,valor,meio,parcelas,categoria,grupo}=g;return guarda({ok:true},['pend:'+id,JSON.stringify({id,data,valor,meio,parcelas,categoria,grupo,descricao:String(g.descricao||'').slice(0,60),dividir:g.dividir===true})])}
 case'apagar':return ID.test(q.id)?guarda({ok:true},['pend:'+q.id,'']):nao(400,'Lançamento inválido.');
 case'dispensar':return/^\d{4}-\d\d$/.test(q.ym)&&S(q.nome,80)?guarda({ok:true},['disp:'+q.ym+':'+q.nome,q.volta?'':'1']):nao(400,'Fixo inválido.');
 case'categoria':return S(q.id,400)&&!q.id.startsWith('app:')&&S(q.categoria,80)&&S(q.grupo,40)?fim('categoria',{ok:true},{linha:{id:q.id,categoria:q.categoria,grupo:q.grupo}}):nao(400,'Categoria inválida.');
 case'dividir':return S(q.id,400)&&!q.id.startsWith('app:')&&typeof q.sim==='boolean'?guarda({ok:true},['div:'+q.id,q.sim?'1':'']):nao(400,'Compra inválida.');
 case'chave':{const v=E.vapid;return v?fim('responder',{chave:chavePublica(v)}):guarda({chave:chavePublica(sorte)},['vapid',sorte])}
 case'avisar':{const m=/^https:\/\/([a-z0-9.-]+)\/\S+$/i.exec(q.endereco||'');if(!m||q.endereco.length>1000||!/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/i.test(m[1]))return nao(400,'Endereço de aviso inválido.');return guarda({ok:true},['push:'+hash(q.endereco),q.desligar?'':q.endereco])}
}
return nao(400,'Pedido desconhecido.');
