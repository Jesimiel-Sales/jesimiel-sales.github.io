const E={};for(const r of $('Ler estado').all())if(r.json.chave)E[r.json.chave]=r.json.valor;
const J=k=>{try{return JSON.parse(E[k]||'null')}catch{return null}},d=$input.first().json;d.hoje=$now.toFormat('yyyy-MM-dd');
const casa=conciliar({...d,contas:d.contas||[],itau:d.itau||[]},d.pend),linhas=[],grava=casa.casados.map(({p})=>({chave:'pend:'+p.id,valor:''}));
for(const{p,id}of casa.casados)if(p.dividir)grava.push({chave:'div:'+id,valor:'1'});
for(const{p,id,categoria}of casa.casados)if(categoria!==p.categoria)linhas.push({id,categoria:p.categoria,grupo:p.grupo});
const mem=J('memoria')||{fat:[],ass:[]},avisos=[],rs=n=>'R$ '+Math.round(n).toLocaleString('pt-BR');
if(d.contas){
 const ym=d.hoje.slice(0,7),r=analisar(casa.dados,{dispensados:d.disp.filter(x=>x.ym===ym).map(x=>x.nome),repasse:false}),g=r.agora,L=Math.floor(g.livre),a=mem.livre;
 if(a!=null&&a>0&&L<=0)avisos.push({id:'livre',titulo:'Nada livre até '+dm(g.ate),texto:'Faltam '+rs(-L)+'. Antes havia '+rs(a)+'.'});
 else if(a!=null&&L>0&&a-L>=200)avisos.push({id:'livre',titulo:'Livre: '+rs(L),texto:'Caiu '+rs(a-L)+'. Dá '+rs(Math.floor(L/Math.max(1,g.dias)))+' por dia até '+dm(g.ate)+'.'});
 mem.livre=L;
 for(const f of r.faturas){const k=f.banco+f.vence;if(entre(d.hoje,f.vence)<=3&&!mem.fat.includes(k)){mem.fat=[...mem.fat,k].slice(-12);avisos.push({id:'fatura-'+f.banco,titulo:'Fatura '+f.banco+' vence '+dm(f.vence),texto:rs(f.valor)})}}
}
const c=d.lanc[0],i=x=>c.indexOf(x),nome=r=>normaliza(r[i('descricao')]).replace(/[^a-z]/g,'').slice(0,10),ass=d.lanc.slice(1).filter(r=>normaliza(r[i('grupo')])==='assinaturas'&&num(r[i('valor')])<0),nova=r=>entre(r[i('data')],d.hoje)<=4,velhas=new Set(ass.filter(r=>!nova(r)).map(nome));
for(const r of ass.filter(nova)){const k=nome(r);if(velhas.has(k)||mem.ass.includes(k))continue;mem.ass=[...mem.ass,k].slice(-40);avisos.push({id:'ass-'+k,titulo:'Assinatura nova: '+r[i('descricao')],texto:rs(-num(r[i('valor')]))+' em '+dm(r[i('data')])+'.'})}
grava.push({chave:'memoria',valor:JSON.stringify(mem)});if(avisos.length)grava.push({chave:'avisos',valor:JSON.stringify(avisos)});
const agora=Math.floor(Date.now()/1000),envios=avisos.length&&E.vapid?Object.keys(E).filter(k=>k.startsWith('push:')&&E[k]).map(k=>({chave:k,endereco:E[k],autorizacao:vapid(E.vapid,/^https:\/\/[^/]+/.exec(E[k])[0],'https://jesimiel-sales.github.io/gastar/',agora)})):[];
return[{json:{linhas,grava,envios,avisos}}];
