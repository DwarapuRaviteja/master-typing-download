import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"application/javascript; charset=utf-8",".png":"image/png",".md":"text/plain; charset=utf-8",".sql":"text/plain; charset=utf-8"};
const port=Number(process.env.PORT || 8080);
http.createServer(async(req,res)=>{
 try{
   const url=new URL(req.url,"http://localhost");
   const requested=decodeURIComponent(url.pathname);
   const file=path.resolve(root,"."+ (requested==="/" ? "/index.html" : requested));
   if(!file.startsWith(root+path.sep)) throw Error("Invalid path");
   const body=await fs.readFile(file);
   res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"application/octet-stream","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});res.end(body);
 }catch{res.writeHead(404);res.end("Not found");}
}).listen(port,"127.0.0.1",()=>console.log("MASTER TYPING portal: http://localhost:"+port));
