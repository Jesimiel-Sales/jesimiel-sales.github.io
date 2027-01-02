const fs=require('fs'),c=require('crypto'),as=require('assert');
const X=new Function('Buffer',fs.readFileSync(__dirname+'/cripto.js','utf8')+';return{sha256,hash,chavePublica,assinar,vapid,hex}')(Buffer);
for(const s of['','abc','ação'.repeat(40),'x'.repeat(55),'x'.repeat(56),'x'.repeat(64)])as.equal(X.hash(s),c.createHash('sha256').update(s).digest('hex'));
for(let i=0;i<20;i++){const d=c.randomBytes(32).toString('hex'),e=c.createECDH('prime256v1');e.setPrivateKey(d,'hex');as.equal(X.chavePublica(d),e.getPublicKey('base64url'));
 const p=e.getPublicKey(),k=c.createPublicKey({key:{kty:'EC',crv:'P-256',x:p.subarray(1,33).toString('base64url'),y:p.subarray(33).toString('base64url')},format:'jwk'});
 const[,t]=/t=([^,]+)/.exec(X.vapid(d,'https://fcm.googleapis.com','https://x.y',1e9)),q=t.split('.');as(c.verify('sha256',Buffer.from(q[0]+'.'+q[1]),{key:k,dsaEncoding:'ieee-p1363'},Buffer.from(q[2],'base64url')))}
const C=require('../gastar/calc.js');
const cab=['id','data','mes','conta','descricao','valor','categoria','grupo'],L=(id,data,conta,v,cat,g)=>[id,data,data.slice(0,7),conta,id,v,cat,g];
const base={hoje:'2027-01-10',lanc:[cab,L('ret','2027-01-04','Itaú conta','5.000','Retirada PJ','Receita'),L('alu','2027-01-05','Itaú conta','-1.000','Aluguel','Fixo')],proj:[['Teto do cartão','1000'],['Débito e PIX','R$ 800'],['Repasse','100'],['Item','Jan/27','Fev/27','Mar/27'],['FIXOS'],['Aluguel','1000','1000','1000'],['TIM','70','70','70'],['CARTÕES'],['Fatura Itaú','0','0','0'],['Outros no cartão','10','10','10'],['Fatura C6','50','50','50'],['DIA A DIA'],['Retirada PJ','5000','5000','5000']],contas:[{institution:'Itaú',type:'BANK',balance:3000},{institution:'C6',type:'CREDIT',balance:200}],itau:[{date:'2027-01-06',description:'loja',amount:300,type:'DEBIT'}]};
const op={dispensados:[],repasse:false},a=C.analisar(base,op);
as.equal(a.agora.livre,3000-70);as.equal(a.agora.ate,'2027-02-05');as.equal(a.futuros[0].cartoes,1000+200+10);as.equal(a.futuros[1].cartoes,1000+50+10);
const p={id:'1',data:'2027-01-10',descricao:'x',valor:90,meio:'conta',parcelas:1,categoria:'Mercado',grupo:'Variável'};
let k=C.conciliar(base,[p]);as.equal(C.analisar(k.dados,op).agora.livre,2840);as.equal(k.espera.length,1);
// o banco trouxe: não conta duas vezes; dois gastos iguais casam com dois lançamentos
let b2={...base,lanc:[...base.lanc,L('m','2027-01-11','Itaú conta','-90','Revisar','Revisar')]};k=C.conciliar(b2,[p]);as.equal(k.espera.length,0);as.equal(k.casados[0].id,'m');as.equal(k.dados.contas[0].balance,3000);
k=C.conciliar(b2,[p,{...p,id:'2'}]);as.equal(k.casados.length,1);as.equal(k.espera.length,1);
// cartão parcelado: uma parcela por fatura
k=C.conciliar(base,[{...p,meio:'itau',valor:300.01,parcelas:3}]);const f=C.analisar(k.dados,op).futuros;as.equal(f[0].cartoes,1210);as(Math.abs(C.faturaItau(k.dados.itau,'2027-02')-400)<.01);as.equal(k.dados.contas[0].balance,3000);as.equal(k.dados.itau.length,4);
k=C.conciliar({...base,hoje:'2027-01-25'},[p]);as.equal(k.perdidos.length,1);as.equal(k.dados.contas[0].balance,3000);
as.equal(C.analisar(base,{...op,habito:0}).futuros[0].sobra,5000-1070-1210);
const s=C.simularCompra(a,base,1200,3);as.deepEqual(s.linhas.map(l=>l.ym),['2027-02','2027-03']);as.equal(s.fora,1);
// gasto previsto: fixos + faturas que vencem no mês + dia a dia
as.deepEqual({...a.previsto},{total:1070+60+800,fixos:1070,cartoes:60,dia:800,entrada:5000,sobra:3070,pago:1050});
as.equal(a.futuros[0].total,1070+1210+800);
// um Pix de centavos não quita o fixo; pagamento parcial deixa o resto; 90% quita pelo valor pago
const com=(v,x={})=>C.analisar({...base,lanc:[...base.lanc,L('t','2027-01-09','Itaú conta',v,'TIM','Fixo')]},{...op,...x});
as.equal(com('-0,30').mes.pendente,69.7);as.equal(com('-0,30').previsto.fixos,1070);as.equal(com('-66,40').mes.pendente,0);as(Math.abs(com('-66,40').previsto.fixos-1066.4)<.01);as.equal(com('-0,30',{dispensados:['TIM']}).mes.pendente,0);
// compra no débito não aumenta o previsto até passar do ritmo; cartão só pesa na fatura
const deb=v=>C.analisar(C.conciliar(base,[{...p,valor:v}]).dados,op).previsto;as.equal(deb(90).total,1930);as.equal(deb(90).pago,1140);as.equal(deb(900).dia,900);
as.equal(C.analisar(C.conciliar(base,[{...p,valor:900,meio:'itau'}]).dados,op).previsto.total,1930);
// acompanhamento do limite: fixo não entra, média só de débito e Pix, cartão pelo ciclo aberto
const q=C.analisar({...C.conciliar(base,[p]).dados,lanc:[...C.conciliar(base,[p]).dados.lanc,L('d','2026-12-05','Itaú conta','-300','Mercado','Variável'),L('c','2026-12-05','Itaú cartão','-500','Mercado','Variável')]},op);
as.deepEqual(q.diario,{gasto:90,limite:800,media:100,dias:22});as.deepEqual(q.cartao,{gasto:300,limite:1000,fecha:'2027-02-01',dias:23,comprometido:0});
// entrada extra da planilha (FGTS) soma no mês; repasse e total não
const pj=[...base.proj.slice(0,3),base.proj[3],['ENTRADAS'],['Retirada PJ','5000','5000','5000'],['Saque-aniversário do FGTS','0','3000','0'],['Repasse do Marco','100','100','100'],['Total entradas','5100','8100','5100'],...base.proj.slice(4,-1)],z=C.analisar({...base,proj:pj},op);
as.equal(z.futuros[0].entrada,8000);as.equal(z.futuros[1].entrada,5000);as.equal(z.previsto.entrada,5000);
// comprometido no cartão: parcela seguinte e assinatura que ainda não caíram neste ciclo
const y=x=>C.analisar({...base,lanc:[...base.lanc,L('s','2026-12-10','Itaú cartão','-50','Assinaturas','Assinaturas')],itau:[{date:'2026-12-20',description:'LOJA01/03',amount:100,type:'DEBIT'},{date:'2026-12-20',description:'FIM03/03',amount:70,type:'DEBIT'},...x]},op).cartao.comprometido;
as.equal(y([]),150);as.equal(y([{date:'2027-01-09',description:'LOJA02/03',amount:100,type:'DEBIT'}]),50);
// fatura C6 em aberto fica só no mês em que vence
as.equal(C.analisar({...base,hoje:'2027-01-02'},op).futuros[0].cartoes,1000+150+10);
// dividir: metade das marcadas, pagamento quita a mais antiga, marca do lançamento segue para a linha do banco
{const d={hoje:'2027-01-10',contas:[],itau:[],divide:{nome:'Fulano',desde:'2026-12-01',repasse:'Repasse Fulano',emprestimo:'E'},div:['velha','a','b'],lanc:[cab,L('velha','2026-11-30','Itaú conta','-500','Mercado','Variável'),L('a','2026-12-18','Itaú cartão','-798,95','Viagem','Variável'),L('b','2026-12-20','Itaú conta','-60','Delivery','Variável'),L('so eu','2026-12-21','Itaú conta','-40','Delivery','Variável'),L('pix','2026-12-28','C6 conta','400','Repasse Fulano','Reembolso'),L('banco','2027-01-09','Itaú conta','-90','Revisar','Revisar')]};
const p={id:'p',data:'2027-01-09',valor:90,meio:'conta',parcelas:1,categoria:'Mercado',grupo:'Variável',descricao:'',dividir:true},f=pend=>C.divisao(d,C.conciliar(d,pend));
let r=f([]);as.equal(r.total,29.48);as.deepEqual(r.abertos.map(x=>[x.id,x.falta]),[['b',29.48]]);as.equal(r.recebido,400);
r=f([p]);as.equal(r.total,74.48);as(r.marca.has('banco'));as.equal(f([{...p,dividir:false}]).total,29.48);as.equal(f([{...p,valor:91}]).total,74.98);as.equal(C.divisao({...d,divide:null},{}),null)}
console.log('ok');
