/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APPWRITE_ENDPOINT: string
  readonly VITE_APPWRITE_PROJECT_ID: string
  readonly VITE_APPWRITE_DATABASE_ID: string
  readonly VITE_APPWRITE_COLLECTION_CATEGORIES: string
  readonly VITE_APPWRITE_COLLECTION_TRANSACTIONS: string
  readonly VITE_APPWRITE_COLLECTION_BUDGETS: string
  readonly VITE_APPWRITE_COLLECTION_SAVINGS_GOALS: string
  readonly VITE_APPWRITE_COLLECTION_SAVINGS_CONTRIBUTIONS: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}