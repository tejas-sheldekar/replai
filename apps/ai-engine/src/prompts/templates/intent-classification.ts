/**
 * Intent Classification Prompt Template
 */

export const INTENT_CLASSIFICATION_TEMPLATE = `Classify the following customer message into one of these intents:
- inventory_query: Customer is asking about product availability, stock, pricing
- faq: Customer has a general question about policies, delivery, returns
- order_status: Customer is asking about their order status or tracking
- complaint: Customer is expressing dissatisfaction or reporting an issue
- general: General conversation that doesn't fit other categories
- greeting: Customer is saying hello, hi, etc.
- thank_you: Customer is expressing gratitude
- escalate: Customer explicitly asks to talk to a human

Customer message: "{{message}}"

Respond with a JSON object: { "intent": "<intent>", "confidence": <0-1>, "entities": { <extracted entities> } }`;
