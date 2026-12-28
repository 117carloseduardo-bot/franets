"""Baixa resultados e odds do football-data.co.uk para futebol/dados/ (grátis, sem chave).

Uso: python3 futebol/baixar.py
Temporadas encerradas só são baixadas uma vez; a atual é sempre atualizada.
"""
import datetime as dt
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

PASTA = Path(__file__).parent / "dados"
SITE = "https://football-data.co.uk/mmz4281"
LIGAS = ("E0 E1 E2 E3 EC SC0 SC1 SC2 SC3 D1 D2 I1 I2 SP1 SP2 F1 F2 N1 B1 P1 T1 G1").split()
PRIMEIRO_ANO = 2017  # duas temporadas de aquecimento antes de 2019/20, quando começam as odds de fechamento


def temporadas(hoje=None):
    hoje = hoje or dt.date.today()
    ultimo = hoje.year if hoje.month >= 8 else hoje.year - 1
    return [f"{a % 100:02d}{(a + 1) % 100:02d}" for a in range(PRIMEIRO_ANO, ultimo + 1)]


def baixar(temporada, liga, atual):
    destino = PASTA / f"{temporada}_{liga}.csv"
    if destino.exists() and not atual:
        return None
    erro = None
    for tentativa in range(3):
        try:
            with urllib.request.urlopen(f"{SITE}/{temporada}/{liga}.csv", timeout=20) as r:
                conteudo = r.read()
            if b"HomeTeam" not in conteudo[:300]:
                return f"{destino.name}: o site não devolveu um CSV"
            temp = destino.with_suffix(".tmp")
            temp.write_bytes(conteudo)
            temp.replace(destino)
            return None
        except (urllib.error.URLError, OSError) as e:
            erro = e
            time.sleep(1 + tentativa)
    return f"{destino.name}: {erro}"


def main():
    PASTA.mkdir(exist_ok=True)
    ts = temporadas()
    pedidos = [(t, l, t == ts[-1]) for t in ts for l in LIGAS]
    with ThreadPoolExecutor(6) as ex:
        falhas = [f for f in ex.map(lambda p: baixar(*p), pedidos) if f]
    print(f"{len(list(PASTA.glob('*.csv')))} arquivos em {PASTA}")
    for f in falhas:
        print("FALHOU", f)
    return 1 if falhas else 0


if __name__ == "__main__":
    sys.exit(main())
