import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, ClipboardList, Dumbbell, Package, TrendingUp, Calendar } from 'lucide-react'
import Link from 'next/link'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Get counts for dashboard
  const [studentsResult, attendanceResult, testRecordsResult, practicalTestsResult, inventoryResult] = await Promise.all([
    supabase.from('students').select('id', { count: 'exact', head: true }).eq('user_id', user!.id),
    supabase.from('sports_attendance').select('id', { count: 'exact', head: true }).eq('user_id', user!.id).eq('date', new Date().toISOString().split('T')[0]),
    supabase.from('test_records').select('id', { count: 'exact', head: true }).eq('user_id', user!.id),
    supabase.from('practical_tests').select('id', { count: 'exact', head: true }).eq('user_id', user!.id),
    supabase.from('stock_inventory').select('id', { count: 'exact', head: true }),
  ])

  // Get today's attendance stats
  const { data: todayAttendance } = await supabase
    .from('sports_attendance')
    .select('status')
    .eq('user_id', user!.id)
    .eq('date', new Date().toISOString().split('T')[0])

  const presentCount = todayAttendance?.filter(a => a.status === 'P').length || 0
  const absentCount = todayAttendance?.filter(a => a.status === 'A').length || 0

  const stats = [
    {
      title: 'Total Students',
      value: studentsResult.count || 0,
      description: 'Registered in your account',
      icon: Users,
      href: '/dashboard/attendance',
      color: 'bg-blue-500',
    },
    {
      title: "Today's Attendance",
      value: `${presentCount}P / ${absentCount}A`,
      description: `${attendanceResult.count || 0} records today`,
      icon: Calendar,
      href: '/dashboard/attendance',
      color: 'bg-green-500',
    },
    {
      title: 'Test Records',
      value: testRecordsResult.count || 0,
      description: 'Written test entries',
      icon: ClipboardList,
      href: '/dashboard/test-records',
      color: 'bg-orange-500',
    },
    {
      title: 'Practical Tests',
      value: practicalTestsResult.count || 0,
      description: 'Physical test entries',
      icon: Dumbbell,
      href: '/dashboard/practical-tests',
      color: 'bg-red-500',
    },
    {
      title: 'Stock Items',
      value: inventoryResult.count || 0,
      description: 'Items in inventory',
      icon: Package,
      href: '/dashboard/inventory',
      color: 'bg-teal-500',
    },
  ]

  const quickActions = [
    { title: 'Mark Attendance', description: 'Record daily sports attendance', href: '/dashboard/attendance', icon: Users },
    { title: 'Add Test Record', description: 'Enter written test marks', href: '/dashboard/test-records', icon: ClipboardList },
    { title: 'Practical Test Entry', description: 'Record physical test results', href: '/dashboard/practical-tests', icon: Dumbbell },
    { title: 'Update Inventory', description: 'Manage sports stock', href: '/dashboard/inventory', icon: Package },
  ]

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Overview of your sports management activities</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {stats.map((stat) => (
          <Link key={stat.title} href={stat.href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
              <CardHeader className="pb-2">
                <div className={`w-10 h-10 rounded-lg ${stat.color} flex items-center justify-center mb-2`}>
                  <stat.icon className="h-5 w-5 text-white" />
                </div>
                <CardDescription className="text-xs">{stat.title}</CardDescription>
                <CardTitle className="text-xl md:text-2xl">{stat.value}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-xs text-muted-foreground">{stat.description}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((action) => (
            <Link key={action.title} href={action.href}>
              <Card className="hover:shadow-md hover:border-primary/50 transition-all cursor-pointer h-full">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                      <action.icon className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{action.title}</CardTitle>
                      <CardDescription className="text-xs">{action.description}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Activity Placeholder */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Getting Started
          </CardTitle>
          <CardDescription>Tips to help you get started</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold">1.</span>
              <span>Go to <strong>Attendance</strong> to add students with their name, class, section, and mobile number</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold">2.</span>
              <span>Use <strong>Test Records</strong> to upload roll list images and enter written test marks</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold">3.</span>
              <span>Record physical fitness in <strong>Practical Tests</strong> (50M run, push-ups, etc.)</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold">4.</span>
              <span><strong>Stock Inventory</strong> is shared across all users for managing sports equipment</span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
