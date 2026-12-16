"use client";

import { Avatar, AvatarFallback } from "@eira/ui/components/avatar";
import { Badge } from "@eira/ui/components/badge";
import { Button } from "@eira/ui/components/button";
import { Checkbox } from "@eira/ui/components/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useRowSelection,
  useTableSort,
} from "@eira/ui/components/table";
import { RotateCcw, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

type Member = {
  id: number;
  name: string;
  email: string;
  role: "Owner" | "Admin" | "Editor" | "Viewer";
  projects: number;
  joined: Date;
};

const team: Member[] = [
  {
    id: 1,
    name: "Ana Silva",
    email: "ana@eira.design",
    role: "Owner",
    projects: 12,
    joined: new Date(2023, 1, 14),
  },
  {
    id: 2,
    name: "Bruno Costa",
    email: "bruno@eira.design",
    role: "Admin",
    projects: 8,
    joined: new Date(2023, 8, 2),
  },
  {
    id: 3,
    name: "Carla Mendes",
    email: "carla@eira.design",
    role: "Editor",
    projects: 15,
    joined: new Date(2024, 3, 21),
  },
  {
    id: 4,
    name: "Duarte Lopes",
    email: "duarte@eira.design",
    role: "Viewer",
    projects: 2,
    joined: new Date(2025, 0, 9),
  },
  {
    id: 5,
    name: "Eva Martins",
    email: "eva@eira.design",
    role: "Editor",
    projects: 6,
    joined: new Date(2024, 10, 30),
  },
  {
    id: 6,
    name: "Filipe Rocha",
    email: "filipe@eira.design",
    role: "Admin",
    projects: 11,
    joined: new Date(2022, 6, 5),
  },
];

const roleOrder = { Owner: 0, Admin: 1, Editor: 2, Viewer: 3 } as const;
const joinedFormat = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" });

function TeamDemo() {
  const [members, setMembers] = useState(team);
  const { rows, sortProps } = useTableSort(
    members,
    { key: "name", direction: "asc" },
    // Roles sort by rank rather than alphabetically.
    sortByRank,
  );
  const selection = useRowSelection(rows.map((member) => member.id));

  return (
    <div className="grid w-full gap-3">
      <div className="flex min-h-9 items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {selection.count > 0
            ? `${selection.count} of ${rows.length} selected`
            : `${rows.length} members`}
        </p>
        <div className="flex gap-2">
          {members.length < team.length && (
            <Button variant="ghost" size="sm" onClick={() => setMembers(team)}>
              <RotateCcw /> Reset
            </Button>
          )}
          <AnimatePresence>
            {selection.count > 0 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
              >
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    setMembers(members.filter((member) => !selection.isSelected(member.id)));
                    selection.clear();
                  }}
                >
                  <Trash2 /> Remove
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <Table wrapperClassName="rounded-lg border">
        <TableHeader>
          <TableRow>
            <TableHead className="pl-3">
              <Checkbox
                aria-label="Select all members"
                checked={selection.allChecked}
                onCheckedChange={(checked) => selection.toggleAll(checked === true)}
              />
            </TableHead>
            <TableHead {...sortProps("name")}>Member</TableHead>
            <TableHead {...sortProps("role")}>Role</TableHead>
            <TableHead {...sortProps("projects")} align="right" className="text-right">
              Projects
            </TableHead>
            <TableHead {...sortProps("joined")}>Joined</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <AnimatePresence initial={false}>
            {rows.map((member) => (
              <TableRow
                key={member.id}
                selected={selection.isSelected(member.id)}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
              >
                <TableCell className="pl-3">
                  <Checkbox
                    aria-label={`Select ${member.name}`}
                    checked={selection.isSelected(member.id)}
                    onCheckedChange={(checked) => selection.toggle(member.id, checked === true)}
                  />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar size="sm">
                      <AvatarFallback name={member.name} />
                    </Avatar>
                    <div className="grid">
                      <span className="font-medium">{member.name}</span>
                      <span className="text-xs text-muted-foreground">{member.email}</span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={member.role === "Owner" ? "soft" : "outline"} size="sm">
                    {member.role}
                  </Badge>
                </TableCell>
                <TableCell className="text-right tabular-nums">{member.projects}</TableCell>
                <TableCell className="text-muted-foreground">
                  {joinedFormat.format(member.joined)}
                </TableCell>
              </TableRow>
            ))}
          </AnimatePresence>
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                No members left. Reset to bring them back.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}

function sortByRank(member: Member, key: keyof Member) {
  return key === "role" ? roleOrder[member.role] : member[key];
}

export function TableShowcase() {
  return (
    <Demo
      wide
      title="Team"
      description="Sort by a column and the rows glide to their new places while its arrow turns; press again for descending, a third time to go back. Tick rows to remove them, and they fade out as the rest close up. Names sort naturally, and roles by rank."
      className="block"
    >
      <TeamDemo />
    </Demo>
  );
}
