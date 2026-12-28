# Prateleira de imagens do NoPonto

Imagens do app servidas pelo GitHub Pages, fora do APK. O app baixa o
catálogo, baixa cada imagem ativa, guarda em cache no aparelho e usa a
cópia local nas próximas aberturas. Trocar uma arte aqui troca no app
sem gerar APK novo.

- Catálogo: https://uvaestudantes.github.io/noponto-website/app/catalogo.json
- Prateleira visual (claro/escuro): https://uvaestudantes.github.io/noponto-website/app/prateleira.html

## Organização

```
public/app/
  catalogo.json          lista oficial do que o app baixa
  prateleira.html        página de conferência visual
  assets/
    avatar/              pin do avatar (512×512)
    banner/              banner do perfil (1600×600)
    moldura-perfil/      moldura por nível (640×640, centro transparente)
    moldura-conquista/   moldura por raridade (640×640, centro transparente)
    insignia/            insígnia completa (512×512)
```

## Catálogo

Cada item tem `codigo`, `nome`, `tipo`, `nivel`, `colecao`, `versao`,
`link` e `ativo` (mais `formato`, `largura`, `altura` e `fundo` para
conferência). O `link` é relativo a esta pasta, por exemplo
`assets/avatar/pin-onibus.svg`.

## Como editar sem APK

1. Troque ou adicione o arquivo na pasta do tipo.
2. No `catalogo.json`, ajuste o item e **suba a `versao`** dele.
   Sem subir a versão, o app mantém a cópia em cache e o Pages pode
   servir a antiga por alguns minutos.
3. Item novo: `codigo` novo, único e estável (é a chave do cache no
   aparelho; não renomeie código já publicado). Para tirar um item da
   prateleira sem apagar o arquivo, use `"ativo": false`.
4. Confira com `npm run validar:catalogo` e na página da prateleira,
   no claro e no escuro. O mesmo validador roda no CI de publicação:
   catálogo quebrado não publica.

## Regras da arte

- Fundo transparente fora da arte; moldura com centro transparente
  (o avatar/insígnia entra atrás, a moldura por cima).
- Nada de fundo claro/escuro embutido: a mesma arte serve nos dois temas.
- SVG é o formato da prateleira de teste: vetor, qualidade em qualquer
  tamanho, arquivo leve e editável como texto. Sem `<script>` e sem
  referência externa.
- PNG/WebP também são aceitos pelo catálogo e pelo app (arte raster de
  alta qualidade, por exemplo moldura desenhada fora): suba o arquivo
  pelo GitHub, use `"formato": "png"` ou `"webp"` e mantenha o fundo
  transparente. Teto de 2 MB por arquivo no validador.
- Tamanhos de referência: avatar/insígnia 512×512, moldura 640×640
  (centro em 320,320), banner 1600×600. Raster maior que isso, só se a
  tela pedir; peso extra é download para todo mundo.
