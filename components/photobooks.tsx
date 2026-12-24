"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowDown,
  Menu,
  X,
  Plus,
  Images,
  BookOpen,
  PackageOpen,
  ScanEye,
  PenTool,
  LayoutTemplate,
  Files,
  Sun,
  Users,
  Shuffle,
} from "lucide-react";
import { services as s } from "@/lib/services";
import type { Pathway } from "@/lib/campaign";
import Link from "./journey-link";
import { Wordmark, Stamp } from "./ui";

const routes = {
  template: {
    name: "Choose a template",
    body: "Start with a professionally designed layout. Add your photographs, captions and little details you want to remember.",
    cta: "Explore templates",
    icon: LayoutTemplate,
  },
  upload: {
    name: "Bring your own design",
    body: "Already made your pages in Canva, Adobe InDesign or another tool? Start with your print-ready PDF.",
    cta: "Upload your design",
    icon: Files,
  },
  assisted: {
    name: "Let us design it",
    body: "Hand over the camera roll. Get help choosing your strongest photographs, pairing them and designing each spread.",
    cta: "Get it designed",
    icon: PenTool,
  },
};
const bindings = [
  [
    "Softcover",
    "A thin, flexible printed cover bends with the pages. Just right for a weekend away or a series of little travel journals.",
  ],
  [
    "Hardcover",
    "Rigid boards and a defined spine give the book weight on a shelf. Picture a cloth cover with a title you can feel.",
  ],
  [
    "Layflat",
    "Thicker pages open flat across the binding. Give a mountain range or a long table of friends both pages.",
  ],
] as const;
const steps = [
  {
    icon: Images,
    name: "Upload your photographs",
    copy: "Gather the big views, the blurry bus rides and the faces in between.",
  },
  {
    icon: BookOpen,
    name: "Make it yours",
    copy: "Pair photos, change the sequence and write down the stories behind them.",
  },
  {
    icon: ScanEye,
    name: "Preview every page",
    copy: "Read it cover to cover. Check the crops, the captions and the centre folds.",
  },
  {
    icon: PackageOpen,
    name: "Receive your printed book",
    copy: "Open the parcel and pass the book around to everyone who went along.",
  },
];
const questions = [
  [
    "Can I try making a book today?",
    "Yes. Start with a template, name your project and upload a cover. This local preview saves your project in this browser. Try editing and a simulated checkout. No payments or printing take place.",
  ],
  [
    "How much does a photobook cost?",
    "The collection shows starting prices for each binding. Choose a template to compare the available formats and see an indicative price before creating a draft.",
  ],
  [
    "Can I use photographs from my phone?",
    "Yes. Choose an original JPEG, PNG or WebP for the cover. Screenshots and photos saved from messaging apps may lose detail when enlarged.",
  ],
  [
    "How can friends add photographs?",
    "Open Friends in the studio. Invite links work within this browser only.",
  ],
  [
    "Can I check a PDF before printing?",
    "Check page dimensions, sequence and preview the artwork. Browser checks cannot certify professional print readiness.",
  ],
  [
    "Where are my projects saved?",
    "Open Projects in the same browser on this device. Clearing site data removes local projects. Keep a separate copy of your original files.",
  ],
];
function price(binding?: string) {
  const min = Math.min(
    ...s.products
      .filter((p) => !binding || p.binding === binding)
      .map((p) => p.pricePaise),
  );
  return "₹" + (min / 100).toLocaleString("en-IN");
}
function Frame({ step }: { step: number }) {
  const photos = [["road", "peak", "sea"], ["sea"], ["peak"], ["city"]][step];
  return (
    <div aria-hidden className={"frame frame-" + step}>
      <div>
        {photos.map((src) => (
          <Image
            key={src}
            src={"/" + src + ".jpg"}
            alt=""
            width={340}
            height={260}
            sizes="(max-width:760px) 64vw, 20vw"
          />
        ))}
        {step === 1 && <i>By the sea</i>}
        {step === 3 && <strong>KYOTO</strong>}
      </div>
    </div>
  );
}
function Make() {
  return (
    <a className="btn" href="#create">
      Make a book <ArrowRight size={19} />
    </a>
  );
}
type Modal = Pathway | "guest";
function DialogContent({ mode }: { mode: Modal }) {
  return (
    <>
      <h2 id="modal-title">
        {mode === "guest" ? "Member access" : routes[mode].name}
      </h2>
      {mode === "guest" ? (
        <>
          <p>Continue as a guest or use your local account.</p>
          <Access />
          <Link href="/account/bookshelf">Open My Bookshelf</Link>
        </>
      ) : mode === "template" ? (
        <Gallery />
      ) : mode === "upload" ? (
        <>
          <Drop />
          <Link href="/photobooks/upload" className="btn">
            Choose a PDF
          </Link>
        </>
      ) : (
        <>
          <Access assisted />
          <Link href="/photobooks/assisted">Start a design brief</Link>
        </>
      )}
    </>
  );
}
import dynamic from "next/dynamic";
const Access = dynamic(() => import("./access").then((m) => m.Access), {
  ssr: false,
});
const Gallery = dynamic(() => import("./configure").then((m) => m.Gallery), {
  ssr: false,
});
const Drop = dynamic(() => import("./manual").then((m) => m.Drop), {
  ssr: false,
});
export default function Photobooks() {
  const [mode, set] = useState<Modal>("guest"),
    [menu, toggle] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    viewed = useRef(false);
  useEffect(() => {
    if (!viewed.current) {
      s.analytics.track({ name: "landing_page_viewed" });
      viewed.current = true;
    }
  }, []);
  function open(next: Modal) {
    set(next);
    dialog.current?.showModal();
    if (next === "guest") return;
    s.analytics.track({ name: "creation_pathway_selected", pathway: next });
    s.analytics.track({
      name:
        next === "template"
          ? "template_modal_opened"
          : next === "upload"
            ? "manual_upload_initiated"
            : "assisted_design_enquiry_initiated",
    });
  }
  return (
    <div className="ad">
      <header>
        <div className="bar">
          <Wordmark />
          <nav
            id="ad-nav"
            className={menu ? "expanded" : ""}
            onClick={() => toggle(false)}
          >
            <a href="#how">How it works</a>
            <a href="#books">Our books</a>
            <a href="#club">The club</a>
          </nav>
          <button className="signin" onClick={() => open("guest")}>
            Sign in
          </button>
          <Make />
          <button
            className="hamburger"
            aria-label="Navigation"
            aria-expanded={menu}
            aria-controls="ad-nav"
            onClick={() => toggle(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <section className="lead">
        <div className="intro">
          <div className="tag">
            <Sun size={20} /> Yesterday Club Photobooks
          </div>
          <h1>
            For the
            <br />
            days worth
            <br />
            <em>keeping.</em>
          </h1>
          <p>
            Turn your trips, favourite photographs and everyday memories into
            beautifully printed photobooks.
          </p>
          <div className="actions">
            <Make />
            <a href="#books" className="textlink">
              Explore our books <ArrowDown size={17} />
            </a>
          </div>
        </div>
        <div className="hero">
          <Image
            src="/journey.webp"
            alt="Ladakh and Goa photobooks with an open spread of a Himalayan road trip"
            fill
            sizes="(max-width:760px) 100vw, 51vw"
            preload
          />
          <div className="seal">
            <Sun size={20} />
            Books from<b>{price()}</b>
          </div>
        </div>
      </section>
      <section id="create" className="pad">
        <h2>
          Three ways to make a book<span>.</span>
        </h2>
        <div className="three">
          {(Object.keys(routes) as Pathway[]).map((key, i) => {
            const { name, body, cta, icon: Icon } = routes[key];
            return (
              <article key={key} className={"route " + key}>
                <div className="tag">
                  0{i + 1}
                  <Icon strokeWidth={1.45} size={44} />
                </div>
                <h3>{name}</h3>
                <p>{body}</p>
                <button
                  className="textlink"
                  aria-haspopup="dialog"
                  onClick={() => open(key)}
                >
                  {cta}
                  <ArrowRight size={19} />
                </button>
              </article>
            );
          })}
        </div>
      </section>
      <section id="books" className="pad">
        <div className="tag">The collection / 01—03</div>
        <h2>
          Our books<span>.</span>
        </h2>
        <div className="three">
          {bindings.map(([title, body], i) => (
            <article key={title}>
              <div className="binding">
                <Image
                  src="/bindings.webp"
                  alt={
                    [
                      "Flexible printed photo cover",
                      "Woven cloth over a rigid board and thick spine",
                      "A panoramic mountain spread opening flat",
                    ][i]
                  }
                  width={1536}
                  height={1024}
                  sizes="(max-width:760px) 145vw, 80vw"
                  style={{ transform: "translateX(-" + (i * 100) / 3 + "%)" }}
                />
              </div>
              <h3>{title} photobooks</h3>
              <b>From {price(title)}</b>
              <p>{body}</p>
            </article>
          ))}
        </div>
        <div className="quality">
          <strong>A note on print</strong>{" "}
          <p>
            Paper texture changes how a photograph feels. A matte surface
            softens reflections, while a glossy finish can deepen contrast. Use
            original files for crisp details and keep faces clear of the fold.
          </p>
        </div>
        <Make />
      </section>
      <section id="how" className="pad">
        <div className="tag">How it works / Studio preview</div>
        <h2>
          From camera roll to coffee table<span>.</span>
        </h2>
        <div className="sequence">
          {steps.map(({ icon: Icon, name, copy }, i) => (
            <article key={name}>
              <div className="tag">
                0{i + 1} <Icon size={30} />
              </div>
              <Frame step={i} />
              <h3>{name}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
        <div className="extras">
          <div>
            <Shuffle /> <h3>Surprise Me</h3>
            <p>
              Short on time? Let the studio automatically arrange your photos
              into a first draft, then change anything you like.
            </p>
          </div>
          <div>
            <Users />
            <h3>Bring the group chat</h3>
            <p>
              Invite friends to contribute photographs to a shared project. See
              the same trip through everyone’s eyes.
            </p>
          </div>
        </div>
        <p className="note">
          Try the studio, automatic layouts and a local photo
          inbox. Printing and delivery are still in development.
        </p>
      </section>
      <section className="feature" id="club">
        <Image
          src="/club.webp"
          width={1254}
          height={1254}
          sizes="(max-width:760px) 100vw, 50vw"
          alt="Illustrative Yesterday Passport volume one with Ladakh, Goa and Kyoto stickers on a travel map"
        />
        <div>
          <div className="tag">Future club · Illustrative collection</div>
          <h2>
            Welcome to
            <br />
            the club.
          </h2>
          <h3>My Bookshelf</h3>
          <p>
            Grow a digital shelf of your physical books. Save room for editions
            by other photographers and artists.
          </p>
          <h3>Yesterday Passport</h3>
          <p>
            Collect a sticker for each destination. Fill a numbered passport
            volume and start the next one.
          </p>
          <h3>Where your books went</h3>
          <p>
            Publish a book and follow its journey on a map, from your first
            reader in Mumbai to a bookshelf in Kyoto.
          </p>
          <Link href="/account/bookshelf" className="textlink">
            Explore My Bookshelf <ArrowRight />
          </Link>
        </div>
      </section>
      <section className="feature creative">
        <div>
          <div className="tag">For photographers</div>
          <h2>
            Your work,
            <br />
            at your pace<span>.</span>
          </h2>
          <p>
            Let a quiet portrait follow a busy street. Leave a page empty. Give
            the last frame a spread of its own. A photobook lets you decide how
            someone moves through your series.
          </p>
          <h3>Design every millimetre</h3>
          <p>
            For custom PDF printing, keep your typography, margins and
            sequencing from Canva or InDesign. Try the local PDF preview with
            your own layout.
          </p>
          <button
            className="textlink"
            aria-haspopup="dialog"
            onClick={() => open("upload")}
          >
            Upload your design <ArrowRight />
          </button>
        </div>
        <figure>
          <Image
            src="/city.jpg"
            alt="A lantern-lit street in Kyoto at dusk"
            height={700}
            width={900}
            sizes="(max-width:760px) 90vw, 45vw"
          />
          <figcaption className="tag">
            Kyoto, Japan &nbsp; / &nbsp; Frame 04
          </figcaption>
        </figure>
      </section>
      <section className="pad faq">
        <h2>
          FAQs<span>.</span>
        </h2>
        <div>
          {questions.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <footer>
        <Stamp />
        <h2>
          Give your memories
          <br />a physical home.
        </h2>
        <Make />
      </footer>
      <div className="sticky-make">
        <Make />
      </div>
      <dialog
        className={mode === "template" ? "gallery" : ""}
        ref={dialog}
        aria-labelledby="modal-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div className="inside">
          <button
            className="close"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
          <DialogContent mode={mode} />
        </div>
      </dialog>
    </div>
  );
}

