# Futebol: previsão do movimento das odds (Over/Under 2,5)

Teste histórico, sem dinheiro real. Não é recomendação de aposta.

```bash
pip install -r futebol/requirements.txt
python3 futebol/baixar.py                    # baixa 22 ligas (grátis, sem chave)
python3 futebol/testar.py --comissao 0.05    # relatório completo
python3 -m unittest discover -s futebol      # verificações
```

- `modelo.py`: junta mercado, gols, chutes, descanso e movimentos anteriores; treina só em temporadas passadas.
- `testar.py`: mede acerto, trading na bolsa e aposta segurada até o fim.

## Resultado (28/12/2026, 41.541 jogos de 2021/22 a 2026/27)

| Pergunta | Resposta |
|---|---|
| Dá para prever a direção da odd? | Sim, um pouco: 62,5% de acerto (57,4% na temporada atual) |
| Dá lucro no trading na bolsa? | **Não**: -0,49% ±0,39 por entrada, corte de 2%, comissão de 5% |
| E apostar na melhor odd do mercado? | +7,5% ±4,2 no papel (2.767 entradas), mas veja os limites |

## Limites
- A "melhor odd" (`Max`) é a maior entre várias casas. O arquivo não diz qual casa era, nem se aceitaria a aposta.
- As oportunidades caíram de 1.145 (2021/22) para 75 (2025/26).
- Foram testados vários cortes e casas; parte de qualquer resultado bom pode ser acaso.
- O arquivo não informa o volume disponível na bolsa. A saída do trade foi simulada apostando no lado contrário.
