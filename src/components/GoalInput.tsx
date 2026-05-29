'use client';

import { useCallback, useState } from "react";
import type { ChatStatus } from "ai";
import {
  PromptInput,
  PromptInputBody,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "@/components/ai-elements/prompt-input";
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion";
import { SAMPLE_DIMENSIONS, SAMPLE_GOAL } from "@/lib/dataroom/sample-goal";

export interface GoalInputProps {
  status: ChatStatus;
  onRun: (goal: string, dimensions: string[]) => void;
  defaultGoal?: string;
  disabled?: boolean;
}

export function GoalInput({ status, onRun, defaultGoal, disabled }: GoalInputProps) {
  const [goal, setGoal] = useState(defaultGoal ?? "");
  const [picked, setPicked] = useState<string[]>([]);

  const handleSubmit = useCallback(
    (_: unknown, evt: React.FormEvent<HTMLFormElement>) => {
      evt.preventDefault();
      const trimmed = goal.trim();
      if (!trimmed) return;
      onRun(trimmed, picked.length ? picked : SAMPLE_DIMENSIONS);
    },
    [goal, picked, onRun],
  );

  const toggleDimension = useCallback((dim: string) => {
    setPicked((prev) =>
      prev.includes(dim) ? prev.filter((d) => d !== dim) : [...prev, dim],
    );
  }, []);

  const useSampleGoal = useCallback(() => setGoal(SAMPLE_GOAL), []);

  return (
    <div className="flex flex-col gap-3">
      <PromptInput onSubmit={handleSubmit}>
        <PromptInputBody>
          <PromptInputTextarea
            placeholder="Describe your due-diligence goal…"
            value={goal}
            onChange={(e) => setGoal(e.currentTarget.value)}
            disabled={disabled}
          />
          <PromptInputFooter>
            <PromptInputTools />
            <PromptInputSubmit status={status} disabled={disabled || !goal.trim()} />
          </PromptInputFooter>
        </PromptInputBody>
      </PromptInput>

      <Suggestions>
        <Suggestion
          suggestion="Use sample goal"
          onClick={useSampleGoal}
          variant="secondary"
        />
        {SAMPLE_DIMENSIONS.map((dim) => (
          <Suggestion
            key={dim}
            suggestion={dim}
            onClick={toggleDimension}
            variant={picked.includes(dim) ? "default" : "outline"}
          />
        ))}
      </Suggestions>
    </div>
  );
}
