/**
 * The OpenAPI 3.1 document for Subscriptly's agent REST API — this is what
 * ChatGPT (custom GPT Actions, developer-mode connectors) consumes. It is
 * hand-maintained alongside lib/agent/operations.ts and must cover every
 * route under app/api/v1; tests/api-agents.test.ts pins that coverage.
 */

const subscriptionProperties = {
  name: { type: "string", maxLength: 120 },
  amount: {
    description: "Amount in major units, e.g. 12.99 (a JSON number also works).",
    anyOf: [{ type: "string" }, { type: "number" }],
  },
  currency: { type: "string", minLength: 3, maxLength: 3, example: "USD" },
  intervalCount: { type: "integer", minimum: 1, maximum: 365 },
  intervalUnit: { type: "string", enum: ["WEEK", "MONTH", "QUARTER", "YEAR"] },
  nextBillingDate: {
    type: "string",
    description: "A known billing date (ISO date); the recurrence anchor.",
    example: "2026-11-01",
  },
  startDate: { type: ["string", "null"] },
  trialEndsAt: { type: ["string", "null"] },
  status: { type: "string", enum: ["ACTIVE", "TRIAL", "PAUSED", "CANCELLED", "EXPIRED"] },
  provider: { type: ["string", "null"], maxLength: 120 },
  website: { type: ["string", "null"], maxLength: 300 },
  description: { type: ["string", "null"], maxLength: 2000 },
  notes: { type: ["string", "null"], maxLength: 2000 },
  tags: { type: "array", items: { type: "string" }, maxItems: 12 },
  categoryId: { type: ["string", "null"] },
  categoryName: {
    type: ["string", "null"],
    description: "Alternative to categoryId: the exact name of one of the user's categories.",
  },
  paymentMethodId: { type: ["string", "null"] },
  paymentMethodName: {
    type: ["string", "null"],
    description: "Alternative to paymentMethodId: the exact name of one of the user's payment methods.",
  },
} as const;

const subscriptionSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    name: { type: "string" },
    provider: { type: ["string", "null"] },
    website: { type: ["string", "null"] },
    description: { type: ["string", "null"] },
    amount: { type: "string", description: "Decimal string in major units." },
    amountMinor: { type: "integer" },
    currency: { type: "string" },
    intervalCount: { type: "integer" },
    intervalUnit: { type: "string", enum: ["WEEK", "MONTH", "QUARTER", "YEAR"] },
    billingAnchor: { type: ["string", "null"] },
    startDate: { type: ["string", "null"] },
    trialEndsAt: { type: ["string", "null"] },
    nextBillingDate: { type: ["string", "null"] },
    daysUntilNextBilling: { type: ["integer", "null"] },
    monthlyAmount: { type: "string" },
    yearlyAmount: { type: "string" },
    status: { type: "string", enum: ["ACTIVE", "TRIAL", "PAUSED", "CANCELLED", "EXPIRED"] },
    notes: { type: ["string", "null"] },
    tags: { type: "array", items: { type: "string" } },
    archived: { type: "boolean" },
    category: {
      type: ["object", "null"],
      properties: { id: { type: "string" }, name: { type: "string" } },
    },
    paymentMethod: {
      type: ["object", "null"],
      properties: { id: { type: "string" }, name: { type: "string" } },
    },
    createdAt: { type: ["string", "null"] },
    updatedAt: { type: ["string", "null"] },
  },
} as const;

const oneTimePaymentProperties = {
  name: { type: "string", maxLength: 120 },
  vendor: { type: ["string", "null"], maxLength: 120 },
  amount: {
    description: "Amount in major units, e.g. 19.00 (a JSON number also works).",
    anyOf: [{ type: "string" }, { type: "number" }],
  },
  currency: { type: "string", minLength: 3, maxLength: 3, example: "USD" },
  paidAt: {
    type: "string",
    description: "ISO date the payment was made.",
    example: "2026-10-17",
  },
  notes: { type: ["string", "null"], maxLength: 2000 },
  tags: { type: "array", items: { type: "string" }, maxItems: 12 },
  categoryId: { type: ["string", "null"] },
  categoryName: {
    type: ["string", "null"],
    description: "Alternative to categoryId: the exact name of one of the user's categories.",
  },
  paymentMethodId: { type: ["string", "null"] },
  paymentMethodName: {
    type: ["string", "null"],
    description: "Alternative to paymentMethodId: the exact name of one of the user's payment methods.",
  },
} as const;

const oneTimePaymentSchema = {
  type: "object",
  properties: {
    id: { type: "string" },
    name: { type: "string" },
    vendor: { type: ["string", "null"] },
    amount: { type: "string", description: "Decimal string in major units." },
    amountMinor: { type: "integer" },
    currency: { type: "string" },
    paidAt: { type: ["string", "null"] },
    notes: { type: ["string", "null"] },
    tags: { type: "array", items: { type: "string" } },
    category: {
      type: ["object", "null"],
      properties: { id: { type: "string" }, name: { type: "string" } },
    },
    paymentMethod: {
      type: ["object", "null"],
      properties: { id: { type: "string" }, name: { type: "string" } },
    },
    createdAt: { type: ["string", "null"] },
    updatedAt: { type: ["string", "null"] },
  },
} as const;

function jsonResponse(description: string, schema: unknown) {
  return { description, content: { "application/json": { schema } } };
}

const errorResponse = {
  description: "Error",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/Error" },
    },
  },
};

const idParameter = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "string" },
  description: "The subscription id.",
};

export function buildOpenApiDocument(baseUrl: string) {
  return {
    openapi: "3.1.0",
    info: {
      title: "Subscriptly Agent API",
      version: "1.0.0",
      description:
        "Let an AI agent manage the API-key owner's Subscriptly subscriptions: list, create, update, archive, cancel and delete subscriptions; record one-time (non-recurring) payments; manage categories and payment methods; read dashboard totals and upcoming renewals. Every call is authenticated with the owner's API key and scoped to their account only. Every change an agent makes is recorded in the account's activity log with the key's name. The same operations are also available over MCP at /mcp.",
    },
    servers: [{ url: baseUrl }],
    security: [{ bearerAuth: [] }],
    paths: {
      "/api/v1/subscriptions": {
        get: {
          operationId: "listSubscriptions",
          summary: "List subscriptions",
          description:
            "List the user's subscriptions with computed next billing dates and monthly/yearly costs.",
          parameters: [
            { name: "search", in: "query", schema: { type: "string" } },
            {
              name: "status",
              in: "query",
              schema: {
                type: "string",
                enum: ["ACTIVE", "TRIAL", "PAUSED", "CANCELLED", "EXPIRED", "ALL"],
              },
            },
            { name: "includeArchived", in: "query", schema: { type: "boolean" } },
          ],
          responses: {
            "200": jsonResponse("The subscriptions.", {
              type: "object",
              properties: {
                subscriptions: { type: "array", items: subscriptionSchema },
                count: { type: "integer" },
              },
            }),
            "401": errorResponse,
            "429": errorResponse,
          },
        },
        post: {
          operationId: "createSubscription",
          summary: "Create a subscription",
          description:
            "Create a subscription. Only name and amount are required; defaults are USD, every 1 MONTH, anchored at nextBillingDate (today if omitted).",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["name", "amount"],
                  properties: subscriptionProperties,
                },
              },
            },
          },
          responses: {
            "201": jsonResponse("The created subscription.", {
              type: "object",
              properties: { subscription: subscriptionSchema },
            }),
            "400": errorResponse,
            "401": errorResponse,
            "429": errorResponse,
          },
        },
      },
      "/api/v1/subscriptions/{id}": {
        get: {
          operationId: "getSubscription",
          summary: "Get a subscription",
          parameters: [idParameter],
          responses: {
            "200": jsonResponse("The subscription.", {
              type: "object",
              properties: { subscription: subscriptionSchema },
            }),
            "401": errorResponse,
            "404": errorResponse,
          },
        },
        patch: {
          operationId: "updateSubscription",
          summary: "Update a subscription",
          description: "Partial update — only the provided fields change.",
          parameters: [idParameter],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { type: "object", properties: subscriptionProperties },
              },
            },
          },
          responses: {
            "200": jsonResponse("The updated subscription.", {
              type: "object",
              properties: { subscription: subscriptionSchema },
            }),
            "400": errorResponse,
            "401": errorResponse,
            "404": errorResponse,
          },
        },
        delete: {
          operationId: "deleteSubscription",
          summary: "Delete a subscription permanently",
          parameters: [idParameter],
          responses: {
            "200": jsonResponse("Deleted.", {
              type: "object",
              properties: { deleted: { type: "boolean" }, id: { type: "string" } },
            }),
            "401": errorResponse,
            "404": errorResponse,
          },
        },
      },
      "/api/v1/subscriptions/{id}/archive": {
        post: {
          operationId: "archiveSubscription",
          summary: "Archive or restore a subscription",
          parameters: [idParameter],
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    archived: {
                      type: "boolean",
                      description: "Defaults to true; pass false to restore.",
                    },
                  },
                },
              },
            },
          },
          responses: {
            "200": jsonResponse("The subscription after archiving.", {
              type: "object",
              properties: {
                subscription: subscriptionSchema,
                archived: { type: "boolean" },
              },
            }),
            "401": errorResponse,
            "404": errorResponse,
          },
        },
      },
      "/api/v1/subscriptions/{id}/cancel": {
        post: {
          operationId: "cancelSubscription",
          summary: "Cancel a subscription",
          parameters: [idParameter],
          responses: {
            "200": jsonResponse("The cancelled subscription.", {
              type: "object",
              properties: {
                subscription: subscriptionSchema,
                status: { type: "string", enum: ["CANCELLED"] },
              },
            }),
            "401": errorResponse,
            "404": errorResponse,
          },
        },
      },
      "/api/v1/categories": {
        get: {
          operationId: "listCategories",
          summary: "List categories",
          responses: {
            "200": jsonResponse("The categories.", {
              type: "object",
              properties: {
                categories: {
                  type: "array",
                  items: { $ref: "#/components/schemas/Category" },
                },
                count: { type: "integer" },
              },
            }),
            "401": errorResponse,
          },
        },
        post: {
          operationId: "createCategory",
          summary: "Create a category",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CategoryInput" },
              },
            },
          },
          responses: {
            "201": jsonResponse("The created category.", {
              type: "object",
              properties: { category: { $ref: "#/components/schemas/Category" } },
            }),
            "400": errorResponse,
            "401": errorResponse,
          },
        },
      },
      "/api/v1/payment-methods": {
        get: {
          operationId: "listPaymentMethods",
          summary: "List payment methods",
          responses: {
            "200": jsonResponse("The payment methods (metadata only).", {
              type: "object",
              properties: {
                paymentMethods: {
                  type: "array",
                  items: { $ref: "#/components/schemas/PaymentMethod" },
                },
                count: { type: "integer" },
              },
            }),
            "401": errorResponse,
          },
        },
        post: {
          operationId: "createPaymentMethod",
          summary: "Create a payment method",
          description:
            "Save payment-method metadata only: a label plus optional brand and last 4 digits. Never send a full card number — Subscriptly does not store one.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/PaymentMethodInput" },
              },
            },
          },
          responses: {
            "201": jsonResponse("The created payment method.", {
              type: "object",
              properties: { paymentMethod: { $ref: "#/components/schemas/PaymentMethod" } },
            }),
            "400": errorResponse,
            "401": errorResponse,
          },
        },
      },
      "/api/v1/payments": {
        get: {
          operationId: "listOneTimePayments",
          summary: "List one-time payments",
          description:
            "List the user's one-time (non-recurring) payments, newest first. Optional month filter in yyyy-mm form.",
          parameters: [
            {
              name: "month",
              in: "query",
              schema: { type: "string", pattern: "^\\d{4}-\\d{2}$" },
              description: "Calendar month, e.g. 2026-10.",
            },
          ],
          responses: {
            "200": jsonResponse("The one-time payments.", {
              type: "object",
              properties: {
                payments: { type: "array", items: oneTimePaymentSchema },
                count: { type: "integer" },
              },
            }),
            "401": errorResponse,
            "429": errorResponse,
          },
        },
        post: {
          operationId: "createOneTimePayment",
          summary: "Create a one-time payment",
          description:
            "Record a one-off charge that is not a subscription (it never renews). Only name and amount are required; defaults are USD and paidAt today.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["name", "amount"],
                  properties: oneTimePaymentProperties,
                },
              },
            },
          },
          responses: {
            "201": jsonResponse("The created one-time payment.", {
              type: "object",
              properties: { payment: oneTimePaymentSchema },
            }),
            "400": errorResponse,
            "401": errorResponse,
            "429": errorResponse,
          },
        },
      },
      "/api/v1/payments/{id}": {
        patch: {
          operationId: "updateOneTimePayment",
          summary: "Update a one-time payment",
          description: "Partial update — only the provided fields change.",
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string" },
              description: "The one-time payment id.",
            },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { type: "object", properties: oneTimePaymentProperties },
              },
            },
          },
          responses: {
            "200": jsonResponse("The updated one-time payment.", {
              type: "object",
              properties: { payment: oneTimePaymentSchema },
            }),
            "400": errorResponse,
            "401": errorResponse,
            "404": errorResponse,
          },
        },
        delete: {
          operationId: "deleteOneTimePayment",
          summary: "Delete a one-time payment permanently",
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string" },
              description: "The one-time payment id.",
            },
          ],
          responses: {
            "200": jsonResponse("Deleted.", {
              type: "object",
              properties: { deleted: { type: "boolean" }, id: { type: "string" } },
            }),
            "401": errorResponse,
            "404": errorResponse,
          },
        },
      },
      "/api/v1/dashboard": {
        get: {
          operationId: "getDashboardSummary",
          summary: "Get the dashboard summary",
          description:
            "Headline totals in the user's preferred currency, counts, and the next upcoming renewals.",
          responses: {
            "200": jsonResponse("The dashboard summary.", {
              $ref: "#/components/schemas/DashboardSummary",
            }),
            "401": errorResponse,
          },
        },
      },
      "/api/v1/renewals": {
        get: {
          operationId: "listUpcomingRenewals",
          summary: "List upcoming renewals",
          parameters: [
            {
              name: "days",
              in: "query",
              schema: { type: "integer", minimum: 1, maximum: 365 },
              description: "Window in days (default 30).",
            },
          ],
          responses: {
            "200": jsonResponse("Renewals in the window, soonest first.", {
              type: "object",
              properties: {
                renewals: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      subscriptionId: { type: "string" },
                      name: { type: "string" },
                      date: { type: "string" },
                      daysUntil: { type: "integer" },
                      amount: { type: "string" },
                      amountMinor: { type: "integer" },
                      currency: { type: "string" },
                    },
                  },
                },
                count: { type: "integer" },
                windowDays: { type: "integer" },
              },
            }),
            "401": errorResponse,
          },
        },
      },
    },
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          description:
            "A Subscriptly API key (starts with subk_). Create one in Settings → AI agents & API keys.",
        },
      },
      schemas: {
        Error: {
          type: "object",
          properties: {
            error: { type: "string" },
            issues: {
              type: "array",
              items: {
                type: "object",
                properties: { path: { type: "string" }, message: { type: "string" } },
              },
            },
          },
        },
        Category: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            color: { type: "string" },
            icon: { type: ["string", "null"] },
            isDefault: { type: "boolean" },
            subscriptionCount: { type: "integer" },
          },
        },
        CategoryInput: {
          type: "object",
          required: ["name"],
          properties: {
            name: { type: "string", maxLength: 60 },
            color: {
              type: "string",
              pattern: "^#[0-9a-fA-F]{6}$",
              description: "Hex color, defaults to #6366f1.",
            },
            icon: { type: ["string", "null"], maxLength: 40 },
          },
        },
        PaymentMethod: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            type: { type: "string", enum: ["CARD", "BANK", "PAYPAL", "OTHER"] },
            brand: { type: ["string", "null"] },
            last4: { type: ["string", "null"] },
            expiryMonth: { type: ["integer", "null"] },
            expiryYear: { type: ["integer", "null"] },
            isDefault: { type: "boolean" },
            subscriptionCount: { type: "integer" },
          },
        },
        PaymentMethodInput: {
          type: "object",
          required: ["name"],
          properties: {
            name: { type: "string", maxLength: 80 },
            type: { type: "string", enum: ["CARD", "BANK", "PAYPAL", "OTHER"] },
            brand: { type: ["string", "null"], maxLength: 40 },
            last4: {
              type: ["string", "null"],
              pattern: "^\\d{4}$",
              description: "Last 4 digits only — never a full card number.",
            },
            expiryMonth: { type: ["integer", "null"], minimum: 1, maximum: 12 },
            expiryYear: { type: ["integer", "null"], minimum: 2024, maximum: 2100 },
            isDefault: { type: "boolean" },
          },
        },
        DashboardSummary: {
          type: "object",
          properties: {
            currency: { type: "string" },
            otherCurrencies: { type: "array", items: { type: "string" } },
            monthlyTotal: { $ref: "#/components/schemas/Money" },
            yearlyTotal: { $ref: "#/components/schemas/Money" },
            dueNext7Days: { $ref: "#/components/schemas/Money" },
            activeCount: { type: "integer" },
            trialCount: { type: "integer" },
            totalCount: { type: "integer" },
            upcomingRenewals: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  subscriptionId: { type: "string" },
                  name: { type: "string" },
                  date: { type: ["string", "null"] },
                  daysUntil: { type: "integer" },
                  amount: { type: "string" },
                  amountMinor: { type: "integer" },
                  currency: { type: "string" },
                },
              },
            },
          },
        },
        Money: {
          type: "object",
          properties: {
            amount: { type: "string", description: "Decimal string in major units." },
            amountMinor: { type: "integer" },
            currency: { type: "string" },
            formatted: { type: "string", example: "$42.50" },
          },
        },
      },
    },
  };
}
