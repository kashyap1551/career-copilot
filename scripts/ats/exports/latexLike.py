# CR-109: a CV file that is written the way a LaTeX (pdfTeX) file is: the words of a line are ONE text string with the gaps between them as kerning numbers (no space letters),
# the "fi" and "fl" ligatures are single signs set by the font's own glyph names (no ToUnicode map), the section rules are drawn lines, and the web address is a real link box.
# It is NOT made by LaTeX (not installed on the machine that made it); it copies those habits and is named "latex-like" everywhere. Invented person, reserved fakes only.
# Run by hand: python3 -I scripts/ats/exports/latexLike.py   -> fixtures/ats-exports/latex-like.pdf
import sys

OUT = "fixtures/ats-exports/latex-like.pdf"
LIG = {"fi": "\\014", "fl": "\\015"}  # codes 12 and 13, set to the glyphs "fi" and "fl" by the font's Differences list


def esc(s):
    return s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def line_ops(text, x, y, font, size):
    """one line as one TJ: words as strings, gaps as kerning numbers (a space is -250 in a 1000-unit em)"""
    words = text.split(" ")
    parts = []
    for i, w in enumerate(words):
        for lig, code in LIG.items():
            w = w.replace(lig, "\x00" + code + "\x01")
        w = esc(w).replace("\x00", "").replace("\x01", "")
        parts.append(f"({w})")
        if i < len(words) - 1:
            parts.append("-250")
    return f"BT /{font} {size} Tf {x} {y} Td [{' '.join(parts)}] TJ ET\n"


c = ""
c += line_ops("Jane Sample", 235, 770, "F2", 17.28)
c += line_ops("jane.sample@example.com  -  +49 30 0000000  -  www.example.com/jane-sample", 118, 748, "F1", 10)
c += line_ops("Experience", 72, 710, "F2", 14.4) + "0.4 w 72 706 m 523 706 l S\n"
c += line_ops("Data Assistant, Imaginary Retail GmbH", 72, 690, "F1", 10) + line_ops("2021 - 2024", 470, 690, "F1", 10)
c += line_ops("\\225 Built weekly sales reports in Excel with pivot tables", 82, 675, "F1", 10)
c += line_ops("\\225 Wrote SQL queries to pull order data for the finance team", 82, 661, "F1", 10)
c += line_ops("\\225 Improved the monthly quality flow checks for stock figures", 82, 647, "F1", 10)
c += line_ops("Education", 72, 615, "F2", 14.4) + "0.4 w 72 611 m 523 611 l S\n"
c += line_ops("BSc Business Administration, Sampletown University", 72, 595, "F1", 10) + line_ops("2020", 497, 595, "F1", 10)
c += line_ops("Skills", 72, 563, "F2", 14.4) + "0.4 w 72 559 m 523 559 l S\n"
c += line_ops("Excel, SQL, Python. Certified in office software (first certificate 2019, final certificate 2020).", 72, 543, "F1", 10)
# the ligature signs are written as octal escapes, so the replacement above must not double-escape them
c = c.replace("\\\\014", "\\014").replace("\\\\015", "\\015").replace("\\\\225", "\\225")

objs = []
def add(body): objs.append(body); return len(objs)

font_diff = "/Type /Font /Subtype /Type1 /BaseFont /{n} /Encoding << /Type /Encoding /BaseEncoding /WinAnsiEncoding /Differences [12 /fi /fl] >>"
cat = add("<< /Type /Catalog /Pages 2 0 R >>")
pages = add("<< /Type /Pages /Kids [3 0 R] /Count 1 >>")
# page object is object 3; its annotations come after the fonts and the content
page = add("PAGE")
f1 = add("<< " + font_diff.format(n="Times-Roman") + " >>")
f2 = add("<< " + font_diff.format(n="Times-Bold") + " >>")
stream = c.encode("latin-1")
cs = add(None)
# the web address: x from about 396 to 523 at the line's end; one link box and one mailto box
a1 = add("<< /Type /Annot /Subtype /Link /Rect [118 745 232 758] /Border [0 0 1] /C [0 1 1] /A << /S /URI /URI (mailto:jane.sample@example.com) >> >>")
a2 = add("<< /Type /Annot /Subtype /Link /Rect [396 745 500 758] /Border [0 0 1] /C [0 1 1] /A << /S /URI /URI (https://www.example.com/jane-sample) >> >>")
objs[page - 1] = f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents {cs} 0 R /Resources << /Font << /F1 {f1} 0 R /F2 {f2} 0 R >> >> /Annots [{a1} 0 R {a2} 0 R] >>"

out = b"%PDF-1.5\n"
offsets = []
for i, body in enumerate(objs, 1):
    offsets.append(len(out))
    if i == cs:
        out += f"{i} 0 obj\n<< /Length {len(stream)} >>\nstream\n".encode() + stream + b"\nendstream\nendobj\n"
    else:
        out += f"{i} 0 obj\n{body}\nendobj\n".encode()
xref = len(out)
out += f"xref\n0 {len(objs) + 1}\n0000000000 65535 f \n".encode()
for o in offsets:
    out += f"{o:010d} 00000 n \n".encode()
out += f"trailer\n<< /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode()
open(OUT, "wb").write(out)
print("wrote", OUT, len(out), "bytes")
