'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Loader2, Plus, Check, X, UserPlus, Calendar } from 'lucide-react'
import type { Student, SportsAttendance } from '@/lib/types'

export default function AttendancePage() {
  const [students, setStudents] = useState<Student[]>([])
  const [attendance, setAttendance] = useState<Record<string, 'P' | 'A'>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [filterClass, setFilterClass] = useState<string>('all')
  const [filterSection, setFilterSection] = useState<string>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [newStudent, setNewStudent] = useState({ name: '', class: '', section: '', roll_no: '', mobile_no: '' })
  const [addingStudent, setAddingStudent] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    fetchData()
  }, [selectedDate])

  const fetchData = async () => {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    // Fetch students
    const { data: studentsData } = await supabase
      .from('students')
      .select('*')
      .eq('user_id', user.id)
      .order('class')
      .order('section')
      .order('roll_no')

    // Fetch attendance for selected date
    const { data: attendanceData } = await supabase
      .from('sports_attendance')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', selectedDate)

    setStudents(studentsData || [])
    
    // Map attendance to state
    const attendanceMap: Record<string, 'P' | 'A'> = {}
    attendanceData?.forEach((a: SportsAttendance) => {
      attendanceMap[a.student_id] = a.status as 'P' | 'A'
    })
    setAttendance(attendanceMap)
    setLoading(false)
  }

  const handleAddStudent = async () => {
    if (!newStudent.name || !newStudent.class || !newStudent.section) return
    
    setAddingStudent(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { error } = await supabase.from('students').insert({
      user_id: user.id,
      name: newStudent.name,
      class: newStudent.class,
      section: newStudent.section,
      roll_no: newStudent.roll_no ? parseInt(newStudent.roll_no) : null,
      mobile_no: newStudent.mobile_no || null,
    })

    if (!error) {
      setNewStudent({ name: '', class: '', section: '', roll_no: '', mobile_no: '' })
      setDialogOpen(false)
      fetchData()
    }
    setAddingStudent(false)
  }

  const toggleAttendance = async (studentId: string, status: 'P' | 'A') => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    setAttendance(prev => ({ ...prev, [studentId]: status }))

    // Upsert attendance
    await supabase.from('sports_attendance').upsert({
      user_id: user.id,
      student_id: studentId,
      date: selectedDate,
      status,
    }, {
      onConflict: 'student_id,date'
    })
  }

  const markAllPresent = async () => {
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const filteredStudents = getFilteredStudents()
    const updates = filteredStudents.map(student => ({
      user_id: user.id,
      student_id: student.id,
      date: selectedDate,
      status: 'P' as const,
    }))

    await supabase.from('sports_attendance').upsert(updates, { onConflict: 'student_id,date' })
    
    const newAttendance = { ...attendance }
    filteredStudents.forEach(s => { newAttendance[s.id] = 'P' })
    setAttendance(newAttendance)
    setSaving(false)
  }

  const getFilteredStudents = () => {
    return students.filter(s => {
      if (filterClass !== 'all' && s.class !== filterClass) return false
      if (filterSection !== 'all' && s.section !== filterSection) return false
      return true
    })
  }

  const uniqueClasses = [...new Set(students.map(s => s.class))].sort()
  const uniqueSections = [...new Set(students.map(s => s.section))].sort()
  const filteredStudents = getFilteredStudents()
  const presentCount = filteredStudents.filter(s => attendance[s.id] === 'P').length
  const absentCount = filteredStudents.filter(s => attendance[s.id] === 'A').length

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Sports Attendance</h1>
          <p className="text-muted-foreground">Mark daily attendance for students</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <UserPlus className="h-4 w-4" />
              Add Student
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Student</DialogTitle>
              <DialogDescription>Enter student details to add to your list</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="name">Student Name *</Label>
                <Input
                  id="name"
                  placeholder="Enter full name"
                  value={newStudent.name}
                  onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="class">Class *</Label>
                  <Input
                    id="class"
                    placeholder="e.g., 10"
                    value={newStudent.class}
                    onChange={(e) => setNewStudent({ ...newStudent, class: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="section">Section *</Label>
                  <Input
                    id="section"
                    placeholder="e.g., A"
                    value={newStudent.section}
                    onChange={(e) => setNewStudent({ ...newStudent, section: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="roll">Roll No</Label>
                  <Input
                    id="roll"
                    type="number"
                    placeholder="e.g., 1"
                    value={newStudent.roll_no}
                    onChange={(e) => setNewStudent({ ...newStudent, roll_no: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mobile">Mobile No</Label>
                  <Input
                    id="mobile"
                    type="tel"
                    placeholder="e.g., 9876543210"
                    value={newStudent.mobile_no}
                    onChange={(e) => setNewStudent({ ...newStudent, mobile_no: e.target.value })}
                  />
                </div>
              </div>
              <Button onClick={handleAddStudent} className="w-full" disabled={addingStudent}>
                {addingStudent ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                Add Student
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-auto"
              />
            </div>
            <Select value={filterClass} onValueChange={setFilterClass}>
              <SelectTrigger className="w-full md:w-32">
                <SelectValue placeholder="Class" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Classes</SelectItem>
                {uniqueClasses.map(c => (
                  <SelectItem key={c} value={c}>Class {c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterSection} onValueChange={setFilterSection}>
              <SelectTrigger className="w-full md:w-32">
                <SelectValue placeholder="Section" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sections</SelectItem>
                {uniqueSections.map(s => (
                  <SelectItem key={s} value={s}>Section {s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={markAllPresent} disabled={saving || filteredStudents.length === 0}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Mark All Present
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-2xl font-bold">{filteredStudents.length}</p>
            <p className="text-sm text-muted-foreground">Total</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-2xl font-bold text-green-600">{presentCount}</p>
            <p className="text-sm text-muted-foreground">Present</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-2xl font-bold text-red-600">{absentCount}</p>
            <p className="text-sm text-muted-foreground">Absent</p>
          </CardContent>
        </Card>
      </div>

      {/* Student List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : filteredStudents.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <UserPlus className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium">No Students Found</h3>
            <p className="text-muted-foreground">Add students to start marking attendance</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filteredStudents.map((student) => (
            <Card key={student.id} className="overflow-hidden">
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {student.roll_no && (
                        <span className="text-xs bg-secondary px-2 py-0.5 rounded font-medium">
                          {student.roll_no}
                        </span>
                      )}
                      <p className="font-medium truncate">{student.name}</p>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Class {student.class} - {student.section}
                      {student.mobile_no && ` | ${student.mobile_no}`}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant={attendance[student.id] === 'P' ? 'default' : 'outline'}
                      className={attendance[student.id] === 'P' ? 'bg-green-600 hover:bg-green-700' : ''}
                      onClick={() => toggleAttendance(student.id, 'P')}
                    >
                      <Check className="h-4 w-4" />
                      <span className="ml-1 hidden sm:inline">P</span>
                    </Button>
                    <Button
                      size="sm"
                      variant={attendance[student.id] === 'A' ? 'default' : 'outline'}
                      className={attendance[student.id] === 'A' ? 'bg-red-600 hover:bg-red-700' : ''}
                      onClick={() => toggleAttendance(student.id, 'A')}
                    >
                      <X className="h-4 w-4" />
                      <span className="ml-1 hidden sm:inline">A</span>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
