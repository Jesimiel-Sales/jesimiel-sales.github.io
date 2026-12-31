// Página que instala o app da coleção com o ícone certo. O endereço do app não fica aqui
// (repositório público): ele chega depois do # no link, que o navegador não envia ao servidor,
// e fica guardado só no aparelho.
(() => {
  const $ = id => document.getElementById(id), CHAVE = 'colecao_app';
  const valido = v => /^AKfycb[\w-]{20,120}$/.test(v || '');
  const ler = () => { try { const v = localStorage.getItem(CHAVE); return valido(v) ? v : ''; } catch { return ''; } };
  const recebido = valido(location.hash.slice(1)) ? location.hash.slice(1) : '';
  const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let id = ler(), convite = null;

  const abrir = () => { location.href = 'https://script.google.com/macros/s/' + id + '/exec'; };
  const dizer = (t, p) => { $('titulo').textContent = t; $('texto').textContent = p; };

  if (recebido && recebido !== id) {
    // um link de outra pessoa não troca o app já guardado sem confirmação
    if (!id || confirm('Este link é de outro endereço do app. Usar o novo endereço?')) {
      id = recebido;
      try { localStorage.setItem(CHAVE, id); } catch { /* sem armazenamento: vale só para esta visita */ }
    }
  }
  $('abrir').onclick = abrir;

  if (!id) { dizer('Falta um passo', 'Abra o app da coleção pelo link de sempre, toque no menu, em “Ícone do app no celular”, e depois em “Instalar com o ícone”.'); return; }
  $('abrir').hidden = false;
  if (instalado) {
    // ao voltar do app para esta página, mostra o botão em vez de abrir de novo sozinho
    let jaAbriu = false;
    try { jaAbriu = !!sessionStorage.getItem('abriu'); sessionStorage.setItem('abriu', '1'); } catch { /* segue */ }
    if (jaAbriu) dizer('Matchbox', 'Toque no botão para voltar à coleção.'); else abrir();
    return;
  }

  dizer('Instalar o Matchbox', 'O ícone da caixa amarela vai para a tela do celular.');
  $('passos').hidden = false;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; $('instalar').hidden = false; $('passos').hidden = true; });
  $('instalar').onclick = async () => {
    if (!convite) return;
    const c = convite; convite = null; $('instalar').hidden = true;
    c.prompt();
    if ((await c.userChoice).outcome !== 'accepted') $('passos').hidden = false;
  };
  addEventListener('appinstalled', () => { $('instalar').hidden = $('passos').hidden = true; dizer('Pronto', 'O Matchbox está na tela do celular. Apague o atalho antigo, sem a imagem.'); });
})();
