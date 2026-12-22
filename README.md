# NeoFit · Protótipo

Protótipo navegável do NeoFit, um app de treino, nutrição e comunidade fitness.
Feito em HTML, CSS e JavaScript puros, sem dependências e sem etapa de build.

## Como rodar

Abra `index.html` no navegador, ou sirva a pasta:

```bash
python3 -m http.server 8000
# depois abra http://localhost:8000
```

Para publicar, ative o GitHub Pages na branch `main` (pasta raiz).

## O que tem

- **Tour inicial** em 7 passos, com liga e desliga de cada parte do app (séries, nutrição, comunidade, dicas).
- **Treino**: mapa da semana em trilha, estados por dia (treinou, faltou, hoje, planejado, descanso), brilho sem loop, aviso do dia que some ao arrastar para o lado, folha com os exercícios de cada dia.
- **Montar treino**: arrastar e soltar de verdade, remover, adicionar da biblioteca, criar exercício próprio.
- **Treino ativo e descanso**: cronômetro, carga e repetições, timer de descanso com ±15 s e pular.
- **Nutrição**: caderno por dia, bebidas, refeições com foto, fase da dieta e dieta personalizada. O app não calcula nada por você.
- **Comunidade**: feed com reação 💪, chat e grupos fechados, mapa de comunidades abertas.
- **Perfil**: posts, treinos salvos e configurações.

O estado fica salvo no `localStorage` do navegador. Em Perfil › Configurações há "Recomeçar o protótipo".

## Estrutura

```
index.html   estrutura da página
styles.css   identidade visual (violeta escuro, Manrope)
app.js       telas, navegação, regras e interações
img/         mapas, fotos de exemplo e ícones
```

## Créditos

Ícones 3D por [Icons8](https://icons8.com). Mapas e fotos de exemplo gerados para o projeto.
