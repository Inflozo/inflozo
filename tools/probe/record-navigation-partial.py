#!/usr/bin/env python3
"""Story 9.1a's recorder (R-111, AD-23, DW-231) — Inflozo's own `partials/navigation.hbs`, rendered by a REAL Ghost (T1).

    python3 tools/probe/record-navigation-partial.py
    LOCAL_ONLY=1 python3 tools/probe/record-navigation-partial.py   # the local half alone: no T1, no key read
    NAV_DUMP=<file> python3 tools/probe/record-navigation-partial.py   # also keeps T1's reads, so a void can be read again
    REJUDGE=<file> python3 tools/probe/record-navigation-partial.py    # judges a NAV_DUMP again: no server touched

It takes no flags. Like every recorder here, an argument it does not know is NOT a no-op: any argument prints this text
and exits, so `--help` uploads nothing. Run it only on the owner's go in the session itself, and in the main session —
never through a subagent (RESET-PROTOCOL.md § Ghost; the classifier refused a subagent's approved writes at Story 5.24c).

T1 ONLY (R-238): T3 is retired, so no Ghost 5 site renders anything here; the Ghost 5 theme is judged by the pinned gscan
locally, and its rendering is DW-326's, at Story 15.7.

WHY (R-82, standing rule 1). A header's menu is Inflozo's own partial since Story 9.1a: the compiler writes it for a theme
whose header declares `navigation`, and Ghost's `{{navigation}}` helper renders a theme's `navigation` partial in place of
its default (`helpers/navigation.js`, read in 6.54.1 and 6.60.0). It nests two drop-down sources on the SERVER, each a native
`<details>`: children authored in Inflozo, keyed by their Ghost item's URL behind `{{#match url "=" "…"}}`, and Ghost's own
`+`/`-` label prefixes, nested with `match` (`~^`), `lookup ../navigation @number` and `split` — research §2.1 row 29 said
Handlebars cannot. Ghost's `link_class` marks `nav-current` and, with its quirk, `nav-current-parent`, which the canvas
(`menu.ts`) draws by the same rule. Until a real Ghost renders it, all of that is a hypothesis held by `navigation.test.ts`'s
stand-ins for Ghost's helpers.

  1. It compiles, through Node 24's type stripping and `tools/pilot-theme.mjs`'s `compileProject` — the product's own
     compile, so the partial recorded is the one that ships — three probe themes, each the site doc's A1 #1 Rail alone:
     AUTHORED (Nav children: Authored in Inflozo; About holds Team, with Alumni under it, and a child whose words are
     markup and braces), GHOST (Nav children: From Ghost navigation, compiled for Ghost 6) and the CONTROL (GHOST's tree
     with `partials/navigation.hbs` taken out, so Ghost's own default partial prints the same items). A fourth, GHOST
     compiled for Ghost 5, is judged locally only: it must carry no `split`. Each carries §73's scaffold, new files only
     (`pilot-theme.mjs`'s `SCAFFOLD`, Story 10.79's stand-in `page.hbs`), as `record-theme-assembly.py` uploads it.
  2. LOCALLY, before anything uploads (and alone under `LOCAL_ONLY=1`): both pinned gscans pass each Ghost 6 tree with no
     error and no warning, gscan 4.49.7 passes AUTHORED and the Ghost 5 tree, and the Ghost 5 tree carries no `split`.
  3. On T1, after reading the active theme and the `navigation` setting to put back: the navigation is set to a probe list
     carrying a `+` parent with two `-` children (one `-Long--form`), About, and the busiest tag's archive; then each theme is
     uploaded and activated in turn — CONTROL first — and four pages are read: `/`, the newest post, the busiest tag's
     archive and its page 2. On each, the header's first `<ul class="nav">` is compared with the canvas's markup for that
     page (`menuDom(menuNodes(…))`, the editor's own functions): the CONTROL must be Ghost's flat list (no `<details>`, the
     prefixes printed) — the run voids otherwise, as a control that did not pass is no result (standing rule 2) — AUTHORED
     and GHOST must each EQUAL the canvas, node for node (both through one DOM serialiser, as `agreement.test.ts`
     compares), and the tag's page 2 must carry `nav-current-parent` on the tag's item.
  4. T1's navigation and theme are put back and read back: the setting byte for byte, the theme active, every probe theme
     deleted.
  5. It writes MEASUREMENTS §100, replacing an earlier §100 in place.
"""
import os, re, io, sys, json, base64, secrets, zipfile, subprocess, importlib.util, urllib.error

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
MEASUREMENTS = os.path.join(ROOT, '_bmad-output', 'planning-artifacts', 'architecture', 'architecture-Inflozo-2026-08-19', 'MEASUREMENTS.md')
COMMAND = 'python3 tools/probe/record-navigation-partial.py'
SECTION = '100'
PER_PAGE = 12   # LOCAL_ONLY's; on T1, min(12, the busiest tag's count − 1), read before the compile so its page 2 exists


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


shim = _load('record_shim', 'record-shim.py')
contexts = _load('record_contexts', 'record-contexts.py')
core = _load('run_verify_core', 'run-verify-core.py')
assembly = _load('record_theme_assembly', 'record-theme-assembly.py')
Void = contexts.Void

# The authored children: About holds Team, Team holds Alumni; and a child whose words are markup and braces (AD-36, AD-5)
HOSTILE_LABEL = '<b>bold</b> {{@site.title}}'
CHILDREN = [
    {'parent': '/about/', 'label': 'Team', 'url': {'href': '/team/'}, 'description': 'Who writes here',
     'children': [{'label': 'Alumni', 'url': {'href': '/alumni/'}}]},
    {'parent': '/about/', 'label': HOSTILE_LABEL, 'url': {'href': '/hostile/'}},
]

COMPILE = r'''
const root = process.env.ROOT
const pilots = await import(`${root}/tools/pilot-theme.mjs`)
const rt = await import(`${root}/packages/section-runtime/src/index.ts`)
const find = pilots.library()
const e = find('a1/1')
if (e?.navigation === undefined) throw new Error('a1/1 declares no navigation — the menu partial is not built')
const header = (source) => rt.parseDoc({ schemaVersion: 1, instances: [{
  instanceId: 'probe-nav-01-x9q', layerName: 'Header', designId: 'a1/1',
  content: { ...rt.defaultContent(e.contentSchema), children: JSON.parse(process.env.CHILDREN) },
  controls: { 'nav-before-more': '6' }, data: { navigation: { children: source } }, darkOverrides: {},
}] }, 'a1/1')
const compile = (name, source, major) => {
  const c = pilots.compileProject({ templates: { 'default.hbs': header(source) }, pageTwo: {} },
    { theme: { name, version: '1.0.0', description: 'Header menu probe' }, postsPerPage: Number(process.env.PER_PAGE), find, ghostMajor: major })
  // §73's scaffold, new files only — Story 10.79's stand-in page.hbs reading Ghost's page switch, as record-theme-assembly.py
  // uploads it; never a compiled file changed
  const clash = Object.keys(pilots.SCAFFOLD).filter((p) => p in c.files)
  if (clash.length > 0) throw new Error(`the scaffold would replace compiled files: ${clash}`)
  return Object.fromEntries(Object.entries({ ...c.files, ...pilots.SCAFFOLD }).map(([p, b]) => [p, typeof b === 'string' ? b : { base64: Buffer.from(b).toString('base64') }]))
}
const nonce = process.env.NONCE
const ghost = compile(`inflozo-probe-nav-ghost-${nonce}`, 'ghost', '6')
const control = { ...compile(`inflozo-probe-nav-control-${nonce}`, 'ghost', '6') }
delete control['partials/navigation.hbs']
process.stdout.write(JSON.stringify({
  authored: compile(`inflozo-probe-nav-authored-${nonce}`, 'authored', '6'),
  ghost, control,
  ghost5: compile(`inflozo-probe-nav-ghost5-${nonce}`, 'ghost', '5'),
}))
'''

# The canvas's markup for one page, from the editor's own functions over the items Ghost was handed
CANVAS = r'''
const { createRequire } = await import('node:module')
const { JSDOM } = createRequire(`${process.env.ROOT}/packages/section-runtime/package.json`)('jsdom')
const rt = await import(`${process.env.ROOT}/packages/section-runtime/src/index.ts`)
const a = JSON.parse(process.env.ARGS)
const desc = rt.menuDescription({ content: { children: a.children }, data: { navigation: { children: a.source } }, navigation: { children: 'children' } })
const doc = new JSDOM('<body></body>').window.document
const ul = rt.menuDom(doc, rt.menuNodes(a.items, desc, { currentUrl: a.at, siteUrl: a.site, major: '6' }))
// T1's markup through the same serialiser: an entity Ghost or the compiler wrote (`&#123;`, `&#x3D;`) and the character the
// DOM serialises are the same node, so the comparison is node for node (as agreement.test.ts compares), not byte for byte
const live = new JSDOM(`<body>${a.live}</body>`).window.document.body.firstElementChild
process.stdout.write(JSON.stringify({ canvas: ul === null ? '' : ul.outerHTML, live: live === null ? '' : live.outerHTML }))
'''


def node(script, env):
    run = subprocess.run([core.node24(), '--input-type=module', '-e', script], capture_output=True, text=True, timeout=300,
                         env={**os.environ, 'ROOT': ROOT, **env})
    if run.returncode != 0:
        raise Void(f'a node step did not run:\n{run.stderr[-1500:]}')
    return run.stdout


def compiled(nonce):
    out = json.loads(node(COMPILE, {'NONCE': nonce, 'PER_PAGE': str(PER_PAGE), 'CHILDREN': json.dumps(CHILDREN)}))
    return {name: {p: base64.b64decode(b['base64']) if isinstance(b, dict) else b for p, b in files.items()} for name, files in out.items()}


def local_half(trees):
    """Step 2: the local gate, and the Ghost 5 tree's missing split. Returns the gate's rows for the record."""
    if 'partials/navigation.hbs' not in trees['authored'] or 'partials/navigation.hbs' not in trees['ghost']:
        raise Void('a compiled tree carries no partials/navigation.hbs — the compiler did not write the menu')
    if 'partials/navigation.hbs' in trees['control']:
        raise Void('the control still carries partials/navigation.hbs')
    if 'split' in trees['ghost5']['partials/navigation.hbs']:
        raise Void('the Ghost 5 tree carries split, which gscan 4.49.7 does not know')
    if 'split' not in trees['ghost']['partials/navigation.hbs']:
        raise Void('the Ghost 6 prefix tree carries no split — it cannot nest + and - on the server')
    gate = assembly.gated({k: trees[k] for k in ('authored', 'ghost', 'ghost5', 'control')})
    rows = []
    for name, majors in (('authored', ('5', '6')), ('ghost', ('6',)), ('ghost5', ('5',)), ('control', ('5', '6'))):
        for m in majors:
            v = gate[name][m]['verdict']
            if v['errors'] or v['warnings']:
                raise Void(f'gscan {gate[name][m]["gscan"]} (Ghost {m}) names findings on {name}: '
                           + ', '.join(f['code'] for f in v['errors'] + v['warnings']))
            rows.append((name, m, gate[name][m]['gscan']))
    return rows


def zipped(files):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
        for rel, body in sorted(files.items()):
            z.writestr(rel, body)
    return buf.getvalue()


HEADER_NAV = re.compile(r'class="a1-1__items">\s*(<ul class="nav">.*?</ul>)\s*</div>\s*<details class="a1-1__more"', re.S)


def tidy(html):
    return re.sub(r'>\s+<', '><', html).strip()


def header_nav(body):
    m = HEADER_NAV.search(body)
    return None if m is None else tidy(m.group(1))


def nav_setting(g):
    return next(s['value'] for s in g.api('GET', 'settings/')['settings'] if s['key'] == 'navigation')


def put_nav(g, value):
    g.api('PUT', 'settings/', {'settings': [{'key': 'navigation', 'value': value}]})


def t1_half(g, trees, nonce, arch):
    """Steps 3 and 4: every T1 write is put back in the finally, whichever step failed."""
    previous = shim.start_guard(g)
    original = nav_setting(g)
    tag_slug, tag_count = arch['tag']
    if tag_count <= PER_PAGE:
        raise Void(f'T1\'s busiest tag has {tag_count} posts — its page 2 needs more than {PER_PAGE}')
    st, newest = g.content('posts/?limit=1&fields=url,slug')
    if st != 200 or not newest.get('posts'):
        raise Void(f'T1 answered no newest post (HTTP {st})')
    post_path = '/' + newest['posts'][0]['slug'] + '/'
    tag_path = f'/tag/{tag_slug}/'
    items = [{'label': 'Home', 'url': '/'}, {'label': '+Topics', 'url': '#'}, {'label': '-Craft', 'url': '/craft/'},
             {'label': '-Long--form', 'url': '/long-form/'}, {'label': 'About', 'url': '/about/'},
             {'label': 'Archive tag', 'url': tag_path}]
    pages = ['/', post_path, tag_path, f'{tag_path}page/2/']
    uploaded, reads = [], {}
    try:
        put_nav(g, json.dumps(items))
        for name in ('control', 'authored', 'ghost'):
            theme = f'inflozo-probe-nav-{name}-{nonce}'
            g._multipart('themes/upload/', [('file', f'{theme}.zip', 'application/zip', zipped(trees[name]))])
            uploaded.append(theme)
            g.api('PUT', f'themes/{theme}/activate/')
            for path in pages:
                status, body = g.page(path)
                live = header_nav(body)
                if status != 200 or live is None:
                    raise Void(f'{name} on {path}: HTTP {status}, and {"no" if live is None else "a"} header menu read')
                reads[(name, path)] = live
    finally:
        try:
            put_nav(g, original)
        finally:
            shim.restore_and_delete(g, previous, uploaded)
    back = nav_setting(g)
    print(f'    navigation read back -> {"the original" if back == original else "CHANGED"}')
    if back != original:
        raise Void('T1\'s navigation did not come back byte for byte — put it back in Ghost Admin (Settings → Navigation)')
    return {'reads': reads, 'items': items, 'pages': pages, 'tag': tag_slug, 'previous': previous, 'site': g.url}


def compared(rec):
    """Each page's T1 markup beside the canvas's for the same items, both through one DOM serialiser."""
    out = {}
    for (name, path), live in rec['reads'].items():
        got = json.loads(node(CANVAS, {'ARGS': json.dumps({'children': CHILDREN, 'source': 'authored' if name == 'authored' else 'ghost',
                                                          'items': rec['items'], 'at': path, 'site': rec['site'], 'live': live})}))
        out[(name, path)] = (live, tidy(got['live']), tidy(got['canvas']))
    return out


def judge(rec):
    """The control first: Ghost's own default partial over the same items is flat, prefixes and all. Then each partial
    equals the canvas on every page, and the tag's page 2 marks its item nav-current-parent."""
    rows, seen = [], compared(rec)
    for path in rec['pages']:
        live = rec['reads'][('control', path)]
        if '<details' in live or '>+Topics<' not in live:
            raise Void(f'the CONTROL did not hold on {path}: Ghost\'s default partial should print the flat list with its prefixes — got {live[:300]}')
        rows.append(('control', path, 'flat, prefixes printed'))
    for name in ('authored', 'ghost'):
        for path in rec['pages']:
            _, live, canvas = seen[(name, path)]
            if live != canvas:
                raise Void(f'{name} on {path}: T1 printed\n      {live}\n    and the canvas draws\n      {canvas}')
            rows.append((name, path, 'equal to the canvas'))
    a = rec['reads'][('authored', '/')]
    if '<summary>About</summary>' not in a or '>Alumni<' not in a or '&lt;b&gt;' not in a or '{{' in a:
        raise Void(f'AUTHORED did not nest About → Team → Alumni with its hostile words inert: {a}')
    gh = rec['reads'][('ghost', '/')]
    if '<summary>Topics</summary>' not in gh or '>Long-form<' not in gh or '>+' in gh or '>-' in gh:
        raise Void(f'GHOST did not nest Topics with its prefixes gone: {gh}')
    two = rec['reads'][('ghost', rec['pages'][3])]
    if 'nav-current-parent' not in two:
        raise Void(f'the tag\'s page 2 carries no nav-current-parent: {two}')
    return rows


def section(local_rows, rec, rows, partials):
    out = [f'## {SECTION}. Inflozo\'s own navigation partial on a real Ghost — Ghost\'s `+`/`-` prefixes nested on the server '
           'with `match`, `lookup` and `split`, children authored in Inflozo behind `match url`, `nav-current-parent` on an '
           'archive\'s page 2, and every page equal to the canvas; Ghost\'s own default partial as the control · T1 · '
           f'{__import__("datetime").date.today().isoformat()}', '',
           f'Recorded by `{COMMAND}` (Story 9.1a, R-111). T1 only (R-238); the Ghost 5 rendering is DW-326\'s, at Story 15.7.', '',
           '| Tree | Ghost | gscan | Errors / warnings |', '|---|---|---|---|']
    out += [f'| {n} | {m} | {v} | 0 / 0 |' for n, m, v in local_rows]
    out += ['', f'T1\'s navigation for the run: `{json.dumps(rec["items"])}`; the busiest tag `{rec["tag"]}`. Put back byte for '
            f'byte, and `{rec["previous"]}` active again, every probe theme deleted.', '', '| Theme | Page | Read |', '|---|---|---|']
    out += [f'| {n} | `{p}` | {r} |' for n, p, r in rows]
    out += ['', '### What it means', '',
            '- **Ghost 6 nests `+` and `-` on the server.** `match` with `~^`, `lookup ../navigation @number` for the next item and '
            '`split` with its pieces printed one by one turned the flat list into a `<details>` drop-down with the prefixes gone, '
            'and `-Long--form` printed `Long-form` (split drops empty pieces). So research §2.1 row 29 — "Handlebars cannot strip a '
            '+/−/| label prefix server-side" — is false on Ghost 6, and the export\'s JavaScript-only ruling (D2) rested on it.',
            '- **The partial is what changed it**: the control, Ghost\'s own default partial over the same items, printed the flat '
            'list with the prefixes.',
            '- **Authored children are compiled in**, keyed by their parent\'s URL, two levels; a child\'s markup and braces '
            'printed as text.',
            '- **`nav-current-parent` is Ghost\'s `link_class`**, quirk included, and the canvas draws exactly those classes '
            '(DW-231).',
            '- **A `#` item is current on Home.** `+Topics`, whose url is `#`, carried `nav-current` on `/` and on no other page '
            'read, under Ghost\'s default partial and Inflozo\'s alike; the canvas draws the same.',
            f'- **How it compared.** `posts_per_page` was {PER_PAGE} (the busiest tag\'s count less one, so its page 2 exists). Each '
            'page\'s menu and the canvas\'s were put through one DOM serialiser and compared node for node, as `agreement.test.ts` '
            'compares: the compiler writes a child\'s braces as `&#123;`, which the DOM serialises as `{` — the same node.',
            '- **What this does NOT say.** No Ghost 5 site rendered anything (R-238): the Ghost 5 tree, which prints the flat '
            'list, passed gscan 4.49.7 locally. The partials as uploaded:', '']
    for name in ('authored', 'ghost'):
        out += [f'`{name}`:', '', '```hbs', partials[name].rstrip('\n'), '```', '']
    return '\n'.join(out)


def write_section(text):
    """Replace an earlier §100 IN PLACE, or append — a re-run re-records rather than leaving two."""
    body = open(MEASUREMENTS, encoding='utf8').read().rstrip('\n')
    at = body.find(f'\n## {SECTION}. ')
    head, tail = (body, '') if at == -1 else (body[:at], body[at + 1:].partition('\n## ')[2])
    with open(MEASUREMENTS, 'w', encoding='utf8') as f:
        f.write(head.rstrip('\n') + '\n\n' + text.rstrip('\n') + '\n' + (f'\n## {tail}\n' if tail else ''))


if __name__ == '__main__':
    if sys.argv[1:]:
        print(__doc__)   # a recorder that ran on `--help` would upload to T1; the docstring is the help
        sys.exit(0)
    nonce = secrets.token_hex(4)
    try:
        if os.environ.get('LOCAL_ONLY') != '1' and not os.environ.get('REJUDGE'):
            env = shim.load_env()
            g = shim.Ghost(env['GHOST6_URL'], env['GHOST6_STAFF_ACCESS_TOKEN'], '6', env['GHOST6_CONTENT_API_KEY'])
            arch = assembly.archives(g)   # read-only: the tag whose page 2 the run reads sets posts_per_page
            PER_PAGE = min(PER_PAGE, arch['tag'][1] - 1)
        trees = compiled(nonce)
        local_rows = local_half(trees)
        print('  local half: every tree passes its gscans, the Ghost 5 tree carries no split')
        for name in ('authored', 'ghost', 'ghost5'):
            print(f'\n  partials/navigation.hbs — {name}:\n' + trees[name]['partials/navigation.hbs'])
        if os.environ.get('LOCAL_ONLY') == '1':
            print('\n  LOCAL_ONLY=1 — nothing uploaded, nothing written.')
            sys.exit(0)
        if os.environ.get('REJUDGE'):   # a NAV_DUMP of an earlier run's T1 reads, judged again: no server touched
            rec = json.load(open(os.environ['REJUDGE']))
            rec['reads'] = {(n, p): l for n, p, l in rec['reads']}
        else:
            rec = t1_half(g, trees, nonce, arch)
        if os.environ.get('NAV_DUMP'):   # what T1 printed, kept so a void can be read again without another T1 run
            json.dump({**{k: v for k, v in rec.items() if k != 'reads'}, 'reads': [[n, p, l] for (n, p), l in rec['reads'].items()]},
                      open(os.environ['NAV_DUMP'], 'w'), indent=1)
        rows = judge(rec)
        write_section(section(local_rows, rec, rows, {n: trees[n]['partials/navigation.hbs'] for n in ('authored', 'ghost')}))
        print(f'\n  MEASUREMENTS §{SECTION} written.')
    except (Void, RuntimeError, urllib.error.URLError, OSError, KeyError, subprocess.SubprocessError, ValueError) as err:
        print(f'\n  ** VOID. {type(err).__name__}: {err}')
        sys.exit(1)
