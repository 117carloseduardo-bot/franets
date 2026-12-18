# Curso de Trading para Mesas Proprietárias

Material completo para aprender a operar do zero com foco em mesas proprietárias (prop firms): teoria e exercícios em três níveis, com gabaritos comentados.

- **[curso-trading-mesa-proprietaria.md](curso-trading-mesa-proprietaria.md)**: o curso completo (Níveis 1, 2 e 3, apêndices e prova final).
- **[ferramentas/simulador_avaliacao.py](ferramentas/simulador_avaliacao.py)**: simulador de Monte Carlo de avaliações (Nível 3, seção 3.5). Só precisa de Python 3:

```bash
python3 ferramentas/simulador_avaliacao.py --wr 0.45 --rr 2 --risco 250 --meta 3000 --dd 2000 --tipo eod
```

Material educacional, não é recomendação de investimento.

## Aplicativo interativo

A pasta **[app/](app/)** tem a versão interativa do curso (abra `app/index.html` no navegador, sem instalar nada):

- aulas com teste rápido no fim de cada uma e progresso salvo;
- 105 questões com correção e explicação, mais um treino de cálculos gerados na hora;
- pregão simulado: dias de mercado gerados candle a candle, operados numa conta de avaliação com regras reais;
- laboratório de risco (tamanho de posição, drawdown visual, expectativa e sequências, Monte Carlo);
- 27 ferramentas dentro das aulas: livro de ofertas, footprint, perfil de volume, treinos de tipo de dia e de "segura ou rompe", comparador de políticas de risco, Kelly, consistência, conta financiada, jogo de decisões sob pressão e outras;
- flashcards do glossário, diário de trades com estatísticas (incluindo MAE/MFE), "Meu plano" com verificação automática e prova final cronometrada.

Depois de editar o curso em Markdown, rode `python3 app/build.py` para atualizar o app.
