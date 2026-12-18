import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ShareDialog, SharePanel, type SharePerson } from "@/components/ui/share-dialog";

const people: SharePerson[] = [
  { id: "ana", name: "Ana Prata", email: "ana@wren.example", role: "edit", owner: true, you: true },
  { id: "tom", name: "Tom Reis", email: "tom@wren.example", role: "view" },
];
const field = () => screen.getByRole("textbox", { name: "Invite by email" });
const invite = () => screen.findByRole("button", { name: "Invite" });

describe("SharePanel", () => {
  it("invites several people at once, with a role", async () => {
    const onInvite = vi.fn();
    render(<SharePanel people={people} onInvite={onInvite} />);
    await userEvent.click(field());
    await userEvent.paste("rui@wren.example, Inês Luz <Ines@wren.example>");
    await userEvent.click(screen.getByRole("button", { name: "New people: Can view" }));
    await userEvent.click(await screen.findByRole("menuitemradio", { name: "Can edit" }));
    await userEvent.click(await invite());
    expect(onInvite).toHaveBeenCalledWith({
      emails: ["rui@wren.example", "ines@wren.example"],
      role: "edit",
    });
    expect(await screen.findByText("Invited 2 people.")).toBeInTheDocument();
  });

  it("takes an address that's still being typed", async () => {
    const onInvite = vi.fn();
    render(<SharePanel people={people} onInvite={onInvite} />);
    await userEvent.type(field(), "rui@wren.example");
    await userEvent.click(await invite());
    expect(onInvite).toHaveBeenCalledWith({ emails: ["rui@wren.example"], role: "view" });
  });

  it("says why an address is turned away", async () => {
    const onInvite = vi.fn();
    render(<SharePanel people={people} onInvite={onInvite} />);
    await userEvent.type(field(), "rui@wren{Enter}");
    expect(screen.getByText("“rui@wren” isn't an email address.")).toBeInTheDocument();
    await userEvent.clear(field());
    await userEvent.type(field(), "TOM@wren.example{Enter}");
    expect(screen.getByText("tom@wren.example already has access.")).toBeInTheDocument();
    await userEvent.click(await invite());
    expect(onInvite).not.toHaveBeenCalled();
  });

  it("keeps the addresses when the invites fail", async () => {
    const onInvite = vi.fn().mockRejectedValue(new Error("offline"));
    render(<SharePanel people={people} onInvite={onInvite} />);
    await userEvent.type(field(), "rui@wren.example{Enter}");
    await userEvent.click(await invite());
    expect(await screen.findByText("The invites weren't sent. Try again.")).toBeInTheDocument();
    expect(screen.getByText("rui@wren.example")).toBeInTheDocument();
  });

  it("changes a role and removes someone, but not the owner", async () => {
    const onRoleChange = vi.fn();
    const onRemove = vi.fn();
    render(<SharePanel people={people} onRoleChange={onRoleChange} onRemove={onRemove} />);
    expect(screen.getByText("Owner")).toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Tom Reis: Can view" }));
    await userEvent.click(await screen.findByRole("menuitemradio", { name: "Can comment" }));
    expect(onRoleChange).toHaveBeenCalledWith("tom", "comment");
    await userEvent.click(await screen.findByRole("button", { name: "Tom Reis: Can view" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));
    expect(onRemove).toHaveBeenCalledWith("tom");
    await waitFor(() => expect(screen.getByRole("list")).toHaveFocus());
  });

  it("is a plain list for someone who can only look", () => {
    render(<SharePanel people={people} access="invited" />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText("Can view")).toBeInTheDocument();
  });

  it("offers what people with the link can do once it's open to them", () => {
    const props = { people, linkRole: "view", onLinkRoleChange: () => {} };
    const { rerender } = render(<SharePanel {...props} access="invited" />);
    expect(screen.queryByRole("button", { name: /People with the link/ })).toBeNull();
    rerender(<SharePanel {...props} access="link" />);
    expect(screen.getByRole("button", { name: /People with the link/ })).toBeInTheDocument();
  });
});

it("ShareDialog opens from its button, named after what's shared", async () => {
  render(
    <ShareDialog name="Summer plan" people={people} link="https://lantern.example/p/summer">
      <button type="button">Share</button>
    </ShareDialog>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Share" }));
  expect(await screen.findByRole("dialog", { name: "Share “Summer plan”" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /Copy link/ })).toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});
