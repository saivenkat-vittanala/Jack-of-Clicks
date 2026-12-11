import { useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Menu, Play, X, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSiteMotion } from "@/hooks/use-site-motion";
import ceoPortrait from "@/assets/lakshmi-narsimhan.png.asset.json";
import layoutsData from "@/data/layouts.json";
import assetData from "@/data/assets.json";
import pages from "@/data/pages.json";
import services from "@/data/services.json";

type Settings = Record<string, any>;
type Element = { id: string; elType: string; widgetType?: string; settings: Settings; elements: Element[] };
const layouts = layoutsData as unknown as Record<string, Element[]>;
const assets: Record<string, string | null> = assetData;
const navigation = [["Home", "/"], ["About Us", "/about-us"], ["Services", "/service-1"], ["Portfolio", "/portfolio-1"], ["Blog", "/blog-standard"]];
export function localLink(url = "#") { return url.replace(/^https?:\/\/(www\.)?jackofclicks\.com/, "") || "/"; }
function image(url?: string) { return url ? assets[url] ?? "" : ""; }
function cleanHtml(html: string) { return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "").replace(/\son\w+\s*=\s*"[^"]*"/gi, "").replace(/https?:\/\/jackofclicks.com\/wp-content\/uploads\/[^"\s<>]+/g, url => image(url)).replace(/https?:\/\/jackofclicks.com/g, "").replace(/<table/g, '<table class="package-table"'); }
function heading(text = ""): ReactNode { const match = text.match(/\[(?:highlight|typewriter) text="?([^\]]*)\]/); if (!match) return text; const first = text.split("[")[0]; const highlight = match[1]?.replace(/"/g, "").split(",")[0]; return <>{first}<em>{highlight}</em>{text.split("]")[1]}</>; }
function Carousel({ children, label }: { children: ReactNode; label: string }) { const ref = useRef<HTMLDivElement>(null); const scroll = (left: number) => ref.current?.scrollBy({ left, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); return <><div className={`arrow-controls arrow-controls-${label.replace(/\s+/g, "-")} mb-6`}><Button variant="ghost" size="icon" aria-label={`Previous ${label}`} onClick={() => scroll(-400)}><ArrowLeft /></Button><Button variant="ghost" size="icon" aria-label={`Next ${label}`} onClick={() => scroll(400)}><ArrowRight /></Button></div><div ref={ref} className={`e-carousel e-carousel-${label.replace(/\s+/g, "-")}`}>{children}</div></>; }
function PackageTable({ html }: { html: string }) {
 const [plan, setPlan] = useState(2);
 const names = [...html.matchAll(/<th class="package">\s*([^<]+?)\s*</g)].map(match => (match[1] || "").split(" ")[0] || "");
 return <div className={`e-html package-compare show-plan-${plan}`}><div className="plan-tabs" role="group" aria-label="Choose a package">{names.map((name, i) => <button type="button" key={name} aria-pressed={plan === i + 1} onClick={() => setPlan(i + 1)}>{name}</button>)}</div><div dangerouslySetInnerHTML={{ __html: cleanHtml(html) }} /></div>;
}
function Widget({ node }: { node: Element }) {
 const s = node.settings || {}; const type = node.widgetType;
 if (type === "pxl_heading") return <div className="e-heading">{s['sub_title'] && <span className="subtitle">{s['sub_title']}</span>}{s['title'] && (node.id === "1228d6c" ? <h1>{heading(s['title'])}</h1> : <h2>{heading(s['title'])}</h2>)}</div>;
 if (type === "pxl_text_editor" || type === "text-editor") return <div className="e-text" dangerouslySetInnerHTML={{ __html: cleanHtml(s['text_ed'] || s['editor'] || "") }} />;
 if (["pxl_image", "pxl_image_parallax", "image"].includes(type || "")) return image(s['image']?.url) ? <div className="e-image"><img src={image(s['image']?.url)} alt={s['image']?.alt || ""} loading={node.id === "8d37513" ? "eager" : "lazy"} /></div> : null;
 if (type === "pxl_logo") return <a className="e-logo" href="/" aria-label="Jackofclicks home"><img src={image(s['logo']?.url)} alt="Jackofclicks" /></a>;
 if (type === "pxl_menu") return <nav aria-label="Main navigation" className="e-menu">{navigation.map(([name, url]) => <a key={name} href={url}>{name}</a>)}</nav>;
 if (type === "pxl_button") return <Button asChild className="original-button"><a href={localLink(s['link']?.url)}>{s['text']}<ArrowRight /></a></Button>;
 if (type === "pxl_counter") return <div className="e-counter">{s['ending_number']}{s['suffix']}</div>;
 if (type === "divider") return <div className="e-divider" />;
 if (type === "spacer") return <div className="h-20" />;
 if (type === "html") return /<table/i.test(s['html'] || "") ? <PackageTable html={s['html']} /> : <div className="e-html" dangerouslySetInnerHTML={{ __html: cleanHtml(s['html'] || "") }} />;
 if (type === "pxl_video_player") return s['video_link'] ? <Button asChild className="play-button" variant="ghost"><a href={s['video_link']} target="_blank" rel="noreferrer" aria-label="Play video"><Play /></a></Button> : image(s['image']?.url) ? <img className="w-full" src={image(s['image']?.url)} alt="Garseo team" loading="lazy" /> : null;
 if (type === "pxl_arrow_carousel") return null;
 if (type === "pxl_post_carousel" && s['post_type'] === "service") return <Carousel label="services">{services.map((item, i) => <article className="service-item" key={item.title}><span>0{i + 1}</span><h3><a href={localLink(item.url)}>{item.title}</a></h3><p>{i < 4 ? "A wide range services which web development to digital marketing with search engine optimization" : "Organic search is one of the most ever green methods of acquiring traffic for your website."}</p><a href={localLink(item.url)}>Learn More ↗</a></article>)}</Carousel>;
 if (type === "pxl_team_carousel") return <Carousel label="team members">{(s['team'] || []).map((item: Settings) => {
   const isCeo = /^CEO(?:,|$)/i.test(item['position'] || "");
   const name = isCeo ? "Lakshmi Narsimhan" : item['title'];
   return <article className="team-item" key={item['title']}><img src={isCeo ? ceoPortrait.url : image(item['image']?.url)} alt={name} loading="lazy" /><h3>{name}</h3><p>{item['position']}</p></article>;
 })}</Carousel>;
 if (type === "pxl_testimonial_carousel") return <Carousel label="testimonials">{(s['testimonial'] || []).map((item: Settings) => <article className="testimonial" key={item['title']}><blockquote>{item['desc']}</blockquote><img src={image(item['image']?.url)} alt="" loading="lazy" /><h3>{item['title']}</h3><p>{item['position']}</p></article>)}</Carousel>;
 if (type === "pxl_list") return <ul className="e-list">{(s['lists'] || []).map((item: Settings) => <li key={item['content']}><Check className="inline mr-2 size-5" />{item['content']}</li>)}</ul>;
 if (type === "pxl_icon_box") return <article className="e-icon-box"><h3>{s['title']}</h3><p>{s['desc']}</p></article>;
 if (type === "pxl_link") return <div className="e-links">{(s['link'] || []).map((item: Settings) => <a key={item['text']} href={localLink(item['link']?.url)}>{item['text']}</a>)}</div>;
 if (type === "pxl_icon") return <div className="flex gap-6">{(s['icons'] || []).map((item: Settings, i: number) => <a key={i} href={item['icon_link']?.url} target="_blank" rel="noreferrer" aria-label={["Facebook", "Twitter", "Instagram", "Pinterest"][i]}>{["f", "𝕏", "◎", "P"][i]}</a>)}</div>;
 if (type === "pxl_text_slip") return <div className="e-marquee">{(s['items'] || []).slice(0, 5).map((item: Settings) => <span key={item['text']}>{item['text']}　✦　</span>)}</div>;
 if (type === "pxl_contact_form") return <form className="subscribe-form" action="mailto:jackofclicks@gmail.com" method="get"><input type="email" name="body" required aria-label="Email address" placeholder="Enter your email address" /><Button type="submit" className="original-button">Subscribe<ArrowRight /></Button></form>;
 if (type === "pxl_post_grid") return <div className="portfolio-list">{pages.filter(p => p.html.includes("portfolio") && !p.title.includes("Home")).slice(0, 4).map((p, i) => <a href={`/${p.slug}`} key={p.id}><span className="portfolio-index">0{i + 1}</span><span className="portfolio-title">{p.title}</span><ArrowRight /></a>)}</div>;
 if (type === "pxl_post_carousel") return <Carousel label="news">{pages.filter(p => !layouts[p.id]).slice(0, 7).map(p => <article className="service-item" key={p.id}><h3><a href={`/${p.slug}`}>{p.title}</a></h3><a href={`/${p.slug}`}>Read More ↗</a></article>)}</Carousel>;
 if (type === "pxl_accordion") return <div>{(s['accordion'] || s['accordions'] || []).map((item: Settings, i: number) => <details key={i}><summary>{item['title']}</summary><div dangerouslySetInnerHTML={{ __html: cleanHtml(item['content'] || "") }} /></details>)}</div>;
 return null;
}
const isWidget = (node: Element | undefined, type: string) => node?.elType === "widget" && node.widgetType === type;
function hasSurface(s: Settings) {
 const radius = s['border_radius'] || {};
 return ["classic", "gradient"].includes(s['background_background']) || ["top", "right", "bottom", "left"].some(side => Number(radius[side]) > 0);
}
function Elements({ nodes }: { nodes: Element[] }) { return nodes.map((node, index) => {
 const s = node.settings || {};
 if (node.elType !== "container") {
  const align = s['align'] || s['image_align'] || (node.widgetType === "pxl_counter" && s['_flex_align_self'] === "center" ? "center" : undefined);
  return <div key={node.id} className={`e-widget e-${node.id}${["left", "center", "right"].includes(align) ? ` e-align-${align}` : ""}`}><Widget node={node} /></div>;
 }
 const children = node.elements || [];
 const cardCount = (item?: Element) => (item?.elements || []).filter(child => isWidget(child, "pxl_icon_box")).length;
 const wide = s['boxed_width']?.unit === "px" && Number(s['boxed_width']?.size) >= 1000;
 const shell = wide || !s['width']?.size;
 const classes = [`e-container e-${node.id}`];
 if (shell) classes.push("e-layout-shell");
 if (wide) classes.push("e-wide-shell");
 if (hasSurface(s)) classes.push("e-surface");
 if (cardCount(node) > 1) classes.push("e-card-row");
 if (node.elType === "container" && cardCount(nodes[index + 1]) > 1) classes.push("e-card-intro");
 if (children.some(child => cardCount(child) > 1)) classes.push("e-card-section");
 if (children.some(child => isWidget(child, "pxl_post_grid"))) classes.push("e-split-list");
 return <div key={node.id} className={classes.join(" ")}><Elements nodes={children} /></div>;
 }); }
export function OriginalSite({ pageId = "60", slug }: { pageId?: string; slug?: string }) {
 const siteRef = useRef<HTMLDivElement>(null);
 useSiteMotion(siteRef, slug || pageId);
 const [menuOpen, setMenuOpen] = useState(false); const page = slug ? pages.find(p => p.slug === slug) : pages.find(p => p.id === pageId); const nodes = layouts[page?.id || pageId];
 return <div ref={siteRef} className={`original p-${page?.id || pageId}`}><header className="site-header original p-17"><Elements nodes={layouts['17'] || []} /><Button className="mobile-toggle" size="icon" variant="ghost" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen}>{menuOpen ? <X /> : <Menu />}</Button>{menuOpen && <nav className="mobile-nav" aria-label="Mobile navigation">{[...navigation, ["Contact Us", "/contact"]].map(([name, url]) => <a key={name} href={url}>{name}</a>)}</nav>}</header><main>{nodes ? <Elements nodes={nodes} /> : <article className="article-content"><h1>{page?.title || services.find(s => localLink(s.url).replace(/\/$/, "") === `/${slug}`)?.title || "Garseo"}</h1><div dangerouslySetInnerHTML={{ __html: cleanHtml(page?.html || "") }} /></article>}</main><footer className="original p-71"><Elements nodes={layouts['71'] || []} /></footer></div>;
}