"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { campaignPath, utms } from "@/lib/campaign";
const subscribe = (notify: () => void) => {
  window.addEventListener("popstate", notify);
  return () => window.removeEventListener("popstate", notify);
};
const query = () => utms(location.search);
export default function JourneyLink({
  href,
  ...props
}: Omit<React.ComponentProps<typeof Link>, "href"> & { href: string }) {
  const params = useSyncExternalStore(subscribe, query, () => "");
  return <Link {...props} href={campaignPath(href, params)} />;
}
