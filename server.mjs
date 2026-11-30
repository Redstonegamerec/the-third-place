import http from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import {resolve, sep, extname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('./dist', import.meta.url));
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.ttf':'font/ttf','.svg':'image/svg+xml'};
const server = http.createServer(async (req,res) => {
  let status = 200, file;
  try {
    const path = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    file = resolve(root, '.' + path);
    if (file !== root && !file.startsWith(root+sep)) throw Error();
    if ((await stat(file)).isDirectory()) file = resolve(file,'index.html');
    await stat(file);
  } catch {
    file = resolve(root,'404.html');
    status = 404;
  }
  try {
    const body = await readFile(file);
    res.writeHead(status,{'Content-Type':mime[extname(file)] || 'application/octet-stream'});
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {res.writeHead(500).end();}
});
const port = Number(process.env.PORT || 4173);
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port));
