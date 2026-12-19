import { invoke } from "@tauri-apps/api/core";
import { classify } from "./assistantTools";
export type Selection = {
  task: string;
  priority?: string;
  fields?: { key: string; value: string }[];
};
export interface Provider {
  select: (
    question: string,
    signals: string[],
    workflow?: string,
  ) => Promise<Selection>;
}
export const offline: Provider = {
  async select(q) {
    return { task: classify(q) };
  },
};
export const listModels = () =>
  invoke<string[]>("local_model", { model: "", question: "", signals: [] });
export const ollama = (model: string): Provider => ({
  select: (question, signals, workflow) =>
    invoke<Selection>("local_model", {
      model,
      question,
      signals,
      ...(workflow ? { workflow } : {}),
    }),
});
