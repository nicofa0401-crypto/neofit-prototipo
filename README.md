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
- A página Treino mostra a semana de segunda a domingo. Use o calendário para mudar de mês e a trilha para navegar na semana selecionada. Na primeira abertura desta versão, a ficha anterior fica no dia local da atualização. Os outros dias começam livres.
- Abra um dia de hoje em diante para montar um treino. Busque exercícios por nome ou grupo, crie os seus e toque em um exercício para ajustar séries, repetições, carga e descanso. Arraste pelo número ou use o menu para reordenar. Salve para aplicar as mudanças. A sessão iniciada mantém a ficha original.
- Marque “Guardar uma cópia” para reutilizar uma ficha. Os modelos NeoFit e as suas fichas aparecem no editor e em Perfil → Treinos salvos. Confira a data ao abrir um modelo. Salvar no editor substitui a ficha daquela data.
- Para repor um treino passado sem sessão, escolha os exercícios pendentes e o destino. Revise a lista antes de confirmar. A reposição acrescenta os itens ao treino de hoje ou de uma data futura sem sessão e mantém o registro da origem. Sessões parciais permanecem no histórico.
- Ajuste cargas e repetições, confirme cada série e controle o intervalo. Pausar permite continuar, salvar e sair, encerrar parcialmente após uma série ou descartar. O tempo continua correndo se apenas fechar a página com uma sessão ativa.
- Consulte ou corrija as séries em Histórico de treinos. Encerramentos parciais ficam identificados. O resumo semanal conta dias com pelo menos uma conclusão.
- Em Perfil, toque no nome para personalizá-lo. Os indicadores usam o histórico local. Cada treino concluído conta uma vez e várias sessões na mesma data somam um dia ativo. A sequência conta semanas consecutivas de segunda a domingo com treino concluído. A semana atual pode continuar a sequência até domingo.
- Em Meu progresso, escolha o exercício, o equipamento e as repetições. O gráfico mostra a maior carga semanal nas últimas seis semanas ou nos três meses de calendário mais recentes, incluindo o atual. Em um ano, mostra os máximos dos últimos doze meses de calendário. Períodos sem carga ficam em branco. A primeira marca é a referência. Para revisar uma série, abra a data na lista abaixo do gráfico.
- Em Treinos salvos, marque a estrela para favoritar uma ficha. Nos ajustes, desativar uma área mantém seus dados. A opção Privacidade registra uma preferência local. Recomeçar exige confirmação e apaga os dados do NeoFit neste navegador.
- Em Perfil → Sua retrospectiva, abra o último mês fechado ou escolha outro mês no arquivo. O mês atual entra no dia 1º do próximo mês. Somente sessões concluídas contam. A estampa mostra os dias ativos das semanas completas e o calendário detalha o mês inteiro. Cada exercício conta uma vez por treino no ranking e no máximo uma vez no total mensal de recordes.
- Toque em Começar para assistir às seis cenas. É possível pausar, avançar, usar as setas do teclado ou escolher uma cena no topo. Com movimento reduzido, o avanço é manual. Na última cena, toque em Comparar ou Compartilhar. O pôster PNG de 1080 × 1920 omite o perfil e as cargas por padrão. Ative a opção de recordes para mostrar até três exercícios e confira a prévia antes de salvar. Nada é enviado a um servidor.
- Em Nutrição, escolha o dia na semana ou no calendário e registre as refeições com foto, anotação ou valores. É possível repetir o mesmo tipo de refeição. Datas futuras ficam bloqueadas. Os totais somam só o que foi preenchido e avisam quando falta a caloria de alguma refeição.
- As fotos das refeições são reduzidas para até 1280 px, perdem os metadados da câmera e ficam no IndexedDB do navegador. Elas continuam disponíveis depois de recarregar. Excluir a refeição ou recomeçar apaga as fotos.
- Em Hidratação, adicione bebidas por volume e quantidade. Todas somam no total do dia. Corrija ou exclua um item em Ver bebidas do dia.
- Em Fase da dieta, escolha bulking, cutting, manutenção ou outra fase, ou crie dietas próprias. Cada opção guarda as suas metas de calorias, macros e água. Uma mudança vale a partir do dia em que foi feita e os dias anteriores mantêm as metas que tinham. O app não calcula nem recomenda metas.
- Na atualização desta versão, as refeições de exemplo saem do diário. O que você anotou na semana fixa do protótipo passa para as datas de 14 a 20 de dezembro de 2026. Fotos daquela versão não eram gravadas e não podem ser recuperadas.
- A comunidade ainda usa dados de demonstração. As publicações criadas aqui ficam no navegador. Anexos da comunidade duram até recarregar a página. Não há contas, sincronização nem publicações em servidor.
- Os registros ficam no armazenamento local do navegador, por origem. Para manter o histórico, use o mesmo endereço e perfil. Evite duas abas simultâneas. Limpar os dados ou reiniciar o protótipo apaga os registros.

## Estrutura e testes

A aplicação não exige instalação. O navegador busca Manrope e Inter no Google Fonts e usa fontes do dispositivo quando estiver offline.

- index.html e app.js montam a navegação e integram os módulos anteriores.
- workout.js implementa as regras de sessão. training-ui.js apresenta o fluxo e dispara ações.
- agenda.js reúne as regras de datas, fichas e reposições. agenda-ui.js apresenta calendário, editor e biblioteca.
- nutrition.js reúne as regras do diário, das metas e das fases. media.js prepara e guarda as fotos. nutrition-ui.js e nutrition.css apresentam o diário.
- progress.js calcula indicadores e séries do gráfico. profile-ui.js apresenta o perfil, as conquistas, o progresso e os ajustes.
- recap.js consolida os meses e filtra os campos exportados. recap-ui.js e recap.css controlam o arquivo e a reprodução. recap-canvas.js desenha as cenas e o pôster. assets/recap-art.js incorpora as artes WebP para permitir salvar o PNG ao abrir index.html diretamente.
- styles.css, training.css, agenda.css e profile.css definem os estilos. assets contém as fotos e os símbolos do redesenho. img guarda os recursos anteriores.

Rode os testes de domínio com Node.js 22 ou superior. Para a jornada em navegador, disponibilize o pacote Playwright e o Microsoft Edge ou indique outro canal Chromium pela variável BROWSER_CHANNEL. O teste abre um perfil temporário, sem alterar os registros do usuário.

```sh
node --test tests/workout.test.js tests/agenda.test.js tests/progress.test.js tests/recap.test.js tests/nutrition.test.js
node tests/browser.cjs
node tests/agenda-browser.cjs
node tests/profile-browser.cjs
node tests/recap-browser.cjs
node tests/nutrition-browser.cjs
```

## Créditos

Símbolos vetoriais próprios do NeoFit. Ícones 3D de [Icons8](https://icons8.com) nas telas antigas. Mapas e fotos de exemplo gerados para o projeto.
