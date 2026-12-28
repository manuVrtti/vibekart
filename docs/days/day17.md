# Day 17 · Fast and usable on any phone (Frontend performance & accessibility)

_Module 6 · Performance, Scale & Polish (Days 17–18)_

Check command: `npm run check:day17` (covers Part A and Part B)

You can do Part A and Part B in two sittings. After Part A, the Part B items are still red. That is expected.

_Ship less, ship smaller, and make every screen usable by everyone and findable on Google._

## Part A · Fast on a 4G phone
Hook: VibeKart’s home page: 8 MB of images and 2.4 MB of JavaScript. On a ₹10,000 phone on 4G it takes 11 seconds. Most visitors are gone by then.

| Topic | What it does | Take care of |
|---|---|---|
| Performance budgets | Limits on page weight and load time. | Enforce them in CI so they can’t creep up. |
| Bundle size | How much JavaScript users download. | Remove heavy libraries and code-split routes. |
| Image optimization | Right-sized, modern-format images. | Use the framework’s image component, WebP or AVIF, and lazy loading. |
| CDNs (awareness) | Serve files from servers near the user. | Put static assets on a CDN. |
| Browser caching and ETags | Lets browsers reuse files and data. | Long cache for hashed files; ETags for data. |
| Debouncing | Waits until typing stops before searching. | About 300 ms on search boxes. |

Learner prompt:
```
Run a bundle analysis and list the 10 biggest dependencies with lighter alternatives. Code-split routes, convert images to the framework’s image component with proper sizes and lazy loading, add long cache headers for hashed static files, debounce the search box by 300 ms, and add a CI check that fails if the main JavaScript bundle grows over 200 KB gzipped.

Don't change how any page looks.
Test login on a production build.

To match our app:
- All JavaScript that the home page loads must add up to 200 KB or less, gzipped.
```
Lab steps:
- Break it: run Lighthouse in mobile mode; type in search and count the requests.
- Fix it: use the prompt and run Lighthouse again.

## Part B · Product polish
Hook: A blind user opens VibeKart with a screen reader: “button, button, button, image, image”. She can’t buy anything. (Illustrative.)

| Topic | What it does | Take care of |
|---|---|---|
| Accessibility | Usable with screen readers and keyboards. | Labels, alt text, focus states and contrast (WCAG 2.2). |
| Mobile responsiveness | Works on small screens. | Test at 360 px. No horizontal scroll. |
| Error boundaries | One broken widget doesn’t crash the whole page. | Wrap risky components. |
| Friendly error pages | Helpful 404 and 500 pages. | No stack traces, and always a way back. |
| SEO basics | Helps Google find and show your pages. | Titles, descriptions, sitemap, robots.txt, server-rendered content. |
| Analytics | Measuring what users do. | Only after consent. Track a few funnel events, not everything. |

Learner prompt:
```
Review the checkout flow for accessibility: missing labels, missing alt text, buttons without names, focus order, colour contrast and keyboard traps. Fix them so the whole checkout works by keyboard alone. Add an error boundary around the reviews widget, custom 404 and 500 pages, page titles and meta descriptions, a sitemap and robots.txt.

Use real buttons and links. Don't change the design.
Show me the diff file by file.

To match our app:
- Nothing may scroll sideways on a screen 360 pixels wide.
```
Lab steps:
- Break it: run an axe scan; try checkout by keyboard only; view the app at 360 px.
- Fix it (about 10 minutes): use the prompt on the checkout pages only.

Lab check:
- Check it: npm run check:day17 (checks both parts).

**Check passes when:** Lighthouse mobile performance 85 or more, JavaScript under budget, typing “iphone” sends 2 requests or fewer. No critical or serious axe issues on five pages, keyboard-only checkout passes, no horizontal scroll at 360 px.

Review questions (yes/no, shown in the day page):
- Is the main JavaScript bundle smaller than before?
- Do images use the framework’s image component?
- Does every button and input on checkout have a label?
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 18 · Fast server, ready for a spike (Caching & horizontal scaling)

---

## Break-it scripts

| Lab step | Command |
|---|---|
| Run Lighthouse in mobile mode | `npm run attack:day17-lighthouse` |
| Type in search and count the requests | `npm run attack:day17-search-requests` |
| Run an axe scan | `npm run attack:day17-axe` |

Try checkout by keyboard only (Tab and Enter, no mouse), and view the app at 360 px in your browser's device toolbar. These scripts build the app and run a production copy on port 3100, because Lighthouse scores on the dev server mean nothing.

## What the check expects

The check builds the app, starts it on port 3100 and drives Playwright's Chromium. It takes about 3 minutes.

- **Part A · Lighthouse:** mobile performance score of 85 or more on `/`.
- **Part A · JavaScript budget:** all scripts the home page loads add up to 200 KB or less, gzipped.
- **Part A · Search:** typing `iphone` into the search box (80 ms between keys) sends 2 or fewer requests to `/api/search`.
- **Part B · axe:** no critical or serious problems on `/login` (logged out), then `/`, `/products/1`, `/cart` and `/checkout` (logged in as `checker@`, with a product in the cart), at 360 px wide.
- **Part B · Keyboard checkout:** on `/cart`, Tab reaches something named "Checkout"; Enter opens `/checkout`; Tab reaches "Place order"; Enter ends on `/orders/<id>`.
- **Part B · No sideways scroll:** none of those five pages is wider than 360 px.

Error boundaries, 404 and 500 pages, SEO and analytics are in the prompt but not in the check: your mentor looks at them.

## Test login on the production build

Run `npm run build`, then `npm start`, and log in once. If the login button does nothing, or the password appears in the address bar, your Day 6 CSP is blocking the page's own scripts. See "Test login on a live build too" in [day06.md](day06.md).

## Stuck?

**Hint:** Look at what the home page imports. A date library with every locale and a whole utility library just to shuffle three banners are most of the JavaScript. Banners shown with `<img>` at full size are most of the bytes: `next/image` with `sizes` fixes that. For axe, every input needs a label (or `aria-label`), every image `alt`, and every icon button a name. A `<span onClick>` can't be reached with Tab: use `<Link>` or `<button>`.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
