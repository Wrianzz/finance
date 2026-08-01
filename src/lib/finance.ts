import { Transaction, Category, Budget, SavingsGoal } from './types';
import { isSameMonth, parseISO } from 'date-fns';

export function calculateTotalBalance(transactions: Transaction[]) {
  return transactions.reduce((acc, t) => {
    return t.type === 'INCOME' ? acc + t.amount : acc - t.amount;
  }, 0);
}

export function calculateMonthlyIncome(transactions: Transaction[], date: Date) {
  return transactions
    .filter(t => t.type === 'INCOME' && isSameMonth(parseISO(t.date), date))
    .reduce((acc, t) => acc + t.amount, 0);
}

export function calculateMonthlyExpenses(transactions: Transaction[], date: Date) {
  return transactions
    .filter(t => t.type === 'EXPENSE' && isSameMonth(parseISO(t.date), date))
    .reduce((acc, t) => acc + t.amount, 0);
}

export function calculateTotalSavingsAllocated(goals: SavingsGoal[]) {
  return goals.reduce((acc, g) => acc + g.currentAmount, 0);
}

export function getAvailableSpendingBalance(transactions: Transaction[], goals: SavingsGoal[]) {
  const totalBalance = calculateTotalBalance(transactions);
  const allocated = calculateTotalSavingsAllocated(goals);
  return totalBalance - allocated;
}

export function calculateCategorySpending(transactions: Transaction[], categoryId: string, date: Date) {
  return transactions
    .filter(t => t.categoryId === categoryId && t.type === 'EXPENSE' && isSameMonth(parseISO(t.date), date))
    .reduce((acc, t) => acc + t.amount, 0);
}
