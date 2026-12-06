# SluKilla

![Banner promocional da SluKilla](assets/slukilla-banner-v2.png)

> Jogo de luta 2D de habilidade criado por [Gabriel Lúcio de Araújo](https://github.com/gabrielaraujo-eng).

![Top Language](https://img.shields.io/github/languages/top/gabrielaraujo-eng/slukilla)
![Languages Count](https://img.shields.io/github/languages/count/gabrielaraujo-eng/slukilla)
![Code Size](https://img.shields.io/github/languages/code-size/gabrielaraujo-eng/slukilla)
![Repository Size](https://img.shields.io/github/repo-size/gabrielaraujo-eng/slukilla)
![Link Checker](https://github.com/gabrielaraujo-eng/slukilla/actions/workflows/link-checker.yml/badge.svg)
![Deploy Status](https://github.com/gabrielaraujo-eng/slukilla/actions/workflows/pages.yml/badge.svg)

**[▶ Jogar SluKilla](https://gabrielaraujo-eng.github.io/slukilla/)** · **[Ver o código no GitHub](https://github.com/gabrielaraujo-eng/slukilla)**

SluKilla é um jogo de luta lateral para navegador em que vencer depende de leitura, distância, timing e punição de erros. O banner acima usa os mesmos lutadores, cores, arena noturna, prédios e lua presentes no jogo, em uma composição promocional sem HUD; a arena acontece à noite, sob uma lua que acompanha cada round.

## O que jogar

- **Modo história:** campanha de quatro capítulos com adversários progressivos, progresso salvo no navegador, seleção para rejogar capítulos liberados e rival final.
- **Bot:** dificuldades treino, normal, difícil e impossível.
- **2 jogadores:** duelo local no mesmo teclado.
- **Treino:** vida infinita, hitboxes, frame data e reset de posição.
- **Combate:** golpes rápidos, fortes e baixos, agarrão de toque único, defesa, parry, dash, pulo, ataques aéreos, combos, guarda e guard break.
- **Chefes:** quatro perfis de IA na história: pressão, leitura, bloqueio e adaptação.
- **Áudio:** efeitos gerados em tempo real pela Web Audio API do navegador, sem arquivos externos.
- **Mapas:** quatro arenas selecionáveis em CONFIGURAÇÕES para BOT, 2 jogadores e treino; a história mantém a arena de cada capítulo.
- **MAHORAGA:** desafio infinito em que cada vitória sobe o nível e perder um único round encerra a run. Uma rede neural multicamada aprende sequências de movimento e combate e adapta as respostas sem aumentar artificialmente os atributos do adversário. O resultado mostra o nível alcançado, os rounds vencidos e o recorde histórico.
- **Controles:** no computador, o P1 escolhe as próprias teclas, salvas no `localStorage`; no celular, botões de toque aparecem durante a partida e usam os mesmos comandos do P1.

## Como jogar

Controle a distância e espere o adversário se comprometer. Defesa repetida desgasta a linha de guarda acima da vida; quando ela chega a zero, acontece o **guard break**. Um parry bem cronometrado não gasta guarda e cria uma janela para punir.

O P1 configura as teclas no menu. O P2 local usa as setas para movimento, `K` e `L` para golpes, vírgula e ponto para ações complementares, seta para baixo para defesa e `/` para dash.

Por padrão, `B` é a tecla de agarrão. O golpe tem alcance curto e preparação mais lenta. Bloquear o interrompe; um parry no tempo certo pune o atacante. Dash também pode evitá-lo, e segurar a tecla não repete o movimento.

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
