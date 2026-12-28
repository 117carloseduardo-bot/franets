"""Prevê para onde a odd de Over/Under 2,5 vai andar entre a abertura e o fechamento.

Tudo o que entra na previsão já era conhecido na abertura do jogo.
"""
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.stats import poisson
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.linear_model import PoissonRegressor, RidgeCV
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

GRANDES = {"E0", "D1", "I1", "SP1", "F1"}
PESO_FORMA = 0.06       # peso do jogo mais recente na média de cada time
PESO_MOVIMENTO = 0.10
MIN_JOGOS = 8           # jogos anteriores exigidos de cada time
ODDS = [f"{c}{f}{l}2.5" for c in ("Avg", "Max", "B365", "BFE") for f in ("", "C") for l in "><"]
COLUNAS = (["HomeTeam", "AwayTeam", "FTHG", "FTAG", "HS", "AS", "HST", "AST",
            "AvgH", "AvgD", "AvgA", "AHh", "AvgAHH", "AvgAHA"] + ODDS)

logit = lambda p: np.log(p / (1 - p))
expit = lambda x: 1 / (1 + np.exp(-x))


def sem_margem(over, under):
    """Probabilidade de Over embutida nas duas odds, sem a margem da casa."""
    return (1 / over) / (1 / over + 1 / under)


def carregar(pasta=Path(__file__).parent / "dados"):
    partes = []
    for arq in sorted(Path(pasta).glob("*.csv")):
        d = pd.read_csv(arq, encoding="latin1", on_bad_lines="skip")
        d.columns = [c.replace("ï»¿", "") for c in d.columns]
        data = pd.to_datetime(d["Date"], dayfirst=True, format="mixed", errors="coerce")
        d = d.reindex(columns=COLUNAS)
        num = COLUNAS[2:]
        d[num] = d[num].apply(pd.to_numeric, errors="coerce")
        d[ODDS] = d[ODDS].where(d[ODDS] > 1)
        d["data"] = data
        d["temporada"], d["liga"] = arq.stem.split("_")
        partes.append(d)
    if not partes:
        raise SystemExit("Sem dados. Rode antes: python3 futebol/baixar.py")
    d = pd.concat(partes, ignore_index=True)
    d = d.dropna(subset=["data", "HomeTeam", "AwayTeam", "FTHG", "FTAG"])
    return d.sort_values(["data", "liga", "HomeTeam"]).reset_index(drop=True)


def preparar(d):
    """Acrescenta mercado, forma dos times e resultado. Só usa jogos anteriores de cada time."""
    d = d.copy()
    d["over"] = (d.FTHG + d.FTAG > 2.5).astype(int)
    d["p_abre"] = sem_margem(d["Avg>2.5"], d["Avg<2.5"])
    d["p_fecha"] = sem_margem(d["AvgC>2.5"], d["AvgC<2.5"])
    d["mov"] = logit(d.p_fecha) - logit(d.p_abre)
    d["x_mercado"] = logit(d.p_abre)
    d["x_b365"] = logit(sem_margem(d["B365>2.5"], d["B365<2.5"])) - d.x_mercado
    d["x_max"] = logit(sem_margem(d["Max>2.5"], d["Max<2.5"])) - d.x_mercado
    d["x_margem"] = 1 / d["Avg>2.5"] + 1 / d["Avg<2.5"]
    soma = 1 / d.AvgH + 1 / d.AvgD + 1 / d.AvgA
    d["x_empate"] = 1 / d.AvgD / soma
    d["x_favorito"] = np.maximum(1 / d.AvgH, 1 / d.AvgA) / soma
    d["x_ah"] = d.AHh.abs()
    d["x_ah_odd"] = sem_margem(d.AvgAHH, d.AvgAHA)
    d["x_dia"] = d.data.dt.dayofweek
    d["x_mes"] = d.data.dt.month

    # por time: gols, chutes no gol, chutes (feitos, sofridos); movimento das odds; nº de jogos; última data
    inicio = np.array([1.35, 1.35, 4.5, 4.5, 12.0, 12.0, 0.0, 0.0])
    estado, ultima, linhas = {}, {}, []
    cols = ["liga", "data", "HomeTeam", "AwayTeam", "FTHG", "FTAG", "HST", "AST", "HS", "AS", "mov"]
    for lg, dia, m, v, gm, gv, tm, tv, cm, cv, mov in d[cols].itertuples(index=False, name=None):
        km, kv = (lg.rstrip("0123456789C"), m), (lg.rstrip("0123456789C"), v)
        em = estado.setdefault(km, inicio.copy())
        ev = estado.setdefault(kv, inicio.copy())
        desc = [min((dia - ultima[k]).days, 15) if k in ultima else 15 for k in (km, kv)]
        linhas.append(np.r_[em, ev, desc])
        for e, k, obs in ((em, km, (gm, gv, tm, tv, cm, cv)), (ev, kv, (gv, gm, tv, tm, cv, cm))):
            obs = np.array(obs, float)
            ok = ~np.isnan(obs)
            e[:6][ok] += PESO_FORMA * (obs[ok] - e[:6][ok])
            if mov == mov:
                e[6] += PESO_MOVIMENTO * (mov - e[6])
            e[7] += 1
            ultima[k] = dia
    F = np.array(linhas)
    nomes = ["gf", "gs", "tf", "ts", "cf", "cs", "mv", "n"]
    for i, nome in enumerate(nomes):
        d[f"m_{nome}"], d[f"v_{nome}"] = F[:, i], F[:, 8 + i]
    d["x_desc_m"], d["x_desc_v"] = F[:, 16], F[:, 17]
    d["x_mv"] = d.m_mv + d.v_mv
    d["n_min"] = d[["m_n", "v_n"]].min(axis=1)
    return d


def _entrada_gols(d, ligas):
    lg = np.array([(d.liga == l).values for l in ligas], float).T
    casa = d[["m_gf", "m_tf", "m_cf", "v_gs", "v_ts", "v_cs"]].values
    fora = d[["v_gf", "v_tf", "v_cf", "m_gs", "m_ts", "m_cs"]].values
    um = np.ones((len(d), 1))
    return np.r_[np.c_[casa, um, lg], np.c_[fora, 0 * um, lg]]


def prever(d, temporadas):
    """Para cada temporada, treina SÓ nas anteriores. Devolve d com p_gols, mov_linear, mov_arvore."""
    d = d.copy()
    for c in ("p_gols", "mov_linear", "mov_arvore"):
        d[c] = np.nan
    ligas = sorted(d.liga.unique())
    X = _entrada_gols(d, ligas)
    y = np.r_[d.FTHG, d.FTAG]
    t = d.temporada.values
    forma = d.n_min.values >= MIN_JOGOS
    todas = sorted(set(t))
    for s in todas[1:]:
        tr = (t < s) & forma
        te = t == s
        m = make_pipeline(StandardScaler(), PoissonRegressor(alpha=1e-3, max_iter=500))
        m.fit(X[np.r_[tr, tr]], y[np.r_[tr, tr]])
        total = m.predict(X[np.r_[te, te]]).reshape(2, -1).sum(0)
        d.loc[te, "p_gols"] = 1 - poisson.cdf(2, total)
    d["x_gols"] = logit(d.p_gols) - d.x_mercado

    xs = [c for c in d.columns if c.startswith("x_")]
    E = d[xs].astype(float)
    E["liga"] = d.liga.map({l: i for i, l in enumerate(ligas)})
    lin = E.drop(columns="liga").fillna(0).values
    lin = np.c_[lin, np.array([(d.liga == l).values for l in ligas], float).T]
    valido = (forma & d.mov.notna() & d.x_gols.notna()).values
    d["valido"] = valido
    for s in temporadas:
        tr = valido & (t < s)
        te = valido & (t == s)
        alvo = d.mov[tr].clip(-0.5, 0.5)
        r = make_pipeline(StandardScaler(), RidgeCV(alphas=[1, 100, 1000])).fit(lin[tr], alvo)
        d.loc[te, "mov_linear"] = r.predict(lin[te])
        a = HistGradientBoostingRegressor(max_iter=150, learning_rate=0.04, max_leaf_nodes=12,
                                          min_samples_leaf=150, l2_regularization=10,
                                          categorical_features=[E.columns.get_loc("liga")], random_state=0)
        a.fit(E.values[tr], alvo)
        d.loc[te, "mov_arvore"] = a.predict(E.values[te])
    d["mov_final"] = (d.mov_linear + d.mov_arvore) / 2
    d["p_prev"] = expit(d.x_mercado + d.mov_final)  # chance de Over prevista para o fechamento
    return d


def lucro_trade(odd_entrada, odd_contraria_fecho, comissao):
    """Lucro garantido por R$ 1 apostado: entra num lado e fecha apostando no lado contrário."""
    bruto = odd_entrada * (1 - 1 / odd_contraria_fecho) - 1
    return np.where(bruto > 0, bruto * (1 - comissao), bruto)
