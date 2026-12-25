# Vale a queda?

Previsão de surf do Brasil em português de surfista: https://valeaqueda.com.br

Site estático, sem dependências. O `build.mjs` lê a pasta `src`, puxa a previsão do momento nos modelos abertos do Open-Meteo e escreve a pasta `site` com uma página por praia.

## Rodar

```
node build.mjs
```

Depois é só servir a pasta `site` com qualquer servidor de arquivos.

## O que tem onde

- `src/pagina.html`: o visual (estilos e os modelos da home e do wavecheck)
- `src/engine.js`: contas de onda e vento, vereditos e textos
- `src/ui.js`: rotas, cliques e busca de praia
- `src/news.js`: notícias da home, sempre com fonte e link
- `src/pranchas.mjs`: o guia de pranchas (`/pranchas/`), texto e desenhos; só o build usa
- `src/picos.json`: catálogo das praias que têm página própria
- `estatico/`: ícones e imagem de compartilhamento, copiados como estão
- `arte/`: as páginas que geram essas imagens
- `.github/workflows/publicar.yml`: gera e publica a cada alteração e a cada 3 horas

## Colocar uma praia nova

Acrescente uma linha em `src/picos.json` com nome, cidade, estado, latitude, longitude e `face` (pra onde a praia olha, em graus: 0 norte, 90 leste, 180 sul, 270 oeste). O endereço da página sai do campo `slug`.
