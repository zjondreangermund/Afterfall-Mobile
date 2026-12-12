const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'web'),vendor=path.join(__dirname,'node_modules','three');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.glb':'model/gltf-binary','.json':'application/json; charset=utf-8','.md':'text/plain; charset=utf-8'};
http.createServer((req,res)=>{let url;try{url=new URL(req.url,'http://localhost');}catch{res.writeHead(400);return res.end();}if(url.pathname==='/health'){res.writeHead(200,{'Content-Type':'text/plain'});return res.end('ok');}
let prefix=url.pathname.startsWith('/vendor/three/')?vendor:root,rel=prefix===vendor?url.pathname.slice(14):url.pathname==='/'?'index.html':url.pathname.slice(1);let file=path.resolve(prefix,rel);if(!file.startsWith(prefix+path.sep)||!mime[path.extname(file)]){res.writeHead(404);return res.end('Not found');}
fs.stat(file,(err,stat)=>{if(err||!stat.isFile()){res.writeHead(404);return res.end('Not found');}res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Content-Length':stat.size,'Cache-Control':file.endsWith('.html')?'no-store':'public,max-age=300','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'});if(req.method==='HEAD')return res.end();fs.createReadStream(file).pipe(res);});
}).listen(Number(process.env.PORT)||3000,'0.0.0.0');
