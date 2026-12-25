"""Ajoute un fichier Swift, JSON ou xcprivacy au projet Xcode, sans ouvrir Xcode.
   python3 scripts/xcode-add.py Shared/NoorReminderList.swift app widgets"""
import hashlib, re, sys
P = 'ios/App/App.xcodeproj/project.pbxproj'
path, targets = sys.argv[1], sys.argv[2:]
folder, name = path.rsplit('/', 1)
s = open(P).read()
uid = lambda x: 'B1' + hashlib.md5(x.encode()).hexdigest()[:22].upper()
kind = {'swift': 'sourcecode.swift', 'json': 'text.json', 'xcprivacy': 'text.xml'}[name.rsplit('.', 1)[1]]
phase = 'Sources' if name.endswith('.swift') else 'Resources'
ref = uid('ref' + path)
assert ref not in s, 'déjà dans le projet'
s = s.replace('/* End PBXFileReference section */', f'\t\t{ref} /* {name} */ = {{isa = PBXFileReference; lastKnownFileType = {kind}; path = {name}; sourceTree = "<group>"; }};\n/* End PBXFileReference section */')
group = folder.rsplit('/', 1)[-1]
m = re.search(r'/\* ' + re.escape(group) + r' \*/ = \{\n\t\t\tisa = PBXGroup;\n\t\t\tchildren = \(\n', s)
s = s[:m.end()] + f'\t\t\t\t{ref} /* {name} */,\n' + s[m.end():]
for t in targets:
    target, b = {'app': 'App', 'widgets': 'NoorWidgets'}[t], uid(f'build{t}{path}')
    s = s.replace('/* End PBXBuildFile section */', f'\t\t{b} /* {name} in {phase} */ = {{isa = PBXBuildFile; fileRef = {ref} /* {name} */; }};\n/* End PBXBuildFile section */')
    phases = re.search(r'/\* ' + target + r' \*/ = \{\n\t\t\tisa = PBXNativeTarget;.*?buildPhases = \((.*?)\);', s, re.S).group(1)
    pid = re.search(r'([0-9A-F]{24}) /\* ' + phase + r' \*/', phases).group(1)
    m = re.search(pid + r' /\* \w+ \*/ = \{.*?files = \(\n', s, re.S)
    s = s[:m.end()] + f'\t\t\t\t{b} /* {name} in {phase} */,\n' + s[m.end():]
open(P, 'w').write(s)
print(path, '→', ', '.join(targets))
