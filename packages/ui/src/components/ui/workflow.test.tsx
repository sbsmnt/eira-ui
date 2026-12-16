import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { DataTable, type DataTableColumn } from "./data-table";
import {
  PromptInput,
  PromptInputAttachment,
  PromptInputAttachments,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "./prompt-input";
import { Stepper, StepperItem } from "./stepper";

type Person = { id: number; name: string; role: string; age: number };

const people: Person[] = [
  { id: 1, name: "Alex Rivera", role: "Design", age: 34 },
  { id: 2, name: "Sam Okafor", role: "Engineering", age: 28 },
  { id: 3, name: "Jordan Lee", role: "Engineering", age: 41 },
  { id: 4, name: "Casey Moreau", role: "Product", age: 25 },
  { id: 5, name: "Riley Chen", role: "Design", age: 30 },
];

const columns: DataTableColumn<Person>[] = [
  { id: "name", header: "Name", sortable: true },
  { id: "role", header: "Role" },
  { id: "age", header: "Age", sortable: true, align: "right" },
];

const bodyNames = () =>
  within(screen.getAllByRole("rowgroup")[1] as HTMLElement)
    .getAllByRole("row")
    .map((row) => within(row).getAllByRole("cell")[0]?.textContent);

describe("DataTable", () => {
  it("searches, sorts and pages", async () => {
    const user = userEvent.setup();
    render(
      <DataTable
        data={people}
        columns={columns}
        getRowId={(p) => p.id}
        pageSize={2}
        label="People"
      />,
    );
    expect(screen.getByRole("table", { name: "People" })).toBeInTheDocument();
    expect(bodyNames()).toEqual(["Alex Rivera", "Sam Okafor"]);
    expect(screen.getByText("1–2 of 5")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Go to the next page" }));
    // The first page's rows fade out before they leave the DOM.
    await waitFor(() => expect(bodyNames()).toEqual(["Jordan Lee", "Casey Moreau"]));

    await user.click(screen.getByRole("button", { name: "Age" }));
    // Sorting keeps the page; searching goes back to the first.
    await user.type(screen.getByRole("searchbox"), "engineering");
    await waitFor(() => expect(bodyNames()).toEqual(["Sam Okafor", "Jordan Lee"]));
    expect(screen.getByText("2 rows")).toBeInTheDocument();

    await user.clear(screen.getByRole("searchbox"));
    await user.type(screen.getByRole("searchbox"), "zzz");
    expect(screen.getByText(/No rows match/)).toBeInTheDocument();
  });

  it("selects rows across pages and shows the selection bar", async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    const archive = vi.fn();
    render(
      <DataTable
        data={people}
        columns={columns}
        getRowId={(p) => p.id}
        pageSize={2}
        selectable
        onSelectionChange={onSelectionChange}
        selectionActions={(rows) => (
          <button type="button" onClick={() => archive(rows.map((r) => r.name))}>
            Archive
          </button>
        )}
      />,
    );
    await user.click(screen.getByRole("checkbox", { name: "Select Alex Rivera" }));
    expect(onSelectionChange).toHaveBeenLastCalledWith([1]);
    expect(screen.getByRole("toolbar", { name: "Selected rows" })).toBeInTheDocument();

    const all = screen.getByRole("checkbox", { name: "Select all 5 rows" });
    expect(all).toHaveAttribute("data-state", "indeterminate");
    await user.click(all);
    expect(screen.getByText("5 of 5 rows selected")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Archive" }));
    expect(archive).toHaveBeenCalledWith(people.map((p) => p.name));

    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(onSelectionChange).toHaveBeenLastCalledWith([]);
  });

  it("applies an outside filter", () => {
    render(
      <DataTable
        data={people}
        columns={columns}
        getRowId={(p) => p.id}
        filter={(p) => p.role === "Design"}
      />,
    );
    expect(bodyNames()).toEqual(["Alex Rivera", "Riley Chen"]);
  });
});

describe("Stepper", () => {
  it("marks steps and lets people go back", async () => {
    const user = userEvent.setup();
    function Flow() {
      const [step, setStep] = useState(3);
      return (
        <Stepper value={step} onValueChange={setStep}>
          <StepperItem title="Account" />
          <StepperItem title="Workspace" />
          <StepperItem title="Invite" optional />
          <StepperItem title="Done" />
        </Stepper>
      );
    }
    render(<Flow />);
    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.dataset.state)).toEqual([
      "complete",
      "complete",
      "current",
      "upcoming",
    ]);
    expect(items[2]).toHaveAttribute("aria-current", "step");
    expect(screen.getByText("Optional")).toBeInTheDocument();
    // Linear: finished steps are buttons, later ones aren't.
    expect(screen.queryByRole("button", { name: /Done/ })).toBeNull();
    await user.click(screen.getByRole("button", { name: /Account/ }));
    expect(screen.getAllByRole("listitem")[0]).toHaveAttribute("aria-current", "step");
  });
});

describe("Stepper layouts with sub-steps", () => {
  const flow = (variant: "sections" | "chapters" | "momentum" | "glide" | "metro") => (
    <Stepper variant={variant} value={2} substep={2} onValueChange={() => {}}>
      <StepperItem title="Details" substeps={["Your name", "Contact"]} />
      <StepperItem title="Preferences" substeps={["Language", "Notifications", "Privacy"]} />
      <StepperItem title="Payment" />
      <StepperItem title="Review" />
    </Stepper>
  );

  it.each(["sections", "chapters", "momentum", "glide", "metro"] as const)(
    "%s shows the current sub-step and announces every step",
    (variant) => {
      render(flow(variant));
      const items = screen.getAllByRole("listitem");
      expect(items).toHaveLength(4);
      expect(items.map((item) => item.dataset.state)).toEqual([
        "complete",
        "current",
        "upcoming",
        "upcoming",
      ]);
      expect(items[1]).toHaveAttribute("aria-current", "step");
      expect(items[1]).toHaveTextContent("Notifications");
      expect(items[1]).toHaveTextContent(
        "Step 2 of 4: Preferences, current, Notifications (2 of 3)",
      );
      // Finished steps can be revisited; later ones can't.
      expect(
        screen.getByRole("button", { name: /Step 1 of 4: Details, completed/ }),
      ).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Payment/ })).toBeNull();
    },
  );

  it.each(["sections", "chapters", "momentum", "glide", "metro"] as const)(
    "%s stacks vertically and names the current step",
    (variant) => {
      render(
        <Stepper variant={variant} orientation="vertical" value={2} substep={2}>
          <StepperItem title="Details" substeps={["Your name", "Contact"]} />
          <StepperItem title="Preferences" substeps={["Language", "Notifications", "Privacy"]} />
          <StepperItem title="Review" />
        </Stepper>,
      );
      const list = screen.getByRole("list");
      expect(list).toHaveAttribute("data-orientation", "vertical");
      const items = screen.getAllByRole("listitem");
      expect(items.map((item) => item.dataset.state)).toEqual(["complete", "current", "upcoming"]);
      expect(items[1]).toHaveTextContent("Notifications");
      // Vertical layouts have room for every title.
      expect(items[0]).toHaveTextContent("Details");
      expect(items[2]).toHaveTextContent("Review");
    },
  );

  it.each(
    (["sections", "chapters", "momentum", "glide", "metro"] as const).flatMap((variant) =>
      (["horizontal", "vertical"] as const).map((orientation) => [variant, orientation] as const),
    ),
  )("%s (%s) names a step without sub-steps once", (variant, orientation) => {
    render(
      <Stepper variant={variant} orientation={orientation} value={2}>
        <StepperItem title="Details" substeps={["Your name", "Contact"]} />
        <StepperItem title="Review" />
      </Stepper>,
    );
    const current = screen.getAllByRole("listitem")[1] as HTMLElement;
    // Leave out what only screen readers hear.
    const visible = current.cloneNode(true) as HTMLElement;
    for (const node of visible.querySelectorAll(".sr-only")) node.remove();
    expect(visible.textContent?.match(/Review/g)).toHaveLength(1);
    expect(visible.textContent).not.toContain("1/1");
  });

  it("lists every sub-step in the vertical metro line and chapters", () => {
    for (const variant of ["metro", "chapters"] as const) {
      const { unmount } = render(
        <Stepper variant={variant} orientation="vertical" value={2} substep={1}>
          <StepperItem title="Details" substeps={["Your name", "Contact"]} />
          <StepperItem title="Preferences" substeps={["Language", "Notifications", "Privacy"]} />
        </Stepper>,
      );
      const current = screen.getAllByRole("listitem")[1] as HTMLElement;
      for (const name of ["Language", "Notifications", "Privacy"]) {
        expect(within(current).getAllByText(name).length).toBeGreaterThan(0);
      }
      unmount();
    }
  });

  it("goes back to a finished step", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Stepper variant="chapters" value={2} onValueChange={onValueChange}>
        <StepperItem title="Details" substeps={["Your name", "Contact"]} />
        <StepperItem title="Preferences" />
      </Stepper>,
    );
    await user.click(screen.getByRole("button", { name: /Details/ }));
    expect(onValueChange).toHaveBeenCalledWith(1, 1);
  });

  it.each(
    (["sections", "chapters", "glide", "metro"] as const).flatMap((variant) =>
      (["horizontal", "vertical"] as const).map((orientation) => [variant, orientation] as const),
    ),
  )("%s (%s) goes back to an earlier sub-step", async (variant, orientation) => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Stepper
        variant={variant}
        orientation={orientation}
        value={2}
        substep={3}
        onValueChange={onValueChange}
      >
        <StepperItem title="Details" substeps={["Your name", "Contact"]} />
        <StepperItem title="Preferences" substeps={["Language", "Notifications", "Privacy"]} />
        <StepperItem title="Review" />
      </Stepper>,
    );
    const current = screen.getAllByRole("listitem")[1] as HTMLElement;
    // Earlier sub-steps of the current step are buttons; the current and later ones aren't.
    await user.click(within(current).getByRole("button", { name: /Notifications/ }));
    expect(onValueChange).toHaveBeenLastCalledWith(2, 2);
    expect(within(current).queryByRole("button", { name: /Privacy/ })).toBeNull();
    // Glide only shows the current step's sub-steps; the others show every finished one.
    if (variant !== "glide") {
      const finished = screen.getAllByRole("listitem")[0] as HTMLElement;
      await user.click(within(finished).getByRole("button", { name: /Contact/ }));
      expect(onValueChange).toHaveBeenLastCalledWith(1, 2);
    }
    expect(
      within(screen.getAllByRole("listitem")[2] as HTMLElement).queryByRole("button"),
    ).toBeNull();
  });

  it.each(
    (["sections", "chapters", "momentum", "glide", "metro"] as const).flatMap((variant) =>
      (["horizontal", "vertical"] as const).map((orientation) => [variant, orientation] as const),
    ),
  )("%s (%s) marks a step with an error", (variant, orientation) => {
    render(
      <Stepper variant={variant} orientation={orientation} value={2} substep={2}>
        <StepperItem title="Details" substeps={["Your name", "Contact"]} />
        <StepperItem
          title="Preferences"
          substeps={["Language", "Notifications", "Privacy"]}
          error
        />
        <StepperItem title="Review" />
      </Stepper>,
    );
    const step = screen.getAllByRole("listitem")[1] as HTMLElement;
    expect(step).toHaveAttribute("data-state", "error");
    // Still the current step, and announced as having an error.
    expect(step).toHaveAttribute("aria-current", "step");
    expect(step).toHaveTextContent("Step 2 of 3: Preferences, has an error");
    expect(
      step.querySelector(".text-destructive, .bg-destructive, .border-destructive"),
    ).not.toBeNull();
  });

  it("makes no sub-step a button without onValueChange", () => {
    render(
      <Stepper variant="chapters" value={2} substep={3}>
        <StepperItem title="Details" substeps={["Your name", "Contact"]} />
        <StepperItem title="Preferences" substeps={["Language", "Notifications", "Privacy"]} />
      </Stepper>,
    );
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});

describe("PromptInput", () => {
  it("sends on Enter, keeps Shift+Enter for new lines, and clears", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <PromptInput onSubmit={onSubmit}>
        <PromptInputTextarea placeholder="Ask anything…" aria-label="Message" />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>,
    );
    const field = screen.getByRole("textbox", { name: "Message" });
    const send = screen.getByRole("button", { name: "Send" });
    expect(send).toBeDisabled();

    await user.type(field, "Hello{Shift>}{Enter}{/Shift}there");
    expect(field).toHaveValue("Hello\nthere");
    expect(send).toBeEnabled();
    await user.keyboard("{Enter}");
    expect(onSubmit).toHaveBeenCalledWith("Hello\nthere");
    expect(field).toHaveValue("");
  });

  it("turns send into stop while streaming", async () => {
    const user = userEvent.setup();
    const onStop = vi.fn();
    const { rerender } = render(
      <PromptInput status="submitting">
        <PromptInputTextarea aria-label="Message" />
        <PromptInputSubmit sendingLabel="Thinking" />
      </PromptInput>,
    );
    expect(screen.getByRole("button", { name: "Thinking" })).toBeDisabled();
    rerender(
      <PromptInput status="streaming" onStop={onStop}>
        <PromptInputTextarea aria-label="Message" />
        <PromptInputSubmit />
      </PromptInput>,
    );
    await user.click(screen.getByRole("button", { name: "Stop" }));
    expect(onStop).toHaveBeenCalled();
  });

  it("lists attachments that can be removed", async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    render(
      <PromptInput>
        <PromptInputAttachments>
          <PromptInputAttachment name="brief.pdf" detail="240 KB" onRemove={onRemove} />
        </PromptInputAttachments>
        <PromptInputTextarea aria-label="Message" />
      </PromptInput>,
    );
    expect(screen.getByRole("list", { name: "Attachments" })).toHaveTextContent("brief.pdf");
    await user.click(screen.getByRole("button", { name: "Remove brief.pdf" }));
    expect(onRemove).toHaveBeenCalled();
  });
});
