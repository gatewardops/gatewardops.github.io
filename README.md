# gatewardops.com

Source for [gatewardops.com](https://gatewardops.com): practical IT tools that run in the browser, plus guides, downloads and a daily IT news digest.

## What's here

| Path | Purpose |
| --- | --- |
| `index.html`, `de/index.html` | Home page in English and German. |
| `assets/site.css` | The look of every page: colours for day and night, fonts, header, buttons, form fields, results. Pages only add the rules of their own tool. |
| `assets/site.js` | Shared behaviour: language, day and night, search, handing files to a tool, install and offline use. |
| `assets/home.js` | The home page: the big field, the contact address and the news. |
| `assets/fonts/` | Barlow and Barlow Condensed (SIL Open Font License), served from the site so nothing is loaded from Google. |
| `guides/` | Step-by-step guides as standalone HTML pages. |
| `downloads/` | Scripts offered for download (the SHA-256 of each is shown on the home page) and printable cheat sheets, each on one page and with a ready-made PDF. |
| `data/news.json` | Daily headlines, written automatically. Don't edit it by hand. |
| `scripts/fetch_news.py` | Picks the day's three most talked-about stories, each from a different provider, from public RSS/Atom feeds and Hacker News. Python standard library only. |
| `.github/workflows/news.yml` | Runs the script every night and commits the result. |
| `scripts/build_i18n.py`, `i18n/de/` | Builds the German pages in `de/` from the English ones. Don't edit those by hand, except `de/index.html`. |
| `scripts/csp.py` | Writes the Content Security Policy into every page. |
| `scripts/previews.py`, `scripts/images/render.py` | Link previews: the tags in every page, and the pictures in `assets/og/`. `render.py` also makes the PDFs in `downloads/`. |
| `tests/` | Automatic tests, run on every push. |
| `CNAME` | Custom domain for GitHub Pages. |
| `.nojekyll` | Serves the files as they are, without a Jekyll build. |

## Design

Inspired by a tidy workbench: plain surfaces, strong lines, and yellow label tape for whatever was found or chosen. Colours are CSS variables at the top of `assets/site.css`, once for day and once for night. The site follows the device setting until the visitor presses the sun or moon button; that choice is kept in the browser's localStorage (no cookies).

## The big field

The field on the home page recognises what is typed, pasted or dropped and offers the matching tool:

- Windows error codes (`0x80070005`, `-2147024891`, `1603`, `CRITICAL_PROCESS_DIED`) and event IDs (`4625`, `event 41`) with their meaning
- IPv4 networks with the number of hosts and the range, IPv6 addresses, domains, web and email addresses
- whole links, also several in a pasted text: they go to the link check first
- file permissions (`755`, `rwxr-xr-x`), cron schedules, Unix timestamps, checksums, JSON and JWTs
- pasted email headers, certificates, DMARC reports and parts of a log
- files of any kind; PDFs, photos, Word documents, certificates, saved emails and logs get the actions that fit them
- anything else searches the tools, guides and downloads

All of this happens in the browser. Values go to the tool in the part of the address after `#`, which browsers don't send to a server. Tokens, JSON and files are handed over through the browser's own storage instead and removed as soon as the tool has opened.

## The learning game

IT Career (`game.html`, `assets/game/`) teaches IT support and system administration in 100 levels, from a loose network cable to a whole company with servers. It is developed outside this repository; a script copies every new version here and writes `game.html` and the files in `assets/game/`. Only `assets/game/start.js`, which shares language and day or night with the site, is kept by hand. The progress stays in the browser.

## Tools

Besides the tools there is a page for employers (`skills.html`) that links each skill to its proof, and a plain-language privacy page (`privacy.html`).

- **Problem report** (`tools/report.html`): asks the right questions about ten kinds of problems and writes a message for IT support to copy or send. `#print`, `#mail`, `#net` and so on preselect a kind.
- **Reply templates** (`tools/replies.html`): 18 emails for IT support in English and German with blanks to fill in; empty blanks are marked.
- **Admin commands** (`tools/admin.html`): builds PowerShell commands for accounts, groups and mailboxes in Active Directory, Microsoft 365 or on one PC. Every value is quoted, and no command contains a password.
- **Is it down?** (`tools/status.html`): asks the official status pages of 22 services, only on click, and links to eight more.
- **IPv4 subnet calculator** (`tools/subnet.html`): network, broadcast, host range, masks and address type for IPv4.
- **Hash generator** (`tools/hash.html`): SHA-1/256/384/512 for text or files, via the Web Crypto API.
- **JWT decoder** (`tools/jwt.html`): header, payload and time claims. Decodes only; it does not verify signatures.
- **Email header check** (`tools/mail-header.html`): SPF, DKIM and DMARC results, sender mismatches, and the route with the delay at each server.
- **Certificate reader** (`tools/certificate.html`): X.509 certificates, chains, P7B files and requests (PEM or DER) through its own small ASN.1 parser. Shows validity, names, issuer, key and fingerprints, and warns about weak keys or private keys. It does not verify signatures or trust.
- **Log file viewer** (`tools/logs.html`): finds level and time in common formats (ISO, syslog, web server, Windows CBS, CMTrace, JSON lines), groups repeated problems, filters by level, text and time. Reads .gz too.
- **Black out private data** (`tools/redact.html`): covers parts of a PDF or picture, by hand or by searching for a word (text, form fields). The boxes are painted into the pixels and every PDF page is saved as a new picture in a new file, so no text, comments or metadata are left. Uses pdf-lib and PDF.js.
- **File encryption** (`tools/encrypt.html`): locks any file with a password (AES-256-GCM, PBKDF2-SHA-256 with 600,000 rounds, in pieces of 4 MiB) and opens it again. The file format is described at the top of the page's script.
- **Base64 and URL encoder** (`tools/encode.html`): text to Base64, Base64url, URL, HTML or hex code and back, in both directions while typing.
- **Robocopy builder** (`tools/robocopy.html`): puts a robocopy command together, with a trial run first, warnings before anything is deleted, and checks for folders inside each other.
- **Sign a PDF** (`tools/sign.html`): draw a signature, place it with an optional date and save, also on turned pages. Uses pdf-lib and PDF.js.
- **PDF tools** (`tools/pdf.html`): merge, split, compress and organize PDFs in the browser, using pdf-lib and PDF.js from cdnjs.
- **DNS lookup** (`tools/dns.html`): DNS records, email-setup check and reverse lookups via DNS over HTTPS (Cloudflare or Google).
- **Link check** (`tools/link.html`): takes a link, or every link in a pasted email, apart without opening it. Marks the part of the address that counts, warns about imitated names, look-alike letters (its own Punycode decoder), hidden targets, short links and risky files, follows known redirect services such as Outlook Safe Links in the text of the address, and removes tracking parameters.
- **DMARC report reader** (`tools/dmarc.html`): adds up aggregate reports (XML, GZ, ZIP or a saved email, read by its own ZIP and MIME code) into one table by sender, with the failures first. Names of the servers are looked up via DNS over HTTPS only on click.
- **Domain security check** (`tools/domain-check.html`): grades a domain's SPF (including the 10-lookup limit), DKIM, DMARC, CAA, DNSSEC, HTTPS and MTA-STS via DNS over HTTPS, and shows the record that fixes each gap.
- **chmod calculator** (`tools/chmod.html`): Linux permissions between checkboxes, octal and symbolic modes, with special bits and a umask helper.
- **Passwords** (`tools/password.html`): a leak check against Have I Been Pwned (only the first 5 characters of the SHA-1 hash leave the device, and the comparison happens in the browser), and random passwords and passphrases (BIP-39 word list, MIT licence) using `crypto.getRandomValues`, with a strength estimate.
- **Timestamp converter** (`tools/timestamp.html`): Unix seconds/ms/µs/ns, ISO 8601 and Windows FILETIME (Active Directory) across time zones, including DST gaps and overlaps.
- **Shutdown timer** (`tools/shutdown.html`): builds the command to shut down, restart, sleep, hibernate or sign out on Windows, macOS or Linux after a countdown or at a set time, plus the command to cancel it.
- **Windows error and event lookup** (`tools/winerror.html`): 158 events from the Windows logs with a command that finds them on the PC (data in `assets/events-en.json` and `assets/events-de.json`), and about 230 curated Win32, HRESULT, NTSTATUS and blue screen stop codes with plain-language meaning and first steps (data in `assets/winerror-en.json` and `assets/winerror-de.json`); unknown codes are decoded into severity, facility and code.
- **IPv6 subnet calculator** (`tools/ipv6.html`): network, range, size, address type, reverse DNS zone, EUI-64 detection and subnet splitting, with RFC 5952 address formatting.
- **Install builder for Windows** (`tools/winget.html`): tick programs and copy one `winget` command that installs them all. Every ID was looked up in the winget catalogue.
- **Cron explainer** (`tools/cron.html`): plain-English description of a crontab schedule (Vixie/cronie rules, including the day-of-month OR day-of-week rule), field breakdown and next run times in any time zone.
- **QR code generator and reader** (`tools/qr.html`): links, Wi-Fi, vCard contacts, email, phone and SMS, with PNG and SVG download. Reads codes from a picture or the camera (the browser's own detector, otherwise jsQR from cdnjs) and shows the content without opening it. The QR encoder (all 40 versions, L/M/Q/H, Reed-Solomon, mask selection) is written from scratch for this site and tested by decoding with OpenCV.
- **Internet speed test** (`tools/speed.html`): download, upload, ping, jitter and ping under load against Cloudflare's speed test servers (`speed.cloudflare.com`), several parallel streams with a warm-up period that is not counted, and a plain-language verdict on what the connection is good for. English and German texts are both in the page script.
- **What's my IP** (`tools/myip.html`): public IPv4 and IPv6 via Cloudflare's trace endpoint over forced IPv4/IPv6, reverse DNS over DoH, optional provider and location lookup (ipwho.is, only on click), browser and device details, and a copyable summary for IT support.
- **Image compressor** (`tools/image.html`): resize and re-encode to JPG, WebP or PNG in the browser; reports and removes EXIF data such as GPS, keeps orientation, strips metadata losslessly when re-encoding would not help, and downloads several images as a ZIP.
- **PDF converter** (Convert tab in `tools/pdf.html`): Word (.docx), pictures, text, Markdown and CSV to PDF, and PDF to Word, plain text, JPG or PNG. The .docx reader and page layout (styles, lists, tables, pictures, page breaks) and the .docx writer are written for this site on top of pdf-lib and PDF.js; non-Latin text loads fontkit and DejaVu fonts on demand, all with SRI hashes. `tools/pdf-converter.html` now forwards to it.
- **HEIC to JPG converter** (`tools/heic.html`): iPhone photos (HEIC/HEIF) to JPG or PNG, several at once with a ZIP download. Safari decodes HEIC itself; other browsers load heic2any 0.0.4 from cdnjs on demand with an SRI hash. Output carries no metadata, so GPS data is removed.
- **Webcam, mic and keyboard test** (`tools/device-test.html`): camera with real frame rate and snapshot, microphone level meter with a 5-second record-and-play-back, left/right speaker chime, an on-screen ANSI/ISO keyboard (with number pad) showing every key code and how many keys are held at once, and a mouse button and wheel check.
- **JSON formatter** (`tools/json.html`): its own strict parser gives the exact line and column of errors with a plain-language reason; a lenient mode repairs comments, trailing commas, single and smart quotes, unquoted keys and Python literals. Numbers are kept exactly as written (no rounding of 64-bit IDs). Formatted, minified and tree views, sorted keys, duplicate-key warnings.
- **Text compare** (`tools/diff.html`): Myers line diff (prefix/suffix trimmed, capped for huge inputs), changed lines paired by similarity and diffed again word by word, side-by-side or one-column view, folded unchanged stretches, ignore-whitespace and ignore-case options.

Files and texts never leave the browser. Only the lookups contact other services, because they have to: DNS lookup, domain check, speed test, IP address and, on click, the status pages, the leak check for passwords and the server names in DMARC reports. `privacy.html` lists them. No cookies, no analytics.

## Security

The site is hardened without a server; the full write-up is in `guides/hardening-a-static-site.html`.

- **Content Security Policy** in a `<meta>` tag on every page (GitHub Pages can't send custom headers). Inline scripts and event handlers are allowed only by their SHA-256 hash; each page may only contact the servers it needs. `scripts/csp.py` computes the hashes and rewrites the policy (`--check` lists stale pages); `scripts/build_i18n.py` applies it to the German pages after translation. Page-specific exceptions are listed in `EXTRA` in that script.
- **Subresource Integrity** on every CDN library, including those loaded on first use.
- **`/.well-known/security.txt`** (RFC 9116) with the contact address; served because of `.nojekyll`.
- No cookies, no analytics; `localStorage` only holds the language, the choice between day and night and, if the visitor ticks the box, the name in the reply templates.

## Search, install and offline use

- **Quick search**: the search button in the header, Ctrl+K / Cmd+K or `/` opens it (on the home page they lead to the big field). The index of tools and pages (English and German names, descriptions and extra keywords) lives in `assets/site.js`.
- **Install as an app**: `manifest.webmanifest` (and `de/manifest.webmanifest`, which starts on the German home page) with icons in `assets/`. Browsers that support it get an "Install as an app" button in the footer; iPhone and iPad get the Add to Home Screen steps.
- **Offline**: `sw.js` is a small service worker. Pages and site files are network first, so visitors always get the latest version, with the saved copy used offline; after the first visit, every tool page in the visitor's language is saved in the background (skipped on data-saver connections). The cdnjs libraries are cached on first use. Lookups that need the internet (speed test, DNS, IP) are never cached.

## Daily news

Every night `scripts/fetch_news.py` reads eight RSS/Atom feeds and keeps the three most talked-about stories of the last 36 hours, ranked by Hacker News points and comments (free Algolia API, no key) and by how many outlets covered the same story. Each provider appears only once. Each story is saved with a short summary from its feed, which the home page shows under the headline.

GitHub often starts scheduled runs hours late. So the workflow has six starts through the evening and the night: the first one after 02:00 UTC fetches the news, the others stop right away (`--once-a-day`). It can also be started by hand: **Actions → Daily news → Run workflow**. To change the sources, edit `FEEDS` in `scripts/fetch_news.py`.

```bash
python scripts/fetch_news.py   # run locally; writes data/news.json
```

## Tests

```bash
python -m unittest discover tests -p test_site.py    # files: links, German pages, policies, previews, sitemap
python -m unittest discover tests -p test_tools.py   # the tools in a browser, English and German; needs Playwright
```

`.github/workflows/tests.yml` runs both on every push and pull request.

## Hosting

GitHub Pages, deploying from `main` / root, with HTTPS enforced. The guide [Custom domain on GitHub Pages](https://gatewardops.com/guides/custom-domain-github-pages.html) explains the setup.

## Licence

[MIT](LICENSE). Some parts belong to others: the Barlow fonts (SIL Open Font License, `assets/fonts/OFL.txt`), the BIP-39 word list in the password generator (MIT), and the headlines and summaries in `data/news.json`, which belong to their publishers. Libraries loaded from cdnjs and jsDelivr keep their own licences.
