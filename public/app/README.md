# Prateleira de imagens do NoPonto

Imagens do app servidas pelo GitHub Pages, fora do APK. O app baixa o
catálogo, baixa cada imagem ativa, guarda em cache no aparelho e usa a
cópia local nas próximas aberturas. Trocar uma arte aqui troca no app
sem gerar APK novo.

- Catálogo: https://uvaestudantes.github.io/noponto-website/app/catalogo.json
- Prateleira visual (claro/escuro): https://uvaestudantes.github.io/noponto-website/app/prateleira.html

## Padrão geométrico (catálogo atual; versão em `versaoCatalogo` no catalogo.json)

Tamanho fixo para tudo que é quadrado, para o encaixe não depender de
conta no app:

| Tipo | Canvas | Centro | Circunferência do meio |
| --- | --- | --- | --- |
| `avatar` | 768×768 | 384,384 | disco redondo de **450px** (raio 225) |
| `insignia` | 768×768 | 384,384 | disco redondo de **450px** (raio 225) |
| `moldura-perfil` | 768×768 | 384,384 | abertura transparente de **450px** (raio 225) |
| `moldura-conquista` | 768×768 | 384,384 | abertura transparente de **450px** (raio 225) |
| `banner` | 768×768 | 384,384 | disco de 708px |
| `fundo-card` | 1620×1080 (3:2) | — | fundo opaco do card de compartilhar perfil |

Regra de encaixe para o app: **desenhar avatar/insígnia e moldura na
mesma caixa quadrada, com o mesmo tamanho e o mesmo centro**, avatar
atrás e moldura por cima. O disco do avatar/insígnia (450px) preenche
exatamente a abertura da moldura (450px): nada vaza por trás da arte,
nenhum canto quadrado aparece e não precisa recortar o avatar de novo
(sem `borderRadius`/clip extra). Em fração da caixa, o diâmetro do
meio é 450/768 = **0,5859375** e o centro é **0,5 / 0,5**.

Cada item do catálogo repete o padrão no campo `geometria`, e o
catálogo traz o bloco `geometriaPadrao` com a regra inteira. O
validador (`npm run validar:catalogo`, mesmo do CI) confere canvas,
centro, diâmetro, fundo e o tamanho real do arquivo WebP.

## Organização

```
public/app/
  catalogo.json          lista oficial do que o app baixa
  prateleira.html        página de conferência visual (filtro por tipo)
  assets/                artes de teste em SVG (o catálogo atual usa
                         WebP em data URI dentro do catalogo.json)
```

Tipos: `avatar`, `banner`, `moldura-perfil`, `moldura-conquista`,
`insignia` e `fundo-card` (fundos do card de compartilhar perfil:
`fundo-card-mapa-escuro`, `fundo-card-rio-claro`,
`fundo-card-classico`, `fundo-card-onibus-noite`,
`fundo-card-medalha` e `fundo-card-rota-rio`).

## Catálogo

Cada item tem `codigo`, `nome`, `tipo`, `nivel`, `colecao`, `versao`,
`link`, `ativo`, `formato`, `largura`, `altura`, `fundo` e
`geometria`. O `link` atual é data URI WebP (publica sem binário no
repo); link relativo em `assets/<tipo>/` também é aceito.

## Como editar sem APK

1. Troque ou adicione a arte já no padrão geométrico acima.
2. No `catalogo.json`, ajuste o item e **suba a `versao`** dele e a
   `versaoCatalogo`. Sem subir a versão, o app mantém a cópia em
   cache e o Pages pode servir a antiga por alguns minutos.
3. Item novo: `codigo` novo, único e estável (é a chave do cache no
   aparelho; não renomeie código já publicado). Para tirar um item da
   prateleira sem apagar a arte, use `"ativo": false`.
4. Confira com `npm run validar:catalogo` e na página da prateleira,
   no claro e no escuro, ampliado. O mesmo validador roda no CI de
   publicação: catálogo quebrado não publica.

## Regras da arte

- Fundo transparente fora da arte; moldura com a abertura de 450px
  transparente (o avatar/insígnia entra atrás, a moldura por cima).
  Só `fundo-card` é opaco.
- Avatar e insígnia são discos redondos: nada de canto quadrado nem
  fundo preto/branco vazando fora do disco.
- Nada de fundo claro/escuro embutido nas artes transparentes: a
  mesma arte serve nos dois temas. Confira ampliado nos dois.
- Alta qualidade: WebP no tamanho do padrão (768×768 ou
  1620×1080), sem ampliar arte pequena além do necessário. Teto de
  2 MB por item no validador.
