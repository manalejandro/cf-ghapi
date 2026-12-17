/** Landing page: live previews, copy-paste markdown snippets, docs. */

import type { AppConfig } from '../config';

function esc(value: unknown): string {
	return String(value ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

interface CardDemo {
	id: string;
	name: string;
	description: string;
	path: string;
	tall?: boolean;
}

export function renderHome(config: AppConfig): string {
	const base = config.siteUrl;
	const user = config.githubUsername;

	const demos: CardDemo[] = [
		{
			id: 'title',
			name: 'Title banner',
			description: 'Animated hero banner with your avatar, name, tagline and live stats.',
			path: `/card/title?title=${encodeURIComponent('Manuel Alejandro')}&subtitle=${encodeURIComponent(
				'Building things on the edge',
			)}&user=${user}&accent=emerald`,
		},
		{
			id: 'visits',
			name: 'Visit counter',
			description: 'Every view is counted and stored in Cloudflare KV.',
			path: '/badge/visits?label=profile%20views',
		},
		{
			id: 'stats',
			name: 'GitHub stats',
			description: 'Repositories, stars, followers and more, straight from the GitHub API.',
			path: `/card/stats?user=${user}&accent=sky`,
		},
		{
			id: 'repos',
			name: 'Top repositories',
			description: 'Your most starred repositories with animated popularity bars.',
			path: `/card/repos?user=${user}&limit=6&accent=violet`,
		},
		{
			id: 'languages',
			name: 'Languages',
			description: 'An animated donut of the languages you actually write.',
			path: `/card/languages?user=${user}&accent=amber`,
		},
		{
			id: 'machines',
			name: 'Machines fleet',
			description: 'Live CPU temperature, RAM, disk and UPS status of the manalejandro.com fleet.',
			path: '/card/machines?accent=emerald',
			tall: true,
		},
		{
			id: 'energy',
			name: 'Electricity price',
			description: 'PVPC price hour by hour, with the cheapest and priciest hours.',
			path: '/card/energy?accent=rose',
			tall: true,
		},
	];

	const cardSections = demos
		.map((demo) => {
			const markdown = `<img src="${base}${demo.path}" alt="${demo.name}" />`;
			const listItem = `- [${demo.name}](${base}${demo.path})`;
			return `
		<article class="card ${demo.tall ? 'wide' : ''}">
			<header class="card-head">
				<div>
					<h3>${esc(demo.name)}</h3>
					<p>${esc(demo.description)}</p>
				</div>
				<span class="tag">${esc(demo.path.split('?')[0])}</span>
			</header>
			<div class="preview">
				<img src="${esc(demo.path)}" alt="${esc(demo.name)} preview" loading="lazy" />
			</div>
			<div class="snippets">
				<div class="snippet">
					<span class="snippet-label">HTML</span>
					<pre id="snippet-${demo.id}"><code>${esc(markdown)}</code></pre>
					<button class="copy" data-copy="snippet-${demo.id}" type="button">Copy</button>
				</div>
				<div class="snippet">
					<span class="snippet-label">Markdown</span>
					<pre id="snippet-${demo.id}-md"><code>${esc(listItem)}</code></pre>
					<button class="copy" data-copy="snippet-${demo.id}-md" type="button">Copy</button>
				</div>
			</div>
		</article>`;
		})
		.join('');

	const endpoints: { method: string; path: string; description: string }[] = [
		{
			method: 'GET',
			path: '/card/title',
			description: 'Animated title banner. Query: title, subtitle, user, avatar, theme, accent, stats.',
		},
		{
			method: 'GET',
			path: '/badge/visits',
			description: 'Visit counter badge stored in Cloudflare KV. Query: label, id, inc=0 to read only.',
		},
		{ method: 'GET', path: '/card/visits', description: 'Large animated visit counter card.' },
		{ method: 'GET', path: '/card/stats', description: 'GitHub user statistics. Query: user.' },
		{ method: 'GET', path: '/card/repos', description: 'Top repositories with animated bars. Query: user, limit.' },
		{ method: 'GET', path: '/card/languages', description: 'Language distribution donut. Query: user, limit.' },
		{ method: 'GET', path: '/card/machines', description: 'Machines fleet dashboard with temperature, memory, disk and UPS.' },
		{ method: 'GET', path: '/card/energy', description: 'PVPC electricity price hour by hour.' },
		{ method: 'GET', path: '/api', description: 'JSON index of the public API.' },
		{ method: 'GET', path: '/api/github', description: 'Aggregated GitHub statistics as JSON.' },
		{ method: 'GET', path: '/api/visits', description: 'Current visit counter as JSON. Query: id, inc=0 to read only.' },
		{ method: 'GET', path: '/api/machines', description: 'Normalized machines fleet status as JSON.' },
		{ method: 'GET', path: '/api/energy', description: 'Normalized electricity price as JSON.' },
		{ method: 'GET', path: '/health', description: 'Health probe.' },
	];

	const endpointRows = endpoints
		.map(
			(e) =>
				`<tr><td><span class="method">${esc(e.method)}</span></td><td><code>${esc(e.path)}</code></td><td>${esc(e.description)}</td></tr>`,
		)
		.join('');

	const vars: { name: string; value: string; description: string }[] = [
		{ name: 'GITHUB_USERNAME', value: user, description: 'GitHub login used by every card by default.' },
		{ name: 'GITHUB_TOKEN', value: '(secret, optional)', description: 'Increases the GitHub API rate limit when set.' },
		{
			name: 'SITE_NAME / SITE_URL',
			value: `${config.siteName} / ${config.siteUrl}`,
			description: 'Branding and absolute links in the snippets.',
		},
		{ name: 'SITE_TAGLINE / SITE_DESCRIPTION', value: 'custom text', description: 'Copy used by the landing page and metadata.' },
		{ name: 'MACHINES_API', value: config.machinesApi, description: 'Upstream machines metrics endpoint.' },
		{ name: 'ENERGY_PRICE_API', value: config.energyPriceApi, description: 'Upstream PVPC price endpoint.' },
		{ name: 'CACHE_TTL_SECONDS', value: String(config.cacheTtl), description: 'KV read-through cache lifetime for upstream data.' },
		{
			name: 'DEFAULT_THEME / DEFAULT_ACCENT',
			value: `${config.defaultTheme} / ${config.defaultAccent}`,
			description: 'Palette used when no query parameter is provided.',
		},
	];

	const varRows = vars
		.map(
			(v) => `<tr><td><code>${esc(v.name)}</code></td><td><code class="val">${esc(v.value)}</code></td><td>${esc(v.description)}</td></tr>`,
		)
		.join('');

	const groupSnippet = `<div align="center">

![Title](${base}/card/title?title=Your%20Name&subtitle=Your%20tagline)

<img src="${base}/card/stats" height="232" alt="GitHub stats" />
<img src="${base}/card/languages" height="252" alt="Languages" />

<img src="${base}/card/repos" height="360" alt="Top repositories" />
<img src="${base}/badge/visits?label=profile%20views" alt="Profile views" />

</div>`;

	return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(config.siteName)} · ${esc(config.siteTagline)}</title>
<meta name="description" content="${esc(config.siteDescription)}" />
<meta name="theme-color" content="#070b12" />
<meta property="og:title" content="${esc(config.siteName)} · ${esc(config.siteTagline)}" />
<meta property="og:description" content="${esc(config.siteDescription)}" />
<meta property="og:type" content="website" />
<meta property="og:url" content="${esc(base)}" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<style>${PAGE_CSS}</style>
</head>
<body>
<div class="bg" aria-hidden="true"><span class="blob b1"></span><span class="blob b2"></span><span class="blob b3"></span><div class="grid-overlay"></div></div>

<header class="nav">
	<a class="brand" href="/">
		<span class="logo">${LOGO}</span>
		<span class="brand-text"><strong>${esc(config.siteName)}</strong><em>by ${esc(config.githubRepo.split('/')[0])}</em></span>
	</a>
	<nav class="links">
		<a href="#cards">Cards</a>
		<a href="#embed">Embed</a>
		<a href="#api">API</a>
		<a href="#config">Config</a>
		<a class="gh" href="https://github.com/${esc(config.githubRepo)}" target="_blank" rel="noopener">GitHub ↗</a>
	</nav>
</header>

<main>
	<section class="hero">
		<div class="hero-copy">
			<span class="eyebrow"><span class="dot"></span> Live SVG · Cloudflare Workers · KV</span>
			<h1>Animated cards for your <span class="grad">GitHub README</span></h1>
			<p>${esc(config.siteDescription)}</p>
			<div class="cta">
				<a class="btn primary" href="#cards">Browse the cards</a>
				<a class="btn ghost" href="/api">Open JSON API</a>
				<a class="btn ghost" href="https://github.com/${esc(config.githubRepo)}" target="_blank" rel="noopener">Source</a>
			</div>
			<ul class="facts">
				<li><b>0</b> runtime dependencies</li>
				<li><b>KV</b> visit counters</li>
				<li><b>SVG</b> animations</li>
				<li><b>100%</b> configurable</li>
			</ul>
		</div>
		<div class="hero-preview">
			<img src="/card/title?subtitle=${encodeURIComponent(
				config.siteTagline,
			)}&user=${user}&accent=${esc(config.defaultAccent)}" alt="Title banner preview" />
			<div class="hero-mini">
				<img src="/badge/visits?label=profile%20views" alt="Visits badge" />
				<img src="/card/energy?accent=rose" alt="Energy card" class="mini-wide" />
			</div>
		</div>
	</section>

	<section id="cards" class="section">
		<div class="section-head">
			<h2>Cards</h2>
			<p>Drop any of these into your profile README. They are plain <code>&lt;img&gt;</code> tags, so GitHub renders them everywhere.</p>
		</div>
		<div class="cards-grid">${cardSections}</div>
	</section>

	<section id="embed" class="section">
		<div class="section-head">
			<h2>Full profile block</h2>
			<p>Copy this whole block to get a centred, ready-to-go profile header.</p>
		</div>
		<article class="card wide">
			<div class="snippets full">
				<div class="snippet">
					<span class="snippet-label">Markdown</span>
					<pre id="snippet-block"><code>${esc(groupSnippet)}</code></pre>
					<button class="copy" data-copy="snippet-block" type="button">Copy</button>
				</div>
			</div>
		</article>
	</section>

	<section id="api" class="section">
		<div class="section-head">
			<h2>JSON API</h2>
			<p>Every card has a JSON twin. All responses are CORS-enabled, so you can fetch them from anywhere.</p>
		</div>
		<div class="table-wrap"><table><thead><tr><th>Method</th><th>Path</th><th>Description</th></tr></thead><tbody>${endpointRows}</tbody></table></div>
	</section>

	<section id="config" class="section">
		<div class="section-head">
			<h2>Configuration</h2>
			<p>The whole project is configurable through <code>wrangler.jsonc</code> vars. Fork it, change these and deploy.</p>
		</div>
		<div class="table-wrap"><table><thead><tr><th>Variable</th><th>Value</th><th>Description</th></tr></thead><tbody>${varRows}</tbody></table></div>
	</section>
</main>

<footer>
	<p><strong>${esc(config.siteName)}</strong> · ${esc(config.siteDescription.split('.')[0])}.</p>
	<p>Built with Cloudflare Workers &amp; KV · <a href="https://github.com/${esc(config.githubRepo)}">${esc(
		config.githubRepo,
	)}</a> · <span id="year"></span></p>
</footer>

<script>${PAGE_JS}</script>
</body>
</html>`;
}

const LOGO = `<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34d399"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs><rect x="1.5" y="1.5" width="29" height="29" rx="8" fill="none" stroke="url(#lg)" stroke-width="2.4"/><path d="M10 20.5l6-9 6 9" fill="none" stroke="url(#lg)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16" cy="11" r="2.2" fill="#34d399"/></svg>`;

const PAGE_CSS = `
:root{--bg:#070b12;--bg2:#0b1220;--card:#0d1420;--card2:#111b2b;--border:#1e293b;--text:#e7eef8;--soft:#c3d0e0;--muted:#7f90a6;--accent:#34d399;--accent2:#22d3ee;--radius:16px;--mono:ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace;--sans:ui-sans-serif,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Ubuntu,Cantarell,'Helvetica Neue',Arial,sans-serif}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--text);font-family:var(--sans);line-height:1.6;-webkit-font-smoothing:antialiased}
a{color:inherit}
code{font-family:var(--mono);font-size:.86em;background:rgba(148,163,184,.12);padding:.12em .42em;border-radius:6px;border:1px solid rgba(148,163,184,.14)}
.bg{position:fixed;inset:0;overflow:hidden;z-index:0;pointer-events:none}
.blob{position:absolute;width:46rem;height:46rem;border-radius:50%;filter:blur(120px);opacity:.20}
.b1{background:#34d399;top:-18rem;right:-10rem;animation:float1 18s ease-in-out infinite}
.b2{background:#22d3ee;bottom:-22rem;left:-14rem;animation:float2 22s ease-in-out infinite}
.b3{background:#818cf8;top:30%;left:40%;opacity:.10;animation:float1 26s ease-in-out infinite reverse}
.grid-overlay{position:absolute;inset:0;background-image:radial-gradient(rgba(148,163,184,.14) 1px,transparent 1px);background-size:26px 26px;mask-image:radial-gradient(circle at 50% 0%,#000 0%,transparent 72%)}
@keyframes float1{0%,100%{transform:translate(0,0)}50%{transform:translate(-3rem,3rem)}}
@keyframes float2{0%,100%{transform:translate(0,0)}50%{transform:translate(3rem,-2rem)}}
.nav{position:sticky;top:0;z-index:20;display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:1rem clamp(1rem,4vw,3rem);backdrop-filter:blur(14px);background:rgba(7,11,18,.72);border-bottom:1px solid var(--border)}
.brand{display:flex;align-items:center;gap:.65rem;text-decoration:none}
.logo{display:grid;place-items:center;width:42px;height:42px;border-radius:12px;background:linear-gradient(135deg,rgba(52,211,153,.16),rgba(34,211,238,.16));border:1px solid rgba(52,211,153,.28)}
.brand-text{display:flex;flex-direction:column;line-height:1.1}
.brand-text strong{font-size:1.08rem;letter-spacing:.02em}
.brand-text em{font-style:normal;font-size:.74rem;color:var(--muted)}
.links{display:flex;align-items:center;gap:1.35rem;font-size:.9rem}
.links a{text-decoration:none;color:var(--soft);transition:color .2s}
.links a:hover{color:var(--accent)}
.links .gh{padding:.42rem .85rem;border:1px solid var(--border);border-radius:999px;background:var(--card)}
.links .gh:hover{border-color:var(--accent);color:var(--accent)}
main{position:relative;z-index:1;max-width:1240px;margin:0 auto;padding:0 clamp(1rem,4vw,3rem) 4rem}
.hero{display:grid;grid-template-columns:1.05fr 1fr;gap:3rem;align-items:center;padding:clamp(2.5rem,7vw,5.5rem) 0 3rem}
.eyebrow{display:inline-flex;align-items:center;gap:.5rem;padding:.4rem .8rem;border:1px solid var(--border);border-radius:999px;background:var(--card);font-size:.78rem;color:var(--soft)}
.eyebrow .dot{width:7px;height:7px;border-radius:50%;background:var(--accent);animation:pulse 1.8s ease-in-out infinite}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}
.hero h1{font-size:clamp(2rem,4.4vw,3.4rem);line-height:1.08;margin:1.1rem 0;letter-spacing:-.02em;font-weight:800}
.grad{background:linear-gradient(100deg,var(--accent),var(--accent2));-webkit-background-clip:text;background-clip:text;color:transparent}
.hero p{color:var(--soft);font-size:1.03rem;max-width:44ch}
.cta{display:flex;flex-wrap:wrap;gap:.7rem;margin:1.6rem 0 1.4rem}
.btn{display:inline-flex;align-items:center;gap:.4rem;padding:.72rem 1.25rem;border-radius:11px;text-decoration:none;font-weight:600;font-size:.93rem;transition:transform .18s,border-color .18s,background .18s}
.btn:hover{transform:translateY(-2px)}
.btn.primary{background:linear-gradient(120deg,var(--accent),var(--accent2));color:#04121a}
.btn.ghost{border:1px solid var(--border);background:var(--card);color:var(--soft)}
.btn.ghost:hover{border-color:var(--accent);color:var(--accent)}
.facts{display:flex;flex-wrap:wrap;gap:1.4rem;list-style:none;padding:0;margin:0}
.facts li{font-size:.83rem;color:var(--muted)}
.facts b{color:var(--text);font-family:var(--mono)}
.hero-preview{display:flex;flex-direction:column;gap:.9rem}
.hero-preview img{width:100%;height:auto;border-radius:14px}
.hero-mini{display:grid;grid-template-columns:auto 1fr;gap:.9rem;align-items:start}
.hero-mini img{border-radius:12px}
.hero-mini .mini-wide{width:100%}
.section{padding:2.6rem 0;border-top:1px solid var(--border)}
.section-head{max-width:70ch;margin-bottom:1.6rem}
.section-head h2{font-size:1.7rem;margin:0 0 .4rem;letter-spacing:-.01em}
.section-head p{margin:0;color:var(--muted)}
.cards-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(430px,1fr));gap:1.4rem}
.card{grid-column:span 1;min-width:0;background:linear-gradient(180deg,var(--card),rgba(13,20,32,.6));border:1px solid var(--border);border-radius:var(--radius);padding:1.25rem;display:flex;flex-direction:column;gap:1rem;transition:border-color .25s,transform .25s}
.card:hover{border-color:rgba(52,211,153,.45);transform:translateY(-3px)}
.card.wide{grid-column:1/-1}
.card-head{display:flex;justify-content:space-between;align-items:flex-start;gap:1rem}
.card-head h3{margin:0 0 .18rem;font-size:1.08rem}
.card-head p{margin:0;color:var(--muted);font-size:.88rem;max-width:52ch}
.tag{flex:none;font-family:var(--mono);font-size:.7rem;color:var(--accent);background:rgba(52,211,153,.1);border:1px solid rgba(52,211,153,.22);border-radius:999px;padding:.2rem .6rem;white-space:nowrap}
.preview{display:grid;place-items:center;min-width:0;padding:1rem;border-radius:12px;background:radial-gradient(circle at 70% 0%,rgba(52,211,153,.07),rgba(13,20,32,.2));border:1px solid var(--border);overflow:auto}
.preview img{max-width:100%;height:auto;display:block}
.snippets{display:grid;gap:.7rem;min-width:0}
.snippets.full{grid-template-columns:1fr}
.snippet{position:relative;display:flex;align-items:flex-start;gap:.6rem;min-width:0;background:var(--bg2);border:1px solid var(--border);border-radius:11px;padding:.6rem .7rem}
.snippet-label{position:absolute;top:-.55rem;left:.7rem;font-family:var(--mono);font-size:.66rem;letter-spacing:.08em;color:var(--muted);background:var(--bg);padding:0 .35rem}
.snippet pre{margin:.3rem 0 0;flex:1;min-width:0;overflow-x:auto;font-family:var(--mono);font-size:.78rem;color:var(--soft);white-space:pre}
.snippet code{background:none;border:none;padding:0}
.copy{flex:none;border:1px solid var(--border);background:var(--card2);color:var(--soft);border-radius:8px;padding:.36rem .7rem;font-size:.74rem;font-weight:600;cursor:pointer;transition:border-color .2s,color .2s}
.copy:hover{border-color:var(--accent);color:var(--accent)}
.copy.done{border-color:var(--accent);color:var(--accent)}
.table-wrap{overflow-x:auto;border:1px solid var(--border);border-radius:var(--radius);background:var(--card)}
table{width:100%;border-collapse:collapse;font-size:.87rem;min-width:640px}
th,td{text-align:left;padding:.75rem 1rem;border-bottom:1px solid var(--border);vertical-align:top}
th{font-size:.72rem;text-transform:uppercase;letter-spacing:.09em;color:var(--muted);background:rgba(17,27,43,.6)}
tbody tr:last-child td{border-bottom:none}
tbody tr:hover{background:rgba(52,211,153,.04)}
td code{white-space:nowrap}
td .val{color:var(--soft);white-space:normal;word-break:break-word}
.method{font-family:var(--mono);font-size:.68rem;font-weight:700;color:#04121a;background:var(--accent);border-radius:6px;padding:.16rem .45rem}
footer{position:relative;z-index:1;border-top:1px solid var(--border);padding:2rem clamp(1rem,4vw,3rem) 3rem;text-align:center;color:var(--muted);font-size:.84rem}
footer p{margin:.3rem 0}
footer a{color:var(--accent);text-decoration:none}
@media (max-width:960px){.hero{grid-template-columns:1fr;gap:2rem}.cards-grid{grid-template-columns:1fr}.links a:not(.gh){display:none}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;

const PAGE_JS = `
document.getElementById('year').textContent = new Date().getFullYear();
document.querySelectorAll('.copy').forEach(function(btn){
	btn.addEventListener('click', function(){
		var target = document.getElementById(btn.getAttribute('data-copy'));
		if(!target) return;
		var text = target.innerText;
		var done = function(){
			var original = btn.textContent;
			btn.textContent = 'Copied';
			btn.classList.add('done');
			setTimeout(function(){ btn.textContent = original; btn.classList.remove('done'); }, 1400);
		};
		if(navigator.clipboard && navigator.clipboard.writeText){
			navigator.clipboard.writeText(text).then(done, function(){ fallback(text, done); });
		} else { fallback(text, done); }
	});
});
function fallback(text, done){
	var ta = document.createElement('textarea');
	ta.value = text; ta.style.position='fixed'; ta.style.opacity='0';
	document.body.appendChild(ta); ta.select();
	try { document.execCommand('copy'); done(); } catch(e) {}
	document.body.removeChild(ta);
}
`;
