import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle 
} from '@/components/ui';
import { db } from '@/lib/db';
import { 
  calculateTotalBalance, 
  calculateMonthlyIncome, 
  calculateMonthlyExpenses,
  getAvailableSpendingBalance,
  calculateCategorySpending
} from '@/lib/finance';
import { formatCurrency, formatPercent } from '@/lib/utils';
import { subMonths, isSameMonth, parseISO } from 'date-fns';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { PlusCircle, MinusCircle, Wallet, Target } from 'lucide-react';
import { Transaction, Budget, SavingsGoal, Category } from '@/lib/types';

export default function DashboardPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

useEffect(() => {
    const loadData = async () => {
      try {
        // Ambil data secara bersamaan dari Appwrite
        const [txData, budgetData, savingsData, catData] = await Promise.all([
          db.getTransactions(),
          db.getBudgets(),
          db.getSavingsGoals(),
          db.getCategories()
        ]);
        
        // Simpan ke state
        setTransactions(txData);
        setBudgets(budgetData);
        setSavingsGoals(savingsData);
        setCategories(catData);
      } catch (error) {
        console.error("Gagal memuat data Dashboard:", error);
      }
    };
    
    loadData();
  }, []);

  const now = new Date();
  const lastMonth = subMonths(now, 1);

  // Summary Metrics
  const currentBalance = getAvailableSpendingBalance(transactions, savingsGoals);
  
  const incomeThisMonth = calculateMonthlyIncome(transactions, now);
  const incomeLastMonth = calculateMonthlyIncome(transactions, lastMonth);
  const incomeChange = incomeLastMonth === 0 ? 100 : ((incomeThisMonth - incomeLastMonth) / incomeLastMonth) * 100;

  const expensesThisMonth = calculateMonthlyExpenses(transactions, now);
  const expensesLastMonth = calculateMonthlyExpenses(transactions, lastMonth);
  const expensesChange = expensesLastMonth === 0 ? 100 : ((expensesThisMonth - expensesLastMonth) / expensesLastMonth) * 100;

  const savingsThisMonth = incomeThisMonth - expensesThisMonth;
  const savingsRate = incomeThisMonth > 0 ? (savingsThisMonth / incomeThisMonth) * 100 : 0;

  // Chart Data: Expense Breakdown
  const expenseByCategory = categories
    .filter(c => c.type === 'EXPENSE')
    .map(c => {
      const amount = calculateCategorySpending(transactions, c.id, now);
      return { name: c.name, amount, color: c.color };
    })
    .filter(c => c.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  // Chart Data: Last 6 months income vs expense
  const monthlyTrendData = Array.from({ length: 6 }).map((_, i) => {
    const d = subMonths(now, 5 - i);
    return {
      name: d.toLocaleDateString('default', { month: 'short' }),
      income: calculateMonthlyIncome(transactions, d),
      expenses: calculateMonthlyExpenses(transactions, d)
    };
  });

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <div className="flex gap-2">
          <Link to="/transactions?action=add-income" className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 bg-neutral-900 text-neutral-50 hover:bg-neutral-900/90 h-10 px-4 py-2">
            <PlusCircle className="mr-2 h-4 w-4" /> Add Income
          </Link>
          <Link to="/transactions?action=add-expense" className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 border border-neutral-200 bg-white hover:bg-neutral-100 hover:text-neutral-900 h-10 px-4 py-2 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700">
            <MinusCircle className="mr-2 h-4 w-4" /> Add Expense
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Available Balance</CardTitle>
            <Wallet className="h-4 w-4 text-neutral-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(currentBalance)}</div>
            <p className="text-xs text-neutral-500 mt-1">Total unified balance</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Income (This Month)</CardTitle>
            <PlusCircle className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-500">{formatCurrency(incomeThisMonth)}</div>
            <p className="text-xs text-neutral-500 mt-1">
              <span className={incomeChange >= 0 ? "text-emerald-500" : "text-red-500"}>
                {incomeChange >= 0 ? '+' : ''}{incomeChange.toFixed(1)}%
              </span> from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Expenses (This Month)</CardTitle>
            <MinusCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600 dark:text-red-500">{formatCurrency(expensesThisMonth)}</div>
            <p className="text-xs text-neutral-500 mt-1">
              <span className={expensesChange <= 0 ? "text-emerald-500" : "text-red-500"}>
                {expensesChange > 0 ? '+' : ''}{expensesChange.toFixed(1)}%
              </span> from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Savings Rate</CardTitle>
            <Target className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatPercent(savingsRate)}</div>
            <p className="text-xs text-neutral-500 mt-1">Saved {formatCurrency(savingsThisMonth)} this month</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-1 lg:col-span-4">
          <CardHeader>
            <CardTitle>Income vs Expenses (6 Months)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyTrendData} margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tickFormatter={(value) => `Rp ${value / 1000000}M`}
                  />
                  <Tooltip 
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Line type="monotone" dataKey="income" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} name="Income" />
                  <Line type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} name="Expenses" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-1 lg:col-span-3">
          <CardHeader>
            <CardTitle>Expense Breakdown (This Month)</CardTitle>
          </CardHeader>
          <CardContent>
            {expenseByCategory.length > 0 ? (
              <div className="h-[300px] flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expenseByCategory}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="amount"
                    >
                      {expenseByCategory.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute flex flex-col gap-2 p-4 pt-0 h-[300px] overflow-y-auto w-[150px] right-4 justify-center">
                  {expenseByCategory.map((c, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: c.color }} />
                      <span className="truncate" title={c.name}>{c.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-sm text-neutral-500">
                No expenses this month
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Budget Overview</CardTitle>
            <Link to="/budgets" className="text-sm font-medium text-blue-600 hover:underline">View All</Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {budgets.filter(b => b.month === now.getMonth() + 1 && b.year === now.getFullYear()).slice(0, 3).map(budget => {
              const category = categories.find(c => c.id === budget.categoryId);
              if (!category) return null;
              
              const spent = calculateCategorySpending(transactions, budget.categoryId, now);
              const percent = Math.min((spent / budget.amount) * 100, 100);
              
              let statusColor = "bg-emerald-500";
              if (percent >= 100) statusColor = "bg-red-500";
              else if (percent >= 90) statusColor = "bg-orange-500";
              else if (percent >= 75) statusColor = "bg-yellow-500";

              return (
                <div key={budget.id} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: category.color }} />
                      {category.name}
                    </span>
                    <span>{formatCurrency(spent)} / {formatCurrency(budget.amount)}</span>
                  </div>
                  <div className="h-2 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                    <div className={`h-full ${statusColor}`} style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
            {budgets.length === 0 && (
              <div className="text-center py-4 text-sm text-neutral-500">No active budgets this month</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Transactions</CardTitle>
            <Link to="/transactions" className="text-sm font-medium text-blue-600 hover:underline">View All</Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {transactions.slice(0, 5).map(tx => {
              const category = categories.find(c => c.id === tx.categoryId);
              return (
                <div key={tx.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-white" style={{ backgroundColor: category?.color || '#ccc' }}>
                      {/* Would render lucide icon based on category.icon here, using first letter for now */}
                      {category?.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{tx.description}</p>
                      <p className="text-xs text-neutral-500">{new Date(tx.date).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className={`font-semibold ${tx.type === 'INCOME' ? 'text-emerald-600' : ''}`}>
                    {tx.type === 'INCOME' ? '+' : '-'}{formatCurrency(tx.amount)}
                  </div>
                </div>
              );
            })}
            {transactions.length === 0 && (
              <div className="text-center py-4 text-sm text-neutral-500">No recent transactions</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
