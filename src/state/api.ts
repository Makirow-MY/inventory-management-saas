import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { neon } from '@neondatabase/serverless';
import { v4 as uuidv4 } from 'uuid';
import { faker } from '@faker-js/faker';
import { toast } from 'react-toastify';

const sql = neon(
'postgresql://neondb_owner:npg_hncaMIA3i9oW@ep-restless-wave-aeqsaj4z-pooler.c-2.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require'
);
export interface Product {
  productId: string;
  name: string;
  price: number;
  rating?: number;
  stockQuantity: number;
  description: string;
}

export interface NewProduct {
  name: string;
  price: number;
  rating?: number;
  stockQuantity: number;
  description: string;
}

export interface SalesSummary {
  salesSummaryId: string;
  totalValue: number;
  changePercentage?: number;
  date: string;
  period: string;
}

export interface PurchaseSummary {
  purchaseSummaryId: string;
  totalPurchased: number;
  changePercentage?: number;
  date: string;
  period: string;
}

export interface ExpenseSummary {
  expenseSummaryId: string;
  totalExpenses: number;
  date: string;
  period: string;
}

export interface ExpenseByCategorySummary {
  expenseByCategoryId: string;
  expenseSummaryId: string;
  category: string;
  amount: string;
  date: string;
  notes: string;
}

export interface User {
  userId: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface Supplier {
  supplierId: string;
  name: string;
  contactEmail: string;
  createdAt: string;
}

export interface DashboardMetrics {
  popularProducts: Product[];
  salesSummary: SalesSummary[];
  purchaseSummary: PurchaseSummary[];
  expenseSummary: ExpenseSummary[];
  expenseByCategorySummary: ExpenseByCategorySummary[];
}

const NUMBER_OF_RECORDS = 15;

async function seedDatabase() {
  try {
    console.log('Starting database seeding...');

    // 1. Users (independent)
    console.log('→ Seeding Users...');
    for (let i = 0; i < NUMBER_OF_RECORDS; i++) {
      const userId = uuidv4();
      await sql`
        INSERT INTO "Users" ("userId", "name", "email", "createdAt")
        VALUES (
          ${userId},
          ${faker.person.fullName()},
          ${faker.internet.email().toLowerCase()},
          ${faker.date.past({ years: 2 }).toISOString()}
        )
        ON CONFLICT ("userId") DO NOTHING;
      `;
    }

    // 2. Suppliers (independent)
    console.log('→ Seeding Suppliers...');
    for (let i = 0; i < NUMBER_OF_RECORDS; i++) {
      await sql`
        INSERT INTO "Suppliers" ("supplierId", "name", "contactEmail", "createdAt")
        VALUES (
          ${uuidv4()},
          ${faker.company.name()},
          ${faker.internet.email().toLowerCase()},
          ${faker.date.past({ years: 1, refDate: new Date() }).toISOString()}
        )
        ON CONFLICT ("supplierId") DO NOTHING;
      `;
    }

    // 3. Products (needs supplierId)
    console.log('→ Seeding Products...');
    const suppliers = await sql`SELECT "supplierId" FROM "Suppliers" LIMIT ${NUMBER_OF_RECORDS * 2}`;
    const supplierIds = suppliers.map((r: any) => r.supplierId);

    for (let i = 0; i < NUMBER_OF_RECORDS; i++) {
      const randomSupplierId = faker.helpers.arrayElement(supplierIds);

      await sql`
        INSERT INTO "Products" (
          "productId", "name", "price", "rating", "stockQuantity", "description"
        )
        VALUES (
          ${uuidv4()},
          ${faker.commerce.productName()},
          ${Number(faker.commerce.price({ min: 15, max: 899, dec: 2 }))},
          ${faker.number.float({ min: 3.1, max: 5.0, fractionDigits: 2 })},
          ${faker.number.int({ min: 3, max: 120 })},
          ${faker.commerce.productDescription()}
        )
        ON CONFLICT ("productId") DO NOTHING;
      `;
    }

    // 4. SalesSummary (can be independent or link to period logic)
    console.log('→ Seeding SalesSummary...');
    for (let i = 0; i < 30; i++) { // usually more records for time series
      const date = faker.date.recent({ days: 90 * (i + 1) }).toISOString().split('T')[0];

      await sql`
        INSERT INTO "SalesSummary" (
          "salesSummaryId", "totalValue", "changePercentage", "date", "period"
        )
        VALUES (
          ${uuidv4()},
          ${Number(faker.finance.amount({ min: 2500, max: 48000, dec: 2 }))},
          ${faker.number.float({ min: -25, max: 45, fractionDigits: 1 })},
          ${date},
          ${i % 7 === 0 ? 'weekly' : 'daily'}
        )
        ON CONFLICT ("salesSummaryId") DO NOTHING;
      `;
    }

    // 5. PurchaseSummary – similar to sales
    console.log('→ Seeding PurchaseSummary...');
    for (let i = 0; i < 25; i++) {
      const date = faker.date.recent({ days: 100 * (i + 1) }).toISOString().split('T')[0];

      await sql`
        INSERT INTO "PurchaseSummary" (
          "purchaseSummaryId", "totalPurchased", "changePercentage", "date", "period"
        )
        VALUES (
          ${uuidv4()},
          ${Number(faker.finance.amount({ min: 1800, max: 42000, dec: 2 }))},
          ${faker.number.float({ min: -30, max: 50, fractionDigits: 1 })},
          ${date},
          ${i % 5 === 0 ? 'weekly' : 'daily'}
        )
        ON CONFLICT ("purchaseSummaryId") DO NOTHING;
      `;
    }

    // 6. ExpenseSummary
    console.log('→ Seeding ExpenseSummary...');
    for (let i = 0; i < NUMBER_OF_RECORDS; i++) {
      const date = faker.date.recent({ days: 40 * (i + 1) }).toISOString().split('T')[0];

      await sql`
        INSERT INTO "ExpenseSummary" ("expenseSummaryId", "totalExpenses", "date", "period")
        VALUES (
          ${uuidv4()},
          ${Number(faker.finance.amount({ min: 800, max: 12500, dec: 2 }))},
          ${date},
          ${i % 4 === 0 ? 'monthly' : 'weekly'}
        )
        ON CONFLICT ("expenseSummaryId") DO NOTHING;
      `;
    }

    // 7. ExpenseByCategory – needs expenseSummaryId
    console.log('→ Seeding ExpenseByCategory...');
    const expenseSummaries = await sql`SELECT "expenseSummaryId" FROM "ExpenseSummary"`;
    const expenseIds = expenseSummaries.map((r: any) => r.expenseSummaryId);

    const categories = [
      'Office Supplies', 'Marketing', 'Rent', 'Salaries', 'Software', 'Travel',
      'Equipment', 'Utilities', 'Insurance', 'Advertising', 'Shipping'
    ];

    for (let i = 0; i < 45; i++) { // more records - many categories per summary
      const randomExpenseId = faker.helpers.arrayElement(expenseIds);

      await sql`
        INSERT INTO "ExpenseByCategory" (
          "expenseByCategoryId", "expenseSummaryId", "category", "amount", "date", "notes"
        )
        VALUES (
          ${uuidv4()},
          ${randomExpenseId},
          ${faker.helpers.arrayElement(categories)},
          ${Number(faker.finance.amount({ min: 40, max: 4800, dec: 2 }))},
          ${faker.date.recent({ days: 90 }).toISOString().split('T')[0]},
          ${faker.lorem.sentence({ min: 4, max: 12 })}
        )
        ON CONFLICT ("expenseByCategoryId") DO NOTHING;
      `;
    }

    console.log('Database seeding completed successfully! ✓');
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}



export const api = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({ baseUrl: "/" }), // Base URL not used for Neon queries
  tagTypes: ["DashboardMetrics", "Products", "Users", "Expenses"],
  endpoints: (build) => ({
    getDashboardMetrics: build.query<DashboardMetrics, void>({
      async queryFn() {
        try {
          // Fetch popular products (top 5 by stockQuantity for simplicity)
          const popularProducts = await sql`
            SELECT "productId", "name", "price", "rating", "stockQuantity", "description"
            FROM "Products"
            ORDER BY "stockQuantity" DESC
            LIMIT 5
          `;
          
          // Fetch sales summary
          const salesSummary = await sql`
            SELECT "salesSummaryId", "totalValue", "changePercentage", "date", "period"
            FROM "SalesSummary"
            ORDER BY "date" DESC
            LIMIT 30
          `;
          
          // Fetch purchase summary
          const purchaseSummary = await sql`
            SELECT "purchaseSummaryId", "totalPurchased", "changePercentage", "date", "period"
            FROM "PurchaseSummary"
            ORDER BY "date" DESC
            LIMIT 30
          `;
          
          // Fetch expense summary
          const expenseSummary = await sql`
            SELECT "expenseSummaryId", "totalExpenses", "date", "period"
            FROM "ExpenseSummary"
            ORDER BY "date" DESC
            LIMIT 1
          `;
          
          // Fetch expense by category
          const expenseByCategorySummary = await sql`
            SELECT "expenseByCategoryId", "expenseSummaryId", "category", "amount", "date", "notes"
            FROM "ExpenseByCategory"
            ORDER BY "date" DESC
            LIMIT 30
          `;

          return {
            data: {
              popularProducts,
              salesSummary,
              purchaseSummary,
              expenseSummary,
              expenseByCategorySummary,
            },
          };
        } catch (error) {
          console.error('Error fetching dashboard metrics:', error);
          toast.error('Failed to fetch dashboard metrics: ' + (error instanceof Error ? error.message : 'Unknown error'));
          return { error: { status: 'CUSTOM_ERROR', error: (error instanceof Error ? error.message : 'Unknown error') } };
        }
      },
      providesTags: ["DashboardMetrics"],
    }),
    getProducts: build.query<Product[], string | void>({
      async queryFn(search) {
        try {
          const query = search
            ? sql`
                SELECT "productId", "name", "price", "rating", "stockQuantity", "description"
                FROM "Products"
                WHERE "name" ILIKE ${`%${search}%`}
              `
            : sql`
                SELECT "productId", "name", "price", "rating", "stockQuantity", "description"
                FROM "Products"
              `;
          
          const products = await query;
          return { data: products };
        } catch (error) {
          console.error('Error fetching products:', error);
          toast.error('Failed to fetch products: ' + (error instanceof Error ? error.message : 'Unknown error'));
          return { error: { status: 'CUSTOM_ERROR', error: (error instanceof Error ? error.message : 'Unknown error') } };
        }
      },
      providesTags: ["Products"],
    }),
    createProduct: build.mutation<Product, NewProduct>({
      async queryFn(newProduct) {
        try {
          const productId = uuidv4();
          const description = newProduct.description || faker.commerce.productDescription();
          
          const [product] = await sql`
            INSERT INTO "Products" ("productId", "name", "price", "rating", "stockQuantity", "description")
            VALUES (${productId}, ${newProduct.name}, ${newProduct.price}, ${newProduct.rating || null}, ${newProduct.stockQuantity}, ${description})
            RETURNING "productId", "name", "price", "rating", "stockQuantity", "description"
          `;
          
          return { data: product };
        } catch (error) {
          console.error('Error creating product:', error);
          toast.error('Failed to create product: ' + (error instanceof Error ? error.message : 'Unknown error'));
          return { error: { status: 'CUSTOM_ERROR', error: (error instanceof Error ? error.message : 'Unknown error') } };
        }
      },
      invalidatesTags: ["Products"],
    }),
    getUsers: build.query<User[], void>({
      async queryFn() {
        try {
          const users = await sql`
            SELECT "userId", "name", "email", "createdAt"
            FROM "Users"
          `;
          return { data: users };
        } catch (error) {
          console.error('Error fetching users:', error);
          toast.error('Failed to fetch users: ' + (error instanceof Error ? error.message : 'Unknown error'));
          return { error: { status: 'CUSTOM_ERROR', error: (error instanceof Error ? error.message : 'Unknown error') } };
        }
      },
      providesTags: ["Users"],
    }),
    getExpensesByCategory: build.query<ExpenseByCategorySummary[], void>({
      async queryFn() {
        try {
          const expenses = await sql`
            SELECT "expenseByCategoryId", "expenseSummaryId", "category", "amount", "date", "notes"
            FROM "ExpenseByCategory"
          `;
          return { data: expenses };
        } catch (error) {
          console.error('Error fetching expenses by category:', error);
          toast.error('Failed to fetch expenses by category: ' + (error instanceof Error ? error.message : 'Unknown error'));
          return { error: { status: 'CUSTOM_ERROR', error: (error instanceof Error ? error.message : 'Unknown error') } };
        }
      },
      providesTags: ["Expenses"],
    }),
  }),
});

export const {
  useGetDashboardMetricsQuery,
  useGetProductsQuery,
  useCreateProductMutation,
  useGetUsersQuery,
  useGetExpensesByCategoryQuery,
} = api;

//seedDatabase();