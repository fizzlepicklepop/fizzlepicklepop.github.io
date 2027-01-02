from pathlib import Path
production=Path('index.html').read_text()
vendor=Path('vendor.bundle.js').read_text().replace('</script','<\\/script')
assert production.count(vendor)==1, 'Run npm run build before making test page'
Path('mock.html').write_text(production.replace(vendor,Path('mock-vendor.js').read_text(),1))
print('Created mock.html for local protocol testing ONLY; do not deploy it.')
