"""Teste histórico: dá para prever o movimento da odd? Dá lucro depois dos custos?

Uso: python3 futebol/testar.py [--comissao 0.05]
As regras (cortes de 0%, 2% e 5%) foram fixadas antes de ver os resultados.
"""
import argparse

import numpy as np

from modelo import GRANDES, carregar, logit, lucro_trade, preparar, prever

TESTE = ["2122", "2223", "2324", "2425", "2526", "2627"]
CORTES = [0.0, 0.02, 0.05]


def media_erro(x, grupos):
    """Média e margem de 95%, tratando jogos do mesmo dia como ligados entre si."""
    x = np.asarray(x, float)
    _, g = np.unique(np.asarray(grupos), return_inverse=True)
    m = x.mean()
    return m, 1.96 * np.sqrt((np.bincount(g, x - m) ** 2).sum()) / len(x)


def linha(nome, x, dias, extra=""):
    if len(x) < 30:
        print(f"  {nome:<34} {len(x):>6} entradas (poucas para concluir)")
        return
    m, e = media_erro(x, dias)
    print(f"  {nome:<34} {len(x):>6} entradas  {100*m:+6.2f}% ±{100*e:.2f}  {extra}")


def lados(d, casa):
    """Um registro por lado (Over, Under): odd de entrada, contrária no fecho, chance prevista, resultado."""
    for a, b, p, f, g in ((">", "<", d.p_prev, d.p_fecha, d.over), ("<", ">", 1 - d.p_prev, 1 - d.p_fecha, 1 - d.over)):
        yield d[f"{casa}{a}2.5"], d[f"{casa}C{b}2.5"], p, f, g


def juntar(d, casa, corte, comissao, base=None):
    r = {"trade": [], "segura": [], "ev": [], "dt": [], "ds": []}
    margem = 1 / d[f"{casa}>2.5"] + 1 / d[f"{casa}<2.5"]
    for odd, contra, p, fecha, ganhou in lados(d, casa):
        liq = 1 + (odd - 1) * (1 - comissao)
        ok = odd.notna() & margem.between(0.97, 1.08)  # filtro usa só preços da abertura
        entra = ok & (True if base else (odd * p - 1 > corte))
        r["segura"].append((ganhou * liq - 1)[entra]); r["ev"].append((fecha * liq - 1)[entra]); r["ds"].append(d.data[entra])
        fec = entra & contra.notna()
        r["trade"].append(lucro_trade(odd[fec], contra[fec], comissao)); r["dt"].append(d.data[fec])
    return {k: np.concatenate(v) for k, v in r.items()}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--comissao", type=float, default=0.05)
    com = ap.parse_args().comissao
    d = prever(preparar(carregar()), TESTE)
    d = d[d.valido & d.temporada.isin(TESTE)]
    print(f"Jogos testados: {len(d)} ({d.data.min():%d/%m/%Y} a {d.data.max():%d/%m/%Y})\n")

    print("1) A direção do movimento é previsível? (R² 0 = nada; acerto 50% = moeda)")
    grupos = [("todas", d), ("ligas grandes", d[d.liga.isin(GRANDES)]), ("ligas menores", d[~d.liga.isin(GRANDES)])]
    grupos += [(f"temporada {s}", d[d.temporada == s]) for s in TESTE]
    for nome, g in grupos:
        r2 = 1 - ((g.mov - g.mov_final) ** 2).sum() / (g.mov ** 2).sum()
        mexe = g.mov.abs() > 0.01
        ac, e = media_erro((np.sign(g.mov) == np.sign(g.mov_final))[mexe], g.data[mexe])
        forte = mexe & (g.mov_final.abs() > 0.05)
        af = (np.sign(g.mov) == np.sign(g.mov_final))[forte].mean()
        print(f"  {nome:<16} R² {r2:+.3f}  acerto {100*ac:.1f}% ±{100*e:.1f}  | sinal forte: {100*af:.1f}% em {forte.sum()}")

    ll = lambda p: -(d.over * np.log(p) + (1 - d.over) * np.log(1 - p))
    print("\n2) Previsão do resultado (erro; menor é melhor)")
    for nome, p in (("abertura", d.p_abre), ("abertura + movimento previsto", d.p_prev), ("fechamento", d.p_fecha)):
        m, e = media_erro(ll(p) - ll(d.p_abre), d.data)
        print(f"  {nome:<32} {ll(p).mean():.4f}  vs abertura {m:+.4f} ±{e:.4f}")

    print(f"\n3) Trading na bolsa: entra na abertura, fecha no fim (comissão {100*com:.1f}%)")
    b = juntar(d, "BFE", 0, com, base=True)
    linha("entrar em tudo (referência)", b["trade"], b["dt"])
    for c in CORTES:
        r = juntar(d, "BFE", c, com)
        linha(f"vantagem prevista > {100*c:.0f}%", r["trade"], r["dt"])
    for nome, g in (("  corte 2%, ligas grandes", d[d.liga.isin(GRANDES)]), ("  corte 2%, ligas menores", d[~d.liga.isin(GRANDES)]),
                    *((f"  corte 2%, {s}", d[d.temporada == s]) for s in TESTE[3:])):
        r = juntar(g, "BFE", 0.02, com)
        linha(nome, r["trade"], r["dt"])

    print("\n4) Apostar na abertura e segurar até o fim do jogo")
    for casa, cm in (("BFE", com), ("B365", 0), ("Avg", 0), ("Max", 0)):
        for c in CORTES:
            r = juntar(d, casa, c, cm)
            ev = f"valor vs fechamento {100*np.nanmean(r['ev']):+.2f}%" if len(r["ev"]) else ""
            linha(f"{casa} vantagem > {100*c:.0f}%", r["segura"], r["ds"], ev)

    print("\n5) Melhor odd do mercado (Max), vantagem > 2%: temporada a temporada e sem o modelo")
    for nome, g in [(s, d[d.temporada == s]) for s in TESTE] + [("sem modelo (só a abertura)", d.assign(p_prev=d.p_abre))]:
        r = juntar(g, "Max", 0.02, 0)
        linha(nome, r["segura"], r["ds"], f"valor vs fechamento {100*np.nanmean(r['ev']):+.2f}%")


if __name__ == "__main__":
    main()
