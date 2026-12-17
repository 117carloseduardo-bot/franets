#!/usr/bin/env python3
"""
Simulador Monte Carlo de avaliação de mesa proprietária.

Simula milhares de tentativas de passar em uma avaliação, usando:
  - taxa de acerto (win rate) e relação risco/retorno (payoff) da sua estratégia
  - risco por trade em dólares (ou reais)
  - meta de lucro, drawdown máximo (estático ou trailing de fim de dia)
  - limite de perda diária e número máximo de trades por dia

Uso (exemplos):
  python3 simulador_avaliacao.py
  python3 simulador_avaliacao.py --wr 0.45 --rr 2 --risco 250
  python3 simulador_avaliacao.py --wr 0.55 --rr 1 --risco 400 --dd 2000 --meta 3000 --tipo eod

Somente biblioteca padrão do Python. Os resultados são estatísticos:
eles NÃO garantem nada sobre o futuro, apenas mostram o que a sua
matemática (se for verdadeira) tende a produzir.
"""
import argparse
import random
import statistics


def simular_uma(wr, rr, risco, meta, dd, tipo, perda_diaria, trades_dia,
                dias_max, custo, trava_no_inicial, rng):
    saldo = 0.0            # lucro acumulado em relação ao saldo inicial
    pico_fechamento = 0.0  # maior saldo de fechamento (para trailing EOD)
    piso = -dd             # nível que NÃO pode ser tocado
    trades = 0
    for dia in range(1, dias_max + 1):
        resultado_dia = 0.0
        for _ in range(trades_dia):
            # para de operar no dia se o próximo stop estouraria o limite diário
            if perda_diaria and (resultado_dia - risco) < -perda_diaria:
                break
            if rng.random() < wr:
                r = risco * rr
            else:
                r = -risco
            r -= custo
            saldo += r
            resultado_dia += r
            trades += 1
            if saldo <= piso:
                return "reprovou", dia, trades
            if saldo >= meta:
                return "aprovou", dia, trades
        # fim do dia: atualiza trailing EOD
        if tipo == "eod" and saldo > pico_fechamento:
            pico_fechamento = saldo
            novo_piso = pico_fechamento - dd
            if trava_no_inicial:
                novo_piso = min(novo_piso, 0.0)
            piso = max(piso, novo_piso)
    return "sem_resultado", dias_max, trades


def main():
    p = argparse.ArgumentParser(description=__doc__,
                                formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--wr", type=float, default=0.45, help="taxa de acerto (0 a 1)")
    p.add_argument("--rr", type=float, default=2.0, help="ganho médio / perda média")
    p.add_argument("--risco", type=float, default=250, help="risco por trade")
    p.add_argument("--meta", type=float, default=3000, help="meta de lucro")
    p.add_argument("--dd", type=float, default=2000, help="drawdown máximo")
    p.add_argument("--tipo", choices=["estatico", "eod"], default="eod",
                   help="tipo de drawdown")
    p.add_argument("--perda-diaria", type=float, default=1000,
                   help="limite de perda diária (0 = sem limite)")
    p.add_argument("--trades-dia", type=int, default=3, help="máximo de trades por dia")
    p.add_argument("--dias", type=int, default=60, help="máximo de dias de tentativa")
    p.add_argument("--custo", type=float, default=0.0,
                   help="custo por trade (comissão + slippage)")
    p.add_argument("--sem-trava", action="store_true",
                   help="trailing NÃO para no saldo inicial")
    p.add_argument("--n", type=int, default=20000, help="número de simulações")
    p.add_argument("--seed", type=int, default=42)
    a = p.parse_args()

    rng = random.Random(a.seed)
    res = {"aprovou": [], "reprovou": [], "sem_resultado": []}
    for _ in range(a.n):
        status, dias, trades = simular_uma(
            a.wr, a.rr, a.risco, a.meta, a.dd, a.tipo, a.perda_diaria,
            a.trades_dia, a.dias, a.custo, not a.sem_trava, rng)
        res[status].append((dias, trades))

    exp_r = a.wr * a.rr - (1 - a.wr)
    print("=" * 60)
    print("SIMULADOR DE AVALIAÇÃO — MESA PROPRIETÁRIA")
    print("=" * 60)
    print(f"Win rate: {a.wr:.0%} | Payoff: {a.rr} | Expectativa: {exp_r:+.2f} R por trade")
    print(f"Risco/trade: {a.risco:.0f} | Meta: {a.meta:.0f} | Drawdown: {a.dd:.0f} ({a.tipo})")
    print(f"Perda diária máx: {a.perda_diaria:.0f} | Trades/dia: {a.trades_dia} | Dias máx: {a.dias}")
    print("-" * 60)
    for k, nome in [("aprovou", "Aprovado"), ("reprovou", "Reprovado"),
                    ("sem_resultado", "Não terminou no prazo")]:
        v = res[k]
        pct = len(v) / a.n
        linha = f"{nome:<24}{pct:7.1%}"
        if v:
            linha += (f"   | dias (mediana): {statistics.median(d for d, _ in v):.0f}"
                      f" | trades (mediana): {statistics.median(t for _, t in v):.0f}")
        print(linha)
    print("=" * 60)


if __name__ == "__main__":
    main()
