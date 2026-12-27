.PHONY: pdf ingles todo comprobar clean view

LATEX = latexmk -pdf -shell-escape -interaction=nonstopmode

pdf:
	$(LATEX) main.tex

# La versión inglesa: en/main.pdf
ingles: comprobar
	cd en && $(LATEX) main.tex

todo: pdf ingles

# ¿Va el inglés a la par del español?
comprobar:
	python3 en/comprobar.py

clean:
	latexmk -C
	cd en && latexmk -C
	rm -f $(foreach e,bbl blg aux out toc lof lot,*.$(e) en/*.$(e))
	rm -rf _minted-main en/_minted-main

view: pdf
	@echo "PDF generado: $(CURDIR)/main.pdf"
