# NeoFit · Roteiro de lançamento

Situação em 23 de dezembro de 2026. Nada foi contratado nem publicado.

## O que depende do responsável

| Decisão | Recomendação | Por quê |
| --- | --- | --- |
| Quem responde pelo app | Nome completo ou empresa e um contato que alguém leia | Aparece na política e nos termos. A produção não abre sem isso |
| Distribuição | Web instalável primeiro. Android depois do beta. iOS por último | Funciona agora nos dois sistemas e uma correção chega na hora |
| Hospedagem | Um serviço com Docker, disco persistente e https | O banco e as fotos ficam em disco. Só pode haver uma instância |
| E-mail | Um serviço SMTP com domínio próprio | Confirmação de conta e nova senha |
| Idade mínima | 18 anos no lançamento | Reduz o alcance das regras para crianças e adolescentes, mas não resolve a exigência de verificação |
| Revisão jurídica | Antes de abrir o cadastro ao público | Os textos são uma base escrita a partir do que o código faz |

### Hospedagem

O [Railway](https://docs.railway.com/volumes/reference) atende ao formato, com um volume por serviço, sem réplicas e com breve interrupção em cada atualização. O custo depende do uso. Confira a [tabela de preços](https://docs.railway.com/pricing/plans) antes de contratar.

### Lojas

No Google Play, uma conta pessoal criada depois de 13 de novembro de 2023 precisa de [12 testadores por 14 dias seguidos](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) antes de publicar. O beta pode servir para isso se o pacote Android já existir. O empacotamento do app web para as lojas ainda não foi avaliado.

### Pontos para a revisão jurídica

- O [ECA Digital](https://olhardigital.com.br/2026/03/17/internet-e-redes-sociais/eca-digital-entra-em-vigor-nesta-terca-saiba-o-que-muda-na-internet-brasileira/) vale desde 17 de março de 2026. A ANPD publicou [orientações sobre aferição de idade](https://www.gov.br/anpd/pt-br/assuntos/eca-digital/mecanismos-confiaveis-de-afericao-de-idade-orientacoes-preliminares.pdf). O app tem rede social e hoje só pede uma declaração de 18 anos. Confirme se isso basta. Se não bastar, o lançamento pode sair sem a comunidade.
- Dados de saúde são sensíveis na [LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/L13709.htm). O cadastro pede uma autorização separada. Confirme se o texto é suficiente e se é preciso nomear um encarregado.
- O [Marco Civil](https://legis.senado.leg.br/norma/584776/publicacao/15630642) prevê a guarda de registros de acesso por empresas que exploram aplicações. O NeoFit não grava endereços de rede. Confirme se a regra se aplica antes de abrir em nome de uma empresa.
- Confirme o prazo e o formato para comunicar um incidente à ANPD e às pessoas afetadas.
- As fontes vêm do Google. Hospedar os arquivos no próprio servidor evita esse envio.

## Ambientes

Copie os nomes de .env.example para o painel da hospedagem. Use bancos, endereços e senhas diferentes em cada ambiente.

| | Homologação | Produção |
| --- | --- | --- |
| NEOFIT_ENV | homologacao | producao |
| Cadastro | Exige NEOFIT_INVITE | Aberto, ou com convite se a variável existir |
| Buscadores | Bloqueados | Liberados |
| Aviso na tela | Versão de teste | Nenhum |
| Abre sem | Nunca sem https, SMTP e convite | Nunca sem https, SMTP, responsável e contato |

1. Crie o serviço a partir do Dockerfile e monte um disco em /data. O processo roda sem privilégios de administrador e precisa poder gravar nessa pasta.
2. Preencha as variáveis e rode `node server/check.js`.
3. Aponte a verificação de saúde para /api/health.
4. Use TRUST_PROXY=1 só quando o proxy da hospedagem escrever o último endereço de X-Forwarded-For. Sem isso, o limite de tentativas pode falhar.
5. Crie uma conta, confirme o e-mail, recupere a senha, publique uma foto e exclua a conta.
6. Faça um backup, restaure em outra pasta e confira os registros. Configure uma cópia fora desse disco.

A imagem ainda não foi construída, porque o Docker não estava aberto no computador de desenvolvimento. A mesma estrutura de pastas foi testada direto no Node.js.

## Testes em celulares reais

Use pelo menos um iPhone com Safari e dois Androids com Chrome, um deles simples. Anote modelo, versão e resultado.

- [ ] Abrir pelo endereço https, instalar na tela inicial e abrir pelo ícone
- [ ] Conferir topo e barra inferior em aparelho com recorte
- [ ] Montar um treino, arrastar exercícios e registrar séries com o teclado aberto
- [ ] Bloquear a tela durante o descanso, voltar e conferir o tempo
- [ ] Ouvir o som do fim do descanso e ver se a tela fica acesa
- [ ] Ligar os avisos, fechar o app e receber o treino do dia e uma mensagem. No iPhone, com o app instalado
- [ ] Importar um treino real de um relógio e um arquivo do Apple Saúde
- [ ] Fechar o app no meio do treino e retomar
- [ ] Tirar foto de refeição pela câmera e escolher uma da galeria
- [ ] Usar modo avião, registrar, voltar à rede e conferir em outro aparelho
- [ ] Trocar mensagens entre dois aparelhos
- [ ] Salvar a imagem da retrospectiva e o arquivo de cópia
- [ ] Usar letras grandes do sistema e o leitor de tela, VoiceOver ou TalkBack
- [ ] Atualizar o servidor e conferir se o app instalado recebe a versão nova

## Beta

1. Comece com 5 a 10 pessoas conhecidas por uma semana. Depois passe para 20 a 30 por duas semanas.
2. Envie o endereço de homologação, o convite, o canal para relatar problemas e o aviso de que os dados do teste podem ser apagados.
3. Peça estas tarefas sem explicar o caminho. Montar a semana, concluir dois treinos, corrigir uma carga, registrar um dia de refeições, entrar em outro aparelho, publicar e bloquear alguém.
4. Pergunte o que travou, o que não foi encontrado e se a pessoa voltaria a usar.
5. Pare o beta se houver perda de registros ou exposição de dados. Só avance sem erro grave aberto.

## Publicação

- [ ] Responsável, contato, idade e textos aprovados
- [ ] Celulares reais e beta concluídos
- [ ] E-mail real entregue em Gmail e Outlook, fora do spam
- [ ] Backup externo e restauração testados
- [ ] Uma pessoa escolhida para moderar denúncias, com prazo combinado
- [ ] Aprovação final do responsável

Publique para um grupo pequeno com convite e abra o cadastro depois. Para voltar uma versão, republique a imagem anterior. Se o banco já tiver mudado de formato, a versão antiga não abre. Nesse caso, restaure o backup feito antes da atualização. Os registros criados depois dele se perdem.

## Incidentes

1. Tire o serviço do ar se houver exposição em andamento.
2. Guarde os registros do servidor e uma cópia do banco.
3. Descubra quais contas e dados foram afetados.
4. Corrija e encerre as sessões, apagando as linhas da tabela sessions.
5. Procure a orientação jurídica sobre o aviso à ANPD e às pessoas.
6. Escreva o que aconteceu e o que mudou.

## Conferido por testes automáticos

- Contas, permissões, comunidade, envio de fotos, caminhos internos, cabeçalhos, convites e aceites
- Nome de botões, contraste, tamanho dos alvos, títulos e largura nas telas percorridas. Texto sobre foto fica de fora
- Primeira abertura em rede e processador simulados de celular simples. Os dados baixados caíram de 1.033 KB para 297 KB e a primeira imagem na tela passou de 5,3 para 1,7 segundos
- Dependências do servidor sem falhas conhecidas em `npm audit`

Esses testes rodaram no Edge do computador. Eles não substituem celulares reais, leitor de tela nem uma auditoria de segurança externa.
