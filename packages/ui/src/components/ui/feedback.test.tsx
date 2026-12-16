import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./accordion";
import { Alert, AlertDescription, AlertTitle } from "./alert";
import { Progress, ProgressCircle } from "./progress";
import { Toaster, toast } from "./toast";

describe("Alert", () => {
  it("is a polite status by default and an alert for errors", () => {
    render(
      <>
        <Alert>
          <AlertTitle>Heads up</AlertTitle>
        </Alert>
        <Alert variant="destructive">
          <AlertTitle>Payment failed</AlertTitle>
          <AlertDescription>Your card was declined.</AlertDescription>
        </Alert>
      </>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Heads up");
    expect(screen.getByRole("alert")).toHaveTextContent("Payment failedYour card was declined.");
  });

  it("folds away and then calls onDismiss", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    render(
      <Alert onDismiss={onDismiss} dismissLabel="Hide notice">
        <AlertTitle>New release</AlertTitle>
      </Alert>,
    );
    await user.click(screen.getByRole("button", { name: "Hide notice" }));
    await waitFor(() => expect(onDismiss).toHaveBeenCalledOnce());
    expect(screen.queryByText("New release")).not.toBeInTheDocument();
  });

  it("has no close button without onDismiss", () => {
    render(<Alert>Notice</Alert>);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("Progress", () => {
  it("reports its value, clamped, with a readable label", () => {
    render(
      <>
        <Progress value={3} max={12} aria-label="Upload" getValueLabel={(v, m) => `${v} of ${m}`} />
        <Progress value={140} aria-label="Over" />
      </>,
    );
    const upload = screen.getByRole("progressbar", { name: "Upload" });
    expect(upload).toHaveAttribute("aria-valuenow", "3");
    expect(upload).toHaveAttribute("aria-valuemax", "12");
    expect(upload).toHaveAttribute("aria-valuetext", "3 of 12");
    expect(upload).toHaveAttribute("data-state", "loading");
    const over = screen.getByRole("progressbar", { name: "Over" });
    expect(over).toHaveAttribute("aria-valuenow", "100");
    expect(over).toHaveAttribute("aria-valuetext", "100%");
    expect(over).toHaveAttribute("data-state", "complete");
  });

  it("is indeterminate without a value", () => {
    render(<Progress aria-label="Loading" />);
    const bar = screen.getByRole("progressbar", { name: "Loading" });
    expect(bar).not.toHaveAttribute("aria-valuenow");
    expect(bar).toHaveAttribute("data-state", "indeterminate");
  });

  it("shows the value in the ring when asked", () => {
    render(<ProgressCircle value={75} showValue aria-label="Storage" />);
    const ring = screen.getByRole("progressbar", { name: "Storage" });
    expect(ring).toHaveAttribute("aria-valuenow", "75");
    expect(ring).toHaveTextContent("75%");
  });
});

function Faq(props: { type?: "single" | "multiple" }) {
  const items = (
    <>
      <AccordionItem value="a">
        <AccordionTrigger>Question A</AccordionTrigger>
        <AccordionContent>Answer A</AccordionContent>
      </AccordionItem>
      <AccordionItem value="b">
        <AccordionTrigger>Question B</AccordionTrigger>
        <AccordionContent>Answer B</AccordionContent>
      </AccordionItem>
    </>
  );
  return props.type === "multiple" ? (
    <Accordion type="multiple">{items}</Accordion>
  ) : (
    <Accordion type="single" collapsible defaultValue="a">
      {items}
    </Accordion>
  );
}

describe("Accordion", () => {
  it("opens one section at a time and hides closed panels once folded", async () => {
    const user = userEvent.setup();
    render(<Faq />);
    const a = screen.getByRole("button", { name: "Question A" });
    const b = screen.getByRole("button", { name: "Question B" });
    expect(a).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("region", { name: "Question A" })).toHaveTextContent("Answer A");
    expect(screen.queryByRole("region", { name: "Question B" })).not.toBeInTheDocument();

    await user.click(b);
    expect(b).toHaveAttribute("aria-expanded", "true");
    expect(a).toHaveAttribute("aria-expanded", "false");
    await waitFor(() =>
      expect(screen.queryByRole("region", { name: "Question A" })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("region", { name: "Question B" })).toBeVisible();
  });

  it("keeps several open with type multiple, and moves with arrow keys", async () => {
    const user = userEvent.setup();
    render(<Faq type="multiple" />);
    await user.click(screen.getByRole("button", { name: "Question A" }));
    await user.click(screen.getByRole("button", { name: "Question B" }));
    expect(screen.getAllByRole("region")).toHaveLength(2);
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("button", { name: "Question A" })).toHaveFocus();
  });
});

// The live region repeats each toast for screen readers; look at the toasts themselves.
const visible = { ignore: ".sr-only" };

describe("Toast", () => {
  afterEach(() => {
    act(() => toast.dismiss());
  });

  it("shows toasts newest first and announces them", async () => {
    render(<Toaster />);
    act(() => {
      toast("Draft saved");
      toast.error("Upload failed", { description: "Too large" });
    });
    const region = screen.getByRole("region", { name: "Notifications" });
    const items = region.querySelectorAll("[data-slot=toast]");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Upload failed");
    expect(items[0]).toHaveAttribute("data-variant", "error");
    expect(region.querySelector("[aria-live=assertive]")).toHaveTextContent(
      "Upload failed Too large",
    );
  });

  it("closes itself after its duration, and from its close button", async () => {
    const user = userEvent.setup();
    render(<Toaster />);
    act(() => {
      toast("Quick", { duration: 50 });
      toast("Stays", { duration: Number.POSITIVE_INFINITY });
    });
    await waitFor(() => expect(screen.queryByText("Quick", visible)).not.toBeInTheDocument());
    expect(screen.getByText("Stays", visible)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close notification" }));
    await waitFor(() => expect(screen.queryByText("Stays", visible)).not.toBeInTheDocument());
  });

  it("runs the action and closes", async () => {
    const user = userEvent.setup();
    const undo = vi.fn();
    render(<Toaster />);
    act(() => {
      toast("Archived", { action: { label: "Undo", onClick: undo } });
    });
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(undo).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByText("Archived", visible)).not.toBeInTheDocument());
  });

  it("turns a promise toast from loading into its result", async () => {
    render(<Toaster />);
    let finish: (value: string) => void = () => {};
    act(() => {
      toast.promise(new Promise<string>((resolve) => (finish = resolve)), {
        loading: "Saving…",
        success: (name) => `Saved ${name}`,
        error: "Couldn't save",
      });
    });
    expect(screen.getByText("Saving…", visible).closest("[data-slot=toast]")).toHaveAttribute(
      "data-variant",
      "loading",
    );
    await act(async () => finish("notes.md"));
    const item = screen.getByText("Saved notes.md", visible).closest("[data-slot=toast]");
    expect(item).toHaveAttribute("data-variant", "success");
    expect(document.querySelectorAll("[data-slot=toast]")).toHaveLength(1);
  });
});
