import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  Card, CardContent, CardHeader, CardTitle, 
  Button, Input, Select, Dialog, Label 
} from '@/components/ui';
import { db } from '@/lib/db';
import { formatCurrency } from '@/lib/utils';
import { Transaction, Category, TransactionType } from '@/lib/types';
import { Search, Plus, Filter, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

const transactionSchema = z.object({
  type: z.enum(['INCOME', 'EXPENSE']),
  amount: z.number().min(1, 'Amount must be greater than 0'),
  description: z.string().min(1, 'Description is required'),
  categoryId: z.string().min(1, 'Category is required'),
  date: z.string().min(1, 'Date is required'),
  notes: z.string().optional(),
});

type TransactionFormValues = z.infer<typeof transactionSchema>;

export default function TransactionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<TransactionType | 'ALL'>('ALL');
  
  const [isAddOpen, setIsAddOpen] = useState(false);

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: 'EXPENSE',
      date: new Date().toISOString().split('T')[0],
      amount: 0,
      description: '',
      notes: ''
    }
  });

  const selectedType = watch('type');
  const amountValue = watch('amount'); // 2. Tambahkan ini untuk memantau nilai amount

  // 3. Tambahkan fungsi formatRupiah di bawahnya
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
    const txData = await db.getTransactions();
    const catData = await db.getCategories();
    setTransactions(txData);
    setCategories(catData);
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const action = searchParams.get('action');
    if (action === 'add-income') {
      reset({ type: 'INCOME', date: new Date().toISOString().split('T')[0] });
      setIsAddOpen(true);
      setSearchParams({});
    } else if (action === 'add-expense') {
      reset({ type: 'EXPENSE', date: new Date().toISOString().split('T')[0] });
      setIsAddOpen(true);
      setSearchParams({});
    }
  }, [searchParams, reset, setSearchParams]);

  const filteredTransactions = transactions.filter(t => {
    const matchesSearch = t.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'ALL' || t.type === filterType;
    return matchesSearch && matchesType;
  });

  const onSubmit = async (data: TransactionFormValues) => {
  // Tambahkan await sebelum memanggil db
  await db.addTransaction({
    ...data,
    date: new Date(data.date).toISOString()
  });
  setIsAddOpen(false);
  reset();
  loadData(); // <--- WAJIB: Panggil ini agar tabel langsung memuat transaksi baru
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this transaction?')) {
      await db.deleteTransaction(id); // Tambahkan await
      loadData(); // <--- WAJIB: Panggil ini agar baris transaksi yang dihapus langsung hilang dari layar
    }
  };

  const filteredCategories = categories.filter(c => c.type === selectedType);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Transactions</h1>
        <Button onClick={() => { reset(); setIsAddOpen(true); }}>
          <Plus className="mr-2 h-4 w-4" /> Add Transaction
        </Button>
      </div>

      <Card>
        <CardHeader className="py-4">
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-neutral-500" />
              <Input
                placeholder="Search transactions..."
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="h-4 w-4 text-neutral-500" />
              <Select 
                value={filterType} 
                onChange={(e) => setFilterType(e.target.value as TransactionType | 'ALL')}
                className="w-full sm:w-[150px]"
              >
                <option value="ALL">All Types</option>
                <option value="INCOME">Income</option>
                <option value="EXPENSE">Expense</option>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-neutral-500 bg-neutral-50 dark:bg-neutral-900/50 uppercase border-b border-neutral-200 dark:border-neutral-800">
                <tr>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Description</th>
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3 text-right">Amount</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.length > 0 ? (
                  filteredTransactions.map((tx) => {
                    const category = categories.find(c => c.id === tx.categoryId);
                    return (
                      <tr key={tx.id} className="border-b border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          {new Date(tx.date).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-medium text-neutral-900 dark:text-neutral-100">{tx.description}</div>
                          {tx.notes && <div className="text-xs text-neutral-500 mt-1">{tx.notes}</div>}
                        </td>
                        <td className="px-6 py-4">
                          <span 
                            className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
                            style={{ backgroundColor: `${category?.color}20`, color: category?.color }}
                          >
                            {category?.name || 'Unknown'}
                          </span>
                        </td>
                        <td className={`px-6 py-4 text-right font-medium whitespace-nowrap ${tx.type === 'INCOME' ? 'text-emerald-600 dark:text-emerald-500' : ''}`}>
                          {tx.type === 'INCOME' ? '+' : '-'}{formatCurrency(tx.amount)}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(tx.id)} className="h-8 w-8 text-neutral-500 hover:text-red-600">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-neutral-500">
                      No transactions found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <div className="mb-4 flex justify-between items-center">
          <h2 className="text-xl font-bold">Add Transaction</h2>
          <Button variant="ghost" size="icon" onClick={() => setIsAddOpen(false)}>×</Button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Button 
              type="button" 
              variant={selectedType === 'EXPENSE' ? 'default' : 'outline'} 
              onClick={() => reset({ ...watch(), type: 'EXPENSE', categoryId: '' })}
              className={selectedType === 'EXPENSE' ? 'bg-red-600 hover:bg-red-700 text-white' : ''}
            >
              Expense
            </Button>
            <Button 
              type="button" 
              variant={selectedType === 'INCOME' ? 'default' : 'outline'}
              onClick={() => reset({ ...watch(), type: 'INCOME', categoryId: '' })}
              className={selectedType === 'INCOME' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''}
            >
              Income
            </Button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">Amount (IDR)</Label>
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
                  // Hapus titik sebelum masuk ke state z.number()
                  const rawValue = e.target.value.replace(/\./g, '');
                  const num = parseInt(rawValue, 10);
                  // Simpan sebagai angka murni
                  setValue('amount', isNaN(num) ? 0 : num, { shouldValidate: true }); 
                }}
                placeholder="0"
              />
            </div>
            {errors.amount && <p className="text-xs text-red-500">{errors.amount.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input id="description" placeholder="e.g. Lunch" {...register('description')} />
            {errors.description && <p className="text-xs text-red-500">{errors.description.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="categoryId">Category</Label>
            <Select id="categoryId" {...register('categoryId')}>
              <option value="">Select Category</option>
              {filteredCategories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
            {errors.categoryId && <p className="text-xs text-red-500">{errors.categoryId.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input 
                id="date" 
                type="date" 
                className="w-full [color-scheme:light] cursor-pointer" 
                {...register('date')} 
              />
              {errors.date && <p className="text-xs text-red-500">{errors.date.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Input id="notes" placeholder="Additional details..." {...register('notes')} />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-neutral-200 dark:border-neutral-800">
            <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button type="submit">Save Transaction</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
