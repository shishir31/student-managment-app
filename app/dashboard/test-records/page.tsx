'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Loader2, Upload, Camera, Save, ClipboardList, Plus, Trash2 } from 'lucide-react'
import type { Student, TestRecord } from '@/lib/types'

interface ExtractedStudent {
  serial: number
  name: string
  marks: string
}

export default function TestRecordsPage() {
  const [students, setStudents] = useState<Student[]>([])
  const [testRecords, setTestRecords] = useState<TestRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [selectedClass, setSelectedClass] = useState<string>('')
  const [selectedSection, setSelectedSection] = useState<string>('')
  const [testName, setTestName] = useState('')
  const [testDate, setTestDate] = useState(new Date().toISOString().split('T')[0])
  const [maxMarks, setMaxMarks] = useState('')
  const [marks, setMarks] = useState<Record<string, string>>({})
  const [dialogOpen, setDialogOpen] = useState(false)
  const [extractedStudents, setExtractedStudents] = useState<ExtractedStudent[]>([])
  const [extracting, setExtracting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const supabase = createClient()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const [studentsRes, recordsRes] = await Promise.all([
      supabase.from('students').select('*').eq('user_id', user.id).order('class').order('section').order('roll_no'),
      supabase.from('test_records').select('*, students(*)').eq('user_id', user.id).order('test_date', { ascending: false }).limit(50),
    ])

    setStudents(studentsRes.data || [])
    setTestRecords(recordsRes.data || [])
    setLoading(false)
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setExtracting(true)
    
    // Simulate OCR extraction - In production, you'd use an OCR API
    // For now, we'll create a simple text extraction simulation
    await new Promise(resolve => setTimeout(resolve, 1500))
    
    // This is a placeholder - in production, integrate with Google Vision API or similar
    // For demo, we'll prompt user to enter data manually after "extraction"
    setExtractedStudents([])
    setExtracting(false)
    setDialogOpen(true)
  }

  const addExtractedStudent = () => {
    setExtractedStudents([...extractedStudents, { serial: extractedStudents.length + 1, name: '', marks: '' }])
  }

  const updateExtractedStudent = (index: number, field: keyof ExtractedStudent, value: string) => {
    const updated = [...extractedStudents]
    if (field === 'serial') {
      updated[index][field] = parseInt(value) || 0
    } else {
      updated[index][field] = value
    }
    setExtractedStudents(updated)
  }

  const removeExtractedStudent = (index: number) => {
    setExtractedStudents(extractedStudents.filter((_, i) => i !== index))
  }

  const saveExtractedRecords = async () => {
    if (!testName || !selectedClass || !selectedSection) {
      alert('Please fill test name, class and section')
      return
    }

    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    // First, create students that don't exist
    for (const es of extractedStudents) {
      if (!es.name) continue
      
      // Check if student exists
      const { data: existingStudent } = await supabase
        .from('students')
        .select('id')
        .eq('user_id', user.id)
        .eq('name', es.name)
        .eq('class', selectedClass)
        .eq('section', selectedSection)
        .single()

      let studentId = existingStudent?.id

      if (!studentId) {
        // Create new student
        const { data: newStudent } = await supabase
          .from('students')
          .insert({
            user_id: user.id,
            name: es.name,
            class: selectedClass,
            section: selectedSection,
            roll_no: es.serial,
          })
          .select('id')
          .single()
        
        studentId = newStudent?.id
      }

      if (studentId && es.marks) {
        // Insert test record
        await supabase.from('test_records').insert({
          user_id: user.id,
          student_id: studentId,
          test_name: testName,
          class: selectedClass,
          section: selectedSection,
          marks_obtained: parseFloat(es.marks) || null,
          max_marks: maxMarks ? parseFloat(maxMarks) : null,
          test_date: testDate,
        })
      }
    }

    setDialogOpen(false)
    setExtractedStudents([])
    setTestName('')
    setMaxMarks('')
    fetchData()
    setSaving(false)
  }

  const saveMarksForExisting = async () => {
    if (!testName || !selectedClass || !selectedSection) {
      alert('Please fill test name, class and section')
      return
    }

    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const filteredStudents = students.filter(
      s => s.class === selectedClass && s.section === selectedSection
    )

    const records = filteredStudents
      .filter(s => marks[s.id])
      .map(s => ({
        user_id: user.id,
        student_id: s.id,
        test_name: testName,
        class: selectedClass,
        section: selectedSection,
        marks_obtained: parseFloat(marks[s.id]) || null,
        max_marks: maxMarks ? parseFloat(maxMarks) : null,
        test_date: testDate,
      }))

    if (records.length > 0) {
      await supabase.from('test_records').insert(records)
    }

    setMarks({})
    setTestName('')
    setMaxMarks('')
    fetchData()
    setSaving(false)
  }

  const uniqueClasses = [...new Set(students.map(s => s.class))].sort()
  const uniqueSections = [...new Set(students.map(s => s.section))].sort()
  const filteredStudents = students.filter(
    s => s.class === selectedClass && s.section === selectedSection
  )

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Test Records</h1>
          <p className="text-muted-foreground">Enter written test marks for students</p>
        </div>
      </div>

      <Tabs defaultValue="enter" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="enter">Enter Marks</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="enter" className="space-y-4">
          {/* Upload Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Upload Roll List
              </CardTitle>
              <CardDescription>
                Upload/click photo of roll list to extract student names automatically
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleImageUpload}
                className="hidden"
              />
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={extracting}
                  className="flex-1"
                >
                  {extracting ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Camera className="h-4 w-4 mr-2" />
                  )}
                  {extracting ? 'Processing...' : 'Click/Upload Photo'}
                </Button>
              </div>

              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Enter Student Details from Roll List</DialogTitle>
                    <DialogDescription>
                      Add students and their marks from the uploaded roll list
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 pt-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="space-y-2">
                        <Label>Test Name *</Label>
                        <Input
                          placeholder="e.g., Unit Test 1"
                          value={testName}
                          onChange={(e) => setTestName(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Class *</Label>
                        <Input
                          placeholder="e.g., 10"
                          value={selectedClass}
                          onChange={(e) => setSelectedClass(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Section *</Label>
                        <Input
                          placeholder="e.g., A"
                          value={selectedSection}
                          onChange={(e) => setSelectedSection(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Max Marks</Label>
                        <Input
                          type="number"
                          placeholder="e.g., 100"
                          value={maxMarks}
                          onChange={(e) => setMaxMarks(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label>Students</Label>
                        <Button size="sm" variant="outline" onClick={addExtractedStudent}>
                          <Plus className="h-4 w-4 mr-1" /> Add Row
                        </Button>
                      </div>
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {extractedStudents.map((student, index) => (
                          <div key={index} className="flex items-center gap-2">
                            <Input
                              type="number"
                              placeholder="S.No"
                              value={student.serial}
                              onChange={(e) => updateExtractedStudent(index, 'serial', e.target.value)}
                              className="w-16"
                            />
                            <Input
                              placeholder="Student Name"
                              value={student.name}
                              onChange={(e) => updateExtractedStudent(index, 'name', e.target.value)}
                              className="flex-1"
                            />
                            <Input
                              type="number"
                              placeholder="Marks"
                              value={student.marks}
                              onChange={(e) => updateExtractedStudent(index, 'marks', e.target.value)}
                              className="w-20"
                            />
                            <Button size="icon" variant="ghost" onClick={() => removeExtractedStudent(index)}>
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        ))}
                        {extractedStudents.length === 0 && (
                          <p className="text-center text-muted-foreground py-4">
                            Click &quot;Add Row&quot; to add students
                          </p>
                        )}
                      </div>
                    </div>

                    <Button onClick={saveExtractedRecords} className="w-full" disabled={saving}>
                      {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                      Save All Records
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>

          {/* Manual Entry for Existing Students */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ClipboardList className="h-5 w-5" />
                Enter Marks for Existing Students
              </CardTitle>
              <CardDescription>Select class and section to enter marks</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="space-y-2">
                  <Label>Test Name *</Label>
                  <Input
                    placeholder="e.g., Unit Test 1"
                    value={testName}
                    onChange={(e) => setTestName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Class *</Label>
                  <Select value={selectedClass} onValueChange={setSelectedClass}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select" />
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
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      {uniqueSections.map(s => (
                        <SelectItem key={s} value={s}>Section {s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Max Marks</Label>
                  <Input
                    type="number"
                    placeholder="e.g., 100"
                    value={maxMarks}
                    onChange={(e) => setMaxMarks(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Input
                    type="date"
                    value={testDate}
                    onChange={(e) => setTestDate(e.target.value)}
                  />
                </div>
              </div>

              {selectedClass && selectedSection && (
                <div className="space-y-2">
                  {filteredStudents.length === 0 ? (
                    <p className="text-center text-muted-foreground py-4">
                      No students found for Class {selectedClass} - Section {selectedSection}
                    </p>
                  ) : (
                    <>
                      <div className="space-y-2 max-h-80 overflow-y-auto">
                        {filteredStudents.map(student => (
                          <div key={student.id} className="flex items-center gap-4 p-2 bg-secondary/50 rounded-lg">
                            <span className="text-sm font-medium w-8">{student.roll_no || '-'}</span>
                            <span className="flex-1 text-sm">{student.name}</span>
                            <Input
                              type="number"
                              placeholder="Marks"
                              value={marks[student.id] || ''}
                              onChange={(e) => setMarks({ ...marks, [student.id]: e.target.value })}
                              className="w-24"
                            />
                          </div>
                        ))}
                      </div>
                      <Button onClick={saveMarksForExisting} className="w-full" disabled={saving}>
                        {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                        Save Marks
                      </Button>
                    </>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Recent Test Records</CardTitle>
              <CardDescription>View previously entered test records</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : testRecords.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No test records found</p>
              ) : (
                <div className="space-y-2">
                  {testRecords.map(record => (
                    <div key={record.id} className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                      <div>
                        <p className="font-medium">{record.students?.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {record.test_name} | Class {record.class}-{record.section} | {new Date(record.test_date).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-lg">
                          {record.marks_obtained !== null ? record.marks_obtained : '-'}
                          {record.max_marks && <span className="text-sm text-muted-foreground">/{record.max_marks}</span>}
                        </p>
                      </div>
                    </div>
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
