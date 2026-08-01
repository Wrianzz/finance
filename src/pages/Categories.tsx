import { useState, useEffect } from 'react';
import { 
  Card, CardContent, CardHeader, CardTitle, 
  Button, Input, Select, Dialog, Label 
} from '@/components/ui';
import { db } from '@/lib/db';
import { Category, TransactionType } from '@/lib/types';
import { Plus, Trash2, Tags } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

const categorySchema = z.object({
  name: z.string().min(1, 'Name is required'),
  type: z.enum(['INCOME', 'EXPENSE']),
  color: z.string().min(4, 'Color is required'),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [filterType, setFilterType] = useState<TransactionType | 'ALL'>('ALL');

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { type: 'EXPENSE', color: '#3b82f6' }
  });

  const loadData = async () => {
    try {
      const catData = await db.getCategories();
      setCategories(catData);
    } catch (error) {
      console.error("Gagal memuat kategori:", error);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onSubmit = async (data: CategoryFormValues) => {
    await db.addCategory({ ...data, icon: 'Tag' }); // Tambahkan await
    setIsAddOpen(false);
    reset();
    loadData(); // <--- Ambil data kategori terbaru dari Appwrite
  };
  
  const handleDelete = async (id: string) => {
    try {
      if (confirm('Are you sure you want to delete this category?')) {
        await db.deleteCategory(id); // Tambahkan await
        loadData(); // <--- Refresh daftar kategori setelah dihapus
      }
    } catch (e: any) {
      alert(e.message || "Cannot delete category");
    }
  };

  const filteredCategories = categories.filter(c => filterType === 'ALL' || c.type === filterType);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Categories</h1>
        <Button onClick={() => { reset(); setIsAddOpen(true); }}>
          <Plus className="mr-2 h-4 w-4" /> New Category
        </Button>
      </div>

      <Card>
        <CardHeader className="py-4">
          <div className="flex gap-2 w-full sm:w-auto">
            <Button 
              variant={filterType === 'ALL' ? 'default' : 'outline'} 
              onClick={() => setFilterType('ALL')}
            >
              All
            </Button>
            <Button 
              variant={filterType === 'EXPENSE' ? 'default' : 'outline'} 
              onClick={() => setFilterType('EXPENSE')}
            >
              Expenses
            </Button>
            <Button 
              variant={filterType === 'INCOME' ? 'default' : 'outline'} 
              onClick={() => setFilterType('INCOME')}
            >
              Income
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-neutral-500 bg-neutral-50 dark:bg-neutral-900/50 uppercase border-b border-neutral-200 dark:border-neutral-800">
                <tr>
                  <th className="px-6 py-3">Category Name</th>
                  <th className="px-6 py-3">Type</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCategories.length > 0 ? (
                  filteredCategories.map((cat) => (
                    <tr key={cat.id} className="border-b border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: cat.color }}>
                            {cat.name.charAt(0)}
                          </div>
                          <span className="font-medium text-neutral-900 dark:text-neutral-100">{cat.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          cat.type === 'INCOME' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                        }`}>
                          {cat.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-neutral-500">
                        {cat.isDefault ? 'Default' : 'Custom'}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {!cat.isDefault && (
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(cat.id)} className="h-8 w-8 text-neutral-500 hover:text-red-600">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-neutral-500">
                      No categories found.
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
          <h2 className="text-xl font-bold">Create Category</h2>
          <Button variant="ghost" size="icon" onClick={() => setIsAddOpen(false)}>×</Button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" placeholder="e.g. Subscriptions" {...register('name')} />
            {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="type">Type</Label>
            <Select id="type" {...register('type')}>
              <option value="EXPENSE">Expense</option>
              <option value="INCOME">Income</option>
            </Select>
            {errors.type && <p className="text-xs text-red-500">{errors.type.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="color">Color</Label>
            <Input id="color" type="color" className="h-12 w-full p-1" {...register('color')} />
            {errors.color && <p className="text-xs text-red-500">{errors.color.message}</p>}
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-neutral-200 dark:border-neutral-800">
            <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button type="submit">Save Category</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
