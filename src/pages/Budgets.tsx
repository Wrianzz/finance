import { useState, useEffect } from 'react';
import { 
  Card, CardContent, CardHeader, CardTitle, 
  Button, Input, Select, Dialog, Label 
} from '@/components/ui';
import { db } from '@/lib/db';
import { formatCurrency, formatPercent } from '@/lib/utils';
import { calculateCategorySpending } from '@/lib/finance';
import { Budget, Category, Transaction } from '@/lib/types';
import { Plus, Trash2, AlertTriangle, CheckCircle2, Info, Wallet } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

const budgetSchema = z.object({
  categoryId: z.string().min(1, 'Category is required'),
  amount: z.number().min(1, 'Amount must be greater than 0'),
});

type BudgetFormValues = z.infer<typeof budgetSchema>;

export default function BudgetsPage() {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetSchema),
    defaultValues: { amount: 0, categoryId: '' }
  });

  const amountValue = watch('amount'); // (sesuaikan nama field-nya jika di schema memakai 'amount' atau 'limit')

  // 3. Helper formatRupiah
  const formatRupiah = (value: string) => {
    const numberString = value.replace(/[^,\d]/g, '').toString();
    const split = numberString.split(',');
    const sisa = split[0].length % 3;
    let rupiah = split[0].substr(0, sisa);
    const ribuan = split[0].substr(sisa).match(/\d{3}/gi);

    if (ribuan) {
      const separator = sisa ? '.' : '';
      rupiah += separator + ribuan.join('.');
    }
    return split[1] !== undefined ? rupiah + ',' + split[1] : rupiah;
  };

  const loadData = async () => {
    // Await datanya dulu
    const allBudgets = await db.getBudgets();
    // Baru difilter
    setBudgets(allBudgets.filter(b => b.month === currentMonth && b.year === currentYear));
    
    setCategories(await db.getCategories());
    setTransactions(await db.getTransactions());
  };

  useEffect(() => {
    loadData();
  }, [currentMonth, currentYear]);

  const onSubmit = (data: BudgetFormValues) => {
    // Check if budget already exists for this category this month
    const existing = budgets.find(b => b.categoryId === data.categoryId);
    if (existing) {
      db.updateBudget(existing.id, { amount: data.amount });
    } else {
      db.addBudget({
        ...data,
        month: currentMonth,
        year: currentYear
      });
    }
    setIsAddOpen(false);
    reset();
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to remove this budget?')) {
      db.deleteBudget(id);
    }
  };

  const expenseCategories = categories.filter(c => c.type === 'EXPENSE');

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Monthly Budgets</h1>
        <Button onClick={() => { reset(); setIsAddOpen(true); }}>
          <Plus className="mr-2 h-4 w-4" /> Create Budget
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {budgets.map(budget => {
          const category = categories.find(c => c.id === budget.categoryId);
          if (!category) return null;

          const spent = calculateCategorySpending(transactions, budget.categoryId, now);
          const percent = Math.min((spent / budget.amount) * 100, 100);
          const remaining = budget.amount - spent;
          
          let statusColor = "bg-emerald-500";
          let StatusIcon = CheckCircle2;
          let statusText = "On Track";
          
          if (spent >= budget.amount) {
            statusColor = "bg-red-500";
            StatusIcon = AlertTriangle;
            statusText = "Over Budget";
          } else if (percent >= 90) {
            statusColor = "bg-orange-500";
            StatusIcon = AlertTriangle;
            statusText = "Critical";
          } else if (percent >= 75) {
            statusColor = "bg-yellow-500";
            StatusIcon = Info;
            statusText = "Warning";
          }

          return (
            <Card key={budget.id} className="overflow-hidden flex flex-col">
              <CardHeader className="pb-4 border-b border-neutral-100 dark:border-neutral-800">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ backgroundColor: `${category.color}20`, color: category.color }}>
                      {category.name.charAt(0)}
                    </div>
                    <div>
                      <CardTitle className="text-base">{category.name}</CardTitle>
                      <div className="flex items-center gap-1 mt-1 text-xs text-neutral-500">
                        <StatusIcon className="h-3 w-3" /> {statusText}
                      </div>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(budget.id)} className="h-8 w-8 text-neutral-400 hover:text-red-500 -mt-2 -mr-2">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-6 flex-1 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex justify-between text-sm">
                    <div className="space-y-1">
                      <p className="text-neutral-500">Spent</p>
                      <p className="font-semibold">{formatCurrency(spent)}</p>
                    </div>
                    <div className="space-y-1 text-right">
                      <p className="text-neutral-500">Budget</p>
                      <p className="font-semibold">{formatCurrency(budget.amount)}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span>{percent.toFixed(0)}% used</span>
                      <span className={remaining < 0 ? 'text-red-500 font-medium' : 'text-neutral-500'}>
                        {remaining < 0 ? `${formatCurrency(Math.abs(remaining))} over` : `${formatCurrency(remaining)} left`}
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                      <div className={`h-full ${statusColor} transition-all duration-500 ease-in-out`} style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {budgets.length === 0 && (
          <div className="col-span-full py-12 text-center text-neutral-500 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-xl">
            <Wallet className="mx-auto h-12 w-12 mb-4 text-neutral-300 dark:text-neutral-700" />
            <h3 className="text-lg font-medium text-neutral-900 dark:text-neutral-100 mb-1">No budgets created</h3>
            <p className="text-sm">Create a monthly budget to track your spending.</p>
            <Button className="mt-4" onClick={() => setIsAddOpen(true)}>Create Budget</Button>
          </div>
        )}
      </div>

      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <div className="mb-4 flex justify-between items-center">
          <h2 className="text-xl font-bold">Create Monthly Budget</h2>
          <Button variant="ghost" size="icon" onClick={() => setIsAddOpen(false)}>×</Button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="categoryId">Category</Label>
            <Select id="categoryId" {...register('categoryId')}>
              <option value="">Select Category</option>
              {expenseCategories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
            {errors.categoryId && <p className="text-xs text-red-500">{errors.categoryId.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">Budget Amount</Label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <span className="text-neutral-500 font-medium">Rp</span>
              </div>
              <Input 
                id="amount" 
                type="text" 
                className="pl-10 text-right" 
                value={amountValue ? formatRupiah(amountValue.toString()) : ''}
                onChange={(e) => {
                  const rawValue = e.target.value.replace(/\./g, '');
                  const num = parseInt(rawValue, 10);
                  setValue('amount', isNaN(num) ? 0 : num, { shouldValidate: true });
                }}
                placeholder="0"
              />
            </div>
            {errors.amount && <p className="text-xs text-red-500">{errors.amount.message}</p>}
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-neutral-200 dark:border-neutral-800">
            <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button type="submit">Save Budget</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
