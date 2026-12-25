import "@fontsource-variable/archivo/index.css";
import "@fontsource/archivo-black/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./globals.css";
import "./workshop.css";
import "./club.css";
import "./artists.css";
import "./archive.css";
import "./commerce.css";
import { Header } from "@/components/ui";
export const metadata = {
  title: "Yesterday Club — Make. Collect. Publish.",
  description: "A physical home for your memories.",
};
export default function Layout({
  children,
  bag,
}: {
  children: React.ReactNode;
  bag: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Header />
        <main>{children}</main>
        {bag}
      </body>
    </html>
  );
}
