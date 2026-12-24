# QuantRegime Backtest MT5 · Guia rápido

## Experimente sem usar uma conta

Abra **QuantRegime.html** após extrair o ZIP. No exemplo, clique em **Simular custos**, deixe o valor em **6** e escolha **Criar cenário B**. São 120 operações fictícias de 0,1 lote. Ao cobrar mais US$ 6 por lote fechado, o custo adicional é de US$ 72. O resultado líquido passa de US$ 1.344,40 para US$ 1.272,40. O drawdown máximo de saldo passa de US$ 759,90 para US$ 772,50.

Escolha **Dia da semana**. Cada dia útil tem 24 operações e uma diferença de −US$ 14,40. Em **Só vendas**, a diferença total passa para −US$ 33,00 em 55 operações. Clique em **Restaurar exemplo** para limpar os filtros e o cenário.

O custo incide uma vez sobre o volume total da posição, inclusive quando ela fecha em partes. Use o custo adicional de ida e volta, além do já registrado no relatório. A simulação conserva preços, lotes e horários. Ela não reproduz mudanças de spread, liquidez ou novas decisões do robô.

## Já tenho um relatório do testador

1. Extraia o ZIP. Abra **QuantRegime.html** no navegador. Os números iniciais vêm de 120 posições fictícias. Não representam um backtest do robô.
2. No MT5, faça um teste único e salve o relatório detalhado em HTML pelo menu de contexto do resultado. Guarde o arquivo numa pasta privada. Use o arquivo HTML diretamente, sem abri-lo no navegador e sem alterar o código do seu robô.
3. Clique em **Abrir teste A** ou arraste o arquivo para o botão. Para comparar outra configuração, use **Comparar com B**. Os gráficos seguem o número de posições encerradas. Para comparar resultados, confira ativo, período, moeda, depósito, custos e modelo de ticks.
4. O painel filtra as duas séries por ativo, direção e mês de fechamento. Use o seletor de agrupamento para detalhar por mês de saída, hora ou dia da entrada, direção, ativo ou motivo da saída. O CSV de operações contém todas as linhas filtradas de A, mesmo quando a tabela ocupa várias páginas.

### Como interpretar A × B

- Cada grupo mostra o líquido de cada teste e, abaixo, o total de posições e a taxa de acerto. A diferença corresponde a B menos A. Um traço indica um grupo ausente ou uma moeda desconhecida. O zero indica um valor calculado.
- **Resumo CSV** exporta os grupos filtrados. Para os dias da semana, 0 é domingo, 1 é segunda-feira e 6 é sábado. Os horários seguem o servidor.
- Ao importar dois relatórios, moedas conhecidas e diferentes bloqueiam a comparação. HTML sem moeda confirmada permite ver os dados lado a lado, com a diferença monetária omitida. O cenário derivado de A sempre mantém a unidade original.
- Ao confirmar **Substituir B pelo cenário**, a simulação ocupa o lugar do teste B em memória. O arquivo no computador continua intacto. Para voltar à comparação anterior, abra o arquivo B novamente.

Se o HTML não identifica posições e houver entradas simultâneas no mesmo ativo, a importação para com um aviso. Evite deduzir correspondências pelo número da ordem. Use o CSV QRBT1 quando dispuser da integração do exportador.

## Quero rodar o exemplo no MT5

1. No MT5 abra **Arquivo → Abrir pasta de dados**. Entre em **MQL5**.
2. Copie **Experts**, **Include** e **Scripts** da pasta MQL5 do projeto para a pasta MQL5 do terminal. Mantenha a estrutura e os nomes. Não crie outra pasta MQL5 dentro dela.
3. Pressione **F4**. No MetaEditor, abra **Experts → QuantRegime → QR_Backtest.mq5** e pressione **F7**. Verifique o resultado da compilação.
4. Volte ao terminal, pressione **Ctrl+R** e escolha o robô em **QuantRegime**. Use um agente local, teste único, sem otimização e sem teste futuro. Como exercício, escolha o ouro disponível na sua corretora, M5 e três meses já encerrados. Se disponível, selecione **Cada tick baseado em ticks reais**. Confira a qualidade e a cobertura do histórico.
5. Confira as entradas numeradas e inicie. O exemplo cruza médias simples de 10 e 30 velas fechadas. O volume 0 seleciona o lote mínimo do ativo. Os campos de stop e alvo usam o tamanho do tick de negociação. Se o tick for 0,01, então 250 ticks equivalem a 2,50 de preço. Os valores são didáticos.
6. No diário do testador, procure **QuantRegime CSV**. O caminho completo aparece ali. No Windows, a localização usual fica em **%APPDATA%\\MetaQuotes\\Terminal\\Common\\Files\\QuantRegime**. A pasta é compartilhada pelas instalações locais do MT5. Os CSVs ficam fora do projeto.
7. Para comparar, mantenha o mesmo depósito e período. Por exemplo, altere apenas a média curta de 10 para 15 e o número do teste para 2. Carregue os dois CSVs em A e B. Separe outro período para verificar se o comportamento se mantém.

## Validação no MT5

- Compile o EA e o script **Scripts → QuantRegime → QR_SelfTest.mq5** separadamente. O script pode rodar em um gráfico porque só testa funções matemáticas e validações. Confira **11 checks | failures=0** na aba Experts. O EA, por sua vez, só funciona no testador.
- Confira o tamanho do tick, o passo e o volume mínimo nas especificações do símbolo. Se o diário mostrar entradas ignoradas, confira o spread e a distância mínima de stop. Falhas de execução são contadas à parte.
- Compare o lucro líquido com o mostrado pelo MT5. Um aviso de diferença significa que os valores precisam de revisão. Tarifas lançadas fora das execuções, depósitos e retiradas podem causar divergência. Não use o resultado sem reconciliar.
- O gráfico reconstrói saldo após fechar posições. O DD de patrimônio vem do MT5 quando disponível no arquivo completo e inclui oscilações de posições abertas. Não use o DD do gráfico para verificar regras intradiárias de uma mesa.
- Em otimização, OnTester devolve o lucro líquido ao critério personalizado e não escreve arquivos. O CSV também fica desativado em passes forward. Execute o conjunto final como teste único para analisá-lo.
- Sem operações, verifique se o período inclui ao menos um cruzamento e se os dados anteriores permitem calcular a média longa. Falta de histórico, margem e restrições do símbolo podem impedir entradas.

## Privacidade

O painel funciona em memória e sem servidor. Abra o HTML do painel e escolha o relatório no seletor local. Não publique relatórios, capturas, parâmetros, identificadores de conta, dados de corretora ou código privado. Arquivos de teste podem revelar horários e regras de negociação mesmo sem nomes. Para compartilhar um erro, reproduza-o com dados inventados.

O código é fornecido sob a licença MIT. Nenhuma estratégia vem acompanhada de promessa de rentabilidade.
