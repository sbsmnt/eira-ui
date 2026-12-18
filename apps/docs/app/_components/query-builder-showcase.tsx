"use client";

import { Badge } from "@eira/ui/components/badge";
import { Button } from "@eira/ui/components/button";
import {
  describeQuery,
  matchesQuery,
  QueryBuilder,
  type QueryField,
  type QueryGroup,
} from "@eira/ui/components/query-builder";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const fields: QueryField[] = [
  { id: "name", label: "Name", type: "text" },
  {
    id: "city",
    label: "City",
    type: "select",
    options: [
      { value: "porto", label: "Porto" },
      { value: "braga", label: "Braga" },
      { value: "lisbon", label: "Lisbon" },
    ],
  },
  { id: "visits", label: "Visits", type: "number" },
  { id: "spent", label: "Spent", type: "number", unit: "€" },
  { id: "joined", label: "Joined", type: "date" },
  { id: "letter", label: "Newsletter", type: "boolean" },
];

const members = [
  { name: "Ana Prata", city: "porto", visits: 14, spent: 120, joined: "2025-03-09", letter: true },
  { name: "Tom Reis", city: "braga", visits: 2, spent: 310, joined: "2026-01-20", letter: false },
  { name: "Inês Luz", city: "porto", visits: 3, spent: 45, joined: "2026-05-02", letter: true },
  { name: "Rui Costa", city: "lisbon", visits: 21, spent: 260, joined: "2024-11-15", letter: true },
  { name: "Mei Tanaka", city: "porto", visits: 6, spent: 240, joined: "2025-09-30", letter: false },
  { name: "Omar Haddad", city: "braga", visits: 9, spent: 80, joined: "2025-06-12", letter: true },
];

const regulars: QueryGroup = {
  id: "root",
  match: "all",
  rules: [
    { id: "city", field: "city", operator: "any", value: ["porto", "braga"] },
    {
      id: "often",
      match: "any",
      rules: [
        { id: "visits", field: "visits", operator: "gte", value: 5 },
        { id: "spent", field: "spent", operator: "gt", value: 200 },
      ],
    },
  ],
};

function Segment() {
  const [query, setQuery] = useState(regulars);
  const shown = members.filter((member) => matchesQuery(member, query, fields));
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <QueryBuilder fields={fields} value={query} onValueChange={setQuery} label="Members" />
      <div className="grid gap-3 border-t pt-5">
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground tabular-nums">
            {shown.length} of {members.length}
          </span>{" "}
          {describeQuery(query, fields) || "No rules yet, so everyone is in"}
        </p>
        <ul className="flex min-h-8 flex-wrap gap-2">
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map(({ name }) => (
              <motion.li
                key={name}
                layout
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
              >
                <Badge variant="secondary">{name}</Badge>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
    </div>
  );
}

function Data() {
  const [query, setQuery] = useState<QueryGroup>({
    id: "root",
    match: "all",
    rules: [{ id: "joined", field: "joined", operator: "after", value: "2025-12-31" }],
  });
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <QueryBuilder fields={fields} value={query} onValueChange={setQuery} maxDepth={1} />
      <pre className="max-h-72 overflow-auto rounded-lg border bg-muted/50 p-4 text-xs">
        {JSON.stringify(query, null, 2)}
      </pre>
    </div>
  );
}

function Empty() {
  const [query, setQuery] = useState<QueryGroup>({ id: "root", match: "all", rules: [] });
  return (
    <div className="grid gap-4">
      <QueryBuilder fields={fields} value={query} onValueChange={setQuery} />
      <Button
        size="sm"
        variant="ghost"
        className="justify-self-end"
        disabled={query.rules.length === 0}
        onClick={() => setQuery({ ...query, rules: [] })}
      >
        Start again
      </Button>
    </div>
  );
}

export function QueryBuilderShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <Demo
        title="Finding people"
        description="Rules inside groups, checked against a list as you change them, with the question in words."
        className="block"
      >
        <Segment />
      </Demo>
      <Demo
        title="What you get"
        description="Plain data, to save or send to a server. Set maxDepth to 1 and there are no groups."
        className="block"
      >
        <Data />
      </Demo>
      <Demo
        title="From nothing"
        description="An empty query fits everything. Add a rule to begin."
        className="block"
      >
        <Empty />
      </Demo>
    </div>
  );
}
