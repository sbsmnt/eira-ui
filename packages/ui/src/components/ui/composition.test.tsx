import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Button } from "./button";
import { ButtonGroup, ButtonGroupText } from "./button-group";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "./empty";
import { Field, FieldError, FieldLabel } from "./field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from "./input-group";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "./item";

describe("ButtonGroup", () => {
  it("is a labelled group with its orientation", () => {
    render(
      <ButtonGroup aria-label="Alignment" orientation="vertical">
        <Button>Left</Button>
        <ButtonGroupText>or</ButtonGroupText>
        <Button>Right</Button>
      </ButtonGroup>,
    );
    const group = screen.getByRole("group", { name: "Alignment" });
    expect(group).toHaveAttribute("data-orientation", "vertical");
    expect(group.children).toHaveLength(3);
  });
});

describe("InputGroup", () => {
  it("joins a Field, and clicking an addon focuses the input", async () => {
    const user = userEvent.setup();
    render(
      <Field invalid>
        <FieldLabel>Handle</FieldLabel>
        <InputGroup>
          <InputGroupAddon>
            <InputGroupText>@</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput />
          <InputGroupAddon align="inline-end">
            <InputGroupButton>Check</InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        <FieldError>Too short.</FieldError>
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Handle" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Too short.");
    await user.click(screen.getByText("@"));
    expect(input).toHaveFocus();
    // Buttons in an addon keep their own clicks.
    await user.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByRole("button", { name: "Check" })).toHaveFocus();
  });
});

describe("Empty", () => {
  it("renders its title, description and actions", () => {
    render(
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon" float>
            <svg aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>No projects</EmptyTitle>
          <EmptyDescription>Create one to start.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button>New project</Button>
        </EmptyContent>
      </Empty>,
    );
    expect(screen.getByText("No projects")).toBeInTheDocument();
    expect(screen.getByText("Create one to start.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New project" })).toBeInTheDocument();
  });
});

describe("Item", () => {
  it("reads as a list inside a group, and becomes a link with asChild", () => {
    render(
      <>
        <ItemGroup aria-label="Files">
          <Item>
            <ItemContent>
              <ItemTitle>Notes.md</ItemTitle>
              <ItemDescription>8 KB</ItemDescription>
            </ItemContent>
            <ItemActions reveal>
              <Button>Delete</Button>
            </ItemActions>
          </Item>
        </ItemGroup>
        <Item asChild>
          <a href="#security">
            <ItemTitle>Security</ItemTitle>
          </a>
        </Item>
      </>,
    );
    expect(screen.getByRole("list", { name: "Files" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Security" })).toHaveAttribute("data-slot", "item");
  });
});
