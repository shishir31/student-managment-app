'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Loader2, Save, Dumbbell, Timer, User } from 'lucide-react'
import type { Student, PracticalTest } from '@/lib/types'

interface PracticalData {
  run_50m: string
  push_ups: string
  sit_ups: string
  shuttle_run: string
  skill_test_1: string
  skill_test_2: string
}

export default function PracticalTestsPage() {
  const [students, setStudents] = useState<Student[]>([])
  const [practicalTests, setPracticalTests] = useState<PracticalTest[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [selectedClass, setSelectedClass] = useState<string>('')
  const [selectedSection, setSelectedSection] = useState<string>('')
  const [testDate, setTestDate] = useState(new Date().toISOString().split('T')[0])
  const [practicalData, setPracticalData] = useState<Record<string, PracticalData>>({})
  const supabase = createClient()

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    if (selectedClass && selectedSection) {
      loadExistingData()
    }
  }, [selectedClass, selectedSection, testDate])

  const fetchData = async () => {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const [studentsRes, testsRes] = await Promise.all([
      supabase.from('students').select('*').eq('user_id', user.id).order('class').order('section').order('roll_no'),
      supabase.from('practical_tests').select('*, students(*)').eq('user_id', user.id).order('test_date', { ascending: false }).limit(100),
    ])

    setStudents(studentsRes.data || [])
    setPracticalTests(testsRes.data || [])
    setLoading(false)
  }

  const loadExistingData = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: existingTests } = await supabase
      .from('practical_tests')
      .select('*')
      .eq('user_id', user.id)
      .eq('class', selectedClass)
      .eq('section', selectedSection)
      .eq('test_date', testDate)

    const dataMap: Record<string, PracticalData> = {}
    existingTests?.forEach(test => {
      dataMap[test.student_id] = {
        run_50m: test.run_50m || '',
        push_ups: test.push_ups || '',
        sit_ups: test.sit_ups || '',
        shuttle_run: test.shuttle_run || '',
        skill_test_1: test.skill_test_1 || '',
        skill_test_2: test.skill_test_2 || '',
      }
    })
    setPracticalData(dataMap)
  }

  const updatePracticalData = (studentId: string, field: keyof PracticalData, value: string) => {
    setPracticalData(prev => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || { run_50m: '', push_ups: '', sit_ups: '', shuttle_run: '', skill_test_1: '', skill_test_2: '' }),
        [field]: value,
      }
    }))
  }

  const saveAllData = async () => {
    if (!selectedClass || !selectedSection) {
      alert('Please select class and section')
      return
    }

    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const filteredStudents = students.filter(
      s => s.class === selectedClass && s.section === selectedSection
    )

    for (const student of filteredStudents) {
      const data = practicalData[student.id]
      if (!data) continue

      // Check if record exists
      const { data: existing } = await supabase
        .from('practical_tests')
        .select('id')
        .eq('user_id', user.id)
        .eq('student_id', student.id)
        .eq('test_date', testDate)
        .single()

      if (existing) {
        // Update
        await supabase
          .from('practical_tests')
          .update({
            run_50m: data.run_50m || null,
            push_ups: data.push_ups || null,
            sit_ups: data.sit_ups || null,
            shuttle_run: data.shuttle_run || null,
            skill_test_1: data.skill_test_1 || null,
            skill_test_2: data.skill_test_2 || null,
          })
          .eq('id', existing.id)
      } else {
        // Insert
        await supabase.from('practical_tests').insert({
          user_id: user.id,
          student_id: student.id,
          class: selectedClass,
          section: selectedSection,
          test_date: testDate,
          run_50m: data.run_50m || null,
          push_ups: data.push_ups || null,
          sit_ups: data.sit_ups || null,
          shuttle_run: data.shuttle_run || null,
          skill_test_1: data.skill_test_1 || null,
          skill_test_2: data.skill_test_2 || null,
        })
      }
    }

    fetchData()
    setSaving(false)
  }

  const uniqueClasses = [...new Set(students.map(s => s.class))].sort()
  const uniqueSections = [...new Set(students.map(s => s.section))].sort()
  const filteredStudents = students.filter(
    s => s.class === selectedClass && s.section === selectedSection
  )

  const testFields = [
    { key: 'run_50m' as const, label: '50M Run', placeholder: 'Time (sec)' },
    { key: 'push_ups' as const, label: 'Push Ups', placeholder: 'Count' },
    { key: 'sit_ups' as const, label: 'Sit Ups/Crunches', placeholder: 'Count' },
    { key: 'shuttle_run' as const, label: 'Shuttle Run', placeholder: 'Time/Count' },
    { key: 'skill_test_1' as const, label: 'Skill Test 1', placeholder: 'Score' },
    { key: 'skill_test_2' as const, label: 'Skill Test 2', placeholder: 'Score' },
  ]

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">Practical Tests</h1>
        <p className="text-muted-foreground">Record physical fitness test results</p>
      </div>

      <Tabs defaultValue="enter" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="enter">Enter Results</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="enter" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Dumbbell className="h-5 w-5" />
                Physical Fitness Tests
              </CardTitle>
              <CardDescription>
                Select class and section, then enter results for all tests at once
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Class *</Label>
                  <Select value={selectedClass} onValueChange={setSelectedClass}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Class" />
                    </SelectTrigger>
                    <SelectContent>
                      {uniqueClasses.map(c => (
                        <SelectItem key={c} value={c}>Class {c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Section *</Label>
                  <Select value={selectedSection} onValueChange={setSelectedSection}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Section" />
                    </SelectTrigger>
                    <SelectContent>
                      {uniqueSections.map(s => (
                        <SelectItem key={s} value={s}>Section {s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Test Date</Label>
                  <Input
                    type="date"
                    value={testDate}
                    onChange={(e) => setTestDate(e.target.value)}
                  />
                </div>
              </div>

              {selectedClass && selectedSection && (
                <>
                  {filteredStudents.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">
                      No students found for Class {selectedClass} - Section {selectedSection}. 
                      Add students in the Attendance section first.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {/* Header */}
                      <div className="hidden md:grid md:grid-cols-8 gap-2 p-2 bg-secondary rounded-lg font-medium text-sm">
                        <div className="col-span-2">Student</div>
                        {testFields.map(field => (
                          <div key={field.key} className="text-center text-xs">{field.label}</div>
                        ))}
                      </div>

                      {/* Student rows */}
                      <div className="space-y-3 max-h-[60vh] overflow-y-auto">
                        {filteredStudents.map(student => (
                          <div key={student.id} className="p-3 bg-secondary/50 rounded-lg">
                            {/* Mobile: Student name on top */}
                            <div className="flex items-center gap-2 mb-3 md:hidden">
                              <User className="h-4 w-4 text-muted-foreground" />
                              <span className="font-medium">{student.roll_no}. {student.name}</span>
                            </div>
                            
                            <div className="grid grid-cols-2 md:grid-cols-8 gap-2">
                              {/* Desktop: Student name inline */}
                              <div className="hidden md:flex md:col-span-2 items-center gap-2">
                                <span className="text-sm font-medium">{student.roll_no}. {student.name}</span>
                              </div>
                              
                              {testFields.map(field => (
                                <div key={field.key} className="space-y-1">
                                  <Label className="text-xs md:hidden">{field.label}</Label>
                                  <Input
                                    placeholder={field.placeholder}
                                    value={practicalData[student.id]?.[field.key] || ''}
                                    onChange={(e) => updatePracticalData(student.id, field.key, e.target.value)}
                                    className="h-9 text-sm"
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>

                      <Button onClick={saveAllData} className="w-full" disabled={saving}>
                        {saving ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : (
                          <Save className="h-4 w-4 mr-2" />
                        )}
                        Save All Results
                      </Button>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Recent Practical Test Records</CardTitle>
              <CardDescription>View previously recorded test results</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : practicalTests.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No practical test records found</p>
              ) : (
                <div className="space-y-3">
                  {practicalTests.map(test => (
                    <Card key={test.id}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <p className="font-medium">{test.students?.name}</p>
                            <p className="text-sm text-muted-foreground">
                              Class {test.class}-{test.section} | {new Date(test.test_date).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 md:grid-cols-6 gap-2 text-sm">
                          <div className="bg-secondary/50 p-2 rounded text-center">
                            <p className="text-xs text-muted-foreground">50M Run</p>
                            <p className="font-medium">{test.run_50m || '-'}</p>
                          </div>
                          <div className="bg-secondary/50 p-2 rounded text-center">
                            <p className="text-xs text-muted-foreground">Push Ups</p>
                            <p className="font-medium">{test.push_ups || '-'}</p>
                          </div>
                          <div className="bg-secondary/50 p-2 rounded text-center">
                            <p className="text-xs text-muted-foreground">Sit Ups</p>
                            <p className="font-medium">{test.sit_ups || '-'}</p>
                          </div>
                          <div className="bg-secondary/50 p-2 rounded text-center">
                            <p className="text-xs text-muted-foreground">Shuttle</p>
                            <p className="font-medium">{test.shuttle_run || '-'}</p>
                          </div>
                          <div className="bg-secondary/50 p-2 rounded text-center">
                            <p className="text-xs text-muted-foreground">Skill 1</p>
                            <p className="font-medium">{test.skill_test_1 || '-'}</p>
                          </div>
                          <div className="bg-secondary/50 p-2 rounded text-center">
                            <p className="text-xs text-muted-foreground">Skill 2</p>
                            <p className="font-medium">{test.skill_test_2 || '-'}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
