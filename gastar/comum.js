// Usado pela página e pelo service worker.
const API='https://sales.tail38d5a0.ts.net/webhook/posso-gastar';
const banco=new Promise((ok,no)=>{const r=indexedDB.open('gastar',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const pedir=(modo,f)=>banco.then(b=>new Promise((ok,no)=>{const t=b.transaction('kv',modo),q=f(t.objectStore('kv'));t.oncomplete=()=>ok(q.result);t.onerror=()=>no(t.error)}));
const ler=k=>pedir('readonly',s=>s.get(k)),gravar=(k,v)=>pedir('readwrite',s=>s.put(v,k)),limpar=()=>pedir('readwrite',s=>s.clear());
// Se algum banco não respondeu, mantém os últimos saldos em vez de mostrar um valor menor.
async function buscar(antes){
 const n=await chamar('dados');
 if(!n.contas){if(!antes?.contas)throw{texto:'Os bancos não responderam. Tente de novo em instantes.'};n.contas=antes.contas;n.itau=antes.itau;n.quando=antes.quando;n.velho=true}
 await gravar('dados',n);return n;
}
async function chamar(acao,corpo={}){
 let r;const token=await ler('token');
 try{r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({acao,token,...corpo}),cache:'no-store',signal:AbortSignal.timeout(45000)})}catch{throw{rede:true}}
 let j=null;try{j=await r.json()}catch{}
 if(!r.ok||!j)throw{rede:!j||r.status>=500,status:r.status,texto:j?.erro};
 return j;
}
