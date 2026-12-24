# Stories em segundo plano

Extensão unpacked para Chrome e Dia. No visualizador de stories do Instagram, a sequência da pessoa atual continua quando você sai da aba ou da tela.

## O que ela faz

- Age só em `instagram.com/stories/...`
- Em segundo plano, o story segue; o volume não muda
- Pausa manual continua pausa
- Vídeos e fotos avançam até o último story da pessoa atual
- No fim, o visualizador fica aberto e não pula para outra conta
- Stories que avançarem contam como vistos
- O popup liga e desliga o comportamento; o padrão é ligado

## Carregar no Dia

1. Abra `chrome://extensions` ou `dia://extensions` no Dia
2. Ative o **Developer mode** (modo do desenvolvedor)
3. Clique em **Load unpacked** (carregar sem compactação)
4. Escolha a pasta deste projeto, a que contém `manifest.json`
5. Abra um story em `instagram.com`, saia da aba e confira se o áudio continua

Para atualizar, volte na página de extensões e clique em recarregar na extensão.

## Carregar no Chrome

O mesmo fluxo vale no Chrome: `chrome://extensions`, modo do desenvolvedor, carregar sem compactação.

## Testes

```bash
npm test
node test/behavior-check.mjs
node test/browser-check.mjs
node test/sequence-check.mjs
```

`sequence-check.mjs` confere se um story oculto avança para o próximo da mesma pessoa, se a foto também avança, se o último story para com o visualizador aberto e se esses stories ficam marcados como vistos.
