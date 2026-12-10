/* ==========================================================================
   web/pyodide.js — place the Python runtime for the code pages in the site.

   Usage: node web/pyodide.js <site/pyodide>

   A code page's Run button loads Pyodide (CPython compiled to WebAssembly)
   from `pyodide/v<VERSION>/` on the course site, on the first press only.
   web/build-site.js runs this script while it assembles site/; the runtime is
   never committed.

   This script fetches that runtime from the Pyodide release on jsDelivr, the
   core files and the packages NumPy and Matplotlib need, and checks every
   file against a pinned SHA-256 before it is published: the core files
   against the hashes below, the packages against the hashes in the pinned
   lock file. A file that does not match stops the build.

   Files are kept in web/.cache/ (gitignored), or in PYODIDE_CACHE when it is
   set, so a second build on the same machine fetches nothing. SKIP_PYODIDE=1 skips the step for an offline
   local build; the site then has no runtime and Run reports that Python
   could not be loaded.
   ========================================================================== */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const VERSION = '0.29.3';
const CDN = `https://cdn.jsdelivr.net/pyodide/v${VERSION}/full/`;
const WANT = ['numpy', 'matplotlib', 'highspy', 'networkx', 'micropip'];            /* and everything they depend on */
const CORE = {
  'pyodide.js':        '718d40f1c015dd25ec724cc8fc4e2325d6a45a92ae225121ff6953f224a16f72',
  'pyodide.asm.js':    '1263f02b5b26099b96112378156f242dd98b39a8201ba7765e5fe3d455c5ce91',
  'pyodide.asm.wasm':  'e2f4ee75b325e35eb31bfb8c613d4dd5098f5502c156a97847686875b5025480',
  'python_stdlib.zip': '4298b6ee445cb724c3973437da47789752b9e6ff4e26619026b283ec801fc46b',
  'pyodide-lock.json': '3256ffc76388de0e37f4b34d42ab484268d1afc675179ff97b2a5bb14f84ccac'
};
/* PuLP is not in the Pyodide distribution. Its pure-Python wheel is taken from
   PyPI and pinned like the core files; the code pages install it with micropip. */
const EXTRA = {
  'pulp-3.3.0-py3-none-any.whl': ['https://files.pythonhosted.org/packages/py3/p/pulp/pulp-3.3.0-py3-none-any.whl',
    'dd6ad2d63f196d1254eddf9dcff5cd224912c1f046120cb7c143c5b0eda63fae']
};
/* The PuLP wheel is 16 MB because it carries CBC binaries for desktop systems,
   which cannot run in the browser. The published copy is repacked without
   pulp/solverdir/: the other entries are copied byte for byte, RECORD loses
   the dropped lines, and the result is pinned as well, so the repack is
   deterministic and checked like a download. */
const SLIM = {
  'pulp-3.3.0-py3-none-any.whl': { drop: 'pulp/solverdir/',
    sha256: '44dc265808e90234a1f81494ad6691ef6aaf3f87fd51127de2cd8bfe2220cad9' }
};

const out = path.join(process.argv[2] || path.join(__dirname, '..', 'site', 'pyodide'), 'v' + VERSION);
const cache = process.env.PYODIDE_CACHE || path.join(__dirname, '.cache', 'pyodide-' + VERSION);
const sha = b => crypto.createHash('sha256').update(b).digest('hex');

async function get(name, hash, url){
  const c = path.join(cache, name);
  if(fs.existsSync(c) && sha(fs.readFileSync(c)) === hash) return fs.readFileSync(c);
  const r = await fetch(url || CDN + name);
  if(!r.ok) throw new Error(`pyodide: ${name}: HTTP ${r.status}`);
  const b = Buffer.from(await r.arrayBuffer());
  if(sha(b) !== hash) throw new Error(`pyodide: ${name}: SHA-256 does not match the pinned value`);
  fs.mkdirSync(cache, { recursive: true });
  fs.writeFileSync(c, b);
  return b;
}

/* Repack a zip without the entries under `drop`. Each kept entry keeps its
   compressed bytes, method, time stamp and attributes; RECORD (the wheel's
   file list) is rewritten without the dropped lines and stored uncompressed,
   so the output depends on the input alone and not on the zlib version. */
/* CRC-32 of a buffer (zip polynomial); zlib.crc32 is missing from older Node releases */
function crc32(buf){
  let c = ~0;
  for(const b of buf){ c ^= b; for(let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); }
  return ~c >>> 0;
}
function slimWheel(src, drop){
  const zlib = require('zlib');
  /* the end-of-central-directory record: the last PK\5\6 in the file */
  let eocd = src.length - 22;
  while(eocd >= 0 && src.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  if(eocd < 0) throw new Error('pyodide: not a zip file');
  const count = src.readUInt16LE(eocd + 10);
  let cd = src.readUInt32LE(eocd + 16);
  const locals = [], centrals = [];
  let offset = 0, kept = 0;
  for(let i = 0; i < count; i++){
    if(src.readUInt32LE(cd) !== 0x02014b50) throw new Error('pyodide: bad central directory');
    const nLen = src.readUInt16LE(cd + 28), xLen = src.readUInt16LE(cd + 30), cLen = src.readUInt16LE(cd + 32);
    const name = src.subarray(cd + 46, cd + 46 + nLen);
    const nameStr = name.toString('utf8');
    const lho = src.readUInt32LE(cd + 42);
    let method = src.readUInt16LE(cd + 10), crc = src.readUInt32LE(cd + 16);
    let csize = src.readUInt32LE(cd + 20), usize = src.readUInt32LE(cd + 24);
    const dataAt = lho + 30 + src.readUInt16LE(lho + 26) + src.readUInt16LE(lho + 28);
    let data = src.subarray(dataAt, dataAt + csize);
    const next = cd + 46 + nLen + xLen + cLen;
    if(nameStr.startsWith(drop)){ cd = next; continue; }          /* the dropped binaries */
    if(/\.dist-info\/RECORD$/.test(nameStr)){                      /* the file list, minus them */
      const text = (method === 8 ? zlib.inflateRawSync(data) : data).toString('utf8');
      data = Buffer.from(text.split('\n').filter(l => !l.startsWith(drop)).join('\n'), 'utf8');
      method = 0; crc = crc32(data); csize = usize = data.length;
    }
    const flags = src.readUInt16LE(cd + 8) & 0x0800;               /* keep only the UTF-8 flag */
    const time = src.readUInt16LE(cd + 12), date = src.readUInt16LE(cd + 14);
    const lh = Buffer.alloc(30);                                     /* local header */
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(flags, 6);
    lh.writeUInt16LE(method, 8); lh.writeUInt16LE(time, 10); lh.writeUInt16LE(date, 12);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(csize, 18); lh.writeUInt32LE(usize, 22);
    lh.writeUInt16LE(nLen, 26); lh.writeUInt16LE(0, 28);
    const ch = Buffer.alloc(46);                                     /* central header */
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(src.readUInt16LE(cd + 4), 4); ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(flags, 8); ch.writeUInt16LE(method, 10); ch.writeUInt16LE(time, 12); ch.writeUInt16LE(date, 14);
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(csize, 20); ch.writeUInt32LE(usize, 24);
    ch.writeUInt16LE(nLen, 28); ch.writeUInt32LE(src.readUInt32LE(cd + 38), 38);   /* file attributes */
    ch.writeUInt32LE(offset, 42);
    locals.push(lh, name, data); centrals.push(ch, name);
    offset += 30 + nLen + data.length; kept++;
    cd = next;
  }
  const cdBuf = Buffer.concat(centrals);
  const end = Buffer.alloc(22);                                      /* end of central directory */
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(kept, 8); end.writeUInt16LE(kept, 10);
  end.writeUInt32LE(cdBuf.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cdBuf, end]);
}

(async () => {
  if(process.env.SKIP_PYODIDE){ console.log('  · pyodide skipped (SKIP_PYODIDE)'); return; }
  fs.mkdirSync(out, { recursive: true });
  let bytes = 0;
  const put = (name, b) => { fs.writeFileSync(path.join(out, name), b); bytes += b.length; };

  for(const [name, hash] of Object.entries(CORE)) put(name, await get(name, hash));

  const lock = JSON.parse(fs.readFileSync(path.join(out, 'pyodide-lock.json'), 'utf8')).packages;
  const need = new Set(), stack = [...WANT];
  while(stack.length){
    const n = stack.pop();
    if(need.has(n)) continue;
    if(!lock[n]) throw new Error('pyodide: no package ' + n + ' in the lock file');
    need.add(n); stack.push(...(lock[n].depends || []));
  }
  for(const n of [...need].sort()) put(lock[n].file_name, await get(lock[n].file_name, lock[n].sha256));
  for(const [name, [url, hash]] of Object.entries(EXTRA)){
    let b = await get(name, hash, url);                              /* the source wheel, checked */
    const slim = SLIM[name];
    if(slim){                                                        /* repacked, then checked again */
      b = slimWheel(b, slim.drop);
      if(sha(b) !== slim.sha256) throw new Error(`pyodide: ${name}: the repacked wheel's SHA-256 ${sha(b)} does not match the pinned value`);
    }
    put(name, b);
  }

  console.log(`  · pyodide v${VERSION}: ${Object.keys(CORE).length} core files and ${need.size} packages, `
    + (bytes / 1048576).toFixed(1) + ' MB');
})().catch(e => { console.error(e.message); process.exit(1); });
