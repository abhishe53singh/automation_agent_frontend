import { ComingSoonPanel } from "@/modules/instagram/components/ComingSoonPanel";

export default function InstagramAgentPage() {
  return (
    <ComingSoonPanel
      title="AI DM Agent"
      phase={5}
      description="Let the AI answer this account's DMs, and hand chats to you when it should."
      points={[
        "Pick the model, Character, Style Profile and knowledge bases",
        "Reply delay, business hours, away message and handoff keywords",
        "Test sandbox that shows the reply without sending it",
      ]}
    />
  );
}
