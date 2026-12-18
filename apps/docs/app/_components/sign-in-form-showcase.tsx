"use client";

import { Button } from "@eira/ui/components/button";
import { SignInForm } from "@eira/ui/components/sign-in-form";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const wait = (ms = 900) => new Promise((resolve) => setTimeout(resolve, ms));

function Harbour() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="5" r="2.5" />
      <path d="M12 7.5V21M4 13a8 8 0 0 0 16 0M8.5 11h7" />
    </svg>
  );
}

function Fern() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 21C5 10 10 4 20 4c0 10-6 14-13 13M5 21c1-5 4-8 8-10" />
    </svg>
  );
}

const providers = [
  { id: "harbour", label: "Harbour", icon: <Harbour /> },
  { id: "fern", label: "Fern", icon: <Fern /> },
];

/** Puts a fresh form back, since these don't lead anywhere. */
function Again({ children }: { children: (key: number) => React.ReactNode }) {
  const [round, setRound] = useState(0);
  return (
    <div className="grid w-full max-w-sm grid-cols-[minmax(0,1fr)] gap-4">
      {children(round)}
      <Button
        size="sm"
        variant="ghost"
        className="justify-self-center text-muted-foreground"
        onClick={() => setRound(round + 1)}
      >
        Start the demo again
      </Button>
    </div>
  );
}

function Everything() {
  return (
    <Again>
      {(round) => (
        <SignInForm
          key={round}
          title="Welcome back"
          description="Sign in to carry on with your bookings."
          providers={providers}
          lastUsed="fern"
          onProvider={() => wait()}
          onPasskey={() => wait()}
          onSignIn={async ({ password }) => {
            await wait();
            if (password !== "lighthouse") return "That email and password don't match.";
          }}
          onSignUp={() => wait()}
          onForgotPassword={() => wait()}
          onSendCode={() => wait()}
          onVerifyCode={async ({ code }) => {
            await wait();
            if (code !== "123456") return "That code isn't right. Try 123456.";
          }}
        >
          By carrying on you agree to our terms.
        </SignInForm>
      )}
    </Again>
  );
}

function NoPassword() {
  return (
    <Again>
      {(round) => (
        <SignInForm
          key={round}
          title="What's your email?"
          description="We'll send you a code. There's no password to remember."
          codeLength={4}
          onSendCode={() => wait()}
          onVerifyCode={async ({ code }) => {
            await wait();
            if (code !== "1234") return "That code isn't right. Try 1234.";
          }}
        />
      )}
    </Again>
  );
}

function NewAccount() {
  return (
    <Again>
      {(round) => (
        <SignInForm
          key={round}
          defaultMode="sign-up"
          doneTitle="Welcome aboard"
          onSignIn={() => wait()}
          onSignUp={async ({ email }) => {
            await wait();
            if (email.startsWith("taken@")) return "That address can't be used. Try another.";
          }}
        />
      )}
    </Again>
  );
}

export function SignInFormShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Everything at once"
        description="The password is lighthouse, and the code is 123456. Try a wrong one, or an empty form."
      >
        <Everything />
      </Demo>
      <Demo
        title="Without passwords"
        description="Leave out onSignIn and it asks for an email, then a code. Any address will do, and the code is 1234."
      >
        <NoPassword />
      </Demo>
      <Demo
        title="A new account"
        description="It starts on signing up, and asks for a password that's strong enough."
      >
        <NewAccount />
      </Demo>
    </div>
  );
}
