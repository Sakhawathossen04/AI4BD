import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, dirname, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
if (!existsSync(resolve(dist,'index.html'))) throw Error('Run npm run build first.');
const port = Number(process.env.PORT || 3000);
const config = JSON.parse(await readFile(resolve(root,'vercel.json'),'utf8'));
const headers = Object.fromEntries(config.headers[0].headers.map(({key,value})=>[key,value]));
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8','.xml':'application/xml; charset=utf-8'};
const send = (res,status,body,type,head=false)=>{res.writeHead(status,{...headers,'Content-Type':type,'Content-Length':Buffer.byteLength(body),'Cache-Control':'no-store'});res.end(head?undefined:body);};
createServer(async(req,res)=>{
  const head = req.method==='HEAD';
  if(req.method!=='GET' && !head){res.setHeader('Allow','GET, HEAD');return send(res,405,'Method not allowed','text/plain');}
  try {
    const path = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if(path.includes('\0') || path.includes('\\')) return send(res,400,'Bad request','text/plain',head);
    const file = resolve(dist,'.'+(path==='/'?'/index.html':path));
    if(!file.startsWith(dist+sep)) return send(res,403,'Forbidden','text/plain',head);
    let content; try { if(!(await stat(file)).isFile()) throw Error('Not file'); content=await readFile(file); } catch {return send(res,404,await readFile(resolve(dist,'404.html')),types['.html'],head);}
    return send(res,200,content,types[extname(file)]||'application/octet-stream',head);
  } catch {return send(res,400,'Bad request','text/plain',head);}
}).listen(port,'127.0.0.1',()=>console.log(`AI4BD preview: http://localhost:${port}`));
