// src/lib/db.ts
import { ID, Query } from 'appwrite';
import { databases, APPWRITE_CONFIG, account } from './appwrite';
import { Transaction, Category, Budget, SavingsGoal, SavingsContribution } from './types';

class DatabaseService {
  // Helper untuk mendapatkan ID user yang sedang aktif
  private async getUserId(): Promise<string> {
    try {
      const user = await account.get();
      return user.$id;
    } catch (e) {
      throw new Error('User tidak terautentikasi. Silakan login terlebih dahulu.');
    }
  }

  // ==========================================
  // CATEGORIES
  // ==========================================
  async getCategories(): Promise<Category[]> {
    const userId = await this.getUserId();
    const response = await databases.listDocuments(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.categories,
      [Query.equal('userId', userId)]
    );
    return response.documents.map(doc => ({
      id: doc.$id,
      name: doc.name,
      type: doc.type,
      icon: doc.icon,
      color: doc.color,
      isDefault: doc.isDefault || false
    }));
  }

  async addCategory(category: Omit<Category, 'id' | 'isDefault'>): Promise<Category> {
    const userId = await this.getUserId();
    const doc = await databases.createDocument(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.categories,
      ID.unique(),
      { 
        name: category.name,
        type: category.type,
        icon: category.icon,
        color: category.color,
        userId: userId 
      }
    );
    return {
      id: doc.$id,
      name: doc.name,
      type: doc.type,
      icon: doc.icon,
      color: doc.color,
      isDefault: false
    };
  }

  async updateCategory(id: string, updates: Partial<Category>): Promise<void> {
    await databases.updateDocument(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.categories,
      id,
      updates
    );
  }

  async deleteCategory(id: string): Promise<void> {
    // Validasi apakah kategori sedang digunakan di transaksi
    const userId = await this.getUserId();
    const checkUsage = await databases.listDocuments(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.transactions,
      [Query.equal('userId', userId), Query.equal('categoryId', id), Query.limit(1)]
    );

    if (checkUsage.total > 0) {
      throw new Error('Kategori tidak bisa dihapus karena masih digunakan dalam transaksi.');
    }

    await databases.deleteDocument(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.categories,
      id
    );
  }

  // ==========================================
  // TRANSACTIONS
  // ==========================================
  async getTransactions(): Promise<Transaction[]> {
    const userId = await this.getUserId();
    const response = await databases.listDocuments(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.transactions,
      [
        Query.equal('userId', userId),
        Query.orderDesc('date') // Urutkan berdasarkan tanggal terbaru
      ]
    );
    return response.documents.map(doc => ({
      id: doc.$id,
      type: doc.type,
      amount: doc.amount,
      description: doc.description,
      categoryId: doc.categoryId,
      date: doc.date,
      notes: doc.notes,
      createdAt: doc.$createdAt
    }));
  }

  async addTransaction(transaction: Omit<Transaction, 'id' | 'createdAt'>): Promise<Transaction> {
    const userId = await this.getUserId();
    const doc = await databases.createDocument(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.transactions,
      ID.unique(),
      { ...transaction, userId }
    );
    return {
      id: doc.$id,
      type: doc.type,
      amount: doc.amount,
      description: doc.description,
      categoryId: doc.categoryId,
      date: doc.date,
      notes: doc.notes,
      createdAt: doc.$createdAt
    };
  }

  async updateTransaction(id: string, updates: Partial<Transaction>): Promise<void> {
    await databases.updateDocument(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.transactions,
      id,
      updates
    );
  }

  async deleteTransaction(id: string): Promise<void> {
    await databases.deleteDocument(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.transactions,
      id
    );
  }

  // ==========================================
  // BUDGETS
  // ==========================================
  async getBudgets(): Promise<Budget[]> {
    const userId = await this.getUserId();
    const response = await databases.listDocuments(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.budgets,
      [Query.equal('userId', userId)]
    );
    return response.documents.map(doc => ({
      id: doc.$id,
      categoryId: doc.categoryId,
      amount: doc.amount,
      month: doc.month,
      year: doc.year,
      createdAt: doc.$createdAt
    }));
  }

  async addBudget(budget: Omit<Budget, 'id' | 'createdAt'>): Promise<Budget> {
    const userId = await this.getUserId();
    const doc = await databases.createDocument(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.budgets,
      ID.unique(),
      { ...budget, userId }
    );
    return {
      id: doc.$id,
      categoryId: doc.categoryId,
      amount: doc.amount,
      month: doc.month,
      year: doc.year,
      createdAt: doc.$createdAt
    };
  }

  async updateBudget(id: string, updates: Partial<Budget>): Promise<void> {
    await databases.updateDocument(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.budgets,
      id,
      updates
    );
  }

  async deleteBudget(id: string): Promise<void> {
    await databases.deleteDocument(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.budgets,
      id
    );
  }

  // ==========================================
  // SAVINGS GOALS
  // ==========================================
  async getSavingsGoals(): Promise<SavingsGoal[]> {
    const userId = await this.getUserId();
    const response = await databases.listDocuments(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.savingsGoals,
      [Query.equal('userId', userId)]
    );
    return response.documents.map(doc => ({
      id: doc.$id,
      name: doc.name,
      targetAmount: doc.targetAmount,
      currentAmount: doc.currentAmount,
      targetDate: doc.targetDate,
      description: doc.description,
      createdAt: doc.$createdAt
    }));
  }

  async addSavingsGoal(goal: Omit<SavingsGoal, 'id' | 'currentAmount' | 'createdAt'>): Promise<SavingsGoal> {
    const userId = await this.getUserId();
    const doc = await databases.createDocument(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.savingsGoals,
      ID.unique(),
      { ...goal, currentAmount: 0, userId }
    );
    return {
      id: doc.$id,
      name: doc.name,
      targetAmount: doc.targetAmount,
      currentAmount: 0,
      targetDate: doc.targetDate,
      description: doc.description,
      createdAt: doc.$createdAt
    };
  }

  async updateSavingsGoal(id: string, updates: Partial<SavingsGoal>): Promise<void> {
    await databases.updateDocument(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.savingsGoals,
      id,
      updates
    );
  }

  async deleteSavingsGoal(id: string): Promise<void> {
    await databases.deleteDocument(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.savingsGoals,
      id
    );
  }

  async addSavingsContribution(goalId: string, amount: number, type: 'DEPOSIT' | 'WITHDRAWAL', currentGoalAmount: number): Promise<void> {
    const userId = await this.getUserId();
    
    // 1. Kalkulasi nilai terbaru tabungan
    const newAmount = type === 'DEPOSIT' ? currentGoalAmount + amount : currentGoalAmount - amount;
    
    // 2. Update dokumen target tabungan
    await this.updateSavingsGoal(goalId, { currentAmount: newAmount });
    
    // 3. Catat kontribusi log ke Appwrite
    await databases.createDocument(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.savingsContributions,
      ID.unique(),
      {
        goalId,
        amount,
        type,
        date: new Date().toISOString(),
        userId
      }
    );
  }
}

export const db = new DatabaseService();