import { invoke } from "@tauri-apps/api/core";
import { classify } from "./assistantTools";
type Selection = { task: string; priority?: string };
export interface Provider {
  select: (question: string, signals: string[]) => Promise<Selection>;
}
export const offline: Provider = {
  async select(q) {
    return { task: classify(q) };
  },
};
export const listModels = () =>
  invoke<string[]>("local_model", { model: "", question: "", signals: [] });
export const ollama = (model: string): Provider => ({
  select: (question, signals) =>
    invoke<Selection>("local_model", { model, question, signals }),
});
