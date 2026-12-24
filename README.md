# NeoFit

App de treino, nutrição e comunidade fitness, ainda não publicado. O [roteiro de lançamento](docs/LANCAMENTO.md) lista o que falta.
Feito em HTML, CSS e JavaScript puros, sem etapa de build. As contas usam um servidor Node.js com banco SQLite, na pasta server.

## Como rodar

Abra `index.html` no navegador, ou sirva a pasta:

```bash
python3 -m http.server 8000
# depois abra http://localhost:8000
```

Assim o app funciona só no navegador, sem contas. O GitHub Pages também serve para esse modo.

## Como rodar com contas

Use Node.js 24 ou superior:

```sh
node server/index.js
# depois abra http://localhost:8787
```

No Windows, dois cliques em `Abrir NeoFit.cmd` fazem o mesmo e abrem o navegador. O servidor entrega o aplicativo e a API no mesmo endereço. O banco, as fotos, os backups e os e-mails de teste ficam em server/data, que não entra no Git. Sem SMTP configurado, os links de confirmação e de nova senha são gravados em server/data/outbox.

| Variável | Uso | Padrão |
| --- | --- | --- |
| PORT, HOST | Porta e interface de rede | 8787, 127.0.0.1 |
| PUBLIC_URL | Endereço usado nos e-mails e na conferência de origem. Com https, o cookie passa a ser seguro | http://localhost:PORT |
| NEOFIT_DATA | Pasta dos dados | server/data |
| NEOFIT_BACKUPS | Pasta dos backups. Em produção, use outro disco | NEOFIT_DATA/backups |
| SMTP_URL, MAIL_FROM | Envio real de e-mails. Exige `npm install` na pasta server | desligado |
| TRUST_PROXY | Use 1 quando houver um proxy próprio na frente | desligado |
| NEOFIT_ENV | local, homologacao ou producao. Fora do local, o servidor não abre com a configuração incompleta | local |
| NEOFIT_OWNER, NEOFIT_CONTACT | Responsável e contato nos textos legais. Sem eles, as páginas mostram lacunas | vazio |
| NEOFIT_INVITE | Código exigido no cadastro | vazio |

Confira a configuração com `node server/check.js`. O Dockerfile prepara a mesma estrutura para uma hospedagem.

O servidor cria um backup por dia e mantém os sete últimos. Para fazer à mão, use `node server/backup.js criar` ou `listar`. Para restaurar, pare o servidor e use `node server/backup.js restaurar <nome>`. Os dados que estavam em uso ficam em uma pasta ao lado e precisam ser apagados depois da conferência. Contas excluídas não voltam.

Para dar ou retirar o papel de moderação, use `node server/moderation.js moderador <e-mail>` ou `comum <e-mail>`. Quem modera vê as denúncias em Perfil → Moderação e edita o aviso fixado dos grupos abertos. `suspender` e `reativar` controlam a participação de uma conta na comunidade.

A comunidade só funciona em um processo do servidor, porque os avisos em tempo real ficam na memória. Um proxy na frente precisa repassar /api/social/live sem guardar a resposta.

## Versão de desenvolvimento

Consulte [PLANO.md](PLANO.md) para ver a ordem das entregas, as páginas de referência e os critérios de aceite.

- O primeiro acesso reúne as opções de séries, nutrição e comunidade. O tour curto fica em Ver tour.
- A página Treino mostra a semana de segunda a domingo. Use o calendário para mudar de mês e a trilha para navegar na semana selecionada. O primeiro dia começa vazio, com a opção de usar um treino pronto. Os modelos não trazem carga. A primeira série parte da última carga registrada no mesmo exercício. O treino de exemplo das versões anteriores sai na primeira abertura se não tiver sido usado.
- Abra um dia de hoje em diante para montar um treino. A biblioteca tem 153 exercícios, com desenho do movimento e duas orientações curtas em Como fazer. Busque por nome, grupo ou equipamento, em português ou inglês. Prancha e cardio usam segundos ou minutos no lugar das repetições. Crie os seus e toque em um exercício para ajustar séries, repetições, carga e descanso. Arraste pelo número ou use o menu para reordenar. Salve para aplicar as mudanças. A sessão iniciada mantém a ficha original.
- Marque “Guardar uma cópia” para reutilizar uma ficha. Os modelos NeoFit e as suas fichas aparecem no editor e em Perfil → Treinos salvos. Confira a data ao abrir um modelo. Salvar no editor substitui a ficha daquela data.
- Para repor um treino passado sem sessão, escolha os exercícios pendentes e o destino. Revise a lista antes de confirmar. A reposição acrescenta os itens ao treino de hoje ou de uma data futura sem sessão e mantém o registro da origem. Sessões parciais permanecem no histórico.
- Ajuste cargas e repetições, confirme cada série e controle o intervalo. Pausar permite continuar, salvar e sair, encerrar parcialmente após uma série ou descartar. O tempo continua correndo se apenas fechar a página com uma sessão ativa.
- Em Ajustes → Avisos, escolha som, vibração e tela acesa durante o treino. Com a tela bloqueada, o celular pode adiar o aviso do descanso. Com conta, ligue o aviso do treino do dia, no horário escolhido, e o de mensagens. No iPhone, os avisos com o app fechado exigem instalar na tela de início. O servidor precisa estar em https, ou em localhost para testes.
- Em Sono e recuperação, registre horas de sono, disposição e dor muscular. Todos os campos são opcionais. A tela mostra 14 dias e médias só dos dias informados. A comparação entre sono e disposição aparece com três noites de cada lado e não indica causa.
- Em Importar treinos, escolha arquivos do Hevy, Strong, Fitbod, Garmin, Apple Saúde ou Strava, ou qualquer treino em FIT, TCX ou GPX. Confira a lista antes de salvar. Registros já importados ou que começam junto com outro ficam desmarcados. Cada importação pode ser desfeita. Uma atividade sem séries conta nas metas, mas não conclui o treino de força planejado. Não há conexão direta com relógios.
- Consulte ou corrija as séries em Histórico de treinos. Encerramentos parciais ficam identificados. O resumo semanal conta dias com pelo menos uma conclusão.
- Em Perfil, toque no nome para personalizá-lo. Os indicadores usam o histórico local. Cada treino concluído conta uma vez e várias sessões na mesma data somam um dia ativo. A sequência conta semanas consecutivas de segunda a domingo com treino concluído. A semana atual pode continuar a sequência até domingo.
- Em Meu progresso, escolha o exercício, o equipamento e as repetições. O gráfico mostra a maior carga semanal nas últimas seis semanas ou nos três meses de calendário mais recentes, incluindo o atual. Em um ano, mostra os máximos dos últimos doze meses de calendário. Períodos sem carga ficam em branco. A primeira marca é a referência. Para revisar uma série, abra a data na lista abaixo do gráfico.
- Em Treinos salvos, marque a estrela para favoritar uma ficha. Nos ajustes, desativar uma área mantém seus dados. A opção Privacidade define quem pode ver o perfil na comunidade. Apagar meus dados exige confirmação e apaga os dados do NeoFit neste navegador.
- Em Perfil → Sua retrospectiva, abra o último mês fechado ou escolha outro mês no arquivo. O mês atual entra no dia 1º do próximo mês. Somente sessões concluídas contam. A estampa mostra os dias ativos das semanas completas e o calendário detalha o mês inteiro. Cada exercício conta uma vez por treino no ranking e no máximo uma vez no total mensal de recordes.
- Toque em Começar para assistir às seis cenas. É possível pausar, avançar, usar as setas do teclado ou escolher uma cena no topo. Com movimento reduzido, o avanço é manual. Na última cena, toque em Comparar ou Compartilhar. O pôster PNG de 1080 × 1920 omite o perfil e as cargas por padrão. Ative a opção de recordes para mostrar até três exercícios e confira a prévia antes de salvar. Nada é enviado a um servidor.
- Em Nutrição, escolha o dia na semana ou no calendário e registre as refeições com foto, anotação ou valores. É possível repetir o mesmo tipo de refeição. Datas futuras ficam bloqueadas. Os totais somam só o que foi preenchido e avisam quando falta a caloria de alguma refeição.
- As fotos das refeições são reduzidas para até 1280 px, perdem os metadados da câmera e ficam no IndexedDB do navegador. Elas continuam disponíveis depois de recarregar. Excluir a refeição ou recomeçar apaga as fotos.
- Em Hidratação, adicione bebidas por volume e quantidade. Todas somam no total do dia. Corrija ou exclua um item em Ver bebidas do dia.
- Em Fase da dieta, escolha bulking, cutting, manutenção ou outra fase, ou crie dietas próprias. Cada opção guarda as suas metas de calorias, macros e água. Uma mudança vale a partir do dia em que foi feita e os dias anteriores mantêm as metas que tinham. O app não calcula nem recomenda metas.
- Na atualização desta versão, as refeições de exemplo saem do diário. O que você anotou na semana fixa do protótipo passa para as datas de 14 a 20 de dezembro de 2026. Fotos daquela versão não eram gravadas e não podem ser recuperadas.
- A comunidade exige conta e conexão. Crie um perfil com nome, @usuário e foto e escolha quem pode vê-lo. As publicações, conversas e grupos de demonstração das versões anteriores deixaram de aparecer.
- Vocês são amigos quando um segue o outro. Só amigos trocam mensagens diretas e entram em grupos fechados por convite. Cada publicação vai para todos, só amigos ou um dos grupos abertos, e o app mostra o que será publicado antes de enviar. Stories aceitam uma foto e somem em 24 horas. Vídeos ainda não são aceitos.
- Um treino concluído pode virar publicação com nome, data, duração e totais. Uma ficha pode ser enviada em uma conversa e salva por quem recebe. As cargas nunca são enviadas. Refeições, histórico e localização não têm como ser compartilhados.
- As mensagens chegam em tempo real enquanto o app está aberto. Com o app fechado, um aviso diz quem escreveu, sem mostrar o texto, se a pessoa ligar os avisos.
- Bloquear desfaz a amizade e esconde os dois lados. Denúncias chegam à moderação com uma cópia do conteúdo.
- O cadastro pede o aceite dos termos, a declaração de 18 anos e uma autorização separada para guardar registros que podem revelar dados de saúde. Quando a versão em server/policy.js muda, a conta fica pausada até um novo aceite.
- Em Ajustes, use Instalar no aparelho para abrir o app em tela cheia. A opção aparece quando o NeoFit é aberto por um endereço da web.
- Em Perfil → Conta e sincronização, crie uma conta ou entre. Se o navegador já tiver registros, o app pergunta antes de juntar à conta. Treinos, fichas, agenda, sono, nutrição, fotos, perfil e ajustes são sincronizados. O treino em andamento fica no aparelho até ser concluído.
- Sem conexão, o app abre pelo endereço do servidor depois da primeira visita e guarda as mudanças para enviar depois. Se dois aparelhos mudarem o mesmo registro, vale a edição mais recente. Uma edição prevalece sobre uma exclusão. Os horários vêm do relógio de cada aparelho.
- Em Cópia em arquivo, salve registros e fotos em um arquivo e restaure em outro navegador. Use essa opção para levar ao servidor o que foi registrado ao abrir index.html diretamente.
- Sair da conta remove os registros do navegador e mantém os da conta. Excluir a conta pede a senha e apaga registros e fotos do servidor. Os backups vencem depois de sete cópias diárias.
- Os registros ficam no armazenamento local do navegador, por origem. Para manter o histórico, use o mesmo endereço e perfil. Sem conta, limpar os dados ou usar Apagar meus dados apaga os registros.

## Estrutura e testes

A aplicação não exige instalação. O navegador busca Manrope e Inter no Google Fonts e usa fontes do dispositivo quando estiver offline.

- index.html e app.js montam a navegação e integram os módulos anteriores.
- workout.js implementa as regras de sessão. training-ui.js apresenta o fluxo e dispara ações.
- agenda.js reúne as regras de datas, fichas e reposições. agenda-ui.js apresenta calendário, editor e biblioteca.
- library.js traz os exercícios e os nomes usados por outros aplicativos. demo.js desenha e anima os movimentos.
- alerts.js cuida do som, da vibração, da tela acesa e da inscrição nos avisos. server/push.js cifra e envia os avisos com o app fechado e cria as próprias chaves no banco.
- recovery.js e recovery-ui.js guardam e mostram sono, disposição e dor. import.js lê os arquivos de outros aplicativos no navegador e import-ui.js apresenta a revisão.
- nutrition.js reúne as regras do diário, das metas e das fases. media.js prepara e guarda as fotos. nutrition-ui.js e nutrition.css apresentam o diário.
- records.js divide o estado em registros e valida cada um, no navegador e no servidor. cloud.js cuida da conta e da sincronização. account-ui.js e account.css apresentam as telas de conta e as cópias. sw.js guarda os arquivos do app para uso sem conexão. Um arquivo novo precisa entrar na lista dele.
- social.js conversa com a API da comunidade e recebe os avisos em tempo real. social-ui.js apresenta feed, stories, pessoas, grupos e moderação. chat-ui.js apresenta as conversas. social.css define os estilos.
- server/social.js reúne as rotas da comunidade, social-rules.js as regras de quem vê o quê, live.js os avisos em tempo real e shared-photos.js as fotos publicadas.
- server/app.js reúne as rotas. auth.js cuida de senhas e sessões, sync.js das revisões, photos.js das fotos, db.js do banco, mail.js dos e-mails e backup.js das cópias.
- progress.js calcula indicadores e séries do gráfico. profile-ui.js apresenta o perfil, as conquistas, o progresso e os ajustes.
- recap.js consolida os meses e filtra os campos exportados. recap-ui.js e recap.css controlam o arquivo e a reprodução. recap-canvas.js desenha as cenas e o pôster. assets/recap-art.js incorpora as artes WebP para permitir salvar o PNG ao abrir index.html diretamente.
- styles.css, training.css, agenda.css e profile.css definem os estilos. assets contém as fotos e os símbolos do redesenho.
- privacidade.html, termos.html e legal.css são os textos legais. server/policy.js preenche o responsável e guarda os aceites. Atualize a versão ali quando mudar o texto.
- server/assets.js comprime os arquivos, jpeg.js retira metadados das fotos e check.js confere a configuração. tests/audit.cjs verifica a acessibilidade em todas as jornadas de navegador.

Rode os testes de domínio e do servidor com Node.js 24 ou superior. Para a jornada em navegador, disponibilize o pacote Playwright e o Microsoft Edge ou indique outro canal Chromium pela variável BROWSER_CHANNEL. O teste abre um perfil temporário, sem alterar os registros do usuário.

```sh
node --test
node tests/browser.cjs
node tests/agenda-browser.cjs
node tests/profile-browser.cjs
node tests/recap-browser.cjs
node tests/nutrition-browser.cjs
node tests/account-browser.cjs
node tests/social-browser.cjs
node tests/extras-browser.cjs
node tests/a11y-browser.cjs
```

## Créditos

Símbolos vetoriais próprios do NeoFit. Mapas e fotos gerados para o projeto.
