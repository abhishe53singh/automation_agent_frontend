// Vitest globals (no `import from "vitest"`), as in embed-widgets.test.tsx.
import * as React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";

import * as igApi from "@/modules/instagram/api";
import { ContactNotes } from "@/modules/instagram/components/ContactNotes";
import type { ContactNote, NoteCategory } from "@/modules/instagram/schemas";

const CONTACT = "11111111-1111-4111-8111-111111111111";
const CATS: NoteCategory[] = [
  { id: "c-imp", name: "Important" },
  { id: "c-reg", name: "Regular" },
  { id: "c-sal", name: "Sales" },
];

function note(over: Partial<ContactNote>): ContactNote {
  return {
    id: "n1",
    contact_id: CONTACT,
    body: "can be a lead",
    category: null,
    created_at: "2026-11-28T14:17:15Z",
    edited_at: null,
    ...over,
  };
}

function renderPanel() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ContactNotes contactId={CONTACT} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(igApi, "listNoteCategories").mockResolvedValue(CATS);
  // jsdom has no scrollIntoView.
  Element.prototype.scrollIntoView = vi.fn();
});

test("lists notes with category and creation stamp, oldest first", async () => {
  vi.spyOn(igApi, "listContactNotes").mockResolvedValue([
    note({ id: "a", body: "first", category: CATS[2] }),
    note({ id: "b", body: "second", edited_at: "2026-11-28T15:00:00Z" }),
  ]);
  renderPanel();
  const items = await screen.findAllByRole("listitem");
  expect(items.map((li) => within(li).getByText(/first|second/).textContent)).toEqual(["first", "second"]);
  expect(within(items[0]).getByText("Sales")).toBeInTheDocument();
  expect(items[0].querySelector("time")?.getAttribute("dateTime")).toBe("2026-11-28T14:17:15Z");
  expect(within(items[0]).getByText(/2026/)).toBeInTheDocument();
  expect(within(items[1]).getByText(/edited/)).toBeInTheDocument();
});

test("adds a note with Enter, defaulting to Regular", async () => {
  vi.spyOn(igApi, "listContactNotes").mockResolvedValue([]);
  const create = vi
    .spyOn(igApi, "createContactNote")
    .mockImplementation(async (_c, input) => note({ id: "new", body: input.body, category: CATS[1] }));
  renderPanel();
  await screen.findByText(/No notes yet/);
  await waitFor(() => expect(screen.getByLabelText("Note category")).toHaveTextContent("Regular"));

  const box = screen.getByLabelText("New note");
  fireEvent.change(box, { target: { value: "  wants pricing  " } });
  fireEvent.keyDown(box, { key: "Enter" });

  await waitFor(() => expect(create).toHaveBeenCalledWith(CONTACT, { body: "wants pricing", category_id: "c-reg" }));
  expect(await screen.findByText("wants pricing")).toBeInTheDocument();
  expect(box).toHaveValue("");
});

test("category picker searches and can add a new category", async () => {
  vi.spyOn(igApi, "listContactNotes").mockResolvedValue([]);
  const addCat = vi.spyOn(igApi, "createNoteCategory").mockResolvedValue({ id: "c-new", name: "Follow-up" });
  const create = vi
    .spyOn(igApi, "createContactNote")
    .mockImplementation(async (_c, input) => note({ id: "x", body: input.body }));
  renderPanel();
  await waitFor(() => expect(screen.getByLabelText("Note category")).toHaveTextContent("Regular"));

  fireEvent.click(screen.getByLabelText("Note category"));
  const search = screen.getByPlaceholderText("Search or add…");
  fireEvent.change(search, { target: { value: "sal" } });
  // Partial match: the match first (Enter picks it), then the option to add the typed name.
  expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Sales", "Add “sal”"]);

  fireEvent.change(search, { target: { value: "Follow-up" } });
  const add = screen.getByRole("option", { name: /Add/ });
  fireEvent.click(add);
  await waitFor(() => expect(addCat).toHaveBeenCalledWith("Follow-up"));
  await waitFor(() => expect(screen.getByLabelText("Note category")).toHaveTextContent("Follow-up"));

  fireEvent.change(screen.getByLabelText("New note"), { target: { value: "call Monday" } });
  fireEvent.click(screen.getByLabelText("Add note"));
  await waitFor(() => expect(create).toHaveBeenCalledWith(CONTACT, { body: "call Monday", category_id: "c-new" }));
});

test("edits a note in place", async () => {
  vi.spyOn(igApi, "listContactNotes").mockResolvedValue([note({ id: "n1", body: "old" })]);
  const update = vi
    .spyOn(igApi, "updateContactNote")
    .mockImplementation(async (id, input) =>
      note({ id, body: input.body ?? "old", edited_at: "2026-11-28T16:00:00Z" }),
    );
  renderPanel();
  await screen.findByText("old");
  fireEvent.click(screen.getByLabelText("Edit note"));
  const editor = screen.getByRole("textbox", { name: "Edit note" });
  fireEvent.change(editor, { target: { value: "new text" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(update).toHaveBeenCalledWith("n1", { body: "new text", category_id: null }));
  expect(await screen.findByText("new text")).toBeInTheDocument();
  expect(screen.getByText(/edited/)).toBeInTheDocument();
});
