const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT || 3000);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, "public");
const DATA = path.join(ROOT, "data");
const RESPONSES_DIR = path.join(DATA, "responses");
const ALL_FILE = path.join(DATA, "responses.json");

fs.mkdirSync(RESPONSES_DIR, { recursive:true });
if(!fs.existsSync(ALL_FILE)) fs.writeFileSync(ALL_FILE, "[]\n", "utf8");

const sessions = new Map();

function json(res,status,payload){
  const body=JSON.stringify(payload);
  res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"});
  res.end(body);
}
function parseCookies(req){
  const out={};
  (req.headers.cookie||"").split(";").forEach(part=>{
    const i=part.indexOf("=");
    if(i>0) out[part.slice(0,i).trim()]=decodeURIComponent(part.slice(i+1).trim());
  });
  return out;
}
function isAdmin(req){
  const token=parseCookies(req).admin_session;
  return token && sessions.has(token);
}
function safeString(v,max=2000){
  return typeof v==="string" ? v.trim().slice(0,max) : "";
}
function validatePayload(p){
  if(!p || typeof p!=="object") return "Некорректный JSON";
  if(!Array.isArray(p.flowers) || !Array.isArray(p.activities)) return "Некорректные списки";
  if(p.flowers.length>20 || p.activities.length>20) return "Слишком много вариантов";
  const strings=[...p.flowers,...p.activities];
  if(strings.some(x=>typeof x!=="string" || x.length>200)) return "Некорректное значение";
  if(!/^\d{4}-\d{2}-\d{2}$/.test(p.date||"")) return "Некорректная дата";
  if(!/^\d{2}:\d{2}$/.test(p.time||"")) return "Некорректное время";
  if(!safeString(p.location,500)) return "Не указано место";
  return null;
}
function readBody(req){
  return new Promise((resolve,reject)=>{
    let data="";
    req.on("data",chunk=>{
      data+=chunk;
      if(data.length>100000){req.destroy();reject(new Error("payload too large"));}
    });
    req.on("end",()=>resolve(data));
    req.on("error",reject);
  });
}
function slugTimestamp(date,id){
  return date.toISOString().replace(/[:.]/g,"-")+"_"+id;
}
function saveResponse(p){
  const now=new Date();
  const id=crypto.randomBytes(6).toString("hex");
  const item={
    id,
    submittedAt:now.toISOString(),
    flowers:p.flowers.map(x=>safeString(x,200)),
    customFlowers:safeString(p.customFlowers,500),
    activities:p.activities.map(x=>safeString(x,200)),
    date:safeString(p.date,20),
    time:safeString(p.time,10),
    location:safeString(p.location,500),
    wishes:safeString(p.wishes,2000)
  };
  const filename=slugTimestamp(now,id)+".json";
  fs.writeFileSync(path.join(RESPONSES_DIR,filename),JSON.stringify(item,null,2)+"\n","utf8");
  let all=[];
  try{all=JSON.parse(fs.readFileSync(ALL_FILE,"utf8")); if(!Array.isArray(all)) all=[];}catch{}
  all.push(item);
  fs.writeFileSync(ALL_FILE,JSON.stringify(all,null,2)+"\n","utf8");
  return item;
}
function htmlEscape(s){
  return String(s).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]));
}
function adminPage(){
  let all=[];
  try{all=JSON.parse(fs.readFileSync(ALL_FILE,"utf8"));}catch{}
  const rows=all.slice().reverse().map(x=>`
    <tr>
      <td>${htmlEscape(new Date(x.submittedAt).toLocaleString("ru-RU"))}</td>
      <td>${htmlEscape([...x.flowers,...(x.customFlowers?[x.customFlowers]:[])].join(", "))}</td>
      <td>${htmlEscape(x.activities.join(", "))}</td>
      <td>${htmlEscape(x.date)}</td>
      <td>${htmlEscape(x.time)}</td>
      <td>${htmlEscape(x.location)}</td>
    </tr>`).join("");
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ответы</title>
  <style>body{font-family:Arial,sans-serif;background:#fff4ef;color:#54231f;padding:24px}table{width:100%;border-collapse:collapse;background:white;border-radius:14px;overflow:hidden}th,td{padding:12px;border-bottom:1px solid #f2ddd8;text-align:left;font-size:13px;vertical-align:top}th{background:#ffe2dc}h1{font-size:28px}.empty{padding:30px;background:white;border-radius:14px}</style></head><body>
  <h1>Ответы на свидание ❤️</h1>${rows?`<table><thead><tr><th>Дата отправки</th><th>Цветы</th><th>Занятия</th><th>Дата свидания</th><th>Время</th><th>Место</th></tr></thead><tbody>${rows}</tbody></table>`:`<div class="empty">Пока нет ответов.</div>`}</body></html>`;
}
function serveStatic(req,res){
  let urlPath=decodeURIComponent(new URL(req.url,`http://${req.headers.host||"localhost"}`).pathname);
  if(urlPath==="/") urlPath="/index.html";
  const file=path.normalize(path.join(PUBLIC,urlPath));
  if(!file.startsWith(PUBLIC)) return json(res,403,{error:"Forbidden"});
  fs.stat(file,(err,st)=>{
    if(err || !st.isFile()) return json(res,404,{error:"Not found"});
    const ext=path.extname(file).toLowerCase();
    const types={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"application/javascript; charset=utf-8",".jpg":"image/jpeg",".jpeg":"image/jpeg",".png":"image/png",".svg":"image/svg+xml"};
    res.writeHead(200,{"Content-Type":types[ext]||"application/octet-stream","Cache-Control":ext===".html"?"no-store":"public, max-age=86400"});
    fs.createReadStream(file).pipe(res);
  });
}

const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,`http://${req.headers.host||"localhost"}`);
    if(req.method==="POST" && url.pathname==="/api/responses"){
      const raw=await readBody(req);
      let p; try{p=JSON.parse(raw);}catch{return json(res,400,{success:false,error:"Некорректный JSON"});}
      const err=validatePayload(p);
      if(err) return json(res,400,{success:false,error:err});
      const saved=saveResponse(p);
      return json(res,201,{success:true,id:saved.id,submittedAt:saved.submittedAt});
    }
    if(req.method==="GET" && url.pathname==="/api/responses"){
      if(!isAdmin(req)) return json(res,401,{error:"Unauthorized"});
      let all=[]; try{all=JSON.parse(fs.readFileSync(ALL_FILE,"utf8"));}catch{}
      return json(res,200,all);
    }
    if(req.method==="GET" && url.pathname==="/admin"){
      if(!isAdmin(req)){
        res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"});
        return res.end(`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Admin</title><body style="font-family:Arial;display:grid;place-items:center;min-height:100vh;background:#fff4ef"><form method="POST" action="/admin/login" style="background:white;padding:30px;border-radius:20px;box-shadow:0 10px 40px #0001"><h2>Вход в админку ❤️</h2><input name="password" type="password" placeholder="Пароль" required style="padding:12px;border-radius:10px;border:1px solid #ddd"><button style="padding:12px 18px;margin-left:8px;border:0;border-radius:10px;background:#ff7182;color:white">Войти</button></form></body></html>`);
      }
      return res.end(adminPage());
    }
    if(req.method==="POST" && url.pathname==="/admin/login"){
      const raw=await readBody(req);
      const password=new URLSearchParams(raw).get("password")||"";
      if(!ADMIN_PASSWORD || !crypto.timingSafeEqual(Buffer.from(password),Buffer.from(ADMIN_PASSWORD))){
        res.writeHead(401,{"Content-Type":"text/plain; charset=utf-8"}); return res.end("Неверный пароль");
      }
      const token=crypto.randomBytes(32).toString("hex");
      sessions.set(token,Date.now());
      res.writeHead(302,{"Location":"/admin","Set-Cookie":`admin_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400`});
      return res.end();
    }
    if(req.method==="POST" && url.pathname==="/admin/logout"){
      const token=parseCookies(req).admin_session; if(token) sessions.delete(token);
      res.writeHead(302,{"Location":"/admin","Set-Cookie":"admin_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0"}); return res.end();
    }
    return serveStatic(req,res);
  }catch(e){
    console.error(e);
    json(res,500,{error:"Internal server error"});
  }
});
server.listen(PORT,()=>console.log(`Romantic invite running on http://localhost:${PORT}`));
