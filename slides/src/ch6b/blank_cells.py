"""Put a zero-width space into empty text boxes of converted slides, so the editor shows them blank."""
import re, sys
from pathlib import Path

# the converter writes an empty table cell as an empty paragraph (or one no-break space); the viewer shows "Text" in it
EMPTY = re.compile(r'(<p style="[^"]*">)(?:&nbsp;|&#160;|\u00a0)?(</p>)')   # empty, or holding only a no-break space

n = 0
for f in sorted(Path(sys.argv[1]).glob('*.html')):        # every converted slide
    s = f.read_text()
    t, k = EMPTY.subn(r'\1&#8203;\2', s)                  # zero-width space survives trim()
    if k:
        f.write_text(t); n += k; print(f.name, k)
print(n, 'empty text boxes filled')
