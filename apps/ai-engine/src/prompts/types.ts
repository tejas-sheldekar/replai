/** Prompt template types */
export interface PromptTemplateRecord {
  id: string;
  tenantId: string | null;
  name: string;
  version: number;
  template: string;
  variables: string[];
  isActive: boolean;
}
