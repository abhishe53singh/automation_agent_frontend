import { ComingSoonPanel } from "@/modules/whatsapp/components/ComingSoonPanel";

export default function Page() {
  return (
    <ComingSoonPanel
      title="Knowledge"
      phase={5}
      description="What the AI knows: documents, FAQs and business facts."
      points={[
        "Questions the AI couldn't answer, to fill gaps",
        "Answers learned from human replies",
      ]}
    />
  );
}
