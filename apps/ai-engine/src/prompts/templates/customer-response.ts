/**
 * Customer Response Prompt Template
 */

export const CUSTOMER_RESPONSE_TEMPLATE = `Based on the customer's query and the available information, generate a helpful response.

Customer intent: {{intent}}
Customer message: "{{message}}"

{{context}}

Generate a natural, helpful response in the customer's language. Include a confidence score.`;
