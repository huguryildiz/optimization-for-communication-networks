---
paths:
  - "source/**/*"
  - "build/src/8*.js"
  - "build/src/9*.js"
  - "notes/src/**/*.js"
---

# Source evidence and corrections

`source/` holds reference material: the lecture slides, the syllabus, the examination plan and the
reference book. It is never named or described in student-facing text (`content-writing.md`, R1–R3).
It is gitignored and must be present locally before source-based authoring or correction can be checked.

The lecture slides are the primary source. Every worked example of the slides appears on the site with
the same data and the same numbers: the same coefficients, the same graph, the same parameters and the
same optimum. The site's text is written in the course's own words. Take the order of ideas from the
slides.

The book (Chinneck, *Practical Optimization*) fills gaps and cross-checks a result only. It is linked
and never copied: its reuse licence is not confirmed, so no figure, wording or story is taken from it.
Several slide examples come from the book (the two-product LP, Dakin, Balas and others). Such an
example keeps the slide's data and numbers on the site, but its story, sentences and figures are the
course's own: the site tells it in a communication-network setting and draws its own figures. The
inventory in `source/slide-inventory/` records which slide examples come from the book.

The examination plan, examination questions and examination solutions inform which question types the
practice questions train. They never enter a published source, and no question, number or wording is
carried over from them.

Where a page shows a worked example as an image with no extractable text, that page is the authority
for the numbers in it; check them against it before writing the scene, and recompute them in `verify/`.

Never correct the source silently. Where a confirmed error is found (a sign, a coefficient, a mislabelled
axis), record it in the private working notes and state the correction in the artifact where it occurs,
without naming the source. Look up a book anchor before writing it; a wrong `PO` anchor is well-formed
text, so no gate can catch it. Where the book's chapter numbers and this course's do not agree, check
both before writing the anchor rather than assuming they match.
