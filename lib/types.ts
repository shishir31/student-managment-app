export interface Profile {
  id: string
  full_name: string
  email: string | null
  school_name: string | null
  created_at: string
  updated_at: string
}

export interface Student {
  id: string
  user_id: string
  name: string
  class: string
  section: string
  roll_no: number | null
  mobile_no: string | null
  created_at: string
}

export interface SportsAttendance {
  id: string
  user_id: string
  student_id: string
  date: string
  status: 'P' | 'A'
  created_at: string
  students?: Student
}

export interface TestRecord {
  id: string
  user_id: string
  student_id: string
  test_name: string
  class: string
  section: string
  marks_obtained: number | null
  max_marks: number | null
  test_date: string
  created_at: string
  students?: Student
}

export interface PracticalTest {
  id: string
  user_id: string
  student_id: string
  class: string
  section: string
  run_50m: string | null
  push_ups: string | null
  sit_ups: string | null
  shuttle_run: string | null
  skill_test_1: string | null
  skill_test_2: string | null
  test_date: string
  created_at: string
  students?: Student
}

export interface StockInventory {
  id: string
  item_description: string
  opening_balance: number
  new_stock: number
  issued_quantity: number
  damaged_quantity: number
  closing_balance: number
  last_updated_by: string | null
  created_at: string
  updated_at: string
}
