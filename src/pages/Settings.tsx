import { 
  Card, CardContent, CardHeader, CardTitle, CardDescription,
  Button, Select, Label 
} from '@/components/ui';

export default function SettingsPage() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Preferences</CardTitle>
            <CardDescription>Manage your app preferences and settings.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2 max-w-md">
              <Label htmlFor="currency">Currency</Label>
              <Select id="currency" defaultValue="IDR" disabled>
                <option value="IDR">Indonesian Rupiah (IDR)</option>
                <option value="USD">US Dollar (USD)</option>
                <option value="EUR">Euro (EUR)</option>
              </Select>
              <p className="text-xs text-neutral-500">Currently locked to IDR as per initial setup.</p>
            </div>
            
            <div className="space-y-2 max-w-md">
              <Label htmlFor="theme">Theme</Label>
              <Select id="theme" defaultValue="system">
                <option value="light">Light</option>
                <option value="dark">Dark</option>
                <option value="system">System Preference</option>
              </Select>
            </div>

            <div className="space-y-2 max-w-md">
              <Label htmlFor="startOfWeek">Start of Week</Label>
              <Select id="startOfWeek" defaultValue="monday">
                <option value="sunday">Sunday</option>
                <option value="monday">Monday</option>
              </Select>
            </div>
            
            <div className="pt-4">
              <Button>Save Preferences</Button>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="text-red-600">Danger Zone</CardTitle>
            <CardDescription>Destructive actions for your account.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium mb-2">Reset All Data</p>
              <p className="text-xs text-neutral-500 mb-4">This will delete all your transactions, budgets, and savings goals permanently.</p>
              <Button 
                variant="destructive"
                onClick={() => {
                  if (confirm("Are you absolutely sure you want to reset all data? This cannot be undone.")) {
                    localStorage.removeItem('finance_data_v1');
                    window.location.reload();
                  }
                }}
              >
                Reset Data
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
