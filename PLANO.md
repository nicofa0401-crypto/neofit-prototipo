# NeoFit · Plano de implementação

Referência visual e funcional — NeoFit-Fluxos-v3.pdf, 106 páginas. A numeração abaixo identifica estados navegáveis, não 106 rotas independentes. O código de partida é o protótipo web 6d75830. O objetivo da primeira versão é conseguir treinar, recuperar uma sessão interrompida, conferir o histórico e entender a evolução pessoal sem depender de uma academia.

## Decisões e limites

- Evoluir a aplicação web responsiva existente em HTML, CSS e JavaScript. Separar funções de domínio da interface. Preservar o uso local sem instalação e sem etapa de build. Uma versão nativa ou a troca de framework precisa de uma motivação medida.
- Preservar as telas antigas em funcionamento enquanto cada fluxo é convertido. Usar Manrope e Inter com fontes do sistema como alternativa, fundo grafite, violeta para ações, lima para progresso e símbolos próprios com rótulos. Manter as propostas iniciais de trilha e comunidade. Revisar as duas após testes de uso.
- O protótipo tem uma ficha e uma semana fictícias. Os registros criados pelo usuário devem ter data real e ficar separados do conteúdo ilustrativo. Não gerar retrospectivas com dados de demonstração. Migrações devem manter preferências, fichas e registros anteriores recuperáveis.
- Começar com persistência local. Antes do piloto, adotar armazenamento transacional para treinos, anexos e fila de sincronização. Tratar conflito entre abas e dispositivos. Manter o modo local enquanto contas e nuvem não estiverem prontas.
- A primeira versão dispensa APIs de academias. Avaliar foto, captura ou PDF depois, em um rascunho editável com campos duvidosos destacados. Só importar após confirmação. Medir tempo de revisão versus digitação manual em fichas variadas.

## Entregas em ordem de dependência

| Etapa | Páginas | Implementação e condição de aceite |
| --- | --- | --- |
| 1. Base e treino local | 1–4, 22–30, 64–66, 71, 75–76, 80–81 | Aplicar tema, ícones, tour curto e início. Registrar séries, descansar, pausar, retomar, concluir, descartar e corrigir. Recarregar durante o treino sem perder séries. Interrupção e falha de gravação não podem criar uma conclusão falsa. Testar também sem cargas. |
| 2. Agenda e ficha | 5–21, 61–63, 77, 79, 82–84 | Trocar a semana de exemplo por datas locais, calendário e trilha. Editar por dia em rascunho, buscar por nome e grupo, incluir exercício próprio, alterar séries, reordenar por arraste ou botões, aplicar ficha salva e repor com prévia. Cancelar sem alterar outro dia ou a sessão iniciada. Validar domingo, virada de mês e semana vazia. |
| 3. Perfil e progresso | 55–60, 72 | Substituir números fixos por contagens reais. Calcular sequência, evolução por exercício e conquistas. Exibir favoritos, privacidade, ajustes, ajuda e confirmação de reinício. Desligar módulos preserva dados. Isolar a demonstração do perfil real. |
| 4. Retrospectiva | 88–106 | A partir do Perfil, abrir o último mês fechado, arquivo e seis cenas. Gerar algarismos cromados variáveis, estampa da frequência, marcas, ranking e comparação. Oferecer avanço manual, pausa e movimento reduzido. Exportar em 1080 × 1920 com prévia, identidade oculta e cargas opcionais. Comparar com o histórico depois de cada correção. Tratar mês vazio, parcial e primeiro mês. |
| 5. Nutrição | 31–39, 67, 78 | Diário por data, bebidas, refeições, foto opcional, valores manuais, fase e dieta personalizada. Editar e excluir sem alterar outro dia. Persistir anexos além da recarga. Manter o diário privado. |
| 6. Conta e sincronização | Base de 43–60, 71, 85–87 | Proposta técnica para o piloto — API autenticada, banco relacional e armazenamento privado de mídia. Identificar proprietário, testar acesso entre duas contas, migração do dispositivo com consentimento, envio idempotente, fila offline e conflitos. Tratar exportação, exclusão e restauração. Validar a infraestrutura antes de contratar serviços. |
| 7. Comunidade | 40–54, 68–70, 73–74, 85–87 | Feed, stories, comentários, busca, grupos, chat, mapa e lista, audiência, revisão e publicação explícita. Usar backend da etapa 6. Validar entrada e saída de grupo, bloqueio, denúncia, moderação, remoção e restrições por público com contas distintas. Impedir exposição do diário, localização e registros privados. |
| 8. Piloto e lançamento | Todos os fluxos | Remover dados fictícios do modo real. Testar dispositivos, falhas de rede e acessibilidade. Validar política de privacidade, recuperação de conta e cópias de segurança. Homologar em ambiente de teste, liberar por grupos e manter versão anterior restaurável. |

A etapa 6 usa um servidor Node.js com SQLite em um único processo. A escolha evita contratar serviços antes do piloto e atende a poucas centenas de pessoas. Trocar por PostgreSQL e armazenamento de objetos só se justifica com mais de um servidor.

Na etapa 7, o mapa mostra os cinco grupos abertos ligados por uma trilha e destaca os que a pessoa participa. A lista traz os mesmos grupos. O mapa é ilustrativo e não usa localização. Vídeos e grupos abertos criados por usuários ficaram fora desta versão.

Na etapa 8, a parte que não depende do responsável está pronta. Faltam celulares reais, beta, hospedagem, e-mail, revisão jurídica e publicação. O [roteiro de lançamento](docs/LANCAMENTO.md) reúne as decisões e as listas de conferência.

Depois da pesquisa de mercado, quatro partes entraram antes do piloto. A biblioteca passou a 153 exercícios com desenhos próprios, porque os acervos de imagens avaliados não tinham licença clara para uso comercial. Os avisos usam Web Push sem serviço intermediário. Sono e recuperação guardam o que a pessoa informa. A importação lê arquivos exportados. Conexão direta com relógios depende de aprovação da Garmin e de um aplicativo nativo para Apple Saúde e Conexão Saúde. As orientações dos exercícios precisam da revisão de um profissional de educação física antes da publicação.

O primeiro marco para uso individual reúne as etapas 1 a 4. Nutrição pode avançar após a agenda. Contas e serviços são pré-requisitos para publicar ou conversar de verdade. Cada etapa admite vários commits pequenos. Os critérios acima representam metas, não funcionalidades já entregues.

## Contratos de dados

- Uma ficha contém exercícios ordenados, equipamento, metas e descansos. Ao iniciar, congelar uma cópia. Edições posteriores da ficha não reescrevem o passado.
- Uma sessão tem identificador, data local de início, instante de início, tempo pausado, estado e séries. Cada série referencia exercício, posição, carga e repetições opcionais. Peso zero é válido. Valores ausentes ficam ausentes. Guardar descansos por prazo absoluto e congelar o restante ao pausar.
- Concluir apenas uma vez por identificador. Guardar encerramentos parciais em separado. Não incluir descartes, sessões em andamento ou parciais nos totais de conclusão. A duração inclui intervalos entre séries e exclui pausas.
- Para a retrospectiva contar sessões distintas e dias distintos. A estampa agrupa semanas completas de segunda a domingo. O ranking conta presença do exercício por sessão. Comparar cargas com o mesmo equipamento e número de repetições. A primeira observação é a linha de base. Somar no máximo um recorde por exercício no mês.
- Separar perfil, preferências, mídia, publicações, audiência, membros e mensagens. Compartilhar uma cópia revisada, sem conceder acesso ao objeto privado original. Não registrar conteúdo pessoal em telemetria.

## Qualidade e publicação

1. Para cada mudança, revisar o diff e testar regras de domínio e transições afetadas. Usar relógio controlado para descansos e datas. Validar carregamento do armazenamento legado, limite de espaço, retomada, duplicação e correções.
2. Testar fluxo completo em navegador com largura de 320 a 430 px, desktop, teclado, foco, zoom, leitor de tela e movimento reduzido. Verificar contraste, texto longo, toque, estado vazio e falhas. Conferir a referência visual dos estados implementados.
3. Antes da sincronização, testar modo avião, conflitos, repetição de requisições e migração reversível. Antes do social, testar permissões de leitura e escrita no servidor com usuários diferentes.
4. Usar commits temáticos com a identidade configurada no projeto, sem coautoria. Enviar sem forçar a branch. Se a origem tiver avançado, reconciliar e testar de novo. Publicação do produto e contratação de serviços são decisões separadas.
5. No piloto, observar taxa de conclusão, retomadas bem-sucedidas, erros de gravação e exportação da retrospectiva. Interromper a distribuição diante de perda de dados ou exposição indevida. Reverter código preservando registros e investigar antes de retomar.
