import { Access } from "@/components/access";
import Link from "@/components/journey-link";
export default function Page() {
  return (
    <section className="narrow">
      <h1>Let us design it.</h1>
      <p>
        Tell us what you have in mind. Register or sign in to save your enquiry.
      </p>
      <Access assisted />
      <Link className="underline" href="/photobooks">
        Back to photobooks
      </Link>
    </section>
  );
}
