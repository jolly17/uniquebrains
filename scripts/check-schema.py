# compares tables/columns/rpcs used in src and supabase/functions with the live db
# usage: python3 scripts/check-schema.py   (reads .env for url + service role key)
import json, re, sys, os, urllib.request

env = dict(l.strip().split('=', 1) for l in open('.env') if '=' in l and not l.startswith('#'))
key = env['SUPABASE_SERVICE_ROLE_KEY']
req = urllib.request.Request(env['VITE_SUPABASE_URL'] + '/rest/v1/', headers={'apikey': key, 'Authorization': 'Bearer ' + key})
api = json.load(urllib.request.urlopen(req))
schema = {k: set(v.get('properties', {})) for k, v in api['definitions'].items()}
# known gaps, kept on purpose. students: parent child-profiles, table dropped in 060
KNOWN = {'table students missing'}
rpcs = {p[5:] for p in api['paths'] if p.startswith('/rpc/')}
issues = []
STR = r'(?:"([^"]*)"|\'([^\']*)\'|`([^`]*)`)'

def split_top(s):
    out, depth, cur = [], 0, ''
    for ch in s:
        if ch == '(': depth += 1
        if ch == ')': depth -= 1
        if ch == ',' and depth == 0:
            out.append(cur); cur = ''
        else: cur += ch
    out.append(cur)
    return [x.strip() for x in out if x.strip()]

def check_select(table, sel, where):
    if table not in schema: return
    sel = re.sub(r'\s+', '', sel)
    for part in split_top(sel):
        if part == '*' or part.startswith('...'): part = part.lstrip('.')
        if part == '*': continue
        m = re.match(r'^(?:([a-zA-Z_]+):)?([a-zA-Z_]+)(?:!(?!inner|left)([a-zA-Z_]+))?(?:!inner|!left)?(?:\((.*)\))?$', part, re.S)
        if not m:
            m2 = re.match(r'^(?:[a-zA-Z_]+:)?([a-zA-Z_]+)(?:::\w+)?$', part)
            if m2 and m2.group(1) not in schema[table]: issues.append(f'{where}: {table}.{m2.group(1)} missing (select)')
            elif not m2 and '${' not in part: issues.append(f'{where}: unparsed select part {part!r}')
            continue
        alias, name, hint, inner = m.group(1), m.group(2), m.group(3), m.group(4)
        # alias:fk_col(...) embeds the table the alias names
        if inner is not None and alias in schema and name in schema[table]: name = alias
        if inner is None:
            if name not in schema[table] and name not in ('count',): issues.append(f'{where}: {table}.{name} missing (select)')
        else:
            target = name if name in schema else None
            if hint and hint in schema: target = hint
            if target is None and name not in ('count',):
                issues.append(f'{where}: embedded {name} not a table'); continue
            if hint and hint not in schema and hint not in schema[table] and hint not in schema.get(name, ()):
                issues.append(f'{where}: fk hint {table}->{name}!{hint} column missing')
            if target: check_select(target, inner, where)

for root in ('src', 'supabase/functions'):
  for dp, dn, fn in os.walk(root):
      if 'node_modules' in dp: continue
      for f in fn:
          if not f.endswith(('.ts', '.tsx')) or '.test.' in f: continue
          p = os.path.join(dp, f); src = open(p).read()
          for m in re.finditer(r'\.from\(\s*' + STR + r'\s*\)', src):
              table = next(g for g in m.groups() if g is not None)
              if re.search(r'storage\s*$', src[:m.start()]): continue
              line = src[:m.start()].count('\n') + 1
              where = f'{p}:{line}'
              # chain until next ; or .from( at depth 0, roughly
              chain = src[m.end(): m.end() + 1500]
              cut = re.search(r';\s*\n|\n\s*\n|supabase\b|\.from\(|\bdb\b', chain)
              if cut: chain = chain[:cut.start()]
              if table not in schema:
                  if not re.search(r'\.(upload|getPublicUrl|remove|download|list|createSignedUrl)\(', chain):
                      issues.append(f'{where}: table {table} missing')
                  continue
              for sm in re.finditer(r'\.select\(\s*' + STR, chain):
                  check_select(table, next(g for g in sm.groups() if g is not None), where)
              for fm in re.finditer(r'\.(eq|neq|in|is|gt|gte|lt|lte|like|ilike|order|contains|overlaps|not|match)\(\s*' + STR, chain):
                  full = next(g for g in fm.groups()[1:] if g is not None)
                  if '${' in full or '!' in full: continue
                  parts = full.split('->')[0].split('.')
                  t, col = table, parts[0]
                  if len(parts) > 1 and parts[0] in schema: t, col = parts[0], parts[1]
                  if col not in schema[t]: issues.append(f'{where}: {t}.{col} missing (.{fm.group(1)})')
              for om in re.finditer(r'\.or\(\s*' + STR, chain):
                  for cond in next(g for g in om.groups() if g is not None).split(','):
                      col = cond.split('.')[0]
                      if col and '${' not in col and col not in schema[table]: issues.append(f'{where}: {table}.{col} missing (.or)')
              for wm in re.finditer(r'\.(insert|update|upsert)\(\s*\[?\s*\{', chain):
                  i = wm.end(); depth = 1; body = ''
                  while i < len(chain) and depth:
                      c = chain[i]; depth += c == '{'; depth -= c == '}'; body += c; i += 1
                  top, d = '', 0
                  for c in body:
                      if c in '{[(': d += 1
                      if c in '}])': d -= 1
                      top += c if d == 0 else ' '
                  for km in re.finditer(r'(?:^|,)\s*([a-zA-Z_]+)\s*(?=[:,}]|$)', top):
                      k = km.group(1)
                      if k not in schema[table]: issues.append(f'{where}: {table}.{k} missing (.{wm.group(1)})')
          for m in re.finditer(r'\.rpc\(\s*' + STR, src):
              name = next(g for g in m.groups() if g is not None)
              if name not in rpcs:
                  issues.append(f'{p}:{src[:m.start()].count(chr(10)) + 1}: rpc {name} missing')

issues = {i for i in issues if not any(i.endswith(k) for k in KNOWN)}
print('\n'.join(sorted(issues)) or 'schema ok')
sys.exit(1 if issues else 0)
