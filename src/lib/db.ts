import { v4 as uuidv4 } from 'uuid';
import { Transaction, Category, Budget, SavingsGoal, SavingsContribution } from './types';
import { subDays, subMonths } from 'date-fns';

const STORAGE_KEY = 'finance_data_v1';

interface DatabaseSchema {
  transactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  savingsContributions: SavingsContribution[];
}

const defaultCategories: Category[] = [
  // Income
  { id: 'cat_salary', name: 'Salary', type: 'INCOME', icon: 'Briefcase', color: '#10b981', isDefault: true },
  { id: 'cat_bonus', name: 'Bonus', type: 'INCOME', icon: 'Gift', color: '#3b82f6', isDefault: true },
  { id: 'cat_freelance', name: 'Freelance', type: 'INCOME', icon: 'Laptop', color: '#6366f1', isDefault: true },
  { id: 'cat_gift_inc', name: 'Gift', type: 'INCOME', icon: 'Heart', color: '#ec4899', isDefault: true },
  { id: 'cat_investment', name: 'Investment', type: 'INCOME', icon: 'TrendingUp', color: '#f59e0b', isDefault: true },
  // Expenses
  { id: 'cat_food', name: 'Food', type: 'EXPENSE', icon: 'Utensils', color: '#f43f5e', isDefault: true },
  { id: 'cat_transport', name: 'Transportation', type: 'EXPENSE', icon: 'Car', color: '#8b5cf6', isDefault: true },
  { id: 'cat_shopping', name: 'Shopping', type: 'EXPENSE', icon: 'ShoppingBag', color: '#0ea5e9', isDefault: true },
  { id: 'cat_bills', name: 'Bills', type: 'EXPENSE', icon: 'Receipt', color: '#ef4444', isDefault: true },
  { id: 'cat_entertainment', name: 'Entertainment', type: 'EXPENSE', icon: 'Film', color: '#d946ef', isDefault: true },
  { id: 'cat_health', name: 'Health', type: 'EXPENSE', icon: 'Activity', color: '#14b8a6', isDefault: true },
  { id: 'cat_education', name: 'Education', type: 'EXPENSE', icon: 'Book', color: '#f97316', isDefault: true },
  { id: 'cat_other', name: 'Other', type: 'EXPENSE', icon: 'MoreHorizontal', color: '#64748b', isDefault: true },
];

function generateSeedData(): DatabaseSchema {
  const now = new Date();
  const transactions: Transaction[] = [];
  
  // Create some transactions over the last 3 months
  for (let i = 0; i < 90; i++) {
    const date = subDays(now, i).toISOString();
    
    // Monthly salary
    if (i % 30 === 5) {
      transactions.push({
        id: uuidv4(),
        type: 'INCOME',
        amount: 8000000,
        description: 'Monthly Salary',
        categoryId: 'cat_salary',
        date,
        createdAt: date,
      });
    }

    // Occasional freelance
    if (i % 45 === 10) {
      transactions.push({
        id: uuidv4(),
        type: 'INCOME',
        amount: 1500000,
        description: 'Freelance Project',
        categoryId: 'cat_freelance',
        date,
        createdAt: date,
      });
    }

    // Daily expenses
    transactions.push({
      id: uuidv4(),
      type: 'EXPENSE',
      amount: 25000 + Math.floor(Math.random() * 50000),
      description: 'Lunch',
      categoryId: 'cat_food',
      date,
      createdAt: date,
    });
    
    // Coffee every few days
    if (i % 3 === 0) {
      transactions.push({
        id: uuidv4(),
        type: 'EXPENSE',
        amount: 35000,
        description: 'Coffee',
        categoryId: 'cat_food',
        date,
        createdAt: date,
      });
    }

    // Weekly transport
    if (i % 7 === 0) {
      transactions.push({
        id: uuidv4(),
        type: 'EXPENSE',
        amount: 100000 + Math.floor(Math.random() * 50000),
        description: 'Gasoline',
        categoryId: 'cat_transport',
        date,
        createdAt: date,
      });
    }

    // Monthly bills
    if (i % 30 === 1) {
      transactions.push({
        id: uuidv4(),
        type: 'EXPENSE',
        amount: 1500000,
        description: 'Kost',
        categoryId: 'cat_bills',
        date,
        createdAt: date,
      });
      transactions.push({
        id: uuidv4(),
        type: 'EXPENSE',
        amount: 350000,
        description: 'Internet',
        categoryId: 'cat_bills',
        date,
        createdAt: date,
      });
      transactions.push({
        id: uuidv4(),
        type: 'EXPENSE',
        amount: 250000,
        description: 'Electricity',
        categoryId: 'cat_bills',
        date,
        createdAt: date,
      });
    }
  }

  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const budgets: Budget[] = [
    {
      id: uuidv4(),
      categoryId: 'cat_food',
      amount: 2000000,
      month: currentMonth,
      year: currentYear,
      createdAt: now.toISOString()
    },
    {
      id: uuidv4(),
      categoryId: 'cat_transport',
      amount: 600000,
      month: currentMonth,
      year: currentYear,
      createdAt: now.toISOString()
    }
  ];

  const savingsGoals: SavingsGoal[] = [
    {
      id: 'goal_emergency',
      name: 'Emergency Fund',
      targetAmount: 15000000,
      currentAmount: 6000000,
      createdAt: subMonths(now, 2).toISOString(),
    },
    {
      id: 'goal_laptop',
      name: 'New Laptop',
      targetAmount: 25000000,
      currentAmount: 12000000,
      createdAt: subMonths(now, 4).toISOString(),
    }
  ];

  return {
    categories: defaultCategories,
    transactions,
    budgets,
    savingsGoals,
    savingsContributions: []
  };
}

class Database {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.loadData();
  }

  private loadData(): DatabaseSchema {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error('Failed to load DB from localStorage', e);
    }
    const seed = generateSeedData();
    this.saveData(seed);
    return seed;
  }

  private saveData(data: DatabaseSchema) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      this.data = data;
      window.dispatchEvent(new Event('finance_db_updated'));
    } catch (e) {
      console.error('Failed to save DB to localStorage', e);
    }
  }

  public subscribe(listener: () => void) {
    window.addEventListener('finance_db_updated', listener);
    return () => window.removeEventListener('finance_db_updated', listener);
  }

  // Categories
  getCategories() {
    return this.data.categories;
  }
  
  addCategory(category: Omit<Category, 'id' | 'isDefault'>) {
    const newCat = { ...category, id: uuidv4(), isDefault: false };
    this.saveData({ ...this.data, categories: [...this.data.categories, newCat] });
    return newCat;
  }

  updateCategory(id: string, updates: Partial<Category>) {
    const updated = this.data.categories.map(c => c.id === id ? { ...c, ...updates } : c);
    this.saveData({ ...this.data, categories: updated });
  }

  deleteCategory(id: string) {
    // Cannot delete if used
    const isUsed = this.data.transactions.some(t => t.categoryId === id);
    if (isUsed) throw new Error('Category is in use');
    const updated = this.data.categories.filter(c => c.id !== id);
    this.saveData({ ...this.data, categories: updated });
  }

  // Transactions
  getTransactions() {
    return this.data.transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  addTransaction(transaction: Omit<Transaction, 'id' | 'createdAt'>) {
    const newTx = { ...transaction, id: uuidv4(), createdAt: new Date().toISOString() };
    this.saveData({ ...this.data, transactions: [newTx, ...this.data.transactions] });
    return newTx;
  }

  updateTransaction(id: string, updates: Partial<Transaction>) {
    const updated = this.data.transactions.map(t => t.id === id ? { ...t, ...updates } : t);
    this.saveData({ ...this.data, transactions: updated });
  }

  deleteTransaction(id: string) {
    const updated = this.data.transactions.filter(t => t.id !== id);
    this.saveData({ ...this.data, transactions: updated });
  }

  // Budgets
  getBudgets() {
    return this.data.budgets;
  }

  addBudget(budget: Omit<Budget, 'id' | 'createdAt'>) {
    const newBudget = { ...budget, id: uuidv4(), createdAt: new Date().toISOString() };
    this.saveData({ ...this.data, budgets: [...this.data.budgets, newBudget] });
    return newBudget;
  }

  updateBudget(id: string, updates: Partial<Budget>) {
    const updated = this.data.budgets.map(b => b.id === id ? { ...b, ...updates } : b);
    this.saveData({ ...this.data, budgets: updated });
  }

  deleteBudget(id: string) {
    const updated = this.data.budgets.filter(b => b.id !== id);
    this.saveData({ ...this.data, budgets: updated });
  }

  // Savings Goals
  getSavingsGoals() {
    return this.data.savingsGoals;
  }

  addSavingsGoal(goal: Omit<SavingsGoal, 'id' | 'currentAmount' | 'createdAt'>) {
    const newGoal = { ...goal, id: uuidv4(), currentAmount: 0, createdAt: new Date().toISOString() };
    this.saveData({ ...this.data, savingsGoals: [...this.data.savingsGoals, newGoal] });
    return newGoal;
  }

  updateSavingsGoal(id: string, updates: Partial<SavingsGoal>) {
    const updated = this.data.savingsGoals.map(g => g.id === id ? { ...g, ...updates } : g);
    this.saveData({ ...this.data, savingsGoals: updated });
  }

  deleteSavingsGoal(id: string) {
    const updated = this.data.savingsGoals.filter(g => g.id !== id);
    this.saveData({ ...this.data, savingsGoals: updated });
  }

  addSavingsContribution(goalId: string, amount: number, type: 'DEPOSIT' | 'WITHDRAWAL') {
    const goal = this.data.savingsGoals.find(g => g.id === goalId);
    if (!goal) throw new Error('Goal not found');
    
    const newAmount = type === 'DEPOSIT' ? goal.currentAmount + amount : goal.currentAmount - amount;
    
    this.updateSavingsGoal(goalId, { currentAmount: newAmount });
    
    const contrib: SavingsContribution = {
      id: uuidv4(),
      goalId,
      amount,
      type,
      date: new Date().toISOString()
    };
    this.saveData({ ...this.data, savingsContributions: [...this.data.savingsContributions, contrib] });
  }
}

export const db = new Database();
