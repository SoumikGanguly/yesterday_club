import "@fontsource-variable/archivo/index.css";
import "@fontsource/archivo-black/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./globals.css";import "./workshop.css";
import { Header } from "@/components/ui";
export const metadata = {
  title: "Yesterday Club — Photobooks",
  description: "A physical home for your memories.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Header />
        <main>{children}</main>
      </body>
    </html>
  );
}

