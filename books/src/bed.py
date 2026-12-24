# Lays the bled-on paper under every page of the books. python -I books/src/bed.py FILE...
import sys
from pypdf import PdfReader, PdfWriter
for f in sys.argv[1:]:
    w = PdfWriter(); beds = PdfReader('books/src/paper.pdf').pages
    w.append(PdfReader(f)); paper = [w.add_page(b) for b in beds]; n = len(w.pages) - len(paper)
    for i in range(n): w.pages[i].merge_page(paper[i % 2], over=False)
    for _ in paper: w.remove_page(len(w.pages) - 1)
    w.compress_identical_objects(); w.write(f); print(f, n)
