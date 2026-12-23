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

## Versão de desenvolvimento

Consulte [PLANO.md](PLANO.md) para ver a ordem das entregas, as páginas de referência e os critérios de aceite.

- O primeiro acesso reúne as opções de séries, nutrição e comunidade. O tour curto fica em Ver tour.
- A página Treino mostra a semana local. Abra a trilha, edite a ficha ou inicie uma sessão. As fichas futuras são exemplos. A agenda por data e a reposição estão na segunda etapa.
- Ajuste cargas e repetições, confirme cada série e controle o intervalo. Pausar permite continuar, salvar e sair, encerrar parcialmente após uma série ou descartar. O tempo continua correndo se apenas fechar a página com uma sessão ativa.
- Consulte ou corrija as séries em Histórico de treinos. Encerramentos parciais ficam identificados. O resumo semanal conta dias com pelo menos uma conclusão.
- Nutrição, comunidade, editor e partes do perfil ainda usam a interface e os dados de demonstração. Não há contas, sincronização ou publicações em servidor. A retrospectiva continua no protótipo visual.
- Os registros ficam no armazenamento local do navegador, por origem. Para manter o histórico, use o mesmo endereço e perfil. Evite duas abas simultâneas. Limpar os dados ou reiniciar o protótipo apaga os registros.

## Estrutura e testes

A aplicação não exige instalação. O navegador busca Manrope e Inter no Google Fonts e usa fontes do dispositivo quando estiver offline.

- index.html e app.js montam a navegação e integram os módulos anteriores.
- workout.js implementa as regras de sessão. training-ui.js apresenta o fluxo e dispara ações.
- styles.css e training.css definem os estilos. assets contém as fotos e os símbolos do redesenho. img guarda os recursos anteriores.

Rode os testes de domínio com Node.js 22 ou superior. Para a jornada em navegador, disponibilize o pacote Playwright e o Microsoft Edge ou indique outro canal Chromium pela variável BROWSER_CHANNEL. O teste abre um perfil temporário, sem alterar os registros do usuário.

```sh
node --test tests/workout.test.js
node tests/browser.cjs
```

## Créditos

Símbolos vetoriais próprios do NeoFit. Ícones 3D de [Icons8](https://icons8.com) nas telas antigas. Mapas e fotos de exemplo gerados para o projeto.
