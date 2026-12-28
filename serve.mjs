import http from 'node:http'
import {readFile} from 'node:fs/promises'
const types={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json'}
const server=http.createServer(async(req,res)=>{
  const path=req.url==='/'?'/reference/index.html':req.url
  if(req.method!=='GET'||!/^\/(reference|inputs)\/[a-z0-9_-]+\.(html|css|js|json)$/.test(path)){
    res.writeHead(404).end();return
  }
  try{
    const content=await readFile(new URL('.'+path,import.meta.url))
    res.writeHead(200,{'Content-Type':types[path.split('.').pop()]+'; charset=UTF-8','Cache-Control':'no-store'}).end(content)
  }catch{res.writeHead(404).end()}
})
server.requestTimeout=10000
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'))
