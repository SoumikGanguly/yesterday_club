# Yesterday Club

Start at the [brand homepage](http://localhost:3000/). The [photobook campaign](http://localhost:3000/photobooks) uses the same site navigation, with separate in-page links for the campaign. See [Phase 2](PHASE2.md) for the Club, public profiles, publishing, commerce, pricing assumptions, local demo and tests.

## Local development

Use Node 24 and npm. No external services or credentials are required.

```sh
npm ci
npm run dev
```

Use localhost with the same browser profile, hostname and port throughout. The app needs IndexedDB, Web Crypto, Canvas and a modern browser. Sign in with fictional data and a unique test password. The local accounts, recovery and admin session are simulations. They cannot protect data from someone with access to that browser profile. Use test photographs. Never enter real card information.

## Routes

| Route | Purpose |
| --- | --- |
| / | Brand campaign, samples, shop, artists and newsletter |
| /shop, /shop/[category]/[productSlug] | House shop, categories and items |
| /discover/artists, /discover/works, /discover/collections | Browse by artists, works or collections |
| /discover, /discover/books, /discover/prints, /search | Catalogue, legacy filters and public search |
| /shop/zines, /shop/zines/design/[slug], /shop/zines/upload | Private softcover zines using templates or PDF |
| /club, /club/[section], /club/studio/[section] | Member archive and creator workspace |
| /[username] and nested sections | Published local profiles and works |
| /photobooks | Campaign landing page with template, PDF, assisted design and sign-in dialogs |
| /photobooks/templates/[slug] | Traveller, Yearbook, Photographer and Us configurations at traveller, yearbook, photographer and us. Previous slugs remain aliases. |
| /photobooks/upload | Single-file inspection, guides, corrections and approval |
| /photobooks/assisted | Local account and design enquiry |
| /studio/[projectId] | Editable book or manual PDF project |
| /studio/[projectId]/review | Reading view, print checks, location confirmation, prototype PDF and approval |
| /contribute/[token] | Local upload-only invitation |
| /cart | Approved copies, quantities and shipping |
| /checkout | Account gate, address, mock payment and failure simulation |
| /order/[orderId] | Order receipt, or read-only legacy draft |
| /account/access | Sign up, sign in, local password recovery and sign out |
| /account/projects | Working copies and approved drafts |
| /account/bookshelf | Sample and private paid editions |
| /account/bookshelf/[revision] | Member edition reader |
| /account/passport | Destination eligibility and volume numbers |
| /admin | Simulated staff access, sample controls, orders, production jobs and reference data |

## A quick tour

1. Pick a template, size, binding, stock and cover. Start designing. Use Photos for uploads and Edit for text, frame, layer and crop controls. Drag from the photo library or select a frame and tap a photo. The first upload fills a vacant cover frame. Zoom refers to the canvas unless you use Crop zoom.
2. Select a page in the strip. Drag thumbnails or use Organise to change order. The binder sets the step for adding, duplicating or removing pages. Duplication adds one copy and pads the rest of the increment with blank pages. Confirm physical format changes before reviewing adapted frames.
3. Surprise Me appears after upload. Use all images or the checked selection. It filters duplicate candidates, groups by available date and place, ranks opening and closing shots and uses seeded layout choices. Generation stores a prior snapshot and is a single undo operation. Version snapshots persist but the undo stack lasts only for the editing session.
4. Save to my account in the Account panel to associate a local draft with a member. Friends requires local sign-in. Open its invitation in a second tab in this browser, upload and return to the owner tab. Refresh contributions and accept the photo. Tokens expire after seven days by default, with 50 uploads and an explicit revoke action. A private browsing window or another device will not share the database.
5. Review every page, address critical checks and choose destinations. Confirm the review to save a new revision. Further project saves remove that edition from the bag. Earlier orders and approvals remain snapshots.
6. Sign up or sign in to check out. Simulate cancellation or failure before trying success. Visit the private shelf. In /admin, enter the mock session, open Orders and progress through the production stages. Dispatch awards destination stickers. Cancellation and refunds revoke eligibility.
7. Try the PDF path with an exported file or the selected product guide. The guide contains reference diagrams and instructions, not a complete book. Confirm page mapping and any changes before review. For assistance, submit the form and inspect the saved reference under Assisted design in the office.

## Contracts and data

- The app uses the Next.js App Router, TypeScript, Tailwind, React Konva, Zustand, Zod and IndexedDB. The sunrise favicon is app/icon.svg. Main design tokens live in app/globals.css. The studio and commerce rules are in app/workshop.css.
- lib/catalogue.ts is the physical and pricing reference. lib/document.ts parses version 2 JSON and migrates version 1 projects on read. Unsupported legacy trim sizes need a format selection before approval. Coordinates, bleed, text size and frame positions are millimetres. Stable page IDs and linked panorama IDs survive page moves. Stacking uses array order. lib/engine.ts derives facing and reverse relationships from the binding's first side. The studio reports broken panoramas after changes.
- lib/editor.ts keeps serialisable document history separate from transient view state in components/workspace.tsx. The store holds at most 60 undo operations. Changes autosave after 380 ms. Wait for Saved before closing a tab. Zoom and guide toggles never modify printed coordinates.
- lib/services.ts composes mock adapters. lib/contracts.ts describes the base repositories. lib/local.ts adds account, payment, contribution, production and membership types. Database yesterday-club contains working books, asset originals and display blobs, bag entries and older draft orders. Database yc-workshop holds typed records including thumbnails, invites, enquiries, revisions, paid orders, volumes, artwork and export jobs. Session identity and the last 100 mock analytics entries are in sessionStorage. Passwords use a salted PBKDF2 verifier. There is no backend.
- The current browser is the guest workspace. Starting an account preserves anonymous drafts. Saving a project to an account is explicit. Approved revisions remain separate from working data. Payment IDs and paid revision IDs prevent replay. Each distinct paid edition has a private shelf record. Identical copies share one entry. Each eligible edition contributes one sticker per unique confirmed destination. Volumes currently hold 36 pages, one sticker per page.
- The office overview seeds clearly fictional samples for each family, a manual file, simulated order, contribution, enquiry and failed export. Retry under Production to generate its file. Sample reset only targets the sample namespace and fixed fixtures. Personal work, independent history and blobs are retained. For a completely fresh demo use a new browser profile. Unused files are not garbage collected.
- UTM fields propagate via lib/campaign.ts and JourneyLink. Inspect JSON.parse(sessionStorage.getItem('yc:events') || '[]') in developer tools. Local events are landing_page_viewed, creation_pathway_selected, template_modal_opened, manual_upload_initiated and assisted_design_enquiry_initiated. No events are sent externally.

## Pricing and printing assumptions

All prices and manufacturing values remain provisional. The maximum interior count is 120. Paper charges scale from 32 pages by actual count and a format multiplier of 0.75 for six-inch square, 1 for eight-inch square and 1.25 for A4, rounded to whole rupees. Added cover charges are ₹149 soft touch on softcover, ₹349 linen on hardcover and ₹399 linen on layflat. The per-edition discount applies to the entire line including upgrades, with 5% for 2–4 copies, 10% for 5–9 and 15% for 10+. It does not combine different revisions. Shipping is ₹99 below ₹999 after discounts, otherwise free.

Softcover PDF order is front, inside front, individual interiors, inside back and back. Template exports reserve blank inside covers. Hardcover uses one outside spread including its spine followed by separate interior pages. Layflat uses a wrap and paired interior spreads. Bleed is 3 mm on each outside edge. Safe area is 5 mm. Effective resolution uses the original pixel dimensions and physical cropped size. Below 200 DPI triggers a warning, below 150 blocks approval and 300 is the target.

lib/preflight.ts and components/manual.tsx combine PDF.js and pdf-lib for content checks and previews. The maximum is one 100 MB file with 124 sheets. Corrections centre proportional artwork in trim and preserve the source. Added margins are not real bleed. Browser inspection cannot certify printing. Only accessible direct JPEG resources may retain useful PDF geotags. Manual destinations remain available.

lib/export.ts uses original pixels, millimetre transforms, vector text, clipping and ordered sheets. Prototype PDFs are RGB. A ZIP contains JSON, a manifest and linked SVG sheets for template books. Extract together to retain image links. Imported PDFs are carried through with their original and accepted artwork. There is no invented editable reconstruction. Native CDR remains pending licensed integration.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run e2e
```

Playwright starts the built app on loopback port 3157. Rebuild after edits. On Windows it detects Microsoft Edge. Else run npx playwright install chromium. The browser suite covers the six journeys, campaign propagation, mobile tools, storage failures, sample administration, failed export recovery and responsive screenshots. Screenshots are written under test-results. See [PRODUCTION.md](PRODUCTION.md) for remaining infrastructure, manufacturing, privacy and security work.

### Phase 1 baseline verification results

Lint, TypeScript and the production build passed. Vitest passed 23 tests across two files. Playwright passed 14 tests against the production build using two workers and a 60-second timeout per test.

| Journey | Browser result |
| --- | --- |
| A | Passed template configuration, manual editing, review, locations, account, checkout and bookshelf |
| B | Passed photo upload, Surprise Me, subsequent editing and purchase |
| C | Passed PDF import, inspection, proportional correction, review and purchase |
| D | Passed assisted registration, enquiry and admin status update |
| E | Passed local invitation, contributor upload and owner use |
| F | Passed order processing, simulated dispatch and passport eligibility |

The responsive audit captured 15 routes at 375, 820 and 1360 CSS pixels. The campaign page also ran at 390, 820 and 1440 pixels. Mobile interaction used Chromium touch emulation. Physical devices, Safari, assistive technology and sustained use with hundreds of high-resolution photographs still need separate testing.

PDF checks cover page geometry and selected artwork transforms. The encrypted-file fixture exercises encryption detection. Test real protected documents, complex artwork, font substitution and printed proofs with a production preflight service before accepting customer print jobs. The manual reader displays the supplied PDF sheets in sequence. It does not recombine individual sheets into simulated facing spreads.

## Sources

- India ADM1 boundaries in public/states.json are from [geoBoundaries gbOpen](https://www.geoboundaries.org/api/current/gbOpen/IND/ADM1/), [DataMeet](https://projects.datameet.org/maps/states/), simplified snapshot 1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc. The [source metadata](https://www.geoboundaries.org/api/current/gbOpen/IND/ADM1/) credits the DataMeet India community under [CC BY 2.5 India](https://creativecommons.org/licenses/by/2.5/in/). Approximate polygon suggestions need confirmation. Country names for manual search come from world-countries.
- Fonts include Fontsource and IBM Plex under the SIL Open Font License in public/Plex-LICENSE.txt. The generated product stills are illustrative. Sample photographs from Unsplash include [mountains](https://images.unsplash.com/photo-1464822759023-fed622ff2c3b), [Kyoto](https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e), [coast](https://images.unsplash.com/photo-1507525428034-b723cf961d3e), [forest](https://images.unsplash.com/photo-1473448912268-2022ce9509d8), [portrait](https://images.unsplash.com/photo-1517841905240-472988babdf9) and [friends](https://images.unsplash.com/photo-1529156069898-49953e39b3ac). The illustrated route is schematic.

