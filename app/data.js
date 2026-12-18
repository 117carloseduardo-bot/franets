// Banco de questões (com correção automática) e gerador infinito de exercícios de cálculo.
(() => {
const TP = window.TP;

// s = seção do curso; o/a = múltipla escolha; n/t/u = numérica (resposta, tolerância, unidade); e = explicação.
const N1 = [
  { s: '1.1', q: 'Você acredita que o preço do S&P 500 vai cair hoje. Operando futuros, o que você faz para lucrar com isso?', o: ['Vende primeiro e recompra depois, mais barato', 'Nada: em futuros só se ganha na alta', 'Compra agora e espera o preço cair', 'Compra obrigatoriamente uma opção de venda'], a: 0, e: 'Em futuros, ficar vendido (short) é tão simples quanto comprar: você vende primeiro e recompra depois.' },
  { s: '1.1', q: 'Qual estilo de operação é dominante nas mesas proprietárias de futuros?', o: ['Day trade (zera no mesmo dia)', 'Position (semanas a meses)', 'Swing trade (dias a semanas)', 'Buy and hold'], a: 0, e: 'Muitas mesas de futuros nem permitem levar posição de um dia para o outro.' },
  { s: '1.1', q: 'Qual frase resume o trabalho do trader segundo o curso?', o: ['Repetir um processo com pequena vantagem estatística, controlando o risco para sobreviver às sequências ruins', 'Adivinhar a direção do próximo candle', 'Acertar mais de 80% das operações', 'Seguir os sinais de traders mais experientes'], a: 0 },
  { s: '1.2', q: 'Você reprova (quebra) a conta de avaliação. O que você perdeu?', o: ['Apenas a taxa da avaliação', 'O valor nominal da conta (ex.: 50.000)', 'O valor do drawdown (ex.: 2.000)', 'A taxa e mais uma multa'], a: 0, e: 'Essa é a grande vantagem do modelo: risco limitado e conhecido.' },
  { s: '1.2', q: 'De onde vem grande parte da receita das mesas de avaliação?', o: ['Das taxas pagas por quem reprova', 'Dos juros sobre o capital', 'Da venda de sinais', 'Da corretagem cobrada dos aprovados'], a: 0, e: 'Por isso as regras são desenhadas para reprovar quem não tem disciplina.' },
  { s: '1.3', q: 'O que significa uma "regra de consistência de 40%"?', o: ['Nenhum dia pode representar mais de 40% do lucro total', 'Você precisa acertar pelo menos 40% das operações', 'Pode perder no máximo 40% do drawdown por dia', 'Precisa operar em 40% dos dias do mês'], a: 0 },
  { s: '1.3', q: 'Qual regra normalmente existe na avaliação mas desaparece na conta financiada?', o: ['A meta de lucro', 'O drawdown máximo', 'O horário de zeragem', 'O limite de contratos'], a: 0, e: 'Na conta financiada não há meta: há saques, e o drawdown continua existindo.' },
  { s: '1.4', q: 'Conta de 50.000 com drawdown ESTÁTICO de 2.000. Em que saldo fica o piso?', n: 48000, t: 0, u: 'US$', e: '50.000 − 2.000 = 48.000, e ele nunca se move.' },
  { s: '1.4', q: 'Conta de 50.000, trailing de fim de dia (EOD) de 2.000, travando em 50.000.\nDia 1 fecha em 50.800. Dia 2 chega a 51.600 durante o dia e fecha em 51.200.\nQual é o piso no início do dia 3?', n: 49200, t: 0, u: 'US$', e: 'No EOD só o FECHAMENTO conta: 51.200 − 2.000 = 49.200. O pico intradiário de 51.600 não importa.' },
  { s: '1.4', q: 'Conta de 50.000, trailing INTRADIÁRIO de 2.500. Um trade chega a +900 de lucro aberto, mas você sai com −300.\nQuanto espaço sobrou até o piso?', n: 1300, t: 0, u: 'US$', e: 'Pico 50.900 → piso 48.400. Saldo 49.700. Espaço: 49.700 − 48.400 = 1.300. O lucro que voltou custou drawdown.' },
  { s: '1.4', q: 'Em qual tipo de drawdown o piso sobe até com lucro NÃO realizado (posição ainda aberta)?', o: ['Trailing intradiário', 'Trailing de fim de dia (EOD)', 'Estático', 'Em nenhum deles'], a: 0 },
  { s: '1.4', q: 'Conta de 50.000, trailing EOD de 2.000 com trava em 50.000. Você fecha um dia em 52.600. Onde fica o piso?', n: 50000, t: 0, u: 'US$', e: '52.600 − 2.000 = 50.600, mas o piso trava em 50.000 e não sobe mais.' },
  { s: '1.5', q: 'Compra de 2 MES a 5.000,00 e venda a 5.006,50. Qual o resultado?', n: 65, t: 0.01, u: 'US$', e: '6,5 pontos × US$ 5 × 2 contratos = US$ 65.' },
  { s: '1.5', q: 'Venda de 1 NQ a 18.000,00 e recompra a 18.013,75. Qual o resultado?', n: -275, t: 0.01, u: 'US$', e: 'Vendido: 18.000 − 18.013,75 = −13,75 pontos × US$ 20 = −US$ 275.' },
  { s: '1.5', q: 'Venda de 3 WIN a 128.500 e recompra a 128.200. Qual o resultado?', n: 180, t: 0.01, u: 'R$', e: '300 pontos × R$ 0,20 × 3 = R$ 180.' },
  { s: '1.5', q: 'Compra de 2 WDO a 5.050,0 e venda a 5.044,5. Qual o resultado?', n: -110, t: 0.01, u: 'R$', e: '−5,5 pontos × R$ 10 × 2 = −R$ 110.' },
  { s: '1.5', q: 'Compra de 1 CL a 75,20 com stop em 74,95. Quanto dinheiro está em risco?', n: 250, t: 0.01, u: 'US$', e: '0,25 = 25 ticks × US$ 10 = US$ 250.' },
  { s: '1.5', q: 'Quantos MES equivalem, em risco, a 1 ES?', n: 10, t: 0, e: 'O micro vale 1/10 do contrato cheio.' },
  { s: '1.5', q: 'Qual o valor de 1 ponto do MNQ?', n: 2, t: 0, u: 'US$' },
  { s: '1.6', q: 'NQ com bid 18.450,00 e ask 18.450,25. Você compra 1 a mercado e logo vende 1 a mercado, sem o preço mudar. Resultado (sem comissão)?', n: -5, t: 0.01, u: 'US$', e: 'Compra no ask, vende no bid: perde 1 tick = US$ 5. É o custo do spread.' },
  { s: '1.6', q: 'Quando você COMPRA a mercado, em que preço é executado?', o: ['No ask (melhor oferta de venda)', 'No bid (melhor oferta de compra)', 'No meio do spread', 'No último preço negociado, sempre'], a: 0 },
  { s: '1.7', q: 'Você está comprado e quer se proteger caso o preço caia abaixo de 4.990. Que ordem usa?', o: ['Venda stop em 4.990', 'Venda limitada em 4.990', 'Compra stop em 4.990', 'Compra limitada em 4.990'], a: 0 },
  { s: '1.7', q: 'Você quer comprar se o preço recuar até 4.985 (abaixo do preço atual). Que ordem usa?', o: ['Compra limitada', 'Compra stop', 'Compra a mercado agora', 'Venda stop'], a: 0 },
  { s: '1.7', q: 'Por que NÃO se deve usar uma ordem stop limitada como stop loss de proteção?', o: ['Num movimento rápido o preço pode pular o limite e a ordem não ser executada', 'Porque ela é mais cara de comissão', 'Porque ela sempre sofre mais slippage', 'Porque as mesas proíbem'], a: 0 },
  { s: '1.8', q: 'Candle com abertura 100, máxima 105, mínima 98 e fechamento 104. Qual o tamanho da sombra inferior?', n: 2, t: 0, e: 'Candle de alta: sombra inferior = abertura − mínima = 100 − 98 = 2.' },
  { s: '1.8', q: 'Um candle com sombra inferior longa num suporte indica, em geral:', o: ['Rejeição de preços mais baixos', 'Que o preço vai cair com certeza', 'Falta de liquidez', 'Que é dia de notícia'], a: 0 },
  { s: '1.9', q: 'Em janeiro (horário padrão nos EUA), a que horas de Brasília abre a sessão regular de Nova York (9:30 ET)?', o: ['11:30', '10:30', '9:30', '12:30'], a: 0, e: 'De novembro a março Brasília = ET + 2h.' },
  { s: '1.9', q: 'Em julho (horário de verão nos EUA), a que horas de Brasília abre a sessão regular de NY?', o: ['10:30', '11:30', '9:30', '8:30'], a: 0 },
  { s: '1.9', q: 'O que tende a acontecer no "horário de almoço" de NY (≈11:30–13:30 ET)?', o: ['Volume cai e o mercado tende a lateralizar e serrar', 'É o horário de maior volume', 'Saem as principais notícias', 'O mercado fecha'], a: 0 },
  { s: '1.10', q: 'Risco máximo de US$ 250 e stop técnico de 8 pontos no S&P. Quantos MES você pode operar?', n: 6, t: 0, e: '8 × US$ 5 = US$ 40 por MES → 250 ÷ 40 = 6,25 → arredonda para baixo: 6.' },
  { s: '1.10', q: 'Risco máximo de US$ 150 e stop de 20 pontos no Nasdaq. Quantos MNQ?', n: 3, t: 0, e: '20 × US$ 2 = US$ 40 por MNQ → 150 ÷ 40 = 3,75 → 3.' },
  { s: '1.10', q: 'Você arriscou US$ 180 e ganhou US$ 450. Quantos R foi o resultado?', n: 2.5, t: 0.01, u: 'R' },
  { s: '1.10', q: 'Drawdown de US$ 2.500. Você quer sobreviver a 12 perdas seguidas. Risco máximo por trade (arredonde para baixo, em dólares inteiros)?', n: 208, t: 1, u: 'US$', e: '2.500 ÷ 12 = 208,33.' },
  { s: '1.10', q: 'O limite diário da mesa é US$ 1.000. Você já perdeu US$ 700 hoje e o próximo trade tem stop de US$ 400. O que fazer?', o: ['Parar o dia (ou, no máximo, reduzir o risco para menos de US$ 300)', 'Entrar normalmente, o stop é técnico', 'Entrar sem stop para não estourar o limite', 'Dobrar a mão para recuperar mais rápido'], a: 0 },
  { s: '1.11', q: 'Você faz 8 trades por dia com 3 MES cada. Comissão de US$ 1,50 por contrato (ida e volta). Custo por dia?', n: 36, t: 0.01, u: 'US$' },
  { s: '1.12', q: 'Com que frequência vencem os contratos ES e NQ?', o: ['Trimestralmente (mar, jun, set, dez)', 'Mensalmente', 'A cada dois meses', 'Anualmente'], a: 0 },
  { s: '1.3', q: 'Avaliação de US$ 150, chance de passar de 25% por tentativa e reset de US$ 100. Quantas tentativas, em média, até passar?', n: 4, t: 0, e: '1 ÷ 0,25 = 4 tentativas. Custo esperado: 150 + 3 × 100 = US$ 450.' },
  { s: '1.5', q: 'Um movimento de 12 pontos no NQ vale quanto, por contrato?', n: 240, t: 0, u: 'US$', e: '12 × US$ 20 = US$ 240.' },
  { s: '1.5', q: 'Quantos ticks há em 3 pontos do ES?', n: 12, t: 0, e: 'Tick de 0,25: 3 ÷ 0,25 = 12 ticks.' },
  { s: '1.7', q: 'Você está VENDIDO e quer realizar o lucro abaixo do preço atual. Que ordem usar?', o: ['Compra limitada', 'Compra stop', 'Venda limitada', 'Venda stop'], a: 0, e: 'Para zerar uma venda você compra; comprar mais barato que o preço atual é ordem limitada.' },
  { s: '1.11', q: '5 MES por trade, comissão de US$ 1,50 por contrato (ida e volta), 8 trades por dia, 20 dias. Quanto custa no mês?', n: 1200, t: 0, u: 'US$', e: '5 × 1,50 × 8 × 20 = US$ 1.200.' },
];

const N2 = [
  { s: '2.1', q: 'Sequência: fundo 100 → topo 110 → fundo 104 → topo 115 → fundo 108 → topo 113. Como se classifica o topo em 113?', o: ['Topo descendente (LH)', 'Topo ascendente (HH)', 'Fundo descendente (LL)', 'Rompimento de estrutura (BOS)'], a: 0, e: '113 < 115: pela primeira vez o mercado não superou o topo anterior.' },
  { s: '2.1', q: 'Em tendência de alta, o que é uma "mudança de caráter" (CHoCH)?', o: ['O preço perde o último fundo ascendente', 'O preço faz um novo topo', 'Um candle vermelho aparece', 'O volume aumenta'], a: 0, e: 'É o primeiro sinal de que comprar deixou de ser óbvio, não uma garantia de reversão.' },
  { s: '2.1', q: 'Pela regra objetiva do curso, um topo (swing high) é um candle cuja máxima é maior que as máximas de:', o: ['2 candles antes e 2 depois', 'Todos os candles do dia', '1 candle antes', '5 candles antes e 5 depois'], a: 0 },
  { s: '2.2', q: 'Por que seu stop não deve ficar exatamente em cima de um topo ou fundo óbvio?', o: ['Ali se acumulam ordens stop e o preço costuma "varrer" esses níveis antes de seguir', 'Porque a plataforma não aceita', 'Porque o spread é maior ali', 'Porque o stop fica caro demais'], a: 0 },
  { s: '2.2', q: 'O que significa PDH?', o: ['Máxima do dia anterior', 'Mínima do dia anterior', 'Fechamento do dia anterior', 'Preço de abertura'], a: 0 },
  { s: '2.3', q: 'Calcule a VWAP:\nPeríodo 1: preço típico 100, volume 1.000\nPeríodo 2: preço típico 102, volume 500\nPeríodo 3: preço típico 101, volume 1.500', n: 100.83, t: 0.01, e: '(100×1.000 + 102×500 + 101×1.500) ÷ 3.000 = 302.500 ÷ 3.000 = 100,83.' },
  { s: '2.3', q: 'VWAP plana e o preço cruzando-a várias vezes indicam provavelmente:', o: ['Dia de equilíbrio/rotação', 'Dia de tendência forte', 'Notícia iminente', 'Erro no indicador'], a: 0 },
  { s: '2.4', q: 'Os últimos 5 True Ranges foram 12, 10, 14, 8 e 16 ticks. Qual o ATR(5) em ticks?', n: 12, t: 0 },
  { s: '2.4', q: 'Candle com máxima 5.012 e mínima 5.006; o fechamento anterior foi 5.000. Qual o True Range?', n: 12, t: 0, e: 'Maior entre 6, |5.012 − 5.000| = 12 e |5.006 − 5.000| = 6 → 12.' },
  { s: '2.4', q: 'A volatilidade dobrou e o seu stop em pontos também. Para manter o mesmo risco em dólares, o que fazer com o número de contratos?', o: ['Reduzir pela metade', 'Dobrar', 'Manter', 'Parar de usar stop'], a: 0 },
  { s: '2.5', q: 'O ES abre com gap acima do PDH, rompe o opening range para cima, a VWAP inclina e cada recuo para na EMA 20. Que setup EVITAR?', o: ['Vender falsos rompimentos de topo (operar contra a tendência)', 'Pullback na VWAP/EMA 20', 'Rompimento e reteste', 'Nenhum: todos valem'], a: 0 },
  { s: '2.5', q: 'Em um dia de rotação, o que costuma destruir o trader?', o: ['Comprar rompimentos e vender rompimentos (o mercado serra)', 'Comprar suporte e vender resistência', 'Operar pouco', 'Usar stop'], a: 0 },
  { s: '2.6', q: 'NQ: entrada 18.055,00, stop 18.029,50, alvo 18.120,00. Qual a relação risco/retorno (alvo ÷ risco)?', n: 2.55, t: 0.03, e: 'Risco 25,5 pts; ganho 65 pts; 65 ÷ 25,5 ≈ 2,55.' },
  { s: '2.6', q: 'Opening range do ES: máxima 5.010,00 e mínima 4.998,00. Entrada 5.010,25 e stop no meio do OR (5.004,00). Com risco de US$ 200, quantos MES?', n: 6, t: 0, e: 'Risco 6,25 pts × US$ 5 = 31,25 por MES → 200 ÷ 31,25 = 6,4 → 6.' },
  { s: '2.6', q: 'Falso rompimento: entrada vendida 5.037,00, stop 5.042,50, alvo na VWAP 5.028,00. Qual o R:R?', n: 1.64, t: 0.02 },
  { s: '2.6', q: 'Qual destes itens NÃO faz parte da definição completa de um setup?', o: ['A opinião de outros traders sobre o dia', 'Contexto', 'Stop no ponto onde a ideia está errada', 'Tamanho calculado pelo risco'], a: 0 },
  { s: '2.7', q: 'Taxa de acerto 45%, ganho médio 2R, perda média 1R. Qual a expectativa por operação (em R)?', n: 0.35, t: 0.005, u: 'R', e: '0,45 × 2 − 0,55 × 1 = 0,35R.' },
  { s: '2.7', q: 'Com payoff de 1,5, qual a taxa de acerto mínima (em %) para não perder dinheiro, sem custos?', n: 40, t: 0.1, u: '%', e: '1 ÷ (1 + 1,5) = 0,40.' },
  { s: '2.7', q: '40 ganhos de US$ 300 em média e 60 perdas de US$ 150. Qual o profit factor?', n: 1.33, t: 0.01, e: '12.000 ÷ 9.000 = 1,33.' },
  { s: '2.7', q: 'Qual estratégia tem MAIOR expectativa?', o: ['WR 38%, ganho 2,2R, perda 1R', 'WR 65%, ganho 0,8R, perda 1R', 'WR 55%, ganho 1R, perda 1,2R', 'São todas iguais'], a: 0, e: 'B: +0,216R; A: +0,17R; C: +0,01R. A de maior acerto é a pior.' },
  { s: '2.7', q: 'Com 40% de acerto, qual a probabilidade (em %) de perder as PRÓXIMAS 5 operações seguidas?', n: 7.78, t: 0.1, u: '%', e: '0,6⁵ ≈ 7,8%. Mas em 100 trades a chance de ver alguma sequência de 5 perdas é ≈ 98%.' },
  { s: '2.7', q: 'Expectativa de +0,25R e risco de US$ 200 por trade. Quantas operações, em média, para lucrar US$ 3.000?', n: 60, t: 0 },
  { s: '2.7', q: 'Resultados em R: +2, −1, −1, +2, −1, −1, −1, −1, +3, −1, +2, +2. Qual o drawdown máximo da curva (em R)?', n: 4, t: 0, u: 'R', e: 'Curva: 2,1,0,2,1,0,−1,−2,1,0,2,4. Do pico 2 ao vale −2 = 4R.' },
  { s: '2.8', q: 'Qual o melhor teste para saber se seu plano de trading está bom o suficiente?', o: ['Outra pessoa conseguiria operar exatamente como você apenas lendo-o', 'Ele deu lucro na última semana', 'Ele é longo', 'Ele usa muitos indicadores'], a: 0 },
  { s: '2.9', q: 'Como evitar a superotimização no backtest?', o: ['Definir regras, testar num período e validar em outro período sem mudar nada', 'Ajustar as regras até o resultado ficar perfeito', 'Testar só os dias bons', 'Usar mais indicadores'], a: 0 },
  { s: '2.9', q: 'Qual a amostra mínima recomendada de operações de um mesmo setup no backtest?', n: 100, t: 0 },
  { s: '2.10', q: 'Diário: 15 operações "fora do plano", com 5 ganhos de 1R e 10 perdas de 1,4R. Resultado total em R?', n: -9, t: 0.01, u: 'R' },
  { s: '2.11', q: 'Um trade seguiu o plano à risca e deu stop. Como avaliá-lo?', o: ['Bom trade: a execução foi correta', 'Mau trade: perdeu dinheiro', 'Depende do dia', 'Deve-se mudar o plano imediatamente'], a: 0 },
  { s: '2.11', q: 'Qual o antídoto mais concreto para o revenge trading?', o: ['Regra escrita de pausa após stops (ex.: 5–10 min após um stop, 30 min após dois)', 'Aumentar a mão para recuperar logo', 'Operar mais rápido', 'Tirar o stop'], a: 0 },
  { s: '2.3', q: 'Três candles: preço típico 100 com volume 100, 102 com volume 300 e 101 com volume 100. Qual a VWAP?', n: 101.4, t: 0.01, e: '(100×100 + 102×300 + 101×100) ÷ 500 = 101,4.' },
  { s: '2.6', q: 'No setup de pullback, o stop lógico fica maior que 1,5 ATR. Pela regra do curso:', o: ['Não opere esse trade', 'Opere com stop menor que o lógico', 'Opere com o dobro de contratos', 'Opere sem stop'], a: 0 },
  { s: '2.11', q: 'Um trade fora do plano deu lucro. Como avaliá-lo no diário?', o: ['Como trade ruim: a execução foi ruim, o lucro foi acaso', 'Como trade excelente', 'Não registrar', 'Como prova de que o plano está errado'], a: 0 },
];

const N3 = [
  { s: '3.1', q: 'Compradores agridem milhares de contratos em 5.020,00, mas o preço não passa desse nível. Como se chama isso?', o: ['Absorção', 'Exaustão', 'Desequilíbrio', 'Spoofing'], a: 0 },
  { s: '3.1', q: 'O preço faz nova máxima, mas o delta acumulado não acompanha. Isso sugere:', o: ['Movimento enfraquecido (compradores menos agressivos)', 'Tendência mais forte', 'Notícia saindo', 'Nada relevante'], a: 0 },
  { s: '3.1', q: 'Qual o papel correto do fluxo de ordens no processo de decisão?', o: ['Refinar o timing depois de contexto e nível definidos', 'Substituir a análise de contexto', 'Prever notícias', 'Definir o tamanho da posição'], a: 0 },
  { s: '3.2', q: 'O que é o POC no perfil de volume?', o: ['O preço com maior volume negociado', 'O preço de abertura', 'A máxima do dia', 'O preço médio ponderado'], a: 0 },
  { s: '3.2', q: 'A área de valor (Value Area) concentra aproximadamente que porcentagem do volume?', n: 70, t: 0, u: '%' },
  { s: '3.2', q: 'Como o preço tende a se comportar em um LVN (nó de baixo volume)?', o: ['Atravessa rápido; o nível funciona como suporte/resistência', 'Lateraliza por horas', 'Sempre reverte', 'Fica parado'], a: 0 },
  { s: '3.2', q: 'A "regra dos 80%" diz que, se o preço abre fora da área de valor, volta para dentro e é aceito por 2 períodos de 30 min, ele tende a:', o: ['Atravessar a área de valor até o outro extremo', 'Voltar para fora imediatamente', 'Parar no POC para sempre', 'Fazer um gap'], a: 0, e: 'É uma heurística tradicional: teste antes de usar.' },
  { s: '3.3', q: 'Em dezembro, o CPI sai às 8:30 ET. Que horas são em Brasília?', o: ['10:30', '9:30', '8:30', '11:30'], a: 0 },
  { s: '3.3', q: 'A que horas (ET) costuma sair a decisão do FOMC?', o: ['14:00', '8:30', '10:00', '16:00'], a: 0 },
  { s: '3.3', q: 'Boa prática em conta de mesa diante de uma notícia de alto impacto:', o: ['Estar zerado alguns minutos antes e esperar 5–15 min após', 'Entrar 1 segundo antes para pegar o movimento', 'Manter posição com stop largo', 'Dobrar a posição'], a: 0 },
  { s: '3.4', q: 'Drawdown de US$ 2.000 e risco de US$ 250 por trade. Quantas "vidas"?', n: 8, t: 0 },
  { s: '3.4', q: 'Meta de US$ 3.000, expectativa de +0,3R e risco de US$ 250. Quantos trades em média para bater a meta?', n: 40, t: 0 },
  { s: '3.4', q: 'Expectativa ZERO, drawdown estático de 2.500 e meta de 3.000. Probabilidade aproximada de aprovação (em %)?', n: 45.45, t: 0.6, u: '%', e: '2.500 ÷ (2.500 + 3.000) ≈ 45%. Com trailing e custos, bem menos.' },
  { s: '3.4', q: 'Você perdeu 45% do drawdown da avaliação. Em que "modo" deve operar?', o: ['Defesa: metade do risco-base, só o melhor setup', 'Normal', 'Agressivo para recuperar', 'Fechamento'], a: 0 },
  { s: '3.4', q: 'O que acontece no longo prazo com quem usa martingale (dobrar a mão após cada perda)?', o: ['Quebra: uma sequência de perdas normal destrói a conta', 'Lucra sempre', 'Fica no zero a zero', 'Só funciona em dias de tendência'], a: 0 },
  { s: '3.5', q: 'Na simulação do curso (WR 45%, payoff 2), dobrar o risco de 250 para 500 fez a aprovação cair de ~86% para:', o: ['~67%', '~80%', '~95%', '~40%'], a: 0 },
  { s: '3.6', q: 'Regra de consistência de 30% e melhor dia de +1.500. Qual o lucro total mínimo exigido?', n: 5000, t: 0, u: 'US$' },
  { s: '3.6', q: 'Regra de consistência de 40% e melhor dia de +1.800. Qual o lucro total mínimo?', n: 4500, t: 0, u: 'US$' },
  { s: '3.7', q: 'Saldo 54.100, saldo mínimo após saque 52.500, divisão 90/10. Quanto você RECEBE?', n: 1440, t: 0, u: 'US$', e: 'Saque de 1.600 × 0,9 = 1.440.' },
  { s: '3.7', q: 'Por que operar 5 contas financiadas com copiador não diversifica o risco?', o: ['Todas fazem os mesmos trades: o risco é totalmente correlacionado', 'Porque as mesas proíbem', 'Porque as comissões somam', 'Diversifica, sim'], a: 0 },
  { s: '3.8', q: 'Kelly com WR 52% e payoff 1,3: qual f* (em %)?', n: 15.08, t: 0.3, u: '%', e: '0,52 − 0,48 ÷ 1,3 ≈ 0,151.' },
  { s: '3.8', q: '90% dos seus trades vencedores nunca andaram mais que 5 pontos contra, e seu stop é de 10. Que hipótese testar?', o: ['Stop menor (mudando uma variável por vez e validando em dados novos)', 'Stop maior', 'Tirar o stop', 'Mudar de setup imediatamente'], a: 0 },
  { s: '3.9', q: 'Você percebe sinais de tilt (coração acelerado, vontade de "dar o troco"). Primeira ação?', o: ['Tirar a mão do mouse, deixar o bracket trabalhar ou zerar, e levantar', 'Entrar rápido no próximo setup', 'Aumentar o tamanho', 'Mover o stop'], a: 0 },
  { s: '3.10', q: 'Qual destes é um dos erros que mais quebram contas?', o: ['Comprar várias avaliações ao mesmo tempo para "aumentar as chances"', 'Ter um diário de trading', 'Operar só no horário da abertura', 'Usar micros'], a: 0 },
  { s: '3.3', q: 'Sua mesa proíbe operar de 3 minutos antes a 3 minutos depois de notícias. CPI às 8:30 ET. Até que horário você pode manter uma posição aberta?', o: ['Até 8:26 (antes das 8:27)', 'Até 8:30', 'Até 8:33', 'Pode manter, só não pode abrir'], a: 0, e: 'A janela começa às 8:27; zere antes disso. O curso recomenda estar zerado de 2 a 5 minutos antes, ou mais, se a regra exigir.' },
  { s: '3.4', q: 'Na comparação de políticas de risco, por que o martingale aprova rápido algumas vezes e reprova muito mais vezes?', o: ['Porque dobra o risco nas sequências de perdas, que são normais, e consome o drawdown', 'Porque muda a taxa de acerto', 'Porque a mesa proíbe', 'Porque diminui o payoff'], a: 0 },
  { s: '3.4', q: 'Você está a menos de 2R da meta. Qual o modo de operação?', o: ['Fechamento: risco suficiente para fechar a meta em 1 a 2 trades, sem aumentar', 'Dobrar a mão para terminar hoje', 'Parar de operar para sempre', 'Defesa com 25% do risco'], a: 0 },
  { s: '3.6', q: 'Regra de consistência de 40% e meta de 3.000. Qual o stop de ganho diário que evita a violação (aprox.)?', o: ['Em torno de 1.100 a 1.200', '3.000', '2.000', 'Não precisa de stop de ganho'], a: 0, e: '40% de 3.000 = 1.200; com margem, ~1.100.' },
  { s: '3.7', q: 'Na conta financiada, o que importa mais?', o: ['Não perder a conta e sacar com regularidade', 'Bater uma meta o mais rápido possível', 'Aumentar a mão a cada saque', 'Operar todas as notícias'], a: 0 },
  { s: '3.8', q: 'Muitos trades perdedores chegaram a +1R antes de virar stop. Que hipótese testar?', o: ['Parcial ou stop no zero após +1R', 'Stop maior', 'Mais contratos', 'Remover o alvo'], a: 0 },
  { s: '3.8', q: 'Kelly com WR 45% e payoff 2 dá 17,5%. Com amostra pequena, a WR verdadeira pode ser bem menor. Por isso, profissionais usam:', o: ['Frações de Kelly (1/4 a 1/8)', 'Kelly integral', 'O dobro do Kelly', 'Kelly só em dias de tendência'], a: 0 },
  { s: '3.9', q: 'Pela nota de processo da aula, quanto valem "operei só setups do plano" e "respeitei tamanho e stops", somados?', n: 6, t: 0, e: '3 + 3 = 6 dos 10 pontos.' },
];

const PROVA = [
  { q: 'Quanto vale 1 ponto do MNQ (US$)?', n: 2, t: 0, u: 'US$' },
  { q: 'Você vende 5 MES a 5.120,00 e recompra a 5.113,25. Resultado?', n: 168.75, t: 0.01, u: 'US$' },
  { q: 'Você compra 4 WIN a 131.250 com stop em 131.000. Quanto está em risco?', n: 200, t: 0, u: 'R$' },
  { q: 'Risco máximo de US$ 180, stop de 7 pontos no S&P. Quantos MES?', n: 5, t: 0 },
  { q: 'Que ordem usar como stop loss de proteção?', o: ['Stop a mercado', 'Stop limitada', 'Limitada', 'Nenhuma: stop mental'], a: 0 },
  { q: 'Conta de 100.000, trailing EOD de 3.000 com trava em 100.000. Fechamentos: 101.200; 100.600; 102.500. Piso ao fim do dia 3?', n: 99500, t: 0, u: 'US$' },
  { q: 'Mesma conta: no dia 4 fecha em 104.000. Qual o espaço até o piso?', n: 4000, t: 0, u: 'US$', e: 'O piso trava em 100.000: 104.000 − 100.000.' },
  { q: 'Trailing intradiário de 2.000, saldo 50.000. Um trade chega a +700 aberto e fecha +100. Novo piso?', n: 48700, t: 0, u: 'US$' },
  { q: 'Expectativa com WR 50%, ganho médio 1,6R, perda média 1R (em R)?', n: 0.3, t: 0.005, u: 'R' },
  { q: 'Taxa de acerto de equilíbrio para payoff 1,2 (em %)?', n: 45.45, t: 0.2, u: '%' },
  { q: '27 ganhos de 1,7R e 33 perdas de 1R. Profit factor?', n: 1.39, t: 0.01 },
  { q: 'Estratégia com 70% de acerto, ganho médio 0,4R e perda média 1R. O que se pode afirmar?', o: ['Expectativa negativa (−0,02R), apesar do alto acerto', 'É excelente pela alta taxa de acerto', 'Expectativa de +0,4R', 'É neutra'], a: 0 },
  { q: 'WR de 45%, 250 operações. Chance de ter ao menos uma sequência de 6+ perdas seguidas:', o: ['≈ 96%', '≈ 2%', '≈ 30%', '≈ 50%'], a: 0 },
  { q: 'Qual é característica de um dia de TENDÊNCIA?', o: ['VWAP inclinada com o preço de um lado só', 'VWAP plana cruzada várias vezes', 'Médias entrelaçadas', 'Abertura dentro da faixa anterior e sombras longas'], a: 0 },
  { q: 'No pullback na VWAP em tendência de alta, onde fica o stop?', o: ['Abaixo do fundo do recuo, com buffer', 'Exatamente na VWAP', 'Abaixo da mínima do dia anterior, sempre', 'Não se usa stop'], a: 0 },
  { q: 'Por que o falso rompimento é um sinal útil?', o: ['Mostra falta de interesse nos novos preços e deixa traders presos do lado errado', 'Porque sempre vira tendência', 'Porque acontece só em notícias', 'Porque o volume é sempre alto'], a: 0 },
  { q: 'VWAP: preço típico 50 com volume 200; 52 com 300; 51 com 500.', n: 51.1, t: 0.01 },
  { q: 'Drawdown de 2.500 e risco de 300 por trade. Quantas vidas (uma casa decimal)?', n: 8.3, t: 0.05 },
  { q: 'Expectativa zero, drawdown estático de 2.000 e meta de 2.000. Probabilidade aproximada de aprovação (%)?', n: 50, t: 0.5, u: '%' },
  { q: 'Regra de consistência de 40%, maior dia = +1.400. Lucro total mínimo?', n: 3500, t: 0, u: 'US$' },
  { q: 'Em julho, a que horas de Brasília sai um dado americano das 8:30 ET?', o: ['9:30', '10:30', '8:30', '11:30'], a: 0 },
  { q: 'Absorção em um nível-chave sugere:', o: ['Que o movimento está sendo contido por ordens passivas grandes', 'Que o preço vai romper com força', 'Que não há liquidez', 'Que a notícia saiu'], a: 0 },
  { q: 'A "regra dos 80%" do Market Profile deve ser:', o: ['Testada no seu mercado antes de ser usada', 'Usada sempre, é garantida', 'Ignorada, nunca funciona', 'Usada só em notícias'], a: 0 },
  { q: 'Cinco contas financiadas com copiador de ordens:', o: ['Multiplicam o tamanho, não diversificam', 'Diversificam o risco', 'Eliminam o drawdown', 'Reduzem a variância'], a: 0 },
  { q: 'Qual item NÃO é necessário num plano de trading?', o: ['Previsão do preço de fechamento do dia', 'Setups com regras completas', 'Risco por trade', 'Limites diários'], a: 0 }
];

const tag = (arr, p) => arr.map((q, i) => ({ ...q, id: p + i }));
TP.Q = { 1: tag(N1, 'n1-'), 2: tag(N2, 'n2-'), 3: tag(N3, 'n3-'), prova: tag(PROVA, 'pf-') };
TP.Qall = [...TP.Q[1], ...TP.Q[2], ...TP.Q[3]];

// ---------- gerador infinito de exercícios de cálculo ----------
const C = [
  { k: 'MES', pv: 5, tick: 0.25, px: [4800, 6200], cur: 'US$' },
  { k: 'ES', pv: 50, tick: 0.25, px: [4800, 6200], cur: 'US$' },
  { k: 'MNQ', pv: 2, tick: 0.25, px: [17000, 22000], cur: 'US$' },
  { k: 'NQ', pv: 20, tick: 0.25, px: [17000, 22000], cur: 'US$' },
  { k: 'WIN', pv: 0.2, tick: 5, px: [120000, 140000], cur: 'R$' },
  { k: 'WDO', pv: 10, tick: 0.5, px: [4900, 6100], cur: 'R$' },
  { k: 'MCL', pv: 100, tick: 0.01, px: [60, 85], cur: 'US$' },
  { k: 'MGC', pv: 10, tick: 0.1, px: [2300, 2800], cur: 'US$' }
];
const snap = (v, t) => Math.round(v / t) * t;
const dec = t => (String(t).split('.')[1] || '').length;
const fp = (v, t) => TP.fmt(v, dec(t));
const r2 = v => Math.round(v * 100) / 100;

TP.drills = {
  pnl: { name: 'Resultado da operação', gen() {
    const c = TP.pick(C), q = TP.ri(1, c.k.length > 2 && c.k[0] === 'M' ? 10 : 4), long = Math.random() < .5;
    const e = snap(TP.rnd(...c.px), c.tick), mv = snap(TP.rnd(-1, 1) * (c.k === 'WIN' ? 600 : c.k === 'MCL' ? 0.8 : c.k === 'MGC' ? 15 : c.k === 'WDO' ? 20 : c.k.includes('NQ') ? 60 : 15), c.tick) || c.tick * 4;
    const x = e + mv, res = r2((long ? x - e : e - x) * c.pv * q);
    return { q: `${long ? 'Compra' : 'Venda'} de ${q} ${c.k} a ${fp(e, c.tick)} e ${long ? 'venda' : 'recompra'} a ${fp(x, c.tick)}. Qual o resultado em ${c.cur}?`, n: res, t: 0.01, u: c.cur,
      e: `Valor do ponto do ${c.k}: ${c.cur} ${TP.fmt(c.pv)}.\n${long ? 'Comprado: saída − entrada' : 'Vendido: entrada − saída'} = ${fp(long ? x - e : e - x, c.tick)} pontos.\n${fp(long ? x - e : e - x, c.tick)} × ${TP.fmt(c.pv)} × ${q} = ${c.cur} ${TP.fmt(res)}.` };
  } },
  size: { name: 'Tamanho da posição', gen() {
    const c = TP.pick(C.filter(x => x.k !== 'ES' && x.k !== 'NQ')), risk = TP.pick(c.cur === 'R$' ? [150, 200, 250, 300, 400, 500] : [100, 125, 150, 200, 250, 300, 400]);
    const stopT = TP.ri(c.k === 'WIN' ? 20 : c.k === 'MCL' ? 10 : 8, c.k === 'WIN' ? 80 : c.k === 'MCL' ? 40 : 60), stop = r2(stopT * c.tick);
    const per = stop * c.pv, n = Math.floor(risk / per + 1e-9);
    return { q: `Risco máximo de ${c.cur} ${risk}. Stop de ${fp(stop, c.tick)} pontos no ${c.k}. Quantos contratos você pode operar?`, n, t: 0,
      e: `Risco por contrato = ${fp(stop, c.tick)} × ${TP.fmt(c.pv)} = ${c.cur} ${TP.fmt(per)}.\n${risk} ÷ ${TP.fmt(per)} = ${TP.fmt(risk / per)} → arredonde para baixo: ${n}.${n === 0 ? '\nResposta 0: não cabe nem 1 contrato. Use um stop menor (se tecnicamente válido) ou não opere.' : ''}` };
  } },
  rmult: { name: 'Resultado em R', gen() {
    const risk = TP.pick([100, 120, 150, 180, 200, 250, 300]), m = TP.pick([-1.5, -1.2, -1, -0.5, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]);
    const v = r2(risk * m);
    return { q: `Você arriscou US$ ${risk} e o resultado foi ${v < 0 ? 'uma perda' : 'um ganho'} de US$ ${TP.fmt(Math.abs(v))}. Quantos R?`, n: m, t: 0.01, u: 'R', e: `${TP.fmt(v)} ÷ ${risk} = ${TP.fmt(m)}R.` };
  } },
  exp: { name: 'Expectativa', gen() {
    const wr = TP.ri(30, 65) / 100, w = TP.pick([0.8, 1, 1.2, 1.5, 1.8, 2, 2.5, 3]), l = TP.pick([1, 1, 1, 1.2]);
    const e = r2(wr * w - (1 - wr) * l);
    return { q: `Taxa de acerto ${Math.round(wr * 100)}%, ganho médio ${TP.fmt(w, 1)}R, perda média ${TP.fmt(l, 1)}R. Qual a expectativa por trade (em R, 2 casas)?`, n: e, t: 0.011, u: 'R',
      e: `E = ${TP.fmt(wr)} × ${TP.fmt(w, 1)} − ${TP.fmt(1 - wr)} × ${TP.fmt(l, 1)} = ${TP.fmt(e)}R. ${e > 0 ? 'Positiva.' : 'Negativa ou nula: não opere isso.'}` };
  } },
  be: { name: 'Acerto de equilíbrio', gen() {
    const p = TP.pick([0.5, 0.8, 1, 1.2, 1.5, 2, 2.5, 3, 4]), v = r2(100 / (1 + p));
    return { q: `Com payoff de ${TP.fmt(p, 1)} : 1, qual a taxa de acerto mínima (em %) para não perder, sem custos?`, n: v, t: 0.15, u: '%', e: `1 ÷ (1 + ${TP.fmt(p, 1)}) = ${TP.fmt(v)}%.` };
  } },
  eod: { name: 'Piso do trailing EOD', gen() {
    const start = TP.pick([25000, 50000, 100000, 150000]), dd = { 25000: 1500, 50000: 2000, 100000: 3000, 150000: 4500 }[start];
    let bal = start, peak = start, floor = start - dd; const closes = [];
    for (let i = 0; i < 4; i++) { bal += TP.ri(-6, 9) * 100; closes.push(bal); }
    for (const c of closes) if (c > peak) { peak = c; floor = Math.min(Math.max(floor, peak - dd), start); }
    return { q: `Conta de ${TP.fmt0(start)}, trailing de fim de dia de ${TP.fmt0(dd)}, travando em ${TP.fmt0(start)}.\nFechamentos: ${closes.map(TP.fmt0).join(' → ')}.\nOnde está o piso ao fim do último dia?`, n: floor, t: 0, u: 'US$',
      e: `O piso acompanha o MAIOR fechamento (${TP.fmt0(peak)}) menos ${TP.fmt0(dd)}, sem passar de ${TP.fmt0(start)}: ${TP.fmt0(floor)}.` };
  } },
  cons: { name: 'Regra de consistência', gen() {
    const pc = TP.pick([20, 25, 30, 35, 40, 50]), best = TP.ri(6, 25) * 100, v = r2(best / (pc / 100));
    return { q: `Regra de consistência de ${pc}% e seu melhor dia foi +${TP.fmt0(best)}. Qual o lucro total mínimo exigido?`, n: v, t: 1, u: 'US$', e: `${TP.fmt0(best)} ÷ ${pc / 100} = ${TP.fmt(v)}.` };
  } },
  hora: { name: 'Fuso NY → Brasília', gen() {
    const months = ['janeiro', 'fevereiro', 'março (fim do mês)', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro (fim do mês)', 'dezembro'];
    const mi = TP.ri(0, 11), dst = mi >= 2 && mi <= 9;
    const ev = TP.pick([['abertura de NY', 9, 30], ['CPI/payroll', 8, 30], ['decisão do FOMC', 14, 0], ['ISM', 10, 0], ['fechamento de NY', 16, 0]]);
    const h = ev[1] + (dst ? 1 : 2);
    return { q: `Em ${months[mi]}, a que horas de Brasília acontece: ${ev[0]} (${ev[1]}:${String(ev[2]).padStart(2, '0')} ET)?\nResponda no formato h,mm (ex.: 10,30).`, n: h + ev[2] / 100, t: 0.001,
      e: `${dst ? 'Horário de verão nos EUA: Brasília = ET + 1h' : 'Horário padrão nos EUA: Brasília = ET + 2h'} → ${h}:${String(ev[2]).padStart(2, '0')}.` };
  } },
  vidas: { name: 'Vidas e trades até a meta', gen() {
    const dd = TP.pick([1500, 2000, 2500, 3000]), risk = TP.pick([100, 125, 150, 200, 250, 300]);
    if (Math.random() < .5) { const v = Math.floor(dd / risk); return { q: `Drawdown de ${TP.fmt0(dd)} e risco de ${risk} por trade. Quantas perdas completas seguidas você aguenta antes de tocar o piso?`, n: v, t: 0, e: `${dd} ÷ ${risk} = ${TP.fmt(dd / risk)} → ${v} perdas completas.${v < 8 ? ' Menos de 8 vidas: risco alto demais.' : ''}` }; }
    const e = TP.pick([0.15, 0.2, 0.25, 0.3, 0.4]), meta = TP.pick([1500, 2500, 3000, 6000]), v = Math.ceil(meta / (e * risk));
    return { q: `Meta de ${TP.fmt0(meta)}, expectativa de +${TP.fmt(e)}R e risco de ${risk}. Quantos trades, em média, até a meta (arredonde para cima)?`, n: v, t: 0, e: `${TP.fmt(e)} × ${risk} = ${TP.fmt(e * risk)} por trade → ${meta} ÷ ${TP.fmt(e * risk)} = ${TP.fmt(meta / (e * risk))} → ${v}.` };
  } }
};
})();
