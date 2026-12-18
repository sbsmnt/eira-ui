import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FeedbackWidget } from "@/components/ui/feedback-widget";

describe("FeedbackWidget", () => {
  it("counts the answer straight away, then sends the comment", async () => {
    const onScore = vi.fn();
    const onSubmit = vi.fn();
    render(<FeedbackWidget onScore={onScore} onSubmit={onSubmit} />);
    expect(screen.getByRole("group", { name: "Was this helpful?" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).toBeNull();
    await userEvent.click(screen.getByRole("radio", { name: "No" }));
    expect(onScore).toHaveBeenCalledWith(0);
    await userEvent.type(
      screen.getByRole("textbox", { name: "What went wrong?" }),
      " Broken link ",
    );
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ score: 0, comment: "Broken link" });
    expect(await screen.findByText("Thank you for your feedback.")).toBeInTheDocument();
    expect(screen.getByRole("form")).toHaveFocus();
  });

  it("lets people change their mind", async () => {
    const onScore = vi.fn();
    render(<FeedbackWidget onScore={onScore} onSubmit={() => {}} />);
    await userEvent.click(screen.getByRole("radio", { name: "No" }));
    await userEvent.click(screen.getByRole("radio", { name: "Yes" }));
    expect(onScore.mock.calls).toEqual([[0], [1]]);
    expect(screen.getByRole("textbox", { name: "What did you like?" })).toBeInTheDocument();
  });

  it("thanks people at once when there's no comment to send", async () => {
    render(<FeedbackWidget variant="faces" thanks="Cheers!" />);
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    await userEvent.click(screen.getByRole("radio", { name: "Very good" }));
    expect(screen.getByRole("status")).toHaveTextContent("Cheers!");
  });

  it("asks about the score that was given", async () => {
    render(
      <FeedbackWidget variant="nps" followUp={(score) => `Why ${score}?`} onSubmit={() => {}} />,
    );
    expect(screen.getAllByRole("radio")).toHaveLength(11);
    await userEvent.click(screen.getByRole("radio", { name: "10" }));
    expect(screen.getByRole("textbox", { name: "Why 10?" })).toBeInTheDocument();
  });

  it("keeps the comment when sending fails", async () => {
    const onSubmit = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce();
    render(<FeedbackWidget onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole("radio", { name: "Yes" }));
    await userEvent.type(screen.getByRole("textbox"), "Clear");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("That didn't send. Try again.");
    expect(screen.getByRole("textbox")).toHaveValue("Clear");
    await userEvent.type(screen.getByRole("textbox"), "{Control>}{Enter}{/Control}");
    expect(await screen.findByText("Thank you for your feedback.")).toBeInTheDocument();
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it("sends only once while it waits", async () => {
    const onSubmit = vi.fn(() => new Promise(() => {}));
    render(<FeedbackWidget onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole("radio", { name: "Yes" }));
    const send = screen.getByRole("button", { name: "Send" });
    await userEvent.click(send);
    await userEvent.click(send);
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(screen.getByRole("radio", { name: "No" })).toBeDisabled();
  });
});
