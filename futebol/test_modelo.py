"""Verificações: python3 -m unittest discover -s futebol"""
import datetime as dt
import unittest

import numpy as np
import pandas as pd

from baixar import temporadas
from modelo import COLUNAS, lucro_trade, preparar, prever, sem_margem


def jogos_falsos(n=1500):
    rng = np.random.default_rng(1)
    d = pd.DataFrame(index=range(n), columns=COLUNAS, dtype=float)
    par = [rng.choice(20, 2, replace=False) for _ in range(n)]
    d["HomeTeam"], d["AwayTeam"] = [f"T{a}" for a, _ in par], [f"T{b}" for _, b in par]
    for c in ("FTHG", "FTAG", "HS", "AS", "HST", "AST"):
        d[c] = rng.poisson(3, n).astype(float)
    for c in COLUNAS[8:]:
        d[c] = rng.uniform(1.8, 2.1, n)
    d["data"] = pd.Timestamp("2020-01-01") + pd.to_timedelta(np.arange(n) // 5, "D")
    d["liga"] = "E0"
    d["temporada"] = np.repeat(["1920", "2021", "2122"], n // 3)
    return d


class Testes(unittest.TestCase):
    def test_futuro_nao_vaza(self):
        a = jogos_falsos()
        b = a.copy()
        corte = 1200
        futuro = [c for c in COLUNAS if c in ("FTHG", "FTAG", "HS", "AS", "HST", "AST") or "C>" in c or "C<" in c]
        b.loc[corte:, futuro] = b.loc[corte:, futuro].values[::-1] + 0.3
        pa, pb = (prever(preparar(x), ["2122"]) for x in (a, b))
        # até o próprio jogo do corte, a previsão tem de ser idêntica
        cols = ["mov_final", "p_gols"]
        self.assertGreater(pa.loc[1000:corte, "mov_final"].notna().sum(), 150)
        pd.testing.assert_frame_equal(pa.loc[:corte, cols], pb.loc[:corte, cols])
        self.assertFalse(np.allclose(pa.loc[corte + 50:, "mov_final"], pb.loc[corte + 50:, "mov_final"]))

    def test_trade(self):
        # entra Over a 2,10; no fecho Over vale 2,00 e Under 2,00: ganha 5 centavos por real
        self.assertAlmostEqual(float(lucro_trade(2.10, 2.00, 0)), 0.05)
        self.assertAlmostEqual(float(lucro_trade(2.10, 2.00, 0.05)), 0.0475)
        self.assertAlmostEqual(float(lucro_trade(1.90, 2.00, 0.05)), -0.05)

    def test_margem_e_temporadas(self):
        self.assertAlmostEqual(sem_margem(1.9, 1.9), 0.5)
        self.assertEqual(temporadas(dt.date(2026, 12, 28))[-1], "2627")
        self.assertEqual(temporadas(dt.date(2026, 5, 1))[-1], "2526")


if __name__ == "__main__":
    unittest.main()
