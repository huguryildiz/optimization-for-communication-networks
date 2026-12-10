---
paths:
  - "source/**/*"
  - "build/src/8*.js"
  - "build/src/9*.js"
  - "notes/src/**/*.js"
---

# Source evidence and corrections

`source/` holds private reference material: the lecture slides, the syllabus, the examination plan and
the reference book. It is never reproduced, quoted, or redistributed, and never named or described in
student-facing text (`content-writing.md`, R1–R3). It is gitignored and must be present locally before
source-based authoring or correction can be checked.

The lecture slides are the primary source. The site's text, figures and examples are written for the
site from them, in the course's own words. Take the order of ideas from the slides.

The book (Chinneck, *Practical Optimization*) fills gaps and cross-checks a result only. It is linked
and never copied: its reuse licence is not confirmed, so no figure, wording or worked example is taken
from it. A slide figure or example that came from another source is recorded with its source in the
private notes, and is redrawn or replaced before release unless its licence allows reuse.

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
