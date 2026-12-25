import { redirect } from "next/navigation";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  redirect("/club/bookshelf?" + new URLSearchParams(await searchParams));
}
