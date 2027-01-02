"""Run from development after building, with prior v2.0 ZIP as argument.
   Use this development directory as test server root. Never deploy old-mock.html,
   mock.html, or upgrade/. Re-run preparation before every upgrade test."""
import re
import sys
import zipfile
from pathlib import Path
from shutil import copyfile,copytree
if len(sys.argv)!=2:
    raise SystemExit('Usage: python prepare_upgrade_test.py path/to/v2.0.zip')
vendor=Path('vendor.bundle.js').read_text().replace('</script','<\\/script')
with zipfile.ZipFile(sys.argv[1]) as z:
    old=z.read('index.html').decode()
    assert old.count(vendor)==1,'Expected original v2.0 vendor bundle'
    Path('old-mock.html').write_text(old.replace(vendor,Path('mock-vendor.js').read_text(),1))
    for n in ('index.html','manifest.webmanifest','sw.js','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png'):
        f=Path('upgrade')/n;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(z.read(n))
for name in ('manifest.webmanifest','sw.js'):
    copyfile(Path('..')/name,name)
copytree('../icons','icons',dirs_exist_ok=True)
print('Ready: run python -m http.server 8766 --bind 127.0.0.1; then set MB_TEST_ROOT to this directory and run python test_upgrade.py')
