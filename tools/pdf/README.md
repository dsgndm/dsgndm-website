# Portfolio PDFs

Builds `assets/portfolio-diego-moreno-en.pdf` and `-es.pdf`.

1. From the repo root: `python3 -m http.server 8766`
2. `python3 tools/pdf/capture.py` (captures case blocks and MapLab screens into `tools/pdf/build/`)
3. `python3 tools/pdf/gen.py`  (with `HIRES=1` it builds 2800 px images into build/ and leaves the PDFs alone; used for Behance)

Case texts live in `gen.py` (cover pages), `stories.py` (story pages), `capages.py` (captured pages) and `wzbrand.py` (Whizzle brand pages). Pages 1 to 3 and the last two come from `base-*.pdf`; the cover index and the page numbers are overlaid.
Needs: playwright (chromium), pypdf, Pillow, poppler (optional, for previews).
