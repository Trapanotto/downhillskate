// tiny static server:  node server.mjs [port] [--open]
import http from 'http';import fs from 'fs';import path from 'path';import{fileURLToPath}from'url';import{exec}from'child_process';
const root=path.dirname(fileURLToPath(import.meta.url)),port=+process.argv.find(a=>/^\d+$/.test(a))||5178;
const T={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.bin':'application/octet-stream','.hdr':'application/octet-stream','.svg':'image/svg+xml','.woff2':'font/woff2'};
http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(root,p);
 if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
 r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream','Content-Length':fs.statSync(f).size,'Cache-Control':'no-cache'});fs.createReadStream(f).pipe(r)
}).listen(port,'127.0.0.1',()=>{console.log(`http://localhost:${port}/`);if(process.argv.includes('--open'))exec(`start "" http://localhost:${port}/`)}).on('error',e=>{if(e.code==='EADDRINUSE'&&process.argv.includes('--open')){exec(`start "" http://localhost:${port}/`)}else throw e});
