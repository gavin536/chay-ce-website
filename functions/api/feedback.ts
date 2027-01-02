type FeedbackEnv = {
  DISCORD_CLIENT_ID?: string;
  DISCORD_CLIENT_SECRET?: string;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  DISCORD_BOT_TOKEN?: string;
  DISCORD_TARGET_USER_ID?: string;
};

type PagesFunctionContext = {
  request: Request;
  env: FeedbackEnv;
};

type FeedbackType =
  | "Addon Idea"
  | "Website Suggestion"
  | "Bug Report"
  | "Stream / Community"
  | "Other";

type RateLimitEntry = {
  count: number;
  resetAt: number;
};

const allowedFeedbackTypes = new Set<FeedbackType>([
  "Addon Idea",
  "Website Suggestion",
  "Bug Report",
  "Stream / Community",
  "Other",
]);

const rateLimits = new Map<string, RateLimitEntry>();
const rateLimitWindowMs = 15 * 60 * 1000;
const maxRequestsPerWindow = 4;

const site = "https://chay-ce.com";
const callback = site + "/api/feedback";
const noCache = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };

function cookie(request: Request, name: string) {
  return request.headers.get("cookie")?.split(/; */).find(x => x.startsWith(name + "="))?.slice(name.length + 1);
}

async function sign(data: string, secret: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), {name:"HMAC",hash:"SHA-256"}, false, ["sign"]);
  const bytes = await crypto.subtle.sign("HMAC", key, enc.encode("chay-feedback:" + data));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,"0")).join("");
}

async function identity(request: Request, env: FeedbackEnv) {
  const raw = cookie(request, "__Host-chayUser");
  if (!raw || !env.DISCORD_CLIENT_SECRET || !env.DISCORD_CLIENT_ID) return null;
  const [data, signature] = raw.split(".");
  if (!data || !signature || signature !== await sign(data, env.DISCORD_CLIENT_SECRET.trim())) return null;
  const user = JSON.parse(atob(data));
  return user.until > Date.now() && isDiscordUserId(user.id) ? user : null;
}

export async function onRequestGet({ request, env }: PagesFunctionContext) {
  const url = new URL(request.url);
  const q = url.searchParams;
  const id = env.DISCORD_CLIENT_ID?.trim();
  const secret = env.DISCORD_CLIENT_SECRET?.trim();
  const available = url.origin === site && !!secret && isDiscordUserId(id);
  if (q.get("action") === "status") {
    const user = available ? await identity(request, env) : null;
    return Response.json({ loginBuild:"D3", available, username:user?.username, id:user?.id,
      key:env.TURNSTILE_SECRET_KEY && env.TURNSTILE_SITE_KEY || "" }, {headers:noCache});
  }
  if (!available || !id || !secret) return new Response("Discord sign-in unavailable.", {status:503,headers:noCache});
  const headers = new Headers(noCache);
  const set = (name:string, value:string, age:number) =>
    headers.append("Set-Cookie", name + "=" + value + "; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=" + age);
  if (q.get("action") === "login") {
    const state = crypto.randomUUID();
    set("__Host-chayState",state,600);
    set("__Host-chayUser","",0);
    headers.set("Location", "https://discord.com/oauth2/authorize?" + new URLSearchParams({
      client_id:id, response_type:"code", redirect_uri:callback, scope:"identify", state
    }));
    return new Response(null,{status:302,headers});
  }
  const code = q.get("code");
  const state = q.get("state");
  const messages = {
    SESSION: "The login cookie was missing or expired. Allow cookies for chay-ce.com and sign in again in one tab.",
    STATE: "Another sign-in may have started. Close the other login tabs and start again.",
    CANCELLED: "Discord authorization was cancelled. Return to the form to try again.",
    CLIENT: "The website could not authenticate with Discord. The site owner should check the OAuth2 client ID and secret in Cloudflare Production.",
    CODE: "The authorization code was rejected. Start a new sign-in from the feedback form. Do not refresh the callback.",
    LIMIT: "Discord is busy. Wait a few minutes before starting a new sign-in.",
    CONFIG: "The site owner needs to check the Discord OAuth2 client secret in Cloudflare Production.",
    PREPARE: "The website could not prepare the Discord sign-in request.",
    NETWORK: "The website could not get a response from Discord. Try again later.",
    READ: "The website could not read the response from Discord.",
    TOKEN: "The website could not exchange the sign-in code with Discord.",
    PROFILE: "The website could not retrieve your Discord profile.",
    ACCOUNT: "Discord returned an unsupported account record.",
    SAVE: "The website could not save your sign-in. Allow cookies and sign in again.",
    OK: "If this tab stays open, close it to return to your feedback draft."
  };
  type Result = keyof typeof messages;
  const finish = (result: Result, status?:number, kind = "") => {
    if (result !== "OK") console.warn("Discord feedback login",result,status || 0,kind);
    const nonce = crypto.randomUUID();
    headers.set("Content-Type","text/html; charset=utf-8");
    headers.set("Content-Security-Policy","default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'nonce-"+nonce+"'; frame-ancestors 'none'; base-uri 'none'");
    const title = result === "OK" ? "Discord connected" : "Discord sign-in incomplete";
    const ref = result === "OK" ? "" : "<strong>Reference " + result + (status ? "-" + status : kind ? "-" + kind : "") + "</strong>";
    return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Chay_CE | Discord</title><script nonce="${nonce}">history.replaceState(null,"","/api/feedback")</script>
      <style nonce="${nonce}">body{background:#090708;color:#eee;font:18px/1.55 system-ui;margin:14vh auto;padding:24px;max-width:34rem}main{border-top:3px solid #ce2029}strong{color:#ff8888}</style>
      <main><p>CHAY_CE / Community feedback${result === "OK" ? "" : " / D3"}</p><h1>${title}</h1><p>${messages[result]}</p>${ref}</main>
      ${result === "OK" ? `<script nonce="${nonce}">
        try {
          const channel = new BroadcastChannel("chay-feedback-login");
          channel.postMessage("connected");
          channel.close();
        } catch {}
        window.close();
      </script>` : ""}`,{headers});
  };
  const expected = cookie(request,"__Host-chayState");
  if (!expected) return finish("SESSION");
  if (!state || state !== expected) return finish("STATE");
  set("__Host-chayState","",0);
  if (!code) return finish("CANCELLED");
  const agent = "DiscordBot (https://chay-ce.com, 2.0.1)";
  if (!/^[\x21-\x7e]+$/.test(secret) || /^\*+$/.test(secret) || /^["']|["']$/.test(secret)) return finish("CONFIG");
  let phase:Result = "PREPARE";
  try {
    const exchange = new Request("https://discord.com/api/v10/oauth2/token", {
      method:"POST", redirect:"manual",
      headers:{"Content-Type":"application/x-www-form-urlencoded","Accept":"application/json",
        "User-Agent":agent, Authorization:"Basic "+btoa(id+":"+secret)},
      body:new URLSearchParams({code,redirect_uri:callback,grant_type:"authorization_code"}).toString()
    });
    phase = "NETWORK";
    const token = await fetch(exchange);
    phase = "READ";
    if (token.status === 429) return finish("LIMIT",429);
    const payload = await token.json().catch(()=>null) as {error?:string;access_token?:string}|null;
    if (!token.ok || typeof payload?.access_token !== "string" || !payload.access_token) {
      if (payload?.error === "invalid_client" || token.status === 401) return finish("CLIENT",token.status);
      if (payload?.error === "invalid_grant") return finish("CODE",token.status);
      return finish(token.ok ? "READ" : "TOKEN",token.status);
    }
    phase = "PROFILE";
    const profile = await fetch("https://discord.com/api/v10/users/@me", {
      redirect:"manual",headers:{"User-Agent":agent,Authorization:"Bearer "+payload.access_token}
    });
    if (!profile.ok) return finish(profile.status === 429 ? "LIMIT" : "PROFILE",profile.status);
    const {id:userId,username} = await profile.json() as {id:string;username:string};
    if (!isDiscordUserId(userId) || typeof username !== "string" || !/^[a-z0-9_.]{2,32}$/i.test(username)) return finish("ACCOUNT");
    phase = "SAVE";
    const data = btoa(JSON.stringify({id:userId,username,until:Date.now()+900000}));
    set("__Host-chayUser",data+"."+await sign(data,secret),900);
    return finish("OK");
  } catch (err) {
    // Map exceptions to fixed labels. Never log request data or raw exception text.
    const message = err instanceof Error ? err.message : "";
    const kind = /too many subrequests/i.test(message) ? "LIMIT" :
      /network connection lost|connection reset|disconnected/i.test(message) ? "RESET" :
      /timed? ?out/i.test(message) ? "TIMEOUT" :
      /dns resolution|dns lookup/i.test(message) ? "DNS" :
      err instanceof TypeError ? "TYPE" : "OTHER";
    return finish(phase, undefined, kind);
  }
}

function promotion(raw: string) {
  const text = raw.normalize("NFKC").toLowerCase().replace(/[\u200b-\u200f\ufeff]/g,"").replace(/[^a-z0-9]+/g," ");
  const signals = [
    /business growth|generate leads|grow your business|boost your sales|increase traffic/,
    /special offer|limited time offer|no credit card|free trial|start (your|building) .*today/,
    /automate customer support|ai powered (all in one|platform|blog)|capture leads|convert visitors/,
    /seo services|guest post|link building|backlinks|digital marketing services/,
    /schedule a demo|book a call|our services|we offer|contact us today|sign up now/,
    /buy followers|cheap viewers|buy twitch|promote your channel|guaranteed followers/
  ];
  const links = raw.match(/https?:\/\/|www\./gi)?.length || 0;
  return /hiber ?chat|buy (twitch )?(followers|viewers)/.test(text) ||
    signals.filter(rule=>rule.test(text)).length + Number(links>0) >= 2 || links >= 4;
}

export async function onRequestPost({ request, env }: PagesFunctionContext) {
  const origin = new URL(request.url).origin;
  if (request.headers.get("origin") !== origin || !request.headers.get("content-type")?.startsWith("application/json")) {
    return jsonResponse({error:"Submit feedback from the website."},403);
  }
  const clientId = getClientId(request);

  if (isRateLimited(clientId)) {
    return jsonResponse({ error: "Unable to send your suggestion right now. Please try again later." }, 429);
  }

  if (!env.DISCORD_BOT_TOKEN || !isDiscordUserId(env.DISCORD_TARGET_USER_ID)) {
    return jsonResponse({ error: "Feedback delivery is temporarily unavailable." }, 503);
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");

  if (contentLength > 6_000) {
    return jsonResponse({ error: "Unable to send your suggestion right now. Please try again later." }, 413);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Unable to send your suggestion right now. Please try again later." }, 400);
  }

  const feedback = validateFeedback(body);

  if (!feedback.ok) {
    return jsonResponse({ error: feedback.error }, 400);
  }

  if (!isRecord(body)) return jsonResponse({error:"Invalid request."},400);
  if (promotion([body.name,body.message].join(" "))) {
    return jsonResponse({error:"Please remove advertising or promotional links."},400);
  }
  if (env.TURNSTILE_SECRET_KEY && env.TURNSTILE_SITE_KEY) {
    const token = body.challenge;
    if (typeof token !== "string" || !token || token.length > 2048) return jsonResponse({error:"Complete the spam check."},400);
    try {
      const result = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method:"POST",body:new URLSearchParams({secret:env.TURNSTILE_SECRET_KEY,response:token})
      });
      const check = await result.json() as {success:boolean;hostname:string;action:string};
      if (!result.ok || !check.success || check.hostname !== new URL(origin).hostname || check.action !== "feedback")
        return jsonResponse({error:"Spam check failed. Try again."},403);
    } catch { return jsonResponse({error:"Spam check unavailable. Try again later."},503); }
  }
  let contact = "Anonymous feedback. No reply requested.";
  let button: {label:string;url:string} | undefined;
  if (body.method === "discord") {
    const user = await identity(request,env);
    if (!user || user.id !== body.account) return jsonResponse({error:"Connect Discord again or choose email."},400);
    contact = "Verified Discord • `@" + user.username + "`";
    button = {label:"Respond on Discord",url:"https://discord.com/users/" + user.id};
  } else if (body.method === "email") {
    const email = typeof body.email === "string" ? body.email.trim() : "";
    if (email.length > 254 || email.includes("..") || email.includes(".@") || !/^[a-z0-9_+%-][a-z0-9._+%-]{0,63}@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,63}$/i.test(email))
      return jsonResponse({error:"Enter a valid email address."},400);
    contact = "Email (unverified) • `" + email + "`";
    button = {label:"Respond by email",url:site+"/reply#"+encodeURIComponent(email)};
  } else if (body.method !== "anonymous") return jsonResponse({error:"Choose how to receive a reply."},400);

  const discordMessage = [
    "**NEW CHAY_CE WEBSITE FEEDBACK**",
    "",
    "**FROM:**",
    feedback.value.name.replace(/[`*_~|<>]/g," "),
    "",
    "**CONTACT:**",
    contact,
    "",
    "**TYPE:**",
    feedback.value.type,
    "",
    "**MESSAGE:**",
    feedback.value.message,
    "",
    "**SOURCE:**",
    "chay-ce.com",
  ].join("\n");

  try {
    await logDiscordDiagnostics(env.DISCORD_BOT_TOKEN, env.DISCORD_TARGET_USER_ID);
    const channelId = await createDiscordDmChannel(env.DISCORD_BOT_TOKEN, env.DISCORD_TARGET_USER_ID);
    await sendDiscordMessage(env.DISCORD_BOT_TOKEN, channelId, discordMessage, button);
  } catch (error) {
    console.error("Discord feedback delivery failed:", error instanceof Error ? error.message : String(error));
    return jsonResponse({ error: "Unable to send your suggestion right now. Please try again later." }, 502);
  }

  return jsonResponse({ ok: true }, 200);
}

function validateFeedback(body: unknown):
  | { ok: true; value: { name: string; type: FeedbackType; message: string } }
  | { ok: false; error: string } {
  if (!isRecord(body)) {
    return { ok: false, error: "Invalid feedback payload." };
  }

  const name = body.method === "anonymous" ? "Anonymous" : sanitizeField(body.name, 80);

  const type = sanitizeField(body.type, 40);
  const message = sanitizeField(body.message, 1200);
  const website = sanitizeField(body.website, 120);

  if (website) {
    return { ok: false, error: "Unable to send your suggestion right now. Please try again later." };
  }

  if (!name) {
    return { ok: false, error: "Name / Twitch Handle is required." };
  }

  if (!allowedFeedbackTypes.has(type as FeedbackType)) {
    return { ok: false, error: "Please choose a valid feedback type." };
  }

  if (!message || message.length < 5) {
    return { ok: false, error: "Suggestion / Comment is required." };
  }

  return {
    ok: true,
    value: {
      name,
      type: type as FeedbackType,
      message,
    },
  };
}

function sanitizeField(value: unknown, maxLength: number) {
  if (typeof value !== "string") {
    return "";
  }

  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/@/g, "@\u200b")
    .replace(/https?:\/\/\S+/gi, "[link removed]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isDiscordUserId(value: unknown): value is string {
  return typeof value === "string" && /^\d{17,20}$/.test(value);
}

function getClientId(request: Request) {
  return request.headers.get("cf-connecting-ip")
    ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    ?? "unknown";
}

function isRateLimited(clientId: string) {
  const now = Date.now();
  const existing = rateLimits.get(clientId);

  for (const [key, entry] of rateLimits) {
    if (entry.resetAt <= now) {
      rateLimits.delete(key);
    }
  }

  if (!existing || existing.resetAt <= now) {
    rateLimits.set(clientId, { count: 1, resetAt: now + rateLimitWindowMs });
    return false;
  }

  existing.count += 1;
  rateLimits.set(clientId, existing);

  return existing.count > maxRequestsPerWindow;
}

async function logDiscordDiagnostics(botToken: string, targetUserId: string) {
  try {
    const authenticatedBotResponse = await fetch("https://discord.com/api/v10/users/@me", {
      headers: discordHeaders(botToken),
    });

    if (!authenticatedBotResponse.ok) {
      const responseBody = await authenticatedBotResponse.text();
      console.error(
        "Discord authenticated bot diagnostic failed:",
        authenticatedBotResponse.status,
        authenticatedBotResponse.statusText,
        responseBody,
      );
    } else {
      const authenticatedBot = (await authenticatedBotResponse.json()) as {
        id?: unknown;
        username?: unknown;
        global_name?: unknown;
        bot?: unknown;
      };

      console.error("Discord authenticated bot:", {
        id: authenticatedBot.id,
        username: authenticatedBot.username,
        global_name: authenticatedBot.global_name,
        bot: authenticatedBot.bot,
      });
    }
  } catch (error) {
    console.error(
      "Discord authenticated bot diagnostic failed:",
      error instanceof Error ? error.message : String(error),
    );
  }

  try {
    const guildsResponse = await fetch("https://discord.com/api/v10/users/@me/guilds", {
      headers: discordHeaders(botToken),
    });

    if (!guildsResponse.ok) {
      const responseBody = await guildsResponse.text();
      console.error(
        "Discord bot guilds diagnostic failed:",
        guildsResponse.status,
        guildsResponse.statusText,
        responseBody,
      );
    } else {
      const guilds = (await guildsResponse.json()) as Array<{ id?: unknown; name?: unknown }>;

      console.error(
        "Discord bot guilds:",
        guilds.map((guild) => ({ id: guild.id, name: guild.name })),
      );

      for (const guild of guilds) {
        try {
          const memberResponse = await fetch(
            `https://discord.com/api/v10/guilds/${guild.id}/members/${targetUserId}`,
            { headers: discordHeaders(botToken) },
          );
          const diagnostic = {
            "guild id": guild.id,
            "guild name": guild.name,
            status: memberResponse.status,
            statusText: memberResponse.statusText,
          };

          if (!memberResponse.ok) {
            const responseBody = await memberResponse.text();
            console.error("Discord target membership check:", diagnostic, responseBody);
            continue;
          }

          const member = (await memberResponse.json()) as {
            user?: { id?: unknown; username?: unknown };
            pending?: unknown;
            flags?: unknown;
          };

          console.error("Discord target membership check:", {
            ...diagnostic,
            "member.user.id": member.user?.id,
            "member.user.username": member.user?.username,
            "member.pending": member.pending,
            "member.flags": member.flags,
          });
        } catch (error) {
          console.error(
            "Discord target membership check:",
            { "guild id": guild.id, "guild name": guild.name },
            error instanceof Error ? error.message : String(error),
          );
        }
      }
    }
  } catch (error) {
    console.error("Discord bot guilds diagnostic failed:", error instanceof Error ? error.message : String(error));
  }

  try {
    const guildResponse = await fetch("https://discord.com/api/v10/guilds/1193051668552630293", {
      headers: discordHeaders(botToken),
    });

    if (!guildResponse.ok) {
      const responseBody = await guildResponse.text();
      console.error(
        "Discord guild incident state:",
        guildResponse.status,
        guildResponse.statusText,
        responseBody,
      );
    } else {
      const guild = (await guildResponse.json()) as {
        id?: unknown;
        name?: unknown;
        incidents_data?: {
          dms_disabled_until?: unknown;
          dm_spam_detected_at?: unknown;
          raid_detected_at?: unknown;
          invites_disabled_until?: unknown;
        };
      };

      console.error("Discord guild incident state:", {
        id: guild.id,
        name: guild.name,
        incidents_data: {
          dms_disabled_until: guild.incidents_data?.dms_disabled_until,
          dm_spam_detected_at: guild.incidents_data?.dm_spam_detected_at,
          raid_detected_at: guild.incidents_data?.raid_detected_at,
          invites_disabled_until: guild.incidents_data?.invites_disabled_until,
        },
      });
    }
  } catch (error) {
    console.error("Discord guild incident state:", error instanceof Error ? error.message : String(error));
  }
}

async function createDiscordDmChannel(botToken: string, userId: string) {
  const response = await fetch("https://discord.com/api/v10/users/@me/channels", {
    method: "POST",
    headers: discordHeaders(botToken),
    body: JSON.stringify({ recipient_id: userId }),
  });

  if (!response.ok) {
    const responseBody = await response.text();
    console.error("Discord DM channel creation failed:", response.status, response.statusText, responseBody);
    throw new Error("Discord DM channel creation failed.");
  }

  const body = (await response.json()) as { id?: unknown };

  if (typeof body.id !== "string") {
    throw new Error("Discord DM channel response was invalid.");
  }

  return body.id;
}

async function sendDiscordMessage(botToken: string, channelId: string, content: string, button?: {label:string;url:string}) {
  const response = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
    method: "POST",
    headers: discordHeaders(botToken),
    body: JSON.stringify({ content, components:button ? [{type:1,components:[{type:2,style:5,...button}]}] : [], allowed_mentions: { parse: [] } }),
  });

  if (!response.ok) {
    const responseBody = await response.text();
    console.error("Discord message delivery failed:", response.status, response.statusText, responseBody);
    throw new Error("Discord message delivery failed.");
  }
}

function discordHeaders(botToken: string) {
  return {
    Authorization: `Bot ${botToken}`,
    "Content-Type": "application/json",
  };
}

function jsonResponse(body: Record<string, unknown>, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...noCache,
      "Content-Type": "application/json",
    },
  });
}
