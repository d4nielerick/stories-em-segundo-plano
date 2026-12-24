# Chrome Web Store

Este arquivo é o rascunho da ficha. O envio depende da conta de desenvolvedor e de uma confirmação explícita. Não publique daqui sozinho.

## Pacote

```bash
npm run pack
```

O zip sai em `dist/stories-em-segundo-plano.zip`, com `manifest.json` na raiz. Testes, README e este arquivo ficam de fora.

## Nome

Stories em segundo plano

## Descrição curta

Mantém os stories da pessoa atual tocando no Instagram quando você sai da aba ou da tela.

## Descrição

Stories em segundo plano deixa a sequência da pessoa atual continuar no Instagram quando você troca de aba ou sai da tela.

- Age só no visualizador de stories
- Não muda o volume
- Respeita a pausa manual
- Para no último story da pessoa atual e não abre outra conta
- O popup liga e desliga o comportamento; o padrão é ligado
- Stories que avançarem em segundo plano contam como vistos, e a pessoa dona do story pode ver seu nome na lista

A extensão faz a aba de stories parecer visível quando você sai dela. O Instagram pode detectar isso, e as regras do site podem não permitir esse tipo de alteração.

A extensão não é feita, patrocinada nem autorizada pelo Instagram ou pela Meta.

## Propósito único

Manter os stories da pessoa atual tocando em segundo plano no Instagram.

## Permissões

- `storage`: guarda só se o comportamento está ligado ou desligado.
- `https://www.instagram.com/*` e `https://instagram.com/*`: o Instagram navega até os stories sem recarregar o site, então o script precisa estar presente no domínio. O efeito em segundo plano só acontece em `/stories/`.

## Privacidade

A extensão não coleta dados do usuário. A política está em `PRIVACY.md`, e a URL pública é:

https://github.com/d4nielerick/stories-em-segundo-plano/blob/main/PRIVACY.md

Na aba de privacidade, declare que a extensão não coleta dados. A preferência local não é enviada para fora do navegador. A política também diz que o Instagram consegue ver as marcas que a extensão deixa na página.

## Ainda falta para o envio

- Conta de desenvolvedor da Chrome Web Store
- Capturas de tela 1280x800 ou 640x400
- Ícone 128x128, já incluso
- Confirmar a URL pública da política de privacidade
- Revisão: a loja pode recusar extensões que alteram o comportamento de outro site

## Risco de revisão

A extensão muda a pausa automática do Instagram quando a aba fica oculta. Isso pode ser visto como interferência no site. O texto da ficha precisa dizer isso com clareza, sem prometer recurso oficial do Instagram.
