'use client';

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { SwarmDocument } from "@/lib/swarm/types";

export interface DataRoomPanelProps {
  docs: SwarmDocument[];
}

export function DataRoomPanel({ docs }: DataRoomPanelProps) {
  const [open, setOpen] = useState(true);

  return (
    <Card className="gap-2 py-3">
      <CardHeader className="flex flex-row items-center justify-between gap-2 px-3">
        <CardTitle className="font-medium text-sm">
          Data Room <span className="text-muted-foreground">({docs.length})</span>
        </CardTitle>
        <Button
          size="icon"
          variant="ghost"
          className="size-7"
          aria-label={open ? "Collapse data room" : "Expand data room"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? (
            <ChevronDown className="size-4" />
          ) : (
            <ChevronRight className="size-4" />
          )}
        </Button>
      </CardHeader>
      {open && (
        <CardContent className="px-1.5 pb-2">
          <ScrollArea className="h-[280px]">
            <ul className="flex flex-col gap-0.5 pr-2">
              {docs.map((doc) => (
                <li
                  key={doc.id}
                  className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 hover:bg-accent/40"
                >
                  <span className="truncate text-sm" title={doc.title}>
                    {doc.title}
                  </span>
                  <Badge variant="secondary" className="shrink-0 text-[10px]">
                    {doc.kind}
                  </Badge>
                </li>
              ))}
            </ul>
          </ScrollArea>
        </CardContent>
      )}
    </Card>
  );
}
