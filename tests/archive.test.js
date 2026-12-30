const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name));
const page = read('index.html').toString();
const archive = JSON.parse(page.split('id="archive">')[1].split('</script>')[0]);

test('offline viewer embeds the source files, report and both original builds', () => {
  assert.doesNotMatch(page, /<(?:script|link|img)\b[^>]*\s(?:src|href)=["']https?:/i);
  assert.equal(Object.keys(archive.files).length, 24);
  for (const [name, text] of Object.entries(archive.files)) {
    assert.match(name, /^(screensaver\/)?[\w.]+$/);
    assert.equal(text, read(name).toString('latin1').replaceAll('\x85','…'));
  }
  for (const [name, encoded] of [
    ['Erik_ECE4401_Project_Report.pdf', archive.report],
    ['ves_toplevel.bit', archive.bitstream], ['screensaver/screensaver.bit', archive.trollbit]
  ]) {
    assert.ok(read(name).equals(Buffer.from(encoded, 'base64')), name);
  }
});

test('each sprite has one RGB332 byte per pixel', () => {
  for (const [name,width] of [['smile_175x175.coe',175],['screensaver/trollface.coe',200]]) {
    const data = archive.files[name].split('memory_initialization_vector=')[1].trim();
    assert.ok(data.endsWith(';'));
    const bytes = data.slice(0,-1).split(',');
    assert.equal(bytes.length,width*175);
    assert.ok(bytes.every(b=>/^\s*[a-f\d]{2}\s*$/i.test(b)));
  }
});
