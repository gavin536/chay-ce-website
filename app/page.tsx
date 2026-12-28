import ChayStats from "./ChayStats"
import ChayPreview from "next/image";
import type { Metadata } from "next";
import { CommunityFeedbackForm } from "./components/CommunityFeedbackForm";
import { MerchPreviewButton } from "./components/MerchPreviewButton";
import { ScreenshotGalleryButton } from "./components/ScreenshotGalleryButton";
import { addonScreenshots } from "./generated/addonScreenshots";

export const metadata: Metadata = {
  title: "CHAY_CE | WoW UI Profiles, Addons, Stream Tools",
  description:
    "CHAY_CE creator hub for World of Warcraft UI profiles, addons, stream tools, imports, custom media textures, Twitch clips, and community links.",
};

type DownloadCard = {
  title: string;
  label: string;
  image: string;
  description: string;
  href: string;
  button: string;
  external?: boolean;
  screenshotFolder?: keyof typeof addonScreenshots;
};

type RaiderIoScoreSegment = {
  score?: number;
  color?: string;
};

type RaiderIoSeasonScore = {
  season?: string;
  scores?: {
    all?: number;
  };
  segments?: {
    all?: RaiderIoScoreSegment;
  };
};

type RaiderIoRank = {
  world?: number;
  region?: number;
  realm?: number;
};

type RaiderIoRun = {
  keystone_run_id?: number;
  dungeon?: string;
  short_name?: string;
  mythic_level?: number;
  completed_at?: string;
  clear_time_ms?: number;
  par_time_ms?: number;
  num_keystone_upgrades?: number;
  url?: string;
};

type RaiderIoRaidProgress = {
  summary?: string;
  expansion_id?: number;
  total_bosses?: number;
  normal_bosses_killed?: number;
  heroic_bosses_killed?: number;
  mythic_bosses_killed?: number;
};

type RaiderIoCharacterProfile = {
  name?: string;
  realm?: string;
  region?: string;
  class?: string;
  active_spec_name?: string;
  faction?: string;
  thumbnail_url?: string;
  profile_url?: string;
  gear?: {
    item_level_equipped?: number;
  };
  raid_progression?: Record<string, RaiderIoRaidProgress>;
  mythic_plus_scores_by_season?: RaiderIoSeasonScore[];
  mythic_plus_ranks?: {
    overall?: RaiderIoRank;
    class?: RaiderIoRank;
    dps?: RaiderIoRank;
    class_dps?: RaiderIoRank;
  };
  mythic_plus_recent_runs?: RaiderIoRun[];
};

type CharacterProfileData = {
  profile: RaiderIoCharacterProfile | null;
  unavailable: boolean;
};

const characterProfileUrl = "https://raider.io/characters/us/malfurion/Chay";
const armoryProfileUrl = "https://worldofwarcraft.blizzard.com/en-us/character/us/malfurion/chay";
const raiderIoFields = [
  "gear",
  "raid_progression",
  "mythic_plus_scores_by_season:current",
  "mythic_plus_ranks",
  "mythic_plus_recent_runs",
  "mythic_plus_best_runs",
].join(",");

async function getCharacterProfile(): Promise<CharacterProfileData> {
  const params = new URLSearchParams({
    region: "us",
    realm: "Malfurion",
    name: "Chay",
    fields: raiderIoFields,
  });

  try {
    const response = await fetch(
      `https://raider.io/api/v1/characters/profile?${params.toString()}`,
      {
        next: { revalidate: 900 },
        signal: AbortSignal.timeout(8000),
      },
    );

    if (!response.ok) {
      return { profile: null, unavailable: true };
    }

    const profile = (await response.json()) as RaiderIoCharacterProfile;

    return { profile, unavailable: false };
  } catch {
    return { profile: null, unavailable: true };
  }
}

const addonCards: DownloadCard[] = [
  {
    title: "ChayBar",
    label: "ADDON",
    image: "/images/chay-addon-dragon-v2.webp",
    description:
      "ChayBar is a lightweight World of Warcraft action bar addon designed around the CHAY_CE visual style.\n\nIt provides a cleaner action bar presentation focused on visibility, responsiveness, customization, and performance while maintaining the core functionality expected from World of Warcraft ability bars.\n\nThe addon is designed to fit naturally into custom UI layouts and reduce unnecessary visual clutter while keeping abilities easy to identify during combat.\n\nChayBar is intended for players who want a clean custom action-bar solution without requiring a much larger full UI replacement.",
    href: "https://www.curseforge.com/wow/addons/chaybar",
    button: "View on CurseForge",
    external: true,
    screenshotFolder: "chaybar",
  },
  {
    title: "ChayImages",
    label: "ADDON",
    image: "/images/chay-addon-dragon-v2.webp",
    description:
      "ChayImages is a collection of custom CHAY_CE artwork, textures, logos, and visual assets created for World of Warcraft user interfaces.\n\nThe package is intended for players who want to build a consistent CHAY_CE-themed UI across compatible addons and interface elements.\n\nIncluded assets can be used for backgrounds, logos, decorative elements, and other visual customization where supported.\n\nChayImages focuses on visual assets rather than gameplay functionality and acts as a companion package for CHAY_CE interface customization.",
    href: "https://www.curseforge.com/wow/addons/chayimages",
    button: "View on CurseForge",
    external: true,
    screenshotFolder: "chayimages",
  },
  {
    title: "ChayChat",
    label: "ADDON",
    image: "/images/new-dragon.webp",
    description:
      "ChayChat is a custom chat and whisper interface designed to make World of Warcraft conversations cleaner, easier to follow, and more stream-friendly.\n\nThe addon provides dedicated whisper popout windows so conversations can be separated from the normal Blizzard chat frame. Messages are presented in a cleaner layout with configurable appearance, improved readability, and dedicated reply controls.\n\nChayChat supports normal character whispers and Battle.net whispers, including outgoing message handling, item-link insertion, Shift-click item links, and Blizzard Link to Chat functionality.\n\nThe interface is designed to reduce clutter while keeping important conversations visible during gameplay and streaming.",
    href: "https://www.curseforge.com/wow/addons/chaychat",
    button: "View on CurseForge",
    external: true,
    screenshotFolder: "chaychat",
  },
  {
    title: "ChayAlert HUD",
    label: "ADDON",
    image: "/images/new-dragon.webp",
    description:
      "ChayAlert HUD is a configurable combat mechanic alert system for World of Warcraft dungeons and raids. It is designed to surface important encounter information clearly without overwhelming the player with unnecessary alerts.\n\nThe addon supports movable alert circles and an optional timeline HUD for tracking important upcoming mechanics. Alerts can be filtered by role using Tank, Healer, DPS, Auto, or All profiles, with recommended mechanics tailored to the selected role.\n\nIndividual abilities can be configured separately, including whether they are enabled, whether they display a circle, whether they appear on the timeline, and whether they use sounds or text-to-speech. ChayAlert HUD also supports per-ability preview controls, mechanic categories, customizable fonts, textures, colors, positioning, sizing, and SharedMedia integration.\n\nAdditional functionality includes configurable tank-buster alerts, supported tank-swap voice handling, customizable TTS behavior, profile import/export, character profile copying, and extensive layout customization.\n\nThe goal of ChayAlert HUD is to provide a flexible encounter-alert system that lets players control exactly what information they want to see and hear.",
    href: "https://www.curseforge.com/wow/addons/chayalert-hud",
    button: "View on CurseForge",
    external: true,
    screenshotFolder: "chayalert-hud",
  },
  {
    title: "ChayLFGRegions",
    label: "ADDON",
    image: "/images/new-dragon.webp",
    description:
      "ChayLFGRegions enhances the World of Warcraft Group Finder by adding useful regional information directly to group listings.\n\nThe addon makes it easier to understand where listings are coming from before joining, helping players evaluate groups and recognize regional group composition at a glance.\n\nRegion information is integrated into the existing Group Finder workflow so players do not need to leave the game or manually research realms.\n\nThe addon keeps Blizzard's normal Group Finder experience intact while adding the additional regional context in a lightweight way.",
    href: "https://www.curseforge.com/wow/addons/chaylfgregions",
    button: "View on CurseForge",
    external: true,
    screenshotFolder: "chaylfgregions",
  },
  {
    title: "ChayProcs",
    label: "ADDON",
    image: "/images/new-dragon.webp",
    description:
      "ChayProcs is a customizable World of Warcraft proc tracker for keeping important ability procs and stacks visible during combat.\n\nOriginally built for Demonology Warlocks, it supports Demonic Core tracking and additional proc displays such as Voidfall where configured.\n\nYou can customize the position, size, visibility, icons, and visual alert behavior of supported trackers. Optional sounds help make important proc states easier to notice.\n\nBuilt-in test controls let you preview and position displays without waiting for a proc to occur naturally.\n\nChayProcs keeps proc information visible without replacing your normal action bars or rotation.",
    href: "https://www.curseforge.com/wow/addons/chaydemoniccore",
    button: "View on CurseForge",
    external: true,
    screenshotFolder: "chaydemoniccore",
  },
  {
    title: "CHAY_CE Media Library",
    label: "MEDIA",
    image: "/images/chaymedia-logo.png",
    description:
      "The CHAY_CE Media Library is a LibSharedMedia-compatible media package that provides custom CHAY_CE textures for use across World of Warcraft addons.\n\nRegistered media can be used by compatible addons such as ElvUI, Details!, nameplates, status bars, unit frames, and other addons that support LibSharedMedia.\n\nThe library includes CHAY_CE Bushido textures and supports compatible SharedMedia textures registered by other addons, allowing supported media to be available alongside the CHAY_CE collection.\n\nIts purpose is to provide a central reusable media library so compatible textures can be selected consistently across multiple addons without duplicating media files.",
    href: "#feedback-title",
    button: "Request via Discord",
    screenshotFolder: "chaymedia",
  },
  {
    title: "ElvUI Profile",
    label: "PROFILE",
    image: "/images/elvui-card.png",
    description:
      "My personal ElvUI profile for a clean, readable, gameplay-focused interface.",
    href: "#feedback-title",
    button: "Request via Discord",
  },
  {
    title: "Details! Profile",
    label: "PROFILE",
    image: "/images/details-card.png",
    description:
      "My personal Details! profile for clean damage tracking and readable meters.",
    href: "#feedback-title",
    button: "Request via Discord",
  },
];

export default async function Home() {
  const characterProfile = await getCharacterProfile();

  return (
    <main className="site-shell">
      <header className="site-header">
        <div className="header-wordmark-bg" aria-hidden="true" />

        <a className="brand-mark" href="#home" aria-label="CHAY_CE home">
          <img src="/images/new-dragon.webp" alt="CHAY_CE" />
        </a>

        <nav className="main-nav" aria-label="Main navigation">
          <a href="#home">Home</a>
          <a href="#downloads">Downloads</a>
          <a href="#chayfire">Chay_AI</a>
          <a href="https://scymplex.com/" target="_blank" rel="noreferrer">
            Addons made by Scymplex
          </a>
          <a href="#support">Support</a>
          <a href="https://discord.gg/q4thpsfSvm" target="_blank" rel="noreferrer">
            Community
          </a>
        </nav>

        
      </header>

      <section id="home" className="hero-section">
        <p className="panel-kicker ce-site-version">CHAY_CE // V2.0.0</p>
        <style>{`#home.hero-section{position:relative}#home>.ce-site-version{position:absolute;top:14px;left:clamp(22px,7vw,92px);margin:0;z-index:2;pointer-events:none;font-size:clamp(11px,1vw,14px);line-height:1.3;text-shadow:0 1px 4px black}`}</style>
        <div className="hero-copy">
          <p className="eyebrow">Streaming • UI Systems • MMO Visuals • Community</p>

          <h1>
            <span>Welcome to the</span>
            <strong data-chay-steel="true">Chay_CE</strong>
            <em>Ecosystem</em>
          </h1><style>{`
/* Chay crest */
main.site-shell .hero-copy>.eyebrow,main.site-shell .hero-copy h1>span{display:none!important}
main.site-shell .hero-copy h1{container-type:inline-size;margin:0 0 26px}
main.site-shell .hero-copy h1>strong[data-chay-steel]{
 font-size:min(25cqi,172px)!important;color:#fff!important;margin:0 0 .11em!important;
 filter:drop-shadow(0 2px 0 #c00) drop-shadow(0 4px 2px #120000) drop-shadow(0 0 12px #bd000052)!important}
@supports (background-clip:text){
 main.site-shell .hero-copy h1>strong[data-chay-steel]{
 background:linear-gradient(174deg,#fff 12%,#979ba5 30%,#fff 46%,#696c78 49%,#e7e9ef 66%,#fff 74%,#a31621 94%)!important;
 -webkit-background-clip:text!important;background-clip:text!important;-webkit-text-fill-color:transparent!important;
 -webkit-text-stroke:.005em #fff}}
main.site-shell .hero-copy h1>em{
 display:flex;align-items:center;gap:.8em;width:min(85cqi,585px);font:700 min(4.1cqi,29px)/1.3 Arial,sans-serif;
 color:#fff;letter-spacing:.31em;text-shadow:0 2px 5px black}
main.site-shell .hero-copy h1>em:before,main.site-shell .hero-copy h1>em:after{
 content:"";flex:1;height:2px;background:linear-gradient(90deg,transparent,#f11424 85%,#ff9393);box-shadow:0 0 9px #ed001438}
main.site-shell .hero-copy h1>em:after{transform:rotate(180deg);margin-left:-.31em}
main.site-shell .hero-copy>.hero-subtitle{max-width:585px;font-size:clamp(17px,1.4vw,21px);line-height:1.55;text-shadow:0 2px 4px black,0 0 10px black}
`}</style><style>{`@font-face{font-family:ChaySteel;src:url(data:font/ttf;base64,AAEAAAAKAIAAAwAgT1MvMkVVQ8kAAAEoAAAAYGNtYXABVwGGAAABpAAAAFxnbHlmL8t2XQAAAhAAAAFkaGVhZDAk9NYAAACsAAAANmhoZWEFigGAAAAA5AAAACRobXR4DLsATAAAAYgAAAAcbG9jYQEPAW8AAAIAAAAAEG1heHAACgAZAAABCAAAACBuYW1lijh6EgAAA3QAAADqcG9zdALUAM8AAARgAAAAMgABAAAAAQAAF4o5C18PPPUAAwPoAAAAAOdYWOAAAAAA51hY4AAA/xsCXQMbAAAAAwACAAAAAAAAAAEAAAMq/xAAAAJzAAD/9QJdAAEAAAAAAAAAAAAAAAAAAAAHAAEAAAAHABcAAgAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAwHSAZAABQAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAPz8/PwAAAEMAeQMq/xAAAAMqAPAAAAAAAAAAAAAAAAAAAAAgAAACAAAAAnMAFAGmAAwBiAAOAYgAAAFwABoCIgAEAAAAAgAAAAMAAAAUAAMAAQAAABQABABIAAAADgAIAAIABgBDAEUAXwBhAGgAef//AAAAQwBFAF8AYQBoAHn///++/8H/pv+i/5r/iwABAAAAAAAAAAAAAAAAAAAAAAAAAB4APQBlAIAAjACyAAEAFP+4Al0DGwAMAAABByciAxIFByQDEjc2Al2PDeVLFAGrwv7XUW6j3wMb00L+3v76OHJjAUcBWisFAAEADP+dAZgC1AAQAAATNxUzFxEXBzcRJyMRFyM3EQySmEgalRIhViSuIQJedv5o/q4Ua3EBSDD+oigoAigAAgAO//cBeQHaABAAFgAAEzMXERcjJwcnNTc3NScjBzcXBwcVFzcn4EsnhgmRSz6eIFZTLJ1jFSBYAdpv/sItLDVSeEkmKDE+ZMInIEQfHQABAAD/GwGTAdgADAAAETMHFzcnMwcDBzc3A7AdRE8diiG1mFMjdAHYHt/dIC398ICVcAGKAAABABoAAAFKAD8AAwAAMzczFxo4wDg/PwABAAT/sQINAuoAFQAAEyE3BycjFSEHJyMVFzcHJgU3NSc3NQUBhoJeC+QBDGcCo9N3SXr+wjtAQALAKrc10msZ4wxH61gJSvYiNtQAAAAKAH4AAQAAAAAAAQAKAAAAAQAAAAAAAgAHAAoAAQAAAAAAAwAKABEAAQAAAAAABAAKAAAAAQAAAAAABgAJABsAAwABBAkAAQAUACQAAwABBAkAAgAOADgAAwABBAkAAwAUAEYAAwABBAkABAAUACQAAwABBAkABgASAFpDaGF5IFN0ZWVsUmVndWxhckNoYXlTdGVlbDFDaGF5U3RlZWwAQwBoAGEAeQAgAFMAdABlAGUAbABSAGUAZwB1AGwAYQByAEMAaABhAHkAUwB0AGUAZQBsADEAQwBoAGEAeQBTAHQAZQBlAGwAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcAAAAmAEsARABcAQIAKAFfAAA=) format("truetype");font-display:swap}
.hero-copy h1>strong[data-chay-steel]{display:block!important;font-family:ChaySteel,Georgia,serif!important;font-weight:400!important;font-style:normal!important;text-transform:none!important;letter-spacing:0!important;white-space:nowrap!important;line-height:1.09!important;transform:none!important;margin:.045em 0 .13em!important;padding:0!important;text-shadow:none!important;color:#eee!important;filter:drop-shadow(0 2px 0 #280000) drop-shadow(0 2px 1px #ef1313) drop-shadow(0 3px 5px #000)!important}
@supports (background-clip:text){.hero-copy h1>strong[data-chay-steel]{background:linear-gradient(114deg,transparent 18%,#ffffff7a 22%,transparent 27%,transparent 65%,#ffffff69 69%,transparent 74%),linear-gradient(#fff 3%,#747780 17%,#e7e7e7 32%,#fff 43%,#73757e 47%,#3c3a41 53%,#b9bac1 68%,#fcfcff 74%,#3c3336 79%,#ab1417 94%)!important;background-clip:text!important;-webkit-background-clip:text!important;-webkit-text-fill-color:transparent!important;-webkit-text-stroke:.006em #f8ede4}}
@supports (font-size:1cqi){.hero-copy h1:has(>strong[data-chay-steel]){container-type:inline-size}.hero-copy h1>strong[data-chay-steel]{font-size:min(28cqi,190px)!important}}
`}</style>

          <p className="hero-subtitle">
            Premium World of Warcraft
            UI profiles, custom visuals, stream branding, creator tools, and community systems.
          </p>

          
        </div>

        <aside className="feature-panel" aria-label="Launch version panel">
          

          <div className="video-frame">
            <video
              src="/video/chay-hero.mp4"
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              poster="/images/new-dragon.webp"
            />
          </div>

          <h2>Simple. Clean. Expandable.</h2>
          <p>
            Start fresh with ElvUI, Details, ChayBar, ChayImages, ChayChat,
            ChayMedia, and EX WindTools. Built to grow later without
            turning your UI into clutter.
          </p>
        <a
          className="primary-button ce-preview-watch"
          href="https://www.twitch.tv/chay_ce"
          target="_blank"
          rel="noreferrer"
        >
          Watch Live
        </a><style>{`
main.site-shell .site-header>.brand-mark{display:none!important}
main.site-shell .site-header>.main-nav{grid-column:1/-1!important;justify-self:center!important;justify-content:center!important;flex-wrap:wrap;max-width:100%;min-width:0}
main.site-shell .feature-panel .ce-preview-watch{display:flex!important;align-items:center;justify-content:center;box-sizing:border-box;width:fit-content!important;max-width:100%;min-width:min(170px,100%);margin:22px auto 0!important;position:static!important;grid-column:1/-1}
main.site-shell .hero-copy>.eyebrow{color:#fff!important;text-shadow:0 1px 3px #000,0 0 5px #000!important}
`}</style></aside>
      </section>

      <CharacterProfileSection data={characterProfile} />

      <ChayStats />
        <section id="downloads" className="downloads-section">
        <p className="section-kicker">Downloads</p>
        <h2>Pick Your Download.</h2>
        <p className="section-intro">
          View published addons on CurseForge. For the media library and UI profiles, use the request form below instead of downloading an outdated file.
        </p>

        <div className="download-grid">
          {addonCards.map((card) => (
            <DownloadCard key={card.title} card={card} />
          ))}
        </div>
      </section>

      <section id="chayfire" aria-labelledby="chayfire-title">
        <style>{`
          #chayfire{scroll-margin-top:clamp(155px,19vh,245px);background:transparent;color:white;border-block:1px solid #400000;padding:clamp(38px,5vw,84px) 6vw}
          #chayfire .ca-wrap{display:grid;grid-template-columns:1fr 1fr;gap:5vw;max-width:1540px;margin:auto;align-items:center}
          #chayfire h2{font-size:clamp(40px,4vw,72px);margin:14px 0 18px;line-height:1.05;color:white}
          #chayfire p{font-size:17px;line-height:1.6;margin:10px 0;color:#eee}
          #chayfire .ca-label{font:bold 13px Arial,sans-serif;letter-spacing:.17em;color:#fff;border-left:4px solid #f00;padding-left:12px}
          #chayfire .ca-buttons{display:flex;flex-wrap:wrap;gap:12px;margin:24px 0 16px}
          #chayfire .ca-buttons a{pointer-events:auto;color:white;border:1px solid #ed2020;background:#080808}
          #chayfire .ca-buttons a:first-child{background:linear-gradient(#ed1111,#970000)}
          #chayfire .ca-buttons a:hover{box-shadow:0 0 18px #f004;border-color:white}
          #chayfire small,#chayfire summary{font-size:15px;line-height:1.6;color:#ddd}
          #chayfire details{margin-top:18px;border-top:1px solid #ffffff30;padding-top:14px}
          #chayfire summary{cursor:pointer;color:white;font-weight:700}
          #chayfire .ca-gallery{display:grid;grid-template-columns:1fr 1fr;gap:14px}
          #chayfire .ca-gallery a{display:block;color:white;text-decoration:none;font-size:15px;font-weight:600}
          #chayfire .ca-gallery img{display:block;width:100%;height:auto;border:1px solid #ffffff40;border-radius:9px;margin-bottom:10px}
          @media(min-width:561px){#chayfire .ca-gallery{grid-template-columns:1fr 1.36fr;align-items:center}#chayfire .ca-gallery a:last-child{grid-column:2;grid-row:1 / span 2}}
          #chayfire .ca-gallery a:hover img{border-color:#f22}
          @media(max-width:1050px){#chayfire .ca-wrap{grid-template-columns:1fr}}
          @media(max-width:560px){#chayfire .ca-gallery{grid-template-columns:1fr}#chayfire .ca-buttons a{width:100%}}
        `}</style>
        <div className="ca-wrap">
          <div>
            <div className="ca-label">TWITCH / OBS</div>
            <h2 id="chayfire-title">Chay_AI</h2>
            <p>Give your Twitch chat a voice. Choose a name and personality, then let viewers ask questions in chat and hear replies on stream.</p>
            <p>Bring raids, follows, Bits and subscriptions into OBS with one Browser Source. The AI and voice run on your PC.</p>
            <div className="ca-buttons">
              <a className="primary-button" href="https://github.com/gavin536/chayfire-releases/releases/latest/download/Chay_AI-Setup.exe">Download Chay_AI</a>
              <a className="secondary-button" href="http://localhost:3000/#updates" target="_blank" rel="noopener noreferrer">Update Chay_AI</a>
            </div>
            <small>Windows 10 or 11 · 64-bit</small>
            <details><summary>How to install or update</summary>
              <p>First time? Download Chay_AI, run Chay_AI-Setup.exe and open Walkthrough. Allow the first download to finish.</p>
              <p>Updating? End your stream, save your settings and keep Chay_AI open. Select Update Chay_AI and confirm the restart.</p>
              <p>If the page won’t open, use Settings → Optional settings → Performance &amp; updates → Check for updates in the app.</p>
            </details>
            <details><summary>What’s New</summary><p>Choose from six OBS alert designs and six animations, including a longer Chay_AI Burst. Mix and match 19 font options, try your own portrait and preview the motion privately before going live.</p><p>Test all 12 personalities in Companion. Fast Mode targets 12–22 words and speeds up speech by about 16%. Turn it off to use your saved reply length.</p></details>
          </div>
          <div className="ca-gallery">
            <a href="/images/chay-ai/dashboard.webp" target="_blank" rel="noopener noreferrer"><ChayPreview unoptimized src="/images/chay-ai/dashboard.webp" alt="Chay_AI dashboard with Twitch listening and OBS connected" width={1075} height={911}/>Dashboard ↗</a>
            <a href="/images/chay-ai/alerts-six.jpg" target="_blank" rel="noopener noreferrer"><ChayPreview unoptimized src="/images/chay-ai/alerts-six.jpg" alt="Six Chay_AI OBS alerts, including Dragon Wings, Redline and Obsidian Glass" width={1060} height={850}/>OBS alert designs ↗</a>
            <a href="/images/chay-ai/companion.webp" target="_blank" rel="noopener noreferrer"><ChayPreview unoptimized src="/images/chay-ai/companion.webp" alt="Chay_AI Companion settings showing 12 personalities, custom instructions and reply length" width={952} height={1255}/>Companion settings ↗</a>
          </div>
        </div>
      </section>

      

      <section className="support-section">
        <div>
          <p className="section-kicker">Stream Clips</p>
          <h2>Watch the highlights.</h2>
          <p>
            Catch raid moments, funny wipes, stream highlights, community clips,
            and CHAY_CE Twitch moments directly from the official clips page.
          </p>
        </div>

        <div className="support-actions">
          <a
            className="primary-button"
            href="https://www.twitch.tv/chay_ce/clips"
            target="_blank"
            rel="noreferrer"
          >
            Watch Twitch Clips
          </a>
        </div>
      </section>

      <section className="support-section">
        <div>
          <p className="section-kicker">Community</p>
          <h2>Stream team Discord.</h2>
          <p>
            A separate stream team community space is planned for creators,
            collaborators, raid content, stream networking, and CHAY_CE community
            projects.
          </p>
        </div>

        <div className="support-actions">
          <span className="primary-button" aria-disabled="true">
            Stream Team Discord Coming Soon
          </span>
          <a
            className="secondary-button"
            href="https://discord.gg/q4thpsfSvm"
            target="_blank"
            rel="noreferrer"
          >
            Main Community Discord
          </a>
        </div>
      </section>

      <section id="support" className="support-section">
        <div>
          <p className="section-kicker">Support</p>
          <h2>Follow the build.</h2>
          <p>
            Watch live, grab updates, join the community, and keep the CHAY_CE UI
            ecosystem moving forward.
          </p>
        </div>

        <div className="support-actions">
          <a
            className="primary-button"
            href="https://www.twitch.tv/chay_ce"
            target="_blank"
            rel="noreferrer"
          >
            Twitch
          </a>
          <a
            className="secondary-button"
            href="https://discord.gg/q4thpsfSvm"
            target="_blank"
            rel="noreferrer"
          >
            Discord
          </a>
          <a
            className="secondary-button"
            href="https://patreon.com/Chay_CE"
            target="_blank"
            rel="noreferrer"
          >
            Patreon
          </a>
          <MerchPreviewButton />
        </div>
      </section>

      <section className="support-section feedback-section" aria-labelledby="feedback-title">
        <div>
          <p className="section-kicker">Community Feedback</p>
          <h2 id="feedback-title">Share Your Ideas.</h2>
          <p>
            Have an addon or UI profile request, website suggestion, bug report, or something you&apos;d
            like to see added to the CHAY_CE ecosystem? Send it here. For an addon
            request, include the addon or profile name in your message.
          </p>
        </div>

        <CommunityFeedbackForm />
      </section>

      <footer className="site-footer">
        <p>© 2026 CHAY_CE. All rights reserved.</p>
        <p>Built for World of Warcraft.</p>
      </footer>
    </main>
  );
}

function CharacterProfileSection({ data }: { data: CharacterProfileData }) {
  const profile = data.profile;
  const seasonScore = profile?.mythic_plus_scores_by_season?.[0];
  const score = seasonScore?.scores?.all ?? seasonScore?.segments?.all?.score;
  const scoreColor = seasonScore?.segments?.all?.color;
  const rank = profile?.mythic_plus_ranks?.overall?.region;
  const raidProgression = getCurrentRaidProgression(profile?.raid_progression);
  const itemLevel = profile?.gear?.item_level_equipped;
  const recentRuns = profile?.mythic_plus_recent_runs?.slice(0, 3) ?? [];
  const recentKey = recentRuns[0];
  const characterName = profile?.name ?? "Chay";
  const realm = profile?.realm ?? "Malfurion";
  const region = (profile?.region ?? "us").toUpperCase();
  const characterClass = profile?.class;
  const spec = profile?.active_spec_name;
  const faction = profile?.faction;
  const profileUrl = profile?.profile_url ?? characterProfileUrl;

  return (
    <section className="character-profile-section" aria-labelledby="character-profile-title">
      <div className="character-profile-shell">
        <div className="character-profile-heading">
          <p className="section-kicker">Live World of Warcraft Data</p>
          <h2 id="character-profile-title">CHAY // Character Profile</h2>
        </div>

        <div className="character-dashboard">
          <div className="character-identity-panel">
            <div className="scanline" aria-hidden="true" />
            <div className="character-portrait-wrap">
              {profile?.thumbnail_url ? (
                <img src={profile.thumbnail_url} alt={`${characterName} character portrait`} />
              ) : (
                <div className="portrait-fallback" aria-label="Character portrait unavailable">
                  CHAY
                </div>
              )}
            </div>

            <div className="character-id-copy">
              <p className="character-callout">{data.unavailable ? "Data Temporarily Unavailable" : "Raider.IO Dossier"}</p>
              <h3>{characterName}</h3>
              <p className="character-realm">{realm} • {region}</p>

              <div className="character-tags" aria-label="Character details">
                {characterClass ? <span>{characterClass}</span> : null}
                {spec ? <span>{spec}</span> : null}
                {faction ? <span>{formatTitle(faction)}</span> : null}
                {typeof itemLevel === "number" ? <span>{itemLevel} Equipped</span> : null}
              </div>
            </div>
          </div>

          <div className="character-stats-grid" aria-label="Character stats">
            <ProfileStat
              label="Mythic+ Score"
              value={formatScore(score)}
              detail="Current overall score"
              featured
              valueColor={scoreColor}
            />
            <ProfileStat
              label="Mythic+ Rank"
              value={formatRank(rank)}
              detail={rank ? "US overall rank" : "Ranking unavailable"}
            />
            <ProfileStat
              label="Raid Progression"
              value={raidProgression?.summary ?? "Unavailable"}
              detail={raidProgression?.name ?? "No raid progression returned"}
            />
            <ProfileStat
              label="Item Level"
              value={typeof itemLevel === "number" ? itemLevel.toString() : "Unavailable"}
              detail="Equipped gear"
            />
          </div>

          <div className="recent-key-panel">
            <p className="panel-kicker">Recent Key</p>
            {recentKey ? (
              <div className="recent-key-content">
                <div>
                  <span className="key-level">+{recentKey.mythic_level}</span>
                  <h3>{recentKey.dungeon ?? recentKey.short_name ?? "Unknown Dungeon"}</h3>
                </div>
                <dl>
                  <div>
                    <dt>Status</dt>
                    <dd>{formatRunStatus(recentKey)}</dd>
                  </div>
                  <div>
                    <dt>Upgrades</dt>
                    <dd>{formatUpgrades(recentKey.num_keystone_upgrades)}</dd>
                  </div>
                  <div>
                    <dt>Completion</dt>
                    <dd>{formatCompletion(recentKey)}</dd>
                  </div>
                </dl>
              </div>
            ) : (
              <p className="empty-profile-state">No recent Mythic+ runs returned.</p>
            )}
          </div>

          <div className="recent-activity-panel">
            <p className="panel-kicker">Recent Activity</p>
            <div className="activity-list">
              {recentRuns.length > 0 ? (
                recentRuns.map((run) => (
                  <RecentRunRow key={`${run.keystone_run_id ?? run.completed_at ?? run.dungeon}`} run={run} />
                ))
              ) : (
                <p className="empty-profile-state">No recent activity returned.</p>
              )}
            </div>
          </div>
        </div>

        <div className="character-profile-actions">
          <a
            className="primary-button"
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            View Raider.IO Profile
          </a>
          <a
            className="secondary-button"
            href={armoryProfileUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            View Armory
          </a>
          <a
            className="data-attribution"
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Data provided by Raider.IO
          </a>
        </div>
      </div>
    </section>
  );
}

function ProfileStat({
  label,
  value,
  detail,
  featured = false,
  valueColor,
}: {
  label: string;
  value: string;
  detail: string;
  featured?: boolean;
  valueColor?: string;
}) {
  return (
    <article className={featured ? "profile-stat profile-stat-featured" : "profile-stat"}>
      <span>{label}</span>
      <strong style={valueColor ? { color: valueColor } : undefined}>{value}</strong>
      <p>{detail}</p>
    </article>
  );
}

function RecentRunRow({ run }: { run: RaiderIoRun }) {
  return (
    <div className="activity-row">
      <span className="activity-level">+{run.mythic_level ?? "-"}</span>
      <div>
        <strong>{run.dungeon ?? run.short_name ?? "Unknown Dungeon"}</strong>
        <p>{formatCompletion(run)}</p>
      </div>
      <span className="activity-status">{formatRunStatus(run)}</span>
    </div>
  );
}

function getCurrentRaidProgression(raidProgression?: Record<string, RaiderIoRaidProgress>) {
  if (!raidProgression) {
    return null;
  }

  const raids = Object.entries(raidProgression)
    .map(([slug, progression]) => ({
      name: formatSlug(slug),
      ...progression,
    }))
    .filter((progression) => progression.summary);

  if (raids.length === 0) {
    return null;
  }

  return raids.sort((first, second) => {
    const expansionDifference = (second.expansion_id ?? 0) - (first.expansion_id ?? 0);

    if (expansionDifference !== 0) {
      return expansionDifference;
    }

    const secondProgress = (second.mythic_bosses_killed ?? 0) * 100
      + (second.heroic_bosses_killed ?? 0) * 10
      + (second.normal_bosses_killed ?? 0);
    const firstProgress = (first.mythic_bosses_killed ?? 0) * 100
      + (first.heroic_bosses_killed ?? 0) * 10
      + (first.normal_bosses_killed ?? 0);

    return secondProgress - firstProgress;
  })[0];
}

function formatScore(score?: number) {
  return typeof score === "number" ? Math.round(score).toLocaleString("en-US") : "Unavailable";
}

function formatRank(rank?: number) {
  return typeof rank === "number" && rank > 0 ? `US #${rank.toLocaleString("en-US")}` : "Unavailable";
}

function formatTitle(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

function formatSlug(slug: string) {
  return slug
    .split("-")
    .map((part) => (part.length > 0 ? formatTitle(part) : part))
    .join(" ");
}

function formatRunStatus(run: RaiderIoRun) {
  if (typeof run.clear_time_ms !== "number" || typeof run.par_time_ms !== "number") {
    return "Completed";
  }

  return run.clear_time_ms <= run.par_time_ms ? "Timed" : "Completed";
}

function formatUpgrades(upgrades?: number) {
  if (typeof upgrades !== "number") {
    return "Unavailable";
  }

  return upgrades > 0 ? `+${upgrades}` : "No upgrade";
}

function formatCompletion(run: RaiderIoRun) {
  if (typeof run.clear_time_ms !== "number") {
    return run.completed_at ? formatDate(run.completed_at) : "Completion unavailable";
  }

  const clearTime = formatDuration(run.clear_time_ms);

  if (typeof run.par_time_ms !== "number") {
    return clearTime;
  }

  return `${clearTime} / ${formatDuration(run.par_time_ms)}`;
}

function formatDuration(milliseconds: number) {
  const totalSeconds = Math.round(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function formatDate(value: string) {
  return value.slice(0, 10);
}

function DownloadCard({ card }: { card: DownloadCard }) {
  const screenshots = card.screenshotFolder ? addonScreenshots[card.screenshotFolder] : [];

  return (
    <article className="download-card">
      <div className="card-label">{card.label}</div>

      <div className="card-image-wrap">
        <img src={card.image} alt={card.title} />
      </div>

      <h3>{card.title}</h3>
      <div className="card-description">
        {card.description.split("\n\n").map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>

      <ScreenshotGalleryButton addonName={card.title} screenshots={screenshots} />

      <a
        className="card-button"
        href={card.href}
        target={card.external ? "_blank" : undefined}
        rel={card.external ? "noreferrer" : undefined}
      >
        {card.button}
      </a>
    </article>
  );
}