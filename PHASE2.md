# Make · Collect · Publish

## Audit before changes

The baseline passed lint, type checking, 23 Vitest cases, production compilation and 14 Playwright cases. See the MVP results in README. Next App Router, Tailwind, Archivo and IBM Plex, pine ink and cream paper remain the foundation. At baseline the campaign had its own header. The current version shares the public header. The shared header previously exposed only account-era links. The root redirected to a sample shelf.

The version 2 millimetre document, Konva workspace, PDF inspection, approved revisions, mock sign-in, contributions, local orders, dispatch, stickers and production console work locally. Library supported list/grid and a sample collection. Passport was a list. The creator catalogue, trips, public profiles, CMS and payouts were absent.

Defects and constraints found before implementation
- Project listing filtered owner IDs but the underlying single-project getter and write path lacked the same checks. The cart was shared across signed-in members.
- Purchases expected only approved books and granted a full digital copy for each. Creator previews need a separate rights boundary within the same checkout.
- Same-origin mock recovery, device-local assets and voluntary admin entry provide no production security.
- The supplied F-Stop project is a joint series. Nine full-size files returned successfully. Image 10 returned HTTP 404. No commercial offers are attached to this series.

## Implementation checklist

- [x] Shared model, access and routing
- [x] Campaign, menu, homepage and footer
- [x] Club, collection and passport
- [x] Travel and stories
- [x] Public profiles
- [x] Storefront editor
- [x] Publications
- [x] Galleries and prints
- [x] Discovery and checkout
- [x] Administration and earnings
- [x] Regression checks and limitations

## Running the local experience

Use Node 24. From this repository run npm ci and npm run dev. Open http://localhost:3000/ in a fresh browser profile. Keep using the same origin. The account session lives in the tab. Project, order and publication data use IndexedDB. There is no live deployment.

1. Start at /club and choose Sign up. Use a fictional name, a reserved example.invalid email, a test phone number and a unique dummy password. There is no preset credential. This is the same identity used in the editor and checkout. The first sign-in picks up unowned local projects and personal cart approvals. Keep tests in a dedicated browser profile.
2. Go to /club/settings. Claim a username and explicitly publish a display name if you want public pages. The sign-out action is here too. Write private notes in /club/travels or /club/stories. Adding an image processes local EXIF before creating derivatives. Review proposed regions. A trip can open a new project containing those photographs, or start a generated book.
3. Open /publish, then Start publishing. Accept the local rights notice and activate Studio. Publish the storefront including its creator capability. Access /club/studio/gallery to make a collection. Upload print artwork in Prints, associate the gallery and enable eligible formats. A 1,200 pixel long edge is the minimum for the postcard fixture.
4. Review a personal book while signed in. Choose Continue to cart. The approved revision is available in /club/studio/books even if you remove the personal copy from the bag. Choose the public preview page count, complete pricing and rights checks, request the mock proof, simulate proof, approve and publish. Open Discover or your username to view the result. Pausing stops new sales. Changes to the design require another approved revision.
5. Mix personal books, publications, prints and merchandise. Pay with the local simulator. Inspect /club/bookshelf and /club/orders. Use /admin and Enter mock admin to move the order forward. On dispatch, check the passport and creator earnings. Publishing in the admin console includes campaign controls, reports, subscription export and simulated settlement actions.
6. The office Overview provides Seed samples and Reset samples for the local development fixtures. The order includes a fictional collector and creator publication. Static examples are part of the build and remain after reset. No user projects are deleted by sample reset. Use a separate browser profile to start afresh. The local admin and fixture controls remain available in a built preview for testing and must be removed or gated before deployment.

## Routes

The existing campaign, configuration, upload, assistance, editor, contribution, review, bag, checkout, receipts and admin routes remain. /account/bookshelf, /account/projects and /account/passport redirect to their Club equivalents with query parameters. /account/access and /account/bookshelf/[revision] continue to handle access and private reading.

- / is the configurable campaign. /shop supports category and product slugs. /discover offers By artists, By works and By collections. The original book and print filters still work. /search covers the public catalogue. /publish, /about, /contact, /trade, /shipping, /terms, /privacy and /copyright are informational or local enquiry pages.
- /club includes bookshelf, passport, projects, orders, saved, settings, travels and stories. Travel and story editors use an additional ID segment.
- /club/studio includes storefront, books, prints, gallery, stories, orders, analytics, earnings and settings. Studio stories and settings use the same underlying member records.
- /[username] includes bookshelf, about, books, prints, gallery, stories and travels. Content and product pages append their slug. See /stawb/gallery/change, /neel-verma/books/passes and /ari-roy/prints/still-blue.
- The dynamic page in app/[...path] dispatches these routes after static routes. Reserved names, aliases and case folding protect the existing site paths. Sitemap and server metadata use public bundled samples only. Unknown or private local identities display an unavailable message.

## Persistence and commercial rules

The existing services and local transaction store remain in use. lib/world.ts defines member archive version 1, public profile and entry projections, product variants, purchased lines, inventory and settlement records. lib/club.ts implements member operations, publication transitions and the public catalogue. Username reservations are transactional. Profiles have a private draft and a published snapshot. Entry publication excludes original file references, companions and associations. Public images come from rendered previews or browser-encoded derivatives. Books keep version 2 documents. Manual editions use the cover preview only.

The original cart store accepts personal books and typed catalogue lines. The unified purchase transaction rechecks revisions, availability, price, edition quantities and simulated payment. Each purchased publication retains its permitted previews and creator link. The collection combines these lines with private personal shelf records. Prints and house items stay in order history. Refunds reverse ledger value and remove collected editions. Allocated edition numbers remain reserved to avoid reissuing numbered copies. All lines follow the parent fulfilment status. Production export of approved books remains in the existing admin Production panel.

Money is stored in paise. Identical personal copies use the agreed 5% for 2–4, 10% for 5–9 and 15% for 10+. Creator and house prices are per unit. Shipping uses the combined basket. Creator cost estimates use the provisional book price or print format cost plus ₹35 packing, 2% payment fees and a 12% default commission configurable from 10–15%. Taxes are unconfigured. Creator revenue, payout states and geographic aggregates come from orders. Only a voluntarily supplied region is used for artist geography. The Atlas highlights matching Indian regions and never plots original coordinates.

## Credit

[Change in F-Stop issue 121](https://www.fstopmagazine.com/pastissues/121/mariani-sarkar.html) is credited jointly to Francesco Mariani and Stawb Bose Sarkar. The supplied link was used for a local non-commercial gallery preview. Confirm publication rights with both artists before external release. Other featured artists and products are fictional demonstrations. The visual examples are illustrative. See README for sample photography and geographical attribution.

## Boundaries and remaining work

These milestones are local implementations. The checklist records work performed and does not certify every acceptance criterion.

- Some account protections exist in the service layer. Direct project access checks ownership, publication and finance operations check the session, and production transitions require a mock office session. The underlying stores, administrator entry and recovery flow remain accessible to anyone controlling this browser. Market lines in the bag are device-local. Do not share the test browser with unrelated customers. Use a fresh profile for separate demos.
- Published profiles, entry snapshots and optional shelf covers work only on this origin. Public listing removal is effective on a fresh read. Already open tabs, saved copies and past purchase previews can persist. Static example URLs have sharing metadata. Client-only creations need a shared server for canonical redirects, individual social cards, full structured data, real HTTP 404 responses and search indexing.
- A member can make a title and cover public. The current personal shelf uses stylised spines and named filters. There is no arbitrary shelf furniture designer. The sticker illustrations use regional motifs, with note, position, rotation and photo controls. Comprehensive commissioned destination sets, custom physical passports, special editions and physical rewards are pending.
- Atlas uses the existing approximate Indian administrative polygons. International names remain text. Travel routes and companions are private text. Trip and story conversion moves photographs to the editor. It does not reproduce a complete story typography layout. Publishing a story excludes private trip and book references. Galleries have ordered blocks, visibility, captions, a cover and associated prints. Individual watermarks, fine crop controls and a gallery-specific gesture viewer are pending.
- Public browse supports search, price, dates through newest sorting and category links. There is no full faceted catalogue or verified ratings. Several sample stationery products use illustrative images. The order ledger supports individual mock settlements, adjustments and aggregate region counts. It has no separate bank payout batch, payout provider, certification or per-line shipping state machine. Number allocation is local. The proof step simulates approval, with no physical proof delivery.
- Edition previews are selected from the first N pages or the manual cover. The proof simulation uses the approved revision. Book and print publication controls are limited to the supported catalogue. There is no automatic external distribution, content adjudication, real email delivery or regulated financial reporting.
- Local display derivatives are kept in IndexedDB, sometimes embedded as image URLs in snapshots. Originals stay in the original asset store. The public catalogue and member archive still load whole record sets. Hundreds of large assets, long concurrent editing sessions, real touch hardware, screen readers, Safari and Firefox require separate load and accessibility testing.

## Migration additions

Use the stages in PRODUCTION.md for Firebase, Cloud Run, production PDFs, native CDR, payment and shipping. Add server-managed public read models keyed by immutable IDs. Reserve usernames, aliases and revocations transactionally. Keep private source objects and fulfilment documents in separate access-controlled buckets. A media worker should strip metadata, resize and watermark permitted copies before placing them on a public CDN. Revoke cached derivative links on takedown. Add pagination and indexed catalogue queries.

Create per-line fulfilment jobs and reserve edition numbers atomically with verified Razorpay events. Reconcile partial orders, cancellations, refunds, chargebacks, tax invoices, fees and payout reversals. Agree on base prices, packing costs, commissions, manufacturing tolerances and returns with the printer and creators. Use a licensed settlement provider after identity, tax, entitlement and jurisdiction review. Suppress small regional counts and disallow free-text personal data in creator statistics. Production needs role-based office permissions, audit trails, copyright appeals, deletion and retention policies, verified email consent and unsubscribe, monitored shipping webhooks, and commercial artwork licences. No production credentials or deployment are part of this change.

## Final local verification

Lint and TypeScript passed. Vitest passed 27 cases in three files. Next production compilation and page generation passed. Playwright passed 20 tests against the built app in 1.1 minutes using two workers and 60 seconds per test. The suite exercises the original editor, uploads, login, mock purchase, passport and contributions alongside creator sign-up, private stories, publication and withdrawal, travel generation, gallery and print sales, collector access, order dispatch, settlement and a mixed four-line checkout. The release checks combine several journeys. They do not exhaust every variation of A–L. In particular, the transfer from travel into the studio is checked separately from checkout and passport dispatch. Cross-account service checks use local fixtures.

Representative captures include the [desktop homepage](docs/phase2/home1360.png), [phone homepage](docs/phase2/home390.png), [artist](docs/phase2/artist1360.png), [mobile gallery](docs/phase2/change390.png), [Discover](docs/phase2/discover1360.png), [print](docs/phase2/print390.png) and [collector controls](docs/phase2/member.png). The browser run also retains the existing route audit and campaign captures in test-results. Visual checks found and corrected image positioning collisions with the previous cover CSS, a strip layout conflict and legacy redirects dropping the destination segment.

## Storefront and archive update

The desktop and phone headers stay consistent when entering /photobooks. The campaign’s own shortcuts and sign-in dialog are below the hero. Decorative arrows have been removed. Photo navigation, the reader and editor still use directional controls.

Discover uses /discover/artists, /discover/works and /discover/collections. Artist layouts respect theme and section settings, omit empty sections and use a native modal viewer with swipe and keyboard controls. Stawb’s gallery presents the nine available diptychs without cropping. Individual contact-sheet links select a plate by frame number.

Shop no longer lists gift wrap. Product illustrations and photography are mock previews. At /shop/zines, use a template or upload a PDF. The optional publicationType field preserves zine identity in version 2 documents. The configuration uses existing provisional softcover constraints and pricing, beginning at ₹699 for 24 pages at 6 × 6 inches. No separate saddle-stitch specification has been assumed. PDF checks and design guide dimensions follow the selected softcover format. Zine PDF drafts use a separate pending key from ordinary photobooks. No creator account is needed to design or upload. The usual mock checkout sign-in applies, and publication remains optional.

## Product pages and bag

Product pages show a gallery, specifications, quantity, optional additions and a live total before shipping. The shared /cart dialog uses the @bag route slot to keep the current page mounted. Closing an intercepted bag returns to the previous page. A direct visit or refresh at /cart opens the same bag with a return to /shop. Recommendations sit beside the items on desktop and below them on phones. Changing quantities, adding recommendations and removing items all recalculate the distance to free standard shipping from the discounted subtotal. Standard shipping costs ₹99 below ₹999.

The homepage uses the supplied screenshot marked architecturaldigest.in, framed with CSS to show the photograph. Its photo area is about 768 × 432 pixels. Obtain the licensed original and verify photographer credit before public release.

See the [desktop product](docs/phase2/postcards1360.png), [mobile product](docs/phase2/postcards390.png), [desktop bag](docs/phase2/bag1360.png) and [mobile bag](docs/phase2/bag390.png).

Latest local verification passed lint, TypeScript, the production build, 28 Vitest cases and 28 Playwright cases. The bag tests at 390 and 1360 pixels cover quantity changes, recommendations, crossing the shipping threshold in both directions, reopening, keyboard dismissal, direct visits and the empty state.

## Navigation, occasions and the Club

Shop, Discover and the signed-in Club label open submenus. Choose All things or My Club inside the submenu for the respective landing pages. Visitors can open the Club tour directly. Escape closes the menu and returns focus to the trigger. The [phone menu](docs/phase2/menu390.png) uses the same destinations as desktop.

The homepage links four occasions to Traveller, Yearbook, Us and Photographer. “Absolutely nothing special” opens the full set of creation options. Photography from the Assam manufacturing process is still pending physical samples. The preview uses product illustrations. Stored campaign overrides still take precedence over the default homepage text.

At /club visitors can switch between a [Club introduction](docs/phase2/club1360.png), Bookshelf, Passport and Stories before signing in. The [member view](docs/phase2/dashboard390.png) shows local project, book and sticker counts. The phone section picker provides direct access to all member pages. Preview accounts and data stay in the current browser.

Journals and notebooks have been retired from the shop. Existing orders retain their original line items. The active catalogue uses stable SKU numbers, and the bag ignores retired shop products.

Verification after the navigation and catalogue changes passed lint, type checking, the production build, 28 Vitest cases and 32 Playwright cases. Menu tests check for unexpected full document requests and replacement of mounted headings.
