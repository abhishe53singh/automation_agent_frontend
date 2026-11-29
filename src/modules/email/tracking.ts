/** Open/click numbers only mean something when the campaign tracks them:
 *  that switch is on in its Settings, and the format is styled HTML (plain
 *  text can't carry the pixel or tracked links). */
type TrackingFields = {
  track_opens?: boolean | null;
  track_clicks?: boolean | null;
  email_format?: string | null;
};

const isHtml = (c: TrackingFields) => (c.email_format ?? "html") === "html";

export function tracksOpens(campaign: TrackingFields): boolean {
  return Boolean(campaign.track_opens) && isHtml(campaign);
}

export function tracksClicks(campaign: TrackingFields): boolean {
  return Boolean(campaign.track_clicks) && isHtml(campaign);
}
