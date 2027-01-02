"use client";

import { FormEvent, useId, useState, useEffect, useRef } from "react";

const feedbackTypes = [
  "Addon Idea",
  "Website Suggestion",
  "Bug Report",
  "Stream / Community",
  "Other",
] as const;

type SubmitState = "idle" | "submitting" | "success" | "error";

export function CommunityFeedbackForm() {
  const statusId = useId();
  const [submitState, setSubmitState] = useState<SubmitState>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const [method, setMethod] = useState("email");
  const [config, setConfig] = useState<{available:boolean;username?:string;id?:string;key:string}>();
  const [checked, setChecked] = useState(false);
  const challenge = useRef<HTMLDivElement>(null);
  const reset = useRef<() => void>(()=>{});
  useEffect(() => {
    let active = true;
    let seq = 0;
    const refresh = async () => {
      const current = ++seq;
      try {
        const response = await fetch("/api/feedback?action=status", {cache:"no-store"});
        if (!response.ok) return;
        const info = await response.json();
        if (active && current === seq) setConfig(info);
      } catch { /* Email remains available during a transient status error. */ }
    };
    void refresh();
    window.addEventListener("focus",refresh);
    const visible = () => { if (!document.hidden) void refresh(); };
    document.addEventListener("visibilitychange",visible);
    let channel: BroadcastChannel | undefined;
    try {
      channel = new BroadcastChannel("chay-feedback-login");
      channel.onmessage = () => void refresh();
    } catch { /* Focus and visibility changes also refresh the signed account. */ }
    return () => {
      active = false;
      window.removeEventListener("focus",refresh);
      document.removeEventListener("visibilitychange",visible);
      channel?.close();
    };
  }, []);
  const key = config?.key;
  useEffect(() => {
    if (!key || !challenge.current) return;
    const box = challenge.current;
    type Widget = {
      render:(el:HTMLElement, options:Record<string,unknown>)=>string;
      remove:(id:string)=>void;
      reset:(id:string)=>void;
    };
    const api = () => (window as Window & {turnstile?:Widget}).turnstile;
    let widget:string|undefined;
    const failed = () => {
      setChecked(false);
      setSubmitState("error");
      setErrorMessage("Spam check unavailable. Reload the page and try again.");
    };
    const render = () => {
      widget = api()?.render(box, {sitekey:key, action:"feedback",theme:"dark",size:"flexible",
        callback:()=>setChecked(true), "expired-callback":()=>setChecked(false), "error-callback":failed});
      reset.current = () => { setChecked(false); if (widget) api()?.reset(widget); };
    };
    const script = document.createElement("script");
    if (api()) render();
    else {
      script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.onload=render;
      script.onerror=failed;
      document.head.appendChild(script);
    }
    return () => { script.onload=null; script.onerror=null; script.remove(); if (widget) api()?.remove(widget); };
  }, [key]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitState("submitting");
    setErrorMessage("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = {
      name: formData.get("name"),
      method,
      email: formData.get("email"),
      account: method === "discord" ? config?.id : undefined,
      challenge: formData.get("cf-turnstile-response"),
      type: formData.get("type"),
      message: formData.get("message"),
      website: formData.get("website"),
    };

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "Unable to send your suggestion right now. Please try again later.");
      }

      const messageField = form.elements.namedItem("message");

      if (messageField instanceof HTMLTextAreaElement) {
        messageField.value = "";
      }

      setSubmitState("success");
    } catch (error) {
      setSubmitState("error");
      setErrorMessage(error instanceof Error ? error.message : "Unable to send your suggestion right now. Please try again later.");
    } finally { reset.current(); }
  }

  return (
    <form className="feedback-form" onSubmit={handleSubmit} aria-describedby={statusId}>
      <label>
        <span>How can Chay reply?</span>
        <select value={method} onChange={e=>{setMethod(e.target.value);setSubmitState("idle");}} disabled={submitState==="submitting"}>
          <option value="email">Email</option>
          {config?.available && <option value="discord">Verified Discord account</option>}
          <option value="anonymous">Anonymous — no reply</option>
        </select>
      </label>
      {method === "anonymous" ? <p>Chay can’t reply to anonymous feedback. Leave personal details out of your message.</p> : <>
        <div className="feedback-field-grid">
          <label>
            <span>Name / Twitch handle</span>
            <input name="name" required maxLength={80} autoComplete="name" />
          </label>
          {method === "email" ? <label>
            <span>Email for replies</span>
            <input name="email" type="email" required maxLength={254} autoComplete="email" />
          </label> : <div>
            {config?.username && <p>Connected as @{config.username}</p>}
            <a className="primary-button" href="/api/feedback?action=login" target="_blank" rel="noopener noreferrer"
              onClick={event => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
                const tab = window.open("about:blank", "_blank");
                if (!tab) return;
                try {
                  tab.opener = null;
                  tab.location.replace(event.currentTarget.href);
                  event.preventDefault();
                } catch { tab.close(); }
              }}>
              {config?.username ? "Switch Discord account" : "Sign in with Discord"}
            </a>
          </div>}
        </div>
        <small>Chay receives your {method === "email" ? "email address" : "Discord username and profile link"} privately with this message.
        {method === "discord" && " Sign-in opens in a new tab. Your draft stays here. Your Discord settings may limit DMs."}</small>
      </>}

      <label>
        <span>Type</span>
        <select name="type" required defaultValue="">
          <option value="" disabled>Select feedback type</option>
          {feedbackTypes.map((type) => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>
      </label>

      <label>
        <span>Suggestion / Comment</span>
        <textarea name="message" required minLength={5} maxLength={1200} rows={6} />
      </label>

      <label className="feedback-honeypot" aria-hidden="true">
        <span>Website</span>
        <input name="website" type="text" tabIndex={-1} autoComplete="off" />
      </label>

      <div ref={challenge} hidden={!key} />
      <div className="feedback-submit-row">
        <button className="primary-button" type="submit" disabled={submitState === "submitting" || (method === "discord" && !config?.id) || (!!key && !checked)}>
          {submitState === "submitting" ? "Sending..." : "Send Suggestion"}
        </button>
        <p className={`feedback-status feedback-status-${submitState}`} id={statusId} aria-live="polite">
          {submitState === "success" ? "Suggestion sent to Chay on Discord." : null}
          {submitState === "error" ? errorMessage : null}
        </p>
      </div>
    </form>
  );
}
