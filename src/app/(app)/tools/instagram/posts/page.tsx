import { ComingSoonPanel } from "@/modules/instagram/components/ComingSoonPanel";

export default function InstagramPostsPage() {
  return (
    <ComingSoonPanel
      title="Scheduled posts"
      phase={6}
      description="Compose image, carousel and reel posts, write captions with AI, and publish on schedule."
      points={[
        "Upload, pick from your files, or generate images with AI",
        "AI caption variants in your Style Profile's voice",
        "Calendar and list views; the worker publishes on time (Phase 7)",
      ]}
    />
  );
}
