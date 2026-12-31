const fs=require('fs'),as=require('assert'),F=f=>fs.readFileSync(__dirname+'/'+f,'utf8');const crip=F('cripto.js');
const N={toFormat:()=>'2027-01-10',minus:()=>({startOf:()=>({toFormat:()=>'2026-09-01'})})};
const rodar=(cod,nos,entrada)=>new Function('$','$input','$now','Buffer',cod)(n=>({all:()=>nos[n].map(json=>({json})),first:()=>({json:nos[n][0]})}),{all:()=>entrada.map(json=>({json})),first:()=>({json:entrada[0]})},N,Buffer);
let E={};const P=(body,n)=>{const r=rodar(crip+F('porteiro.js'),{'Pedido do app':[{body}],'Ler estado':Object.entries(E).map(([chave,valor])=>({chave,valor}))},[{data:(n||'ab').repeat(32)}])[0].json;r.grava.forEach(g=>E[g.chave]=g.valor);return r};
as.equal(P({acao:'dados'}).status,401);as.equal(P({acao:'dados',token:'tok'}).status,401);as.equal(P({acao:'entrar',codigo:'X'}).status,403);
let c=P({acao:'codigo'}).email.replace('-','');as.equal(c.length,8);as.equal(P({acao:'codigo'}).status,429);as(!JSON.stringify(E).includes(c));
as.equal(P({acao:'entrar',codigo:'ERRADO22'}).status,403);let t=P({acao:'entrar',codigo:c},'cd').resposta.token;as(t&&!JSON.stringify(E).includes(t));as.equal(P({acao:'entrar',codigo:c}).status,403);
as.equal(P({acao:'dados',token:t}).rota,'dados');const g={id:'11111111-1111-4111-8111-111111111111',data:'2027-01-09',valor:90,meio:'conta',parcelas:1,categoria:'Mercado',grupo:'Variável'};
as.equal(P({acao:'lancar',token:t,gasto:g}).status,200);as.equal(P({acao:'lancar',token:t,gasto:{...g,valor:-1}}).status,400);as.equal(P({acao:'avisar',token:t,endereco:'http://10.0.0.1/x'}).status,400);as.equal(P({acao:'avisar',token:t,endereco:'https://fcm.googleapis.com/fcm/send/abc'}).status,200);
const k=P({acao:'chave',token:t},'11').resposta.chave;as.equal(P({acao:'chave',token:t},'22').resposta.chave,k);
// cinco erros travam
E.codigo=JSON.stringify({h:'x',ate:Date.now()+1e5,erros:5});as.match(P({acao:'entrar',codigo:c}).resposta.erro,/vencido/);
const calc=F('../gastar/calc.js');
const cab=['id','data','mes','conta','descricao','valor','categoria','grupo'],L=(id,data,conta,v,cat,g)=>[id,data,data.slice(0,7),conta,id,v,cat,g];
const d={lanc:[cab,L('PJ','2027-01-04','Itaú conta','5.000','Retirada PJ','Receita'),L('mercado','2027-01-10','Itaú conta','-90','Revisar','Revisar'),L('NETFLIX 123','2026-12-05','Itaú cartão','-50','Assinaturas','Assinaturas'),L('NETFLIX 456','2027-01-08','Itaú cartão','-50','Assinaturas','Assinaturas'),L('NOVOAPP','2027-01-09','Itaú cartão','-30','Assinaturas','Assinaturas')],proj:[['Débito e PIX','800'],['Item','Jan/27','Fev/27'],['FIXOS'],['CARTÕES'],['DIA A DIA'],['Retirada PJ','5000','5000']],contas:[{institution:'Itaú',type:'BANK',balance:900}],itau:[],pend:[{...g,descricao:''}],disp:[]};
E.memoria=JSON.stringify({livre:1500,fat:[],ass:[]});const A=x=>rodar(crip+calc+F('avaliar.js'),{'Ler estado':Object.entries(E).map(([chave,valor])=>({chave,valor}))},[{...d,...x}])[0].json;
let r=A();as.deepEqual(r.linhas,[{id:'mercado',categoria:'Mercado',grupo:'Variável'}]);as.deepEqual(r.avisos.map(a=>a.id),['livre','ass-novoapp']);as.equal(r.envios.length,1);r.grava.forEach(g=>E[g.chave]=g.valor);as.equal(E['pend:'+g.id],'');
as.equal(A({pend:[]}).avisos.length,0);as.equal(A({pend:[],contas:[{institution:'Itaú',type:'BANK',balance:-5}]}).avisos[0].titulo.slice(0,10),'Nada livre');as.equal(A({contas:null,itau:null,pend:[]}).avisos.length,0);
console.log('servidor ok');
