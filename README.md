# Yesterday Club

Yesterday Club is a local Next.js App Router prototype. Use Node 24 and npm. No environment variables, accounts or service keys are required.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The root redirects to /account/bookshelf. The public homepage is reserved for later.

## Photobook campaign

Open /photobooks?utm_source=instagram&utm_campaign=trip for the dedicated advertising page. The bookshelf remains the root destination. The page uses components/photobooks.tsx and route-specific landing.css. The sunrise wordmark is shared. The product scenes in public/journey.webp, bindings.webp and club.webp are generated illustrations of proposed products. They are not production samples. The hero is preloaded and the remaining photos use lazy loading and responsive Next Image sizes.

Make a book scrolls to the three choices. The template dialog leads to the existing configurator. Upload opens the PDF inspector. Assisted design leads to /photobooks/assisted, where a single draft is stored in sessionStorage under yc:brief. No contact information is requested. Guest access, collaboration, the map, stickers, automatic layouts and print fulfilment are previews.

The mock analytics adapter in lib/campaign.ts emits yc:analytics browser events and keeps the last 100 entries under yc:events in sessionStorage. Inspect these with `JSON.parse(sessionStorage.getItem('yc:events') || '[]')`. The event names are landing_page_viewed, creation_pathway_selected, template_modal_opened, manual_upload_initiated and assisted_design_enquiry_initiated. Initiation means opening the corresponding dialog. No analytics leave the browser. JourneyLink and campaignPath copy utm_* query fields through navigation, including the order draft. Attribution is URL-based and is not saved with books.

## Try the prototype

1. Filter or sort the shelf and switch to list view. Four sample projects are created when IndexedDB opens for the first time.
2. Choose New photobook on the shelf, then Make a book and Explore templates on /photobooks. Enter a title and select a trim size at /photobooks/templates/[slug]. The sample photo stays with the sample book.
3. At /studio/[projectId], upload a cover or save a title. Open Local contributions to try the browser-only inbox at /contribute/[token]. It counts submissions but does not place them in the book.
4. Open /studio/[projectId]/review to download a PDF trim proof or add a snapshot to /cart. /checkout saves an immutable local draft at /order/[orderId]. No payment, fulfilment or remote write occurs. The bag remains available.
5. Try /photobooks/upload with a PDF. PDF.js runs locally and reports the page count and first page viewport dimensions. Inspection is transient.
6. /account/projects and /account/bookshelf share the same collection until publishing states exist. /account/passport shows years represented on the shelf. In the guest menu, /admin clears or restores sample projects. Reset removes sample bag entries and leaves personal books, uploads, contributions and draft history alone. Seeding overwrites sample edits.

## Architecture

- Strict TypeScript and Tailwind. See app/globals.css for tokens and responsive shelf styles, components/ui.tsx for shared covers, navigation, sunrise and postmark artwork. The visual identity is provisional. The referenced mockups were unavailable.
- lib/document.ts defines Zod version 1. JSON contains page placements and dimensions in millimetres, typed image references and a cover style. Keep pixels at the display boundary. Add explicit migration before accepting a new version. Prices are illustrative integer paise in the products catalogue. The landing page derives each starting price from the least expensive matching format. Version 1 documents without a binding keep their original hardcover pricing.
- lib/contracts.ts defines service boundaries. Change lib/services.ts to substitute adapters. lib/mock.ts uses IndexedDB database yesterday-club v1. Books have distinct demo IDs or personal UUIDs and a validated scope. Originals and downscaled JPEGs share a key across separate stores in one transaction. Replacing a cover retains previous blobs for snapshots. There is no garbage collection yet.
- lib/editor.ts holds the active document in Zustand. The shared Cover reads that model for the shelf, studio, review and bag. React Konva loads client-side for the trim placeholder. lib/pdf.ts lazy loads PDF.js and pdf-lib. The proof contains a cover sheet and blank page guides at physical size. It omits artwork, bleed, spine and colour management and cannot be printed as a finished book.
- The landing page leads to a limited template picker and studio. The full page editor is planned. Formats, 24-page length and sample titles are provisional. No automatic text fitting for arbitrary titles. No production preflight, real location detection, authentication or access controls. Data is specific to browser profile and origin and may be evicted. Avoid sensitive files. Use the same host and port to reopen projects.
- Future adapters can map projects to Firestore, binary references to Storage, sessions to Firebase Auth and export jobs to Cloud Run. Keep Razorpay verification and pricing on the server. No production integrations or deployments are configured.

## Checks

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run e2e
```

Vitest uses fake-indexeddb. Playwright launches the production build on loopback port 3157. Rebuild after changing app code. It uses installed Edge on Windows if detected. Otherwise install Chromium with `npx playwright install chromium`. Screenshots go to test-results.

## Local visual assets

Fonts are packaged via Fontsource. Sample photographs from Unsplash are stored in public for offline rendering. Sources are [mountain](https://images.unsplash.com/photo-1464822759023-fed622ff2c3b), [Kyoto](https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e), [coast](https://images.unsplash.com/photo-1507525428034-b723cf961d3e) and [forest](https://images.unsplash.com/photo-1473448912268-2022ce9509d8). Replace with approved brand photography before launch.

