import { cricketData, cricketImage, decide, approveBatch, enqueue, original, previewPoster, posterParts } from "./cricket";
import { scanPoster } from "./posterLayers";
import { normalize } from "../src/posterModel";
import type { Plugin } from "vite";
import type { IncomingMessage, ServerResponse } from "node:http";
import { resolveLink, resolveFeed, isAllowedImageHost } from "./linkPreview";
import { getKeyStatuses, setKey, testKey, isApiKeyName, API_KEY_NAMES } from "./apiKeys";
import { clearApifyCache } from "./apify";
import { getStatus, listPicked, registerLinks, collectNow, type WatchedLink } from "./pickedPosts";
import { getRule, getAllRules, saveRule, removeRule } from "./editRules";

/** The shape shared by Vite's dev server and preview server middleware stacks. */
type MiddlewareServer = {
  middlewares: {
    use: (fn: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void;
  };
};

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function sendJson(res: ServerResponse, status: number, body: unknown) {
  const payload = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.end(payload);
}

function readBody(req: IncomingMessage, limit = 64 * 1024): Promise<string> {
  return new Promise(resolve => {
    let data = "";
    req.on("data", chunk => {
      data += chunk;
      if (data.length > limit) req.destroy();
    });
    req.on("end", () => resolve(data));
    req.on("error", () => resolve(""));
  });
}

async function handleCricket(req:IncomingMessage,res:ServerResponse){
 const params=new URL(req.url||"/","http://localhost").searchParams
 if(req.method==="GET" && params.has("id")){
   const id=params.get("id")!
   const post=params.has("original")?listPicked().find(p=>p.id===id&&p.categoryId&&p.posterUrl):null
   const bytes=post?await original(post):cricketImage(id,params.has("original"))
   if(!bytes)return sendJson(res,404,{ok:false})
   res.setHeader("Content-Type","image/jpeg")
   res.setHeader("Cache-Control","private, max-age=3600")
   return res.end(bytes)
 }
 if(req.method==="POST"){
   if(!req.headers["content-type"]?.startsWith("application/json") || req.headers["sec-fetch-site"]==="cross-site")return sendJson(res,403,{ok:false})
   const {action,id,version,rule,baseOnly,items,region,includeObjects}=JSON.parse(await readBody(req, 256 * 1024))
   if(["apply","preview","split","scan","single"].includes(action)){
     const categoryId=rule?.categoryId
     if(typeof categoryId!=="string"||!categoryId||categoryId in Object.prototype)return sendJson(res,400,{message:"Invalid category."})
     if(action==="apply"&&cricketData().jobs.some(j=>j.rule.categoryId===categoryId&&["Queued","Analyzing","Editing","Saving details"].includes(j.state)))return sendJson(res,409,{message:"Wait for current edits to finish."})
     if(!rule || typeof rule.instruction!=="string" || !["1:1","4:5","9:16"].includes(rule.ratio))return sendJson(res,400,{message:"Invalid editing rule."})
     if((rule.instruction.trim()||!rule.keepText)&&!cricketData().hasKey)return sendJson(res,400,{message:"Add an OpenAI key first."})
     if(action!=="apply"){
       const post=listPicked().find(p=>p.categoryId===categoryId&&p.id===id&&p.posterUrl)
       if(!post)return sendJson(res,404,{message:"This pick has no available image."})
       if(rule.instruction.length>2000 || typeof rule.keepText!=="boolean" || !["Bold","Calm","Playful","Premium"].includes(rule.tone) || !["mint","lime","sky","rose","amber","violet"].includes(rule.palette))return sendJson(res,400,{message:"Invalid preview settings."})
       try{
         if(action==="split"||action==="scan"){
           const {background,objects}=await posterParts(post,rule)
           if(action==="scan"){
             try{return sendJson(res,200,await scanPoster(background,region,includeObjects===true))}
             catch(e){return sendJson(res,422,{message:e instanceof Error?e.message:"Text scan failed."})}
           }
           return sendJson(res,200,{background:"data:image/png;base64,"+background.toString("base64"),objects})
         }
         if(action==="single"){
           const design=normalize(rule.design)
           const current=cricketData().jobs.find(j=>j.id===post.id)
           if(design.postId!==post.id||!design.cuts?.length)return sendJson(res,400,{message:"Wrong poster selection."})
           if(current?.state==="Approved"||current?.createdAt!==version||current&&["Queued","Analyzing","Editing","Saving details"].includes(current.state))
             return sendJson(res,409,{message:"Poster changed or locked. Refresh before editing."})
           enqueue([post],"apply",id,{...rule,design,categoryId,enabled:true,updatedAt:new Date().toISOString()})
           return sendJson(res,200,{ok:true,...cricketData()})
         }
         const bytes=await previewPoster(post,rule,baseOnly===true)
         res.setHeader("Content-Type","image/jpeg")
         res.setHeader("Cache-Control","no-store")
         return res.end(bytes)
       }catch(e){
         const message=e instanceof Error && e.message.startsWith("OpenAI edit failed")?e.message:"Could not render this image. Please retry."
         return sendJson(res,422,{message})
       }
     }
     if(rule.design?.cuts?.length||rule.design?.postId)return sendJson(res,400,{message:"Save extracted layers to this poster only."})
     saveRule({...rule,categoryId,enabled:true})
     enqueue(listPicked().filter(p=>p.categoryId===categoryId),"apply")
   }else if(action==="retry")enqueue(listPicked(),"retry",id)
   else if(action==="approveAll"?!approveBatch(items):!decide(id,version,action))return sendJson(res,409,{message:"A poster changed or is unavailable. Refresh and try again."})
 }
 return sendJson(res,200,{ok:true,...cricketData()})
}

async function handlePreview(req: IncomingMessage, res: ServerResponse) {
  if (req.method === "POST") {
    const raw = await readBody(req);
    let url = "";
    try {
      url = (JSON.parse(raw) as { url?: string }).url || "";
    } catch {
      return sendJson(res, 400, { ok: false, reason: "bad-url", message: "Could not read the request." });
    }
    const result = await resolveLink(url);
    return sendJson(res, result.ok ? 200 : 422, result);
  }

  const requestUrl = new URL(req.url || "/", "http://localhost");
  const url = requestUrl.searchParams.get("url") || "";
  const result = await resolveLink(url);
  return sendJson(res, result.ok ? 200 : 422, result);
}

async function handleFeed(req: IncomingMessage, res: ServerResponse) {
  if (req.method === "POST") {
    const raw = await readBody(req);
    let url = "";
    try {
      url = (JSON.parse(raw) as { url?: string }).url || "";
    } catch {
      return sendJson(res, 400, { ok: false, reason: "bad-url", message: "Could not read the request." });
    }
    const result = await resolveFeed(url);
    return sendJson(res, result.ok ? 200 : 422, result);
  }
  const requestUrl = new URL(req.url || "/", "http://localhost");
  const url = requestUrl.searchParams.get("url") || "";
  const result = await resolveFeed(url);
  return sendJson(res, result.ok ? 200 : 422, result);
}

async function handleImage(req: IncomingMessage, res: ServerResponse) {
  const requestUrl = new URL(req.url || "/", "http://localhost");
  const src = requestUrl.searchParams.get("src") || "";
  if (!isAllowedImageHost(src)) {
    res.statusCode = 400;
    res.end("Image host not allowed");
    return;
  }
  try {
    const referer = /licdn\.(com|cn)/i.test(src)
      ? "https://www.linkedin.com/"
      : /(cdninstagram|instagram)\.com/i.test(src)
        ? "https://www.instagram.com/"
        : /(fbcdn|facebook)\.com/i.test(src)
          ? "https://www.facebook.com/"
          : "https://www.tiktok.com/";
    const upstream = await fetch(src, {
      headers: {
        "user-agent": BROWSER_UA,
        referer
      },
      signal: AbortSignal.timeout(15000)
    });
    if (!upstream.ok || !upstream.body) {
      res.statusCode = 502;
      res.end("Could not load the poster image");
      return;
    }
    res.statusCode = 200;
    res.setHeader("content-type", upstream.headers.get("content-type") || "image/jpeg");
    res.setHeader("cache-control", "public, max-age=3600");
    const buffer = Buffer.from(await upstream.arrayBuffer());
    res.end(buffer);
  } catch {
    res.statusCode = 502;
    res.end("Could not load the poster image");
  }
}

async function handleKeys(req: IncomingMessage, res: ServerResponse) {
  const method = req.method || "GET";

  if (method === "GET") {
    return sendJson(res, 200, { ok: true, keys: getKeyStatuses(), names: API_KEY_NAMES });
  }

  if (method === "POST") {
    const raw = await readBody(req);
    let name = "";
    let value = "";
    let action = "save";
    try {
      const body = JSON.parse(raw) as { name?: string; value?: string; action?: string };
      name = body.name || "";
      value = body.value || "";
      action = body.action || "save";
    } catch {
      return sendJson(res, 400, { ok: false, message: "Could not read the request." });
    }
    if (!isApiKeyName(name)) return sendJson(res, 400, { ok: false, message: "Unknown key name." });

    if (action === "test") {
      const result = await testKey(name);
      return sendJson(res, result.ok ? 200 : 422, { ...result, keys: getKeyStatuses() });
    }
    if (action === "remove") {
      const keys = setKey(name, "");
      clearApifyCache();
      return sendJson(res, 200, { ok: true, message: "Key removed.", keys });
    }
    const keys = setKey(name, value);
    clearApifyCache();
    return sendJson(res, 200, { ok: true, message: value.trim() ? "Key saved." : "Key removed.", keys });
  }

  return sendJson(res, 405, { ok: false, message: "Method not allowed." });
}

async function handlePicked(req: IncomingMessage, res: ServerResponse) {
  if (req.method === "POST") {
    const raw = await readBody(req);
    try {
      const body = JSON.parse(raw) as { links?: WatchedLink[]; action?: string };
      if (body.action === "check" || body.action === "check-cricket") {
        const status = collectNow(body.action === "check-cricket");
        return sendJson(res, 200, { ok: true, status, posts: listPicked() });
      }
      const status = registerLinks(Array.isArray(body.links) ? body.links : []);
      return sendJson(res, 200, { ok: true, status, posts: listPicked() });
    } catch {
      return sendJson(res, 400, { ok: false, message: "Could not read the request." });
    }
  }

  return sendJson(res, 200, { ok: true, status: getStatus(), posts: listPicked() });
}

async function handleRules(req: IncomingMessage, res: ServerResponse) {
  const method = req.method || "GET";

  if (method === "GET") {
    const requestUrl = new URL(req.url || "/", "http://localhost");
    const categoryId = requestUrl.searchParams.get("categoryId") || "";
    if (categoryId) return sendJson(res, 200, { ok: true, rule: getRule(categoryId) });
    return sendJson(res, 200, { ok: true, rules: getAllRules() });
  }

  if (method === "POST") {
    const raw = await readBody(req);
    let categoryId = "";
    let action = "save";
    let body: Record<string, unknown> = {};
    try {
      body = JSON.parse(raw) as Record<string, unknown>;
      categoryId = String(body.categoryId || "");
      action = String(body.action || "save");
    } catch {
      return sendJson(res, 400, { ok: false, message: "Could not read the request." });
    }
    if (!categoryId) return sendJson(res, 400, { ok: false, message: "A category is required." });

    if (action === "remove") return sendJson(res, 200, { ok: true, rule: null, removed: removeRule(categoryId) });
    return sendJson(res, 200, { ok: true, rule: saveRule({ ...(body as { categoryId: string }), categoryId }) });
  }

  return sendJson(res, 405, { ok: false, message: "Method not allowed." });
}

/**
 * Adds `/api/preview` and `/api/image` to the Vite dev server so the frontend
 * can fetch real post data from the same origin — no CORS, no second process.
 */
export function linkApiPlugin(): Plugin {
  const attach = (server: MiddlewareServer) => {
    server.middlewares.use((req, res, next) => {
      const path = (req.url || "").split("?")[0];
      if(path==="/api/cricket"){
        handleCricket(req,res).catch(()=>sendJson(res,500,{ok:false,message:"Cricket request failed."}))
        return
      }
      if (path === "/api/preview") {
        handlePreview(req, res).catch(() =>
          sendJson(res, 500, { ok: false, reason: "fetch-failed", message: "Preview failed." })
        );
        return;
      }
      if (path === "/api/keys") {
        handleKeys(req, res).catch(() =>
          sendJson(res, 500, { ok: false, message: "Key request failed." })
        );
        return;
      }
      if (path === "/api/picked") {
        handlePicked(req, res).catch(() =>
          sendJson(res, 500, { ok: false, message: "Could not read picked posts." })
        );
        return;
      }
      if (path === "/api/rules") {
        handleRules(req, res).catch(() =>
          sendJson(res, 500, { ok: false, message: "Could not read the edit rule." })
        );
        return;
      }
      if (path === "/api/feed") {
        handleFeed(req, res).catch(() =>
          sendJson(res, 500, { ok: false, reason: "fetch-failed", message: "Feed failed." })
        );
        return;
      }
      if (path === "/api/image") {
        handleImage(req, res).catch(() => {
          res.statusCode = 502;
          res.end("Could not load the poster image");
        });
        return;
      }
      next();
    });
  };

  return {
    name: "apa-link-api",
    configureServer: attach,
    configurePreviewServer: attach
  };
}
