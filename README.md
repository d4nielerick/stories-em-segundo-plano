# Stories em segundo plano

Extensão para Chrome e Dia. No visualizador de stories do Instagram, a sequência da pessoa atual continua quando você sai da aba ou da tela.

Não é um produto do Instagram nem da Meta.

## O que ela faz

- Age só em `instagram.com/stories/...`
- Em segundo plano, o story segue; o volume não muda
- Pausa manual continua pausa
- Vídeos e fotos avançam até o último story da pessoa atual
- No fim, o visualizador fica aberto e não pula para outra conta
- Stories que avançarem contam como vistos
- O popup liga e desliga o comportamento; o padrão é ligado

## O que ela não faz

- Não envia dados para servidor nenhum
- Não lê senha, mensagens nem cookies de login
- Não muda o volume
- Não abre stories de outra conta quando a sequência atual acaba

A preferência ligado/desligado fica só neste navegador. Detalhes em [PRIVACY.md](PRIVACY.md).

## Antes de usar

A extensão faz a aba de stories parecer visível quando você sai dela. O Instagram pode detectar isso, e as regras do site podem não permitir esse tipo de alteração. O uso é por sua conta.

Stories que avançarem em segundo plano contam como vistos. A pessoa dona do story pode ver seu nome na lista de quem viu.

O Instagram também consegue ver que a extensão está na página. A política de privacidade explica essas marcas.

## Testar sem a loja

1. Baixe ou clone este repositório
2. Abra `chrome://extensions` ou `dia://extensions`
3. Ative o **Developer mode**
4. Clique em **Load unpacked**
5. Escolha a pasta que contém `manifest.json`
6. Abra um story em `instagram.com`, saia da aba e confira se o áudio continua

Para atualizar, recarregue a extensão na página de extensões.

Para desligar na hora, abra o popup e clique em **Ligado**. O Instagram volta a pausar ao sair da aba.

## Permissões

- `storage`: guarda só o interruptor do popup
- acesso a `instagram.com`: o site abre stories sem recarregar a página, então o script precisa estar no domínio. O efeito em segundo plano só vale em `/stories/`

## Testes

```bash
npm install
npm test
npm run check
npm run test:browser
```

Os testes de navegador usam o Google Chrome em `/usr/bin/google-chrome`. `npm run test:extension` tenta carregar a extensão de verdade. Alguns Chromes ignoram `--load-extension`; nesse caso o teste avisa e o caminho certo continua sendo **Load unpacked**.

## Pacote para a Chrome Web Store

```bash
npm run pack
```

O zip fica em `dist/stories-em-segundo-plano.zip`. O rascunho da ficha está em [STORE.md](STORE.md). O envio à loja ainda depende da conta de desenvolvedor.

## Segurança

Para relatar uma falha em privado, veja [SECURITY.md](SECURITY.md).

## Licença

[MIT](LICENSE)
