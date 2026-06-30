# LouvorScore

Aplicação web em HTML, CSS e JavaScript puro para avaliação de músicas gospel/congregacionais.

## Nome comercial escolhido

**LouvorScore** — nome curto, direto e fácil de comunicar. Une a ideia de louvor com pontuação/avaliação.

## Fluxo da aplicação

1. Cadastro da música, artista, tons, avaliador, data, momento do culto e letra.
2. Verificação de critérios eliminatórios.
3. Pontuação congregacional com avaliação descritiva; os pesos são usados apenas internamente.
4. Parecer opcional e decisão final.
5. Emissão de laudo final com classificação, uso recomendado e assinatura.

## Recursos

- Layout moderno e responsivo.
- Etapas sequenciais com bloqueio de avanço quando há campos obrigatórios pendentes.
- Critérios eliminatórios que interrompem o fluxo e geram laudo de não recomendação.
- Cálculo automático da pontuação total até 60 pontos, sem exibir a coluna de pesos no laudo.
- Análise assistida da letra com termos encontrados e respectivas linhas.
- Salvamento automático no navegador.
- Exportação JSON.
- Impressão/geração de PDF pelo navegador, incluindo a letra da música no laudo.

## Como usar

Abra o arquivo `index.html` em qualquer navegador moderno.


## Atualização

- Tonalidade original e tonalidade sugerida agora são selecionadas em listas suspensas com tons/acordes maiores e menores, incluindo sustenidos e bemóis.
- Cabeçalho principal simplificado: removido o bloco de chamada com texto grande e substituído por uma barra superior compacta, moderna e com resumo de pontuação.


## Importação de avaliação

A aplicação permite importar uma música já avaliada a partir do arquivo JSON exportado pelo próprio LouvorScore. No cabeçalho, ao lado de **Nova avaliação**, clique em **Importar avaliação**, selecione o arquivo `.json` e confirme a substituição dos dados atuais. Após a importação, o sistema preenche os campos, notas, critérios, decisão final e gera o laudo novamente.
