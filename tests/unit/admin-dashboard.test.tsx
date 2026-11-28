import { fireEvent, render, screen } from "@testing-library/react";

import type { ModelUsage } from "@/modules/admin/api";
import { ModelUsageChart } from "@/modules/admin/components/ModelUsageChart";
import { formatCost, formatTokensCompact } from "@/modules/admin/format";

function row(model: string, tokens: number, cost: number): ModelUsage {
  return {
    model_id: null,
    model,
    provider: "prov",
    input_tokens: Math.round(tokens * 0.7),
    output_tokens: tokens - Math.round(tokens * 0.7),
    total_tokens: tokens,
    cost,
    calls: 3,
  };
}

const MODELS = [
  row("cheap-big", 900_000, 0),
  row("pricey-small", 1_000, 2.5),
  ...Array.from({ length: 11 }, (_, index) => row(`m${index}`, 100 + index, 0.001)),
];

describe("ModelUsageChart", () => {
  it("ranks by the chosen measure", () => {
    const { rerender } = render(<ModelUsageChart models={MODELS} metric="tokens" view="chart" />);
    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("cheap-big");
    rerender(<ModelUsageChart models={MODELS} metric="cost" view="chart" />);
    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("pricey-small");
  });

  it("shows the top 10, then all on request", () => {
    render(<ModelUsageChart models={MODELS} metric="tokens" view="chart" />);
    expect(screen.getAllByRole("listitem")).toHaveLength(10);
    fireEvent.click(screen.getByRole("button", { name: /show all 13 models/i }));
    expect(screen.getAllByRole("listitem")).toHaveLength(13);
  });

  it("opens a breakdown tooltip on hover and focus", () => {
    render(<ModelUsageChart models={MODELS} metric="tokens" view="chart" />);
    const first = screen.getAllByRole("listitem")[0];
    fireEvent.mouseEnter(first);
    expect(screen.getByRole("tooltip")).toHaveTextContent("900,000");
    fireEvent.mouseLeave(first);
    expect(screen.queryByRole("tooltip")).toBeNull();
    fireEvent.focus(first);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
  });

  it("table view lists every model with exact numbers", () => {
    render(<ModelUsageChart models={MODELS} metric="tokens" view="table" />);
    expect(screen.getAllByRole("row")).toHaveLength(MODELS.length + 1);
    expect(screen.getByText("900,000")).toBeInTheDocument();
  });
});

describe("admin formatting", () => {
  it("keeps sub-cent costs readable", () => {
    expect(formatCost(0)).toBe("$0.00");
    expect(formatCost(0.00064)).toBe("$0.0006");
    expect(formatCost(12.5)).toBe("$12.50");
  });

  it("compacts large token counts only", () => {
    expect(formatTokensCompact(4500)).toBe("4,500");
    expect(formatTokensCompact(902_946)).toBe("902.9K");
  });
});
