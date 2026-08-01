// src/lib/appwrite.ts
import { Client, Databases, Account } from 'appwrite';

const client = new Client()
    .setEndpoint(import.meta.env.VITE_APPWRITE_ENDPOINT)
    .setProject(import.meta.env.VITE_APPWRITE_PROJECT_ID);

export const databases = new Databases(client);
export const account = new Account(client);

export const APPWRITE_CONFIG = {
  databaseId: import.meta.env.VITE_APPWRITE_DATABASE_ID,
  collections: {
    categories: import.meta.env.VITE_APPWRITE_COLLECTION_CATEGORIES,
    transactions: import.meta.env.VITE_APPWRITE_COLLECTION_TRANSACTIONS,
    budgets: import.meta.env.VITE_APPWRITE_COLLECTION_BUDGETS,
    savingsGoals: import.meta.env.VITE_APPWRITE_COLLECTION_SAVINGS_GOALS,
    savingsContributions: import.meta.env.VITE_APPWRITE_COLLECTION_SAVINGS_CONTRIBUTIONS,
  }
};