# SluKilla

![Banner promocional da SluKilla](assets/slukilla-banner-v2.png)

> Jogo de luta 2D de habilidade criado por [Gabriel Lúcio de Araújo](https://github.com/gabrielaraujo-eng).
![Top Language](https://img.shields.io/github/languages/top/gabrielaraujo-eng/slukilla)
![Languages Count](https://img.shields.io/github/languages/count/gabrielaraujo-eng/slukilla)
![Code Size](https://img.shields.io/github/languages/code-size/gabrielaraujo-eng/slukilla)
![Repository Size](https://img.shields.io/github/repo-size/gabrielaraujo-eng/slukilla)

**[▶ Jogar SluKilla](https://gabrielaraujo-eng.github.io/slukilla/)** · **[Ver o código no GitHub](https://github.com/gabrielaraujo-eng/slukilla)**

SluKilla é um jogo de luta lateral para navegador em que vencer depende de leitura, distância, timing e punição de erros. O banner acima usa os mesmos lutadores, cores, arena noturna, prédios e lua presentes no jogo, em uma composição promocional sem HUD; a arena acontece à noite, sob uma lua que acompanha cada round.

## Versão atual

A versão atual é a **SluKilla v1.4.5**. Ela adiciona controles de toque para jogar no celular, mantém os controles personalizados no computador e inclui uma tela de créditos dentro do jogo. A versão anterior **v1.4.4** está arquivada em `versoes-antigas/slukilla-v1.4.4.zip`; as versões **v1.4.3.1**, **v1.4.3** e **v1.4.2** também permanecem arquivadas.

## Stack

- HTML5, CSS3 e JavaScript puro.
- Controles virtuais responsivos com Pointer Events para jogar no celular.
- Canvas 2D para arena, lutadores, efeitos, lua e partículas.
- `localStorage` para controles, progresso da campanha e pesos/amostras de aprendizado da rede neural do Mahoraga, somente neste navegador.
- Sem backend, contas ou envio dos dados de jogo para um servidor.
- Metadados SEO, Open Graph, Twitter Card, JSON-LD `VideoGame`, `robots.txt` e `sitemap.xml`.

## Estrutura

```text
index.html                 jogo, menu, modo história e metadados SEO
script.js                  combate, chefes, áudio, campanha e integração do Mahoraga
mahoraga-brain.js           rede neural online do Mahoraga, com aprendizado local
style.css                  interface, HUD e cards da campanha
assets/slukilla-banner-v2.png banner promocional, capa do projeto e compartilhamento
assets/slukilla-favicon.png ícone do navegador
.github/workflows/pages.yml publicação no GitHub Pages
versoes-antigas/           versões arquivadas do protótipo
```

## Privacidade

O jogo funciona no navegador. Controles e progresso da história ficam apenas no `localStorage` do dispositivo. Não há servidor próprio, login ou coleta independente de dados.

## Roadmap

- Personalidades selecionáveis para o bot.
- Paredes da arena.
- Medidor especial.
- Tutorial de desafios.
- Mais personagens, arenas e trilhas sonoras.

## Créditos

Criado por **Gabriel Lúcio de Araújo**.
