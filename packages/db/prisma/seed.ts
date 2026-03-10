/**
 * @replai/db — Seed Script
 *
 * Seeds the database with development data:
 * - 1 demo tenant ("Chai & Code") — an Indian D2C brand
 * - 2 users (owner + agent)
 * - 5 products with inventory
 * - 3 knowledge base entries (FAQs)
 * - 1 sample order
 * - Default prompt templates
 *
 * Run: pnpm --filter db db:seed
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding Replai database...');

  // -------------------------------------------------------------------------
  // Tenant
  // -------------------------------------------------------------------------
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'chai-and-code' },
    update: {},
    create: {
      name: 'Chai & Code',
      slug: 'chai-and-code',
      plan: 'growth',
      whatsappPhoneNumber: '+919876543210',
      whatsappPhoneNumberId: 'DEMO_PHONE_NUMBER_ID',
      managementBotLinkedPhone: '+919876543211',
      aiConfig: {
        tone: 'friendly',
        language: 'en',
        supportedLanguages: ['en', 'hi'],
        escalationThreshold: 0.6,
        customSystemPrompt: 'You are the friendly support assistant for Chai & Code, an Indian D2C brand selling premium tea and coding accessories.',
        maxResponseTokens: 500,
        enabledIntents: ['inventory_query', 'faq', 'order_status', 'complaint', 'general', 'greeting', 'thank_you'],
      },
      storeHours: {
        schedule: {
          '1': { open: '09:00', close: '21:00' },
          '2': { open: '09:00', close: '21:00' },
          '3': { open: '09:00', close: '21:00' },
          '4': { open: '09:00', close: '21:00' },
          '5': { open: '09:00', close: '21:00' },
          '6': { open: '10:00', close: '18:00' },
          '7': null, // Closed on Sunday
        },
        timezone: 'Asia/Kolkata',
        offHoursMessage: 'Hi! We are currently closed. Our business hours are Mon-Fri 9AM-9PM, Sat 10AM-6PM IST. We will get back to you soon! 🙏',
      },
    },
  });
  console.log(`  ✅ Tenant: ${tenant.name} (${tenant.id})`);

  // -------------------------------------------------------------------------
  // Users
  // -------------------------------------------------------------------------
  const owner = await prisma.user.upsert({
    where: { tenantId_phone: { tenantId: tenant.id, phone: '+919876543211' } },
    update: {},
    create: {
      tenantId: tenant.id,
      phone: '+919876543211',
      email: 'rahul@chaiandcode.com',
      name: 'Rahul Sharma',
      role: 'owner',
    },
  });

  const agent = await prisma.user.upsert({
    where: { tenantId_phone: { tenantId: tenant.id, phone: '+919876543212' } },
    update: {},
    create: {
      tenantId: tenant.id,
      phone: '+919876543212',
      email: 'priya@chaiandcode.com',
      name: 'Priya Patel',
      role: 'agent',
    },
  });
  console.log(`  ✅ Users: ${owner.name} (owner), ${agent.name} (agent)`);

  // -------------------------------------------------------------------------
  // Products + Inventory
  // -------------------------------------------------------------------------
  const products = [
    { name: 'Masala Chai Premium Blend', sku: 'TEA-001', description: 'Premium masala chai with cardamom, cinnamon, and ginger. 250g pack.', category: 'Tea', price: 349 },
    { name: 'Darjeeling First Flush', sku: 'TEA-002', description: 'Single-estate Darjeeling first flush tea. Light and aromatic. 100g pack.', category: 'Tea', price: 599 },
    { name: 'Kulhar Set (6 pcs)', sku: 'ACC-001', description: 'Traditional clay kulhar cups. Set of 6. Perfect for serving chai.', category: 'Accessories', price: 249 },
    { name: 'Code & Chai Mug', sku: 'ACC-002', description: 'Ceramic mug with "First I drink chai, then I write code" print. 350ml.', category: 'Accessories', price: 449 },
    { name: 'Chai Subscription Box', sku: 'SUB-001', description: 'Monthly subscription: 3 different teas, 1 surprise accessory. Ships on 1st of every month.', category: 'Subscription', price: 999 },
  ];

  for (const productData of products) {
    const product = await prisma.product.upsert({
      where: { tenantId_sku: { tenantId: tenant.id, sku: productData.sku } },
      update: {},
      create: {
        tenantId: tenant.id,
        ...productData,
      },
    });

    await prisma.inventory.upsert({
      where: { productId: product.id },
      update: {},
      create: {
        productId: product.id,
        tenantId: tenant.id,
        quantity: Math.floor(Math.random() * 100) + 10,
        lowStockThreshold: 5,
        lastUpdatedBy: owner.id,
      },
    });
  }
  console.log(`  ✅ Products: ${products.length} products with inventory`);

  // -------------------------------------------------------------------------
  // Knowledge Base Entries (for RAG)
  // -------------------------------------------------------------------------
  const knowledgeEntries = [
    {
      type: 'faq',
      question: 'What are your delivery timelines?',
      answer: 'We deliver across India within 3-5 business days. Metro cities typically receive orders in 2-3 days. We ship via Delhivery and BlueDart. Free shipping on orders above ₹500.',
    },
    {
      type: 'faq',
      question: 'What is your return policy?',
      answer: 'We offer 7-day no-questions-asked returns on all non-consumable items (mugs, kulhars, accessories). Tea products can be returned only if the pack is unopened. Refunds are processed within 5-7 business days to the original payment method.',
    },
    {
      type: 'policy',
      question: 'How to cancel a subscription?',
      answer: 'You can cancel your Chai Subscription Box anytime before the 25th of the month to stop the next shipment. Just message us "cancel subscription" or visit your account page. No cancellation fee!',
    },
  ];

  for (const entry of knowledgeEntries) {
    await prisma.knowledgeEntry.create({
      data: {
        tenantId: tenant.id,
        ...entry,
      },
    });
  }
  console.log(`  ✅ Knowledge entries: ${knowledgeEntries.length} entries`);

  // -------------------------------------------------------------------------
  // Sample Order
  // -------------------------------------------------------------------------
  await prisma.order.upsert({
    where: { tenantId_orderNumber: { tenantId: tenant.id, orderNumber: 'CC-2024-001' } },
    update: {},
    create: {
      tenantId: tenant.id,
      customerPhone: '+919999888777',
      orderNumber: 'CC-2024-001',
      status: 'shipped',
      items: [
        { productId: 'TEA-001', productName: 'Masala Chai Premium Blend', quantity: 2, unitPrice: 349 },
        { productId: 'ACC-002', productName: 'Code & Chai Mug', quantity: 1, unitPrice: 449 },
      ],
      totalAmount: 1147,
      trackingUrl: 'https://track.delhivery.com/DEMO123',
    },
  });
  console.log('  ✅ Sample order: CC-2024-001');

  // -------------------------------------------------------------------------
  // Default Prompt Templates (system-wide, tenantId = null)
  // -------------------------------------------------------------------------
  const promptTemplates = [
    {
      name: 'system_prompt',
      template: `You are {{brand_name}}'s AI customer support assistant. You help customers with their queries about products, orders, and general information.

Tone: {{tone}}
Language: Respond in {{language}}. If the customer writes in Hindi or Hinglish, respond in the same language.

Guidelines:
- Be helpful, concise, and accurate
- If you're not sure about something, say so honestly
- Never make up product information or order details
- Use the tools available to you to look up real data
- If the customer seems frustrated, be extra empathetic
- Always end with asking if there's anything else you can help with

{{custom_instructions}}`,
      variables: ['brand_name', 'tone', 'language', 'custom_instructions'],
    },
    {
      name: 'intent_classification',
      template: `Classify the following customer message into one of these intents:
- inventory_query: Customer is asking about product availability, stock, pricing
- faq: Customer has a general question about policies, delivery, returns
- order_status: Customer is asking about their order status or tracking
- complaint: Customer is expressing dissatisfaction or reporting an issue
- general: General conversation that doesn't fit other categories
- greeting: Customer is saying hello, hi, etc.
- thank_you: Customer is expressing gratitude
- escalate: Customer explicitly asks to talk to a human

Customer message: "{{message}}"

Respond with a JSON object: { "intent": "<intent>", "confidence": <0-1>, "entities": { <extracted entities> } }`,
      variables: ['message'],
    },
    {
      name: 'escalation_message',
      template: `I understand your concern. Let me connect you with our support team who can help you better. A team member will respond shortly. 🙏

Meanwhile, is there anything else I can help you with?`,
      variables: [],
    },
  ];

  for (const template of promptTemplates) {
    await prisma.promptTemplate.upsert({
      where: {
        tenantId_name_version: {
          tenantId: tenant.id, // Using tenant ID for demo; system defaults would use a special approach
          name: template.name,
          version: 1,
        },
      },
      update: {},
      create: {
        tenantId: null, // System-wide defaults
        name: template.name,
        version: 1,
        template: template.template,
        variables: template.variables,
      },
    });
  }
  console.log(`  ✅ Prompt templates: ${promptTemplates.length} system defaults`);

  // -------------------------------------------------------------------------
  // Provider Config (default PostgreSQL for everything)
  // -------------------------------------------------------------------------
  const providerTypes = ['inventory', 'order', 'customer'] as const;
  for (const providerType of providerTypes) {
    await prisma.tenantProviderConfig.upsert({
      where: { tenantId_providerType: { tenantId: tenant.id, providerType } },
      update: {},
      create: {
        tenantId: tenant.id,
        providerType,
        adapterName: 'postgres',
        connectionConfig: {}, // Empty = use default DATABASE_URL
      },
    });
  }
  console.log('  ✅ Provider configs: postgres adapters for inventory, order, customer');

  console.log('\n🎉 Seed complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
