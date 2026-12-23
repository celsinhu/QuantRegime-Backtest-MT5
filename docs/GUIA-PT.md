# QuantRegime Backtest MT5 · Guia rápido

## Já tenho um relatório do testador

1. Extraia o ZIP. Abra **QuantRegime.html** no navegador. Os números iniciais vêm de 120 posições fictícias. Não representam um backtest do robô.
2. No MT5, faça um teste único e salve o relatório detalhado em HTML pelo menu de contexto do resultado. Guarde o arquivo numa pasta privada. Use o arquivo HTML diretamente, sem abri-lo no navegador e sem alterar o código do seu robô.
3. Clique em **Abrir teste A** no painel. Para comparar outra configuração, use **Comparar com B**. Os gráficos seguem o número de posições encerradas. Para comparar resultados, confira ativo, período, moeda, depósito, custos e modelo de ticks.
4. O painel filtra as duas séries por ativo, direção e mês de fechamento. **Resultado de A** separa o desempenho por mês da saída, horário da entrada, dia da semana da entrada ou direção. O CSV de operações contém todas as linhas filtradas de A, mesmo quando a tabela ocupa várias páginas.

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
