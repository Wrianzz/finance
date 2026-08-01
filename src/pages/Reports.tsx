import { useState, useEffect } from 'react';
import { 
  Card, CardContent, CardHeader, CardTitle, 
  Select
} from '@/components/ui';
import { db } from '@/lib/db';
import { formatCurrency, formatPercent } from '@/lib/utils';
import { calculateTotalBalance, calculateMonthlyIncome, calculateMonthlyExpenses, calculateCategorySpending } from '@/lib/finance';
import { Transaction, Category } from '@/lib/types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell
} from 'recharts';
import { subMonths, isSameMonth, parseISO } from 'date-fns';
import { Info } from 'lucide-react';

export default function ReportsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [timeRange, setTimeRange] = useState('6');
  
  const now = new Date();

  useEffect(() => {
    const loadData = async () => {
      const txData = await db.getTransactions();
      const catData = await db.getCategories();
      
      setTransactions(txData);
      setCategories(catData);
    };
    
    loadData();
  }, []);

  const monthsToAnalyze = parseInt(timeRange);

  // Generate trend data
  const trendData = Array.from({ length: monthsToAnalyze }).map((_, i) => {
    const d = subMonths(now, (monthsToAnalyze - 1) - i);
    return {
      name: d.toLocaleDateString('default', { month: 'short' }),
      date: d,
      income: calculateMonthlyIncome(transactions, d),
      expenses: calculateMonthlyExpenses(transactions, d),
    };
  });

  const totalIncome = trendData.reduce((acc, curr) => acc + curr.income, 0);
  const totalExpenses = trendData.reduce((acc, curr) => acc + curr.expenses, 0);
  const totalSavings = totalIncome - totalExpenses;
  const avgSavingsRate = totalIncome > 0 ? totalSavings / totalIncome : 0;
  
  const daysInPeriod = monthsToAnalyze * 30; // Approximation
  const avgDailySpending = totalExpenses / daysInPeriod;

  // Filter transactions for the selected period
  const cutoffDate = subMonths(now, monthsToAnalyze);
  const periodTransactions = transactions.filter(t => new Date(t.date) >= cutoffDate);

  // Top spending categories in period
  const expenseCategories = categories.filter(c => c.type === 'EXPENSE');
  const categorySpending = expenseCategories.map(cat => {
    const amount = periodTransactions
      .filter(t => t.categoryId === cat.id && t.type === 'EXPENSE')
      .reduce((sum, t) => sum + t.amount, 0);
    return { ...cat, amount };
  }).filter(c => c.amount > 0).sort((a, b) => b.amount - a.amount);

  const topCategory = categorySpending[0];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Reports & Analytics</h1>
        <Select 
          value={timeRange} 
          onChange={(e) => setTimeRange(e.target.value)}
          className="w-full sm:w-48"
        >
          <option value="3">Last 3 Months</option>
          <option value="6">Last 6 Months</option>
          <option value="12">Last 12 Months</option>
        </Select>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-neutral-500">Total Income</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-500">{formatCurrency(totalIncome)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-neutral-500">Total Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600 dark:text-red-500">{formatCurrency(totalExpenses)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-neutral-500">Net Savings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalSavings)}</div>
            <p className="text-xs text-neutral-500 mt-1">{formatPercent(avgSavingsRate * 100)} savings rate</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-neutral-500">Avg Daily Spending</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(avgDailySpending)}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="col-span-full">
          <CardHeader>
            <CardTitle>Income vs Expense Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[350px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendData} margin={{ top: 10, right: 10, left: 20, bottom: 0 }}>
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
                  <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Spending by Category</CardTitle>
          </CardHeader>
          <CardContent>
            {categorySpending.length > 0 ? (
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categorySpending}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={2}
                      dataKey="amount"
                    >
                      {categorySpending.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-neutral-500">No data available</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {categorySpending.slice(0, 5).map((cat, idx) => (
                <div key={cat.id} className="flex items-center">
                  <div className="w-8 font-medium text-neutral-400">{idx + 1}.</div>
                  <div className="flex-1 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                      <span className="font-medium">{cat.name}</span>
                    </div>
                    <span className="font-semibold">{formatCurrency(cat.amount)}</span>
                  </div>
                </div>
              ))}
              {categorySpending.length === 0 && (
                <div className="text-center text-neutral-500">No data available</div>
              )}
            </div>
            
            {topCategory && (
              <div className="mt-8 bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300 p-4 rounded-xl flex gap-3">
                <Info className="h-5 w-5 shrink-0" />
                <p className="text-sm">
                  <strong>{topCategory.name}</strong> is your largest expense category over the last {monthsToAnalyze} months, accounting for <strong>{formatPercent(topCategory.amount / totalExpenses * 100)}</strong> of all spending.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
