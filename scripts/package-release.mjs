import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { deflateRawSync } from 'node:zlib';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const dist = resolve(root, 'dist');
const release = resolve(root, 'release');
let html = (await readFile(resolve(dist, 'index.html'), 'utf8')).replace(/\r\n?/g, '\n');

const inlineAsset = async (pattern, tag, type, attributes = '') => {
  let count = 0;
  html = await replaceAsync(html, pattern, async (_match, path) => {
    count += 1;
    const asset = await readFile(resolve(dist, path.replace(/^\.\//, '')), 'utf8');
    return `<${tag}${attributes}>${asset.replaceAll('</script', '<\\/script')}</${tag}>`;
  });
  if (count !== 1) throw new Error(`El build debe contener exactamente un recurso ${type}.`);
};

await inlineAsset(
  /<script type="module" crossorigin src="([^"]+)"><\/script>/g,
  'script',
  'JavaScript',
  ' type="module"',
);
await inlineAsset(/<link rel="stylesheet" crossorigin href="([^"]+)"\s*\/?\s*>/g, 'style', 'CSS');
if (!html.includes('<script type="module">'))
  throw new Error('El juego incrustado debe conservar el tipo module para esperar al DOM.');
if (!html.includes('id="app-version"'))
  throw new Error('El HTML de release no contiene el indicador de versión.');
await mkdir(release, { recursive: true });
const htmlPath = resolve(release, 'index.html');
await writeFile(htmlPath, html, 'utf8');
const zip = createZip('index.html', Buffer.from(html));
await writeFile(resolve(release, 'orbital-scrap-itch.zip'), zip);

function replaceAsync(value, pattern, replacer) {
  const matches = [...value.matchAll(pattern)];
  return Promise.all(matches.map(async (match) => [match[0], await replacer(...match)])).then(
    (rows) => {
      for (const [from, to] of rows) value = value.replace(from, to);
      return value;
    },
  );
}

function createZip(name, contents) {
  const filename = Buffer.from(name);
  const compressed = deflateRawSync(contents);
  const crc = crc32(contents);
  const stamp = dosTimestamp(new Date());
  const local = Buffer.alloc(30 + filename.length);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(8, 8);
  local.writeUInt16LE(stamp.time, 10);
  local.writeUInt16LE(stamp.date, 12);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(compressed.length, 18);
  local.writeUInt32LE(contents.length, 22);
  local.writeUInt16LE(filename.length, 26);
  filename.copy(local, 30);

  const central = Buffer.alloc(46 + filename.length);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(8, 10);
  central.writeUInt16LE(stamp.time, 12);
  central.writeUInt16LE(stamp.date, 14);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(compressed.length, 20);
  central.writeUInt32LE(contents.length, 24);
  central.writeUInt16LE(filename.length, 28);
  filename.copy(central, 46);

  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(central.length, 12);
  end.writeUInt32LE(local.length + compressed.length, 16);
  return Buffer.concat([local, compressed, central, end]);
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function dosTimestamp(date) {
  return {
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
    date: ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
  };
}
