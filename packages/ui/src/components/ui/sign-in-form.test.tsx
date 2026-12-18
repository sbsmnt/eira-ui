import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SignInForm } from "@/components/ui/sign-in-form";

const email = () => screen.getByLabelText("Email");
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));

describe("SignInForm", () => {
  it("signs in and says so", async () => {
    const onSignIn = vi.fn();
    render(<SignInForm onSignIn={onSignIn} />);
    await userEvent.type(email(), " ana@harbour.example ");
    await userEvent.type(screen.getByLabelText("Password"), "lighthouse{Enter}");
    expect(onSignIn).toHaveBeenCalledWith({
      email: "ana@harbour.example",
      password: "lighthouse",
    });
    await waitFor(() => expect(screen.getByRole("heading", { name: "You're in" })).toHaveFocus());
  });

  it("points out what's missing before asking", async () => {
    const onSignIn = vi.fn();
    render(<SignInForm onSignIn={onSignIn} />);
    await press("Sign in");
    expect(await screen.findByText("Enter your email.")).toBeInTheDocument();
    expect(email()).toHaveFocus();
    await userEvent.type(email(), "ana@harbour");
    await press("Sign in");
    expect(await screen.findByText("That doesn't look like an email address.")).toBeInTheDocument();
    await userEvent.type(email(), ".example");
    await press("Sign in");
    expect(await screen.findByText("Enter your password.")).toBeInTheDocument();
    expect(onSignIn).not.toHaveBeenCalled();
  });

  it("shows the text a handler returns, and something general when it throws", async () => {
    const onSignIn = vi
      .fn()
      .mockResolvedValueOnce("That email and password don't match.")
      .mockRejectedValueOnce(new Error("offline"));
    render(<SignInForm onSignIn={onSignIn} />);
    await userEvent.type(email(), "ana@harbour.example");
    await userEvent.type(screen.getByLabelText("Password"), "nope{Enter}");
    expect(await screen.findByText("That email and password don't match.")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByText("Something went wrong. Try again.")).toBeInTheDocument();
  });

  it("only asks once while it's busy", async () => {
    let finish = () => {};
    const onSignIn = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    render(<SignInForm onSignIn={onSignIn} />);
    await userEvent.type(email(), "ana@harbour.example");
    await userEvent.type(screen.getByLabelText("Password"), "lighthouse{Enter}{Enter}");
    expect(onSignIn).toHaveBeenCalledOnce();
    finish();
    expect(await screen.findByRole("heading", { name: "You're in" })).toBeInTheDocument();
  });

  it("goes by code when there are no passwords, and clears a wrong one", async () => {
    const onSendCode = vi.fn();
    const onVerifyCode = vi.fn(({ code }: { code: string }) =>
      code === "1234" ? undefined : "That code isn't right.",
    );
    render(<SignInForm codeLength={4} onSendCode={onSendCode} onVerifyCode={onVerifyCode} />);
    expect(screen.queryByLabelText("Password")).not.toBeInTheDocument();
    await userEvent.type(email(), "ana@harbour.example{Enter}");
    expect(onSendCode).toHaveBeenCalledWith("ana@harbour.example");
    const code = await screen.findByLabelText("Code from your email");
    await waitFor(() => expect(code).toHaveFocus());
    expect(screen.getByText("Send again in 30s")).toBeInTheDocument();
    await userEvent.type(code, "9999");
    expect(await screen.findByText("That code isn't right.")).toBeInTheDocument();
    expect(code).toHaveValue("");
    await userEvent.type(code, "1234");
    expect(onVerifyCode).toHaveBeenLastCalledWith({ email: "ana@harbour.example", code: "1234" });
    expect(await screen.findByRole("heading", { name: "You're in" })).toBeInTheDocument();
  });

  it("wants a strong enough password for a new account", async () => {
    const onSignUp = vi.fn();
    render(<SignInForm onSignIn={() => {}} onSignUp={onSignUp} />);
    await press("Create an account");
    await waitFor(() => expect(screen.getByLabelText("Name")).toHaveFocus());
    await userEvent.keyboard("Ana");
    const fields = screen.getAllByLabelText("Email");
    await userEvent.type(fields[fields.length - 1] as HTMLElement, "ana@harbour.example");
    const password = document.querySelector<HTMLInputElement>("[autocomplete=new-password]");
    await userEvent.type(password as HTMLInputElement, "abc{Enter}");
    expect(await screen.findByText("Make your password a little stronger.")).toBeInTheDocument();
    await userEvent.type(password as HTMLInputElement, "DEF-lighthouse-9{Enter}");
    expect(onSignUp).toHaveBeenCalledWith({
      name: "Ana",
      email: "ana@harbour.example",
      password: "abcDEF-lighthouse-9",
    });
  });

  it("never says whether an account exists when sending a new password link", async () => {
    const onForgotPassword = vi.fn();
    render(<SignInForm onSignIn={() => {}} onForgotPassword={onForgotPassword} />);
    await userEvent.type(email(), "ana@harbour.example");
    await press("Forgot it?");
    await userEvent.click(await screen.findByRole("button", { name: "Send the link" }));
    expect(onForgotPassword).toHaveBeenCalledWith("ana@harbour.example");
    expect(await screen.findByText(/If there's an account for/)).toBeInTheDocument();
  });

  it("offers passkeys and other accounts, and marks the last one used", async () => {
    const onProvider = vi.fn(() => "Harbour didn't answer.");
    render(
      <SignInForm
        providers={[{ id: "harbour", label: "Harbour" }]}
        onProvider={onProvider}
        onPasskey={() => {}}
        lastUsed="harbour"
      />,
    );
    expect(screen.queryByLabelText("Email")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Continue with Harbour.*Last used/ }));
    expect(onProvider).toHaveBeenCalledWith("harbour");
    expect(await screen.findByText("Harbour didn't answer.")).toBeInTheDocument();
    await press("Use a passkey");
    expect(await screen.findByRole("heading", { name: "You're in" })).toBeInTheDocument();
  });
});
