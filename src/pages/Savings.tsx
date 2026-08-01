import { useState, useEffect } from 'react';
import { 
  Card, CardContent, CardHeader, CardTitle, 
  Button, Input, Dialog, Label 
} from '@/components/ui';
import { db } from '@/lib/db';
import { formatCurrency, formatPercent } from '@/lib/utils';
import { SavingsGoal } from '@/lib/types';
import { Plus, Trash2, Target, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

const goalSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  targetAmount: z.number().min(1, 'Target amount must be greater than 0'),
});

const contributionSchema = z.object({
  amount: z.number().min(1, 'Amount must be greater than 0'),
  type: z.enum(['DEPOSIT', 'WITHDRAWAL']),
});

type GoalFormValues = z.infer<typeof goalSchema>;
type ContributionFormValues = z.infer<typeof contributionSchema>;

export default function SavingsPage() {
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [activeGoal, setActiveGoal] = useState<SavingsGoal | null>(null);
  const [isContribOpen, setIsContribOpen] = useState(false);

  const { register: regGoal, handleSubmit: handleGoalSubmit, reset: resetGoal, watch: watchGoal, setValue: setGoalValue, formState: { errors: goalErrors } } = useForm<GoalFormValues>({
    resolver: zodResolver(goalSchema)
  });

  const { register: regContrib, handleSubmit: handleContribSubmit, reset: resetContrib, watch: watchContrib, setValue: setContribValue, formState: { errors: contribErrors } } = useForm<ContributionFormValues>({
    resolver: zodResolver(contributionSchema),
    defaultValues: { type: 'DEPOSIT' }
  });

  const contribType = watchContrib('type');

  const goalTargetAmount = watchGoal('targetAmount');
  const contribAmountValue = watchContrib('amount');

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
    try {
      const goalData = await db.getSavingsGoals();
      setGoals(goalData);
    } catch (error) {
      console.error("Gagal memuat tabungan:", error);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onGoalSubmit = async (data: GoalFormValues) => {
    await db.addSavingsGoal(data); // Tambahkan await
    setIsAddOpen(false);
    resetGoal();
    loadData(); // <--- Refresh tampilan card target tabungan baru
  };
  
  const onContribSubmit = async (data: ContributionFormValues) => {
    if (!activeGoal) return;
    
    if (data.type === 'WITHDRAWAL' && data.amount > activeGoal.currentAmount) {
      alert("Cannot withdraw more than current amount");
      return;
    }
    
    // Karena struktur DB baru di Appwrite membutuhkan nominal saldo saat ini untuk kalkulasi,
    // Kita teruskan data 'activeGoal.currentAmount' ke parameter ke-4
    await db.addSavingsContribution(activeGoal.id, data.amount, data.type, activeGoal.currentAmount);
    
    setIsContribOpen(false);
    setActiveGoal(null);
    resetContrib();
    loadData(); // <--- Refresh isi saldo (progress bar) yang tertera pada card
  };
  
  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this goal? The allocated funds will be returned to your available balance.')) {
      await db.deleteSavingsGoal(id); // Tambahkan await
      loadData(); // <--- Hilangkan card tabungan dari layar
    }
  };

  const openContribution = (goal: SavingsGoal, type: 'DEPOSIT' | 'WITHDRAWAL') => {
    setActiveGoal(goal);
    resetContrib({ type, amount: 0 });
    setIsContribOpen(true);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Savings Goals</h1>
          <p className="text-sm text-neutral-500 mt-1">Allocated funds are separate from your available spending balance.</p>
        </div>
        <Button onClick={() => { resetGoal(); setIsAddOpen(true); }}>
          <Plus className="mr-2 h-4 w-4" /> Create Goal
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {goals.map(goal => {
          const percent = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
          const isComplete = percent >= 100;

          return (
            <Card key={goal.id} className="overflow-hidden flex flex-col">
              <CardHeader className="pb-4 border-b border-neutral-100 dark:border-neutral-800">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isComplete ? 'bg-emerald-100 text-emerald-600' : 'bg-blue-100 text-blue-600'}`}>
                      <Target className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{goal.name}</CardTitle>
                      <div className="text-xs text-neutral-500 mt-1">{isComplete ? 'Goal Reached!' : 'In Progress'}</div>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(goal.id)} className="h-8 w-8 text-neutral-400 hover:text-red-500 -mt-2 -mr-2">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-6 flex-1 flex flex-col justify-between">
                <div className="space-y-6">
                  <div>
                    <div className="flex justify-between items-end mb-2">
                      <div className="text-2xl font-bold">{formatCurrency(goal.currentAmount)}</div>
                      <div className="text-sm text-neutral-500">of {formatCurrency(goal.targetAmount)}</div>
                    </div>
                    <div className="space-y-1.5">
                      <div className="h-2.5 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                        <div 
                          className={`h-full transition-all duration-500 ease-in-out ${isComplete ? 'bg-emerald-500' : 'bg-blue-500'}`} 
                          style={{ width: `${percent}%` }} 
                        />
                      </div>
                      <div className="text-right text-xs font-medium text-neutral-500">{percent.toFixed(1)}%</div>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      className="flex-1"
                      onClick={() => openContribution(goal, 'WITHDRAWAL')}
                      disabled={goal.currentAmount <= 0}
                    >
                      <ArrowUpFromLine className="mr-2 h-4 w-4 text-red-500" /> Withdraw
                    </Button>
                    <Button 
                      variant="outline" 
                      className="flex-1"
                      onClick={() => openContribution(goal, 'DEPOSIT')}
                      disabled={isComplete}
                    >
                      <ArrowDownToLine className="mr-2 h-4 w-4 text-emerald-500" /> Deposit
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {goals.length === 0 && (
          <div className="col-span-full py-12 text-center text-neutral-500 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-xl">
            <Target className="mx-auto h-12 w-12 mb-4 text-neutral-300 dark:text-neutral-700" />
            <h3 className="text-lg font-medium text-neutral-900 dark:text-neutral-100 mb-1">No savings goals yet</h3>
            <p className="text-sm">Create a goal to start allocating funds.</p>
            <Button className="mt-4" onClick={() => setIsAddOpen(true)}>Create Goal</Button>
          </div>
        )}
      </div>

      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <div className="mb-4 flex justify-between items-center">
          <h2 className="text-xl font-bold">Create Savings Goal</h2>
          <Button variant="ghost" size="icon" onClick={() => setIsAddOpen(false)}>×</Button>
        </div>
        <form onSubmit={handleGoalSubmit(onGoalSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Goal Name</Label>
            <Input id="name" placeholder="e.g. New Laptop" {...regGoal('name')} />
            {goalErrors.name && <p className="text-xs text-red-500">{goalErrors.name.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="targetAmount">Target Amount (IDR)</Label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <span className="text-neutral-500 font-medium">Rp</span>
              </div>
              <Input 
                id="targetAmount" 
                type="text" 
                className="pl-10 text-right"
                value={goalTargetAmount ? formatRupiah(goalTargetAmount.toString()) : ''}
                onChange={(e) => {
                  const rawValue = e.target.value.replace(/\./g, '');
                  const num = parseInt(rawValue, 10);
                  setGoalValue('targetAmount', isNaN(num) ? 0 : num, { shouldValidate: true });
                }}
                placeholder="0"
              />
            </div>
            {goalErrors.targetAmount && <p className="text-xs text-red-500">{goalErrors.targetAmount.message}</p>}
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-neutral-200 dark:border-neutral-800">
            <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button type="submit">Save Goal</Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={isContribOpen} onOpenChange={setIsContribOpen}>
        <div className="mb-4 flex justify-between items-center">
          <h2 className="text-xl font-bold">{contribType === 'DEPOSIT' ? 'Deposit to' : 'Withdraw from'} {activeGoal?.name}</h2>
          <Button variant="ghost" size="icon" onClick={() => setIsContribOpen(false)}>×</Button>
        </div>
        <form onSubmit={handleContribSubmit(onContribSubmit)} className="space-y-4">
          <input type="hidden" {...regContrib('type')} />
          <div className="space-y-2">
            <Label htmlFor="contribAmount">Amount (IDR)</Label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <span className="text-neutral-500 font-medium">Rp</span>
              </div>
              <Input 
                id="contribAmount" 
                type="text" 
                className="pl-10 text-right"
                value={contribAmountValue ? formatRupiah(contribAmountValue.toString()) : ''}
                onChange={(e) => {
                  const rawValue = e.target.value.replace(/\./g, '');
                  const num = parseInt(rawValue, 10);
                  setContribValue('amount', isNaN(num) ? 0 : num, { shouldValidate: true });
                }}
                placeholder="0"
              />
            </div>
            {contribErrors.amount && <p className="text-xs text-red-500">{contribErrors.amount.message}</p>}
            {contribType === 'WITHDRAWAL' && activeGoal && (
              <p className="text-xs text-neutral-500">Available to withdraw: {formatCurrency(activeGoal.currentAmount)}</p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-neutral-200 dark:border-neutral-800">
            <Button type="button" variant="outline" onClick={() => setIsContribOpen(false)}>Cancel</Button>
            <Button type="submit">Confirm {contribType === 'DEPOSIT' ? 'Deposit' : 'Withdrawal'}</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
