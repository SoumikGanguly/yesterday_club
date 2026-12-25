export type Pathway = "template" | "upload" | "assisted";
export type CampaignEvent =
  | { name: "creation_pathway_selected"; pathway: Pathway }
  | {
      name:
        | "landing_page_viewed"
        | "template_modal_opened"
        | "manual_upload_initiated"
        | "assisted_design_enquiry_initiated";
    };
export function utms(search: string) {
  return new URLSearchParams(
    [...new URLSearchParams(search)].filter(([key]) => /^utm_/i.test(key)),
  ).toString();
}
export function campaignPath(path: string, query = utms(location.search)) {
  if (!query) return path;
  const [base, hash] = path.split("#");
  return (
    base + (base.includes("?") ? "&" : "?") + query + (hash ? "#" + hash : "")
  );
}
export function track(event: CampaignEvent) {
  const detail = { ...event, utm: utms(location.search), time: Date.now() };
  window.dispatchEvent(new CustomEvent("yc:analytics", { detail }));
  try {
    const key = "yc:events";
    const events = JSON.parse(sessionStorage.getItem(key) || "[]");
    sessionStorage.setItem(key, JSON.stringify([...events.slice(-99), detail]));
  } catch {
    /* Analytics must never block creation. */
  }
}
