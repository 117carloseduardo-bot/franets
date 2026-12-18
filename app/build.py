#!/usr/bin/env python3
"""Gera app/curso.js a partir do curso em Markdown (rode após editar o .md)."""
import json, pathlib
raiz = pathlib.Path(__file__).resolve().parent
md = (raiz.parent / "curso-trading-mesa-proprietaria.md").read_text(encoding="utf-8")
(raiz / "curso.js").write_text(
    "// Gerado por build.py a partir de curso-trading-mesa-proprietaria.md. Não edite à mão.\n"
    "window.CURSO_MD = " + json.dumps(md, ensure_ascii=False) + ";\n", encoding="utf-8")
print("curso.js gerado:", len(md), "caracteres")
