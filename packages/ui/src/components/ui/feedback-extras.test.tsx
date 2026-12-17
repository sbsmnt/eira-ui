import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MotionConfig } from "motion/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Field, FieldLabel } from "./field";
import { PasswordInput, PasswordStrength, passwordStrength } from "./password-strength";
import { Stat } from "./stat";
import { TextEffect } from "./text-effect";

describe("passwordStrength", () => {
  it("rates by the share of rules passed, and nothing when empty", () => {
    expect(passwordStrength("")).toBe(0);
    expect(passwordStrength("abc")).toBe(1);
    expect(passwordStrength("abcdefghijkl")).toBe(1);
    expect(passwordStrength("Abcdefghijkl")).toBe(2);
    expect(passwordStrength("Abcdefghijk1")).toBe(3);
    expect(passwordStrength("Abcdefghij1!")).toBe(4);
  });

  it("takes custom rules", () => {
    const rules = [{ label: "Has a dash", test: (value: string) => value.includes("-") }];
    expect(passwordStrength("a-b", rules)).toBe(4);
    expect(passwordStrength("ab", rules)).toBe(1);
  });
});

describe("PasswordStrength", () => {
  it("is a meter with a checklist whose rules say whether they're met", () => {
    render(<PasswordStrength value="Abcdefghijk1" />);
    const meter = screen.getByRole("meter", { name: "Password strength" });
    expect(meter).toHaveAttribute("aria-valuenow", "3");
    expect(meter).toHaveAttribute("aria-valuetext", "Good");
    const rules = within(screen.getByRole("list", { name: "Password rules" })).getAllByRole(
      "listitem",
    );
    expect(rules.map((rule) => rule.textContent)).toEqual([
      "At least 12 characters, met",
      "Upper and lower case letters, met",
      "A number, met",
      "A symbol, not met",
    ]);
  });

  it("says there's no password yet when empty, and can hide the rules", () => {
    render(<PasswordStrength value="" hideRules />);
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "No password yet");
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("follows what's typed into a PasswordInput in a Field", async () => {
    const user = userEvent.setup();
    function Form() {
      const [password, setPassword] = useState("");
      return (
        <Field>
          <FieldLabel>Password</FieldLabel>
          <PasswordInput value={password} onChange={(event) => setPassword(event.target.value)} />
          <PasswordStrength value={password} />
        </Field>
      );
    }
    render(<Form />);
    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");
    await user.type(input, "Sunny-days-42");
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuetext", "Strong");
  });

  it("shows and hides the password", async () => {
    const user = userEvent.setup();
    render(<PasswordInput aria-label="Password" defaultValue="secret" />);
    const input = screen.getByLabelText("Password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(input).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(input).toHaveAttribute("type", "password");
  });
});

describe("Stat", () => {
  it("gives screen readers the label, the real value and the change", () => {
    render(
      <Stat
        label="Revenue"
        value={48210}
        locale="en-US"
        format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
        change={0.124}
        changeLabel="vs last month"
        data={[1, 3, 2, 5]}
      />,
    );
    expect(screen.getByText("Revenue")).toBeInTheDocument();
    expect(screen.getByText("$48,210", { selector: "p" })).toHaveClass("sr-only");
    expect(screen.getByText("+12.4%")).toBeInTheDocument();
    expect(screen.getByText("vs last month")).toBeInTheDocument();
  });

  it("colours a fall green when down is good", () => {
    const { rerender } = render(<Stat label="Churn" value={2} change={-0.1} />);
    expect(screen.getByText("-10%")).toHaveClass("text-destructive");
    rerender(<Stat label="Churn" value={2} change={-0.1} invert />);
    expect(screen.getByText("-10%").className).toMatch(/emerald/);
  });

  it("shows skeletons and says it's loading while loading", () => {
    const { container } = render(
      <Stat label="Users" value={120} change={0.02} data={[1, 2]} loading />,
    );
    expect(screen.getByText("Loading")).toHaveClass("sr-only");
    expect(container.querySelector('[data-slot="stat"]')).toHaveAttribute("aria-busy", "true");
    expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(3);
  });
});

describe("TextEffect", () => {
  it("gives screen readers the plain text in the chosen element", () => {
    render(
      <TextEffect as="h2" effect="rise">
        Components that feel alive.
      </TextEffect>,
    );
    const heading = screen.getByRole("heading", { level: 2 });
    expect(within(heading).getByText("Components that feel alive.")).toHaveClass("sr-only");
  });

  it("types itself out, then calls onComplete", async () => {
    const onComplete = vi.fn();
    const { container } = render(
      <TextEffect effect="type" speed={1000} trigger="mount" onComplete={onComplete}>
        Deploying now
      </TextEffect>,
    );
    // Generous, as animation frames slow down when the whole suite runs at once.
    await waitFor(() => expect(onComplete).toHaveBeenCalledOnce(), { timeout: 5000 });
    const shown = container.querySelector('[aria-hidden="true"]');
    expect(shown?.textContent).toContain("Deploying now");
    expect(container.querySelector('[data-slot="text-effect-caret"]')).toBeInTheDocument();
  });

  it("scrambles into the right text", async () => {
    const onComplete = vi.fn();
    const { container } = render(
      <TextEffect effect="scramble" speed={1000} trigger="mount" onComplete={onComplete}>
        ACCESS GRANTED
      </TextEffect>,
    );
    // Generous, as animation frames slow down when the whole suite runs at once.
    await waitFor(() => expect(onComplete).toHaveBeenCalledOnce(), { timeout: 5000 });
    expect(container.querySelector('[aria-hidden="true"]')?.textContent).toBe("ACCESS GRANTED");
  });

  it("just fades in with reduced motion, whatever the effect", async () => {
    const { container } = render(
      <MotionConfig reducedMotion="always">
        <TextEffect effect="scramble" trigger="mount">
          Hello there
        </TextEffect>
      </MotionConfig>,
    );
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    const shown = container.querySelector('[aria-hidden="true"]');
    expect(shown?.textContent).toBe("Hello there");
    expect(container.querySelector('[data-slot="text-effect-caret"]')).not.toBeInTheDocument();
  });
});
