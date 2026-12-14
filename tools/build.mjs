// Build a single offline, portable game. No dependencies or server needed.
import { readFileSync, writeFileSync } from 'node:fs';
const read = path => readFileSync(new URL('../' + path, import.meta.url));
const source = path => read('src/' + path).toString();
const css = source('castle.css').replaceAll('url(../assets/dance.png)', 'var(--dance)');
const data = path => 'data:image/png;base64,' + read('assets/' + path).toString('base64');
const html = source('game.html')
  .replace('<link rel="stylesheet" href="trips.css">', () => '<style>\n' + source('trips.css') + '\n</style>')
  .replace('<link rel="stylesheet" href="castle.css">', () =>
    '<style>\n:root { --dance:url(' + data('dance.png') + '); }\n' + css + '\n</style>')
  .replace(/<script src="(.+?\.js)"><\/script>/g, (_, file) => '<script>\n' + source(file) + '\n</script>')
  .replace(/\.\.\/assets\/(\w+\.png)/g, (_, file) => data(file));
writeFileSync(new URL('../Maeve.html', import.meta.url), html);
