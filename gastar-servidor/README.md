# Posso gastar?

App pessoal instalável (PWA) em `gastar/`. Este repositório é público e guarda só o código: os números chegam do n8n depois do login e ficam no aparelho.

- `gastar/calc.js`: as contas, usadas pelo app e pelos avisos.
- `cripto.js` + `porteiro.js`: nó "Porteiro" do fluxo "Posso gastar? — API do app" (login por código no e-mail, token guardado como hash).
- `cripto.js` + `gastar/calc.js` + `avaliar.js`: nó "Avaliar" do fluxo "Posso gastar? — Avisos diários".
- Compra dividida: a marca é a chave `div:<id>` na tabela `gastar_app`. O nome e a data de início vêm do fluxo "Ler dados". Quando o banco traz um gasto lançado no app, o nó "Separar gravações" dos avisos passa a marca para a linha do banco (em `avaliar.js` isso já está junto).
- O fluxo "Posso gastar? — Ler dados" fica só no n8n, porque contém identificadores de contas.

Mudou `calc.js`? Atualize também o nó "Avaliar" e suba a versão `V` em `gastar/sw.js`, senão os aparelhos continuam com a versão antiga.

Testes: `node gastar-servidor/teste-contas.js && node gastar-servidor/teste-acesso.js`
