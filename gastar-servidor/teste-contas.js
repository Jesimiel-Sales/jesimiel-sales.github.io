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
as.equal(a.agora.livre,3000-70);as.equal(a.agora.ate,'2027-02-05');as.equal(a.futuros[0].cartoes,300+200+10);as.equal(a.futuros[1].cartoes,1000+50+10);
const p={id:'1',data:'2027-01-10',descricao:'x',valor:90,meio:'conta',parcelas:1,categoria:'Mercado',grupo:'Variável'};
let k=C.conciliar(base,[p]);as.equal(C.analisar(k.dados,op).agora.livre,2840);as.equal(k.espera.length,1);
// o banco trouxe: não conta duas vezes; dois gastos iguais casam com dois lançamentos
let b2={...base,lanc:[...base.lanc,L('m','2027-01-11','Itaú conta','-90','Revisar','Revisar')]};k=C.conciliar(b2,[p]);as.equal(k.espera.length,0);as.equal(k.casados[0].id,'m');as.equal(k.dados.contas[0].balance,3000);
k=C.conciliar(b2,[p,{...p,id:'2'}]);as.equal(k.casados.length,1);as.equal(k.espera.length,1);
// cartão parcelado: uma parcela por fatura
k=C.conciliar(base,[{...p,meio:'itau',valor:300.01,parcelas:3}]);const f=C.analisar(k.dados,op).futuros;as(Math.abs(f[0].cartoes-610)<.01);as.equal(k.dados.contas[0].balance,3000);as.equal(k.dados.itau.length,4);
k=C.conciliar({...base,hoje:'2027-01-25'},[p]);as.equal(k.perdidos.length,1);as.equal(k.dados.contas[0].balance,3000);
as.equal(C.analisar(base,{...op,habito:0}).futuros[0].sobra,5000-1070-510);
const s=C.simularCompra(a,base,1200,3);as.deepEqual(s.linhas.map(l=>l.ym),['2027-02','2027-03']);as.equal(s.fora,1);
console.log('ok');
