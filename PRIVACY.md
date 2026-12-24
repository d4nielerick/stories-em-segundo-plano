# Política de privacidade

Stories em segundo plano não coleta, envia nem vende dados pessoais.

## O que fica no seu computador

- A preferência ligado/desligado do popup, em `chrome.storage.local`.
- Durante uma sessão de stories, o nome da pessoa atual e o ponto de reprodução, em `sessionStorage` da própria página do Instagram.

Esses dados não saem do navegador. A extensão não tem servidor, analytics, anúncios nem conta.

## O que a extensão acessa

Ela roda só em `instagram.com` e `www.instagram.com`, porque o Instagram é uma página única e o visualizador de stories abre sem recarregar o site. O comportamento em segundo plano só vale em `instagram.com/stories/...`.

A extensão não lê senha, mensagens, cookies de login nem o feed para enviar a terceiros.

## O que o Instagram consegue ver

A extensão deixa marcas na própria página do Instagram, no seu navegador:

- o atributo `data-stories-bg` no elemento principal da página, com o valor ligado ou desligado
- alterações em `document.hidden`, `document.visibilityState` e `document.hasFocus` enquanto o visualizador de stories está aberto e o interruptor está ligado

O Instagram pode detectar essas marcas e saber que a extensão está instalada. Isso acontece na página, no seu navegador. A extensão não envia essa informação para outro lugar.

## Chrome Web Store

O uso das informações recebidas pelas APIs do Chrome segue a Chrome Web Store User Data Policy, incluindo os requisitos de Limited Use.

Para pedir a remoção da preferência salva, desinstale a extensão ou limpe os dados dela em `chrome://extensions`.
