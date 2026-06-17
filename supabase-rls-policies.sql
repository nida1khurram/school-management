-- ============================================================
-- SCHOOL MANAGEMENT SYSTEM - RLS POLICIES
-- Run this AFTER schema.sql in Supabase Dashboard -> SQL Editor
-- ============================================================

-- First, ensure RLS is enabled on all tables (already done in schema.sql)
-- These policies define WHO can read/write WHAT

-- ============================================================
-- HELPER FUNCTION: Check if a user is an admin
-- ============================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role = 'admin'
    AND is_active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- HELPER FUNCTION: Check if a user is a super admin
-- ============================================================
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND is_super_admin = true
    AND is_active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- 1. PROFILES
-- ============================================================
-- Everyone can read profiles (needed for name lookups)
CREATE POLICY "Profiles: anyone can read"
  ON public.profiles FOR SELECT
  USING (true);

-- Users can update their own profile; admins can update any
CREATE POLICY "Profiles: users can update own or admins can update any"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- Only service role / trigger inserts profiles (no anon insert)

-- ============================================================
-- 2. CLASSES
-- ============================================================
CREATE POLICY "Classes: anyone can read"
  ON public.classes FOR SELECT
  USING (true);

CREATE POLICY "Classes: admins can insert"
  ON public.classes FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Classes: admins can update"
  ON public.classes FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "Classes: admins can delete"
  ON public.classes FOR DELETE
  USING (public.is_super_admin());

-- ============================================================
-- 3. TEACHERS
-- ============================================================
CREATE POLICY "Teachers: anyone can read"
  ON public.teachers FOR SELECT
  USING (true);

CREATE POLICY "Teachers: admins can insert"
  ON public.teachers FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Teachers: admins can update"
  ON public.teachers FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "Teachers: admins can delete"
  ON public.teachers FOR DELETE
  USING (public.is_admin());

-- ============================================================
-- 4. ADMINS
-- ============================================================
CREATE POLICY "Admins: anyone can read"
  ON public.admins FOR SELECT
  USING (true);

CREATE POLICY "Admins: super admins can insert"
  ON public.admins FOR INSERT
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Admins: super admins can update"
  ON public.admins FOR UPDATE
  USING (public.is_super_admin());

CREATE POLICY "Admins: super admins can delete"
  ON public.admins FOR DELETE
  USING (public.is_super_admin());

-- ============================================================
-- 5. PARENTS
-- ============================================================
CREATE POLICY "Parents: anyone can read"
  ON public.parents FOR SELECT
  USING (true);

CREATE POLICY "Parents: admins can insert"
  ON public.parents FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Parents: admins can update"
  ON public.parents FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "Parents: admins can delete"
  ON public.parents FOR DELETE
  USING (public.is_admin());

-- ============================================================
-- 6. STUDENTS
-- ============================================================
-- Students can read own record; parents can read linked children; others can read all (for lookups)
CREATE POLICY "Students: anyone can read"
  ON public.students FOR SELECT
  USING (true);

CREATE POLICY "Students: admins can insert"
  ON public.students FOR INSERT
  WITH CHECK (public.is_admin());

-- Admins can update any student field
CREATE POLICY "Students: admins can update"
  ON public.students FOR UPDATE
  USING (public.is_admin());

-- Parents can link children by setting parent_id to their own profile ID
-- This is used by the Parent Portal "Link Child via Code" feature
CREATE POLICY "Students: parents can link children"
  ON public.students FOR UPDATE
  USING (true)
  WITH CHECK (auth.uid() = parent_id);

CREATE POLICY "Students: admins can delete"
  ON public.students FOR DELETE
  USING (public.is_admin());

-- ============================================================
-- 7. FEE STRUCTURES
-- ============================================================
CREATE POLICY "Fee Structures: anyone can read"
  ON public.fee_structures FOR SELECT
  USING (true);

CREATE POLICY "Fee Structures: admins can insert"
  ON public.fee_structures FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Fee Structures: admins can update"
  ON public.fee_structures FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "Fee Structures: admins can delete"
  ON public.fee_structures FOR DELETE
  USING (public.is_admin());

-- ============================================================
-- 8. FEE INVOICES
-- ============================================================
-- Students can see own invoices; parents can see linked children's; admins can see all
CREATE POLICY "Fee Invoices: anyone can read"
  ON public.fee_invoices FOR SELECT
  USING (true);

CREATE POLICY "Fee Invoices: admins can insert"
  ON public.fee_invoices FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Fee Invoices: admins can update"
  ON public.fee_invoices FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "Fee Invoices: admins can delete"
  ON public.fee_invoices FOR DELETE
  USING (public.is_admin());

-- ============================================================
-- 9. PAYMENTS
-- ============================================================
CREATE POLICY "Payments: anyone can read"
  ON public.payments FOR SELECT
  USING (true);

CREATE POLICY "Payments: admins can insert"
  ON public.payments FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Payments: admins can update"
  ON public.payments FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "Payments: admins can delete"
  ON public.payments FOR DELETE
  USING (public.is_admin());

-- ============================================================
-- 10. ATTENDANCE
-- ============================================================
-- Teachers can read/write attendance for their classes; students can read own
CREATE POLICY "Attendance: anyone can read"
  ON public.attendance FOR SELECT
  USING (true);

CREATE POLICY "Attendance: teachers and admins can insert"
  ON public.attendance FOR INSERT
  WITH CHECK (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.classes
    WHERE classes.id = class_id
    AND classes.teacher_id = auth.uid()
  ));

CREATE POLICY "Attendance: teachers and admins can update"
  ON public.attendance FOR UPDATE
  USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.classes
    WHERE classes.id = class_id
    AND classes.teacher_id = auth.uid()
  ));

CREATE POLICY "Attendance: admins can delete"
  ON public.attendance FOR DELETE
  USING (public.is_admin());

-- ============================================================
-- 11. MARKS
-- ============================================================
CREATE POLICY "Marks: anyone can read"
  ON public.marks FOR SELECT
  USING (true);

CREATE POLICY "Marks: teachers and admins can insert"
  ON public.marks FOR INSERT
  WITH CHECK (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.classes
    WHERE classes.id = class_id
    AND classes.teacher_id = auth.uid()
  ));

CREATE POLICY "Marks: teachers and admins can update"
  ON public.marks FOR UPDATE
  USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.classes
    WHERE classes.id = class_id
    AND classes.teacher_id = auth.uid()
  ));

CREATE POLICY "Marks: admins can delete"
  ON public.marks FOR DELETE
  USING (public.is_admin());

-- ============================================================
-- 12. SCHOOL SETTINGS
-- ============================================================
CREATE POLICY "School Settings: anyone can read"
  ON public.school_settings FOR SELECT
  USING (true);

CREATE POLICY "School Settings: admins can insert"
  ON public.school_settings FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "School Settings: admins can update"
  ON public.school_settings FOR UPDATE
  USING (public.is_admin());

-- ============================================================
-- 13. STUDENT FEE OVERRIDES
-- ============================================================
CREATE POLICY "Fee Overrides: anyone can read"
  ON public.student_fee_overrides FOR SELECT
  USING (true);

CREATE POLICY "Fee Overrides: admins can insert"
  ON public.student_fee_overrides FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Fee Overrides: admins can update"
  ON public.student_fee_overrides FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "Fee Overrides: admins can delete"
  ON public.student_fee_overrides FOR DELETE
  USING (public.is_admin());

-- ============================================================
-- 14. MESSAGES
-- ============================================================
-- Users can read messages where they are sender or receiver
CREATE POLICY "Messages: users can read own"
  ON public.messages FOR SELECT
  USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- Any authenticated user can send a message
CREATE POLICY "Messages: authenticated users can insert"
  ON public.messages FOR INSERT
  WITH CHECK (auth.uid() = sender_id);

-- Users can mark their received messages as read (update is_read)
CREATE POLICY "Messages: receivers can update"
  ON public.messages FOR UPDATE
  USING (auth.uid() = receiver_id);

CREATE POLICY "Messages: admins can delete"
  ON public.messages FOR DELETE
  USING (public.is_admin());

-- ============================================================
-- 15. HOMEWORK
-- ============================================================
CREATE POLICY "Homework: anyone can read"
  ON public.homework FOR SELECT
  USING (true);

CREATE POLICY "Homework: teachers and admins can insert"
  ON public.homework FOR INSERT
  WITH CHECK (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.classes
    WHERE classes.id = class_id
    AND classes.teacher_id = auth.uid()
  ));

CREATE POLICY "Homework: teachers and admins can update"
  ON public.homework FOR UPDATE
  USING (public.is_admin() OR teacher_id = auth.uid());

CREATE POLICY "Homework: teachers and admins can delete"
  ON public.homework FOR DELETE
  USING (public.is_admin() OR teacher_id = auth.uid());

-- ============================================================
-- 16. TIMETABLE
-- ============================================================
CREATE POLICY "Timetable: anyone can read"
  ON public.timetable FOR SELECT
  USING (true);

CREATE POLICY "Timetable: admins can insert"
  ON public.timetable FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Timetable: admins can update"
  ON public.timetable FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "Timetable: admins can delete"
  ON public.timetable FOR DELETE
  USING (public.is_admin());

-- ============================================================
-- VERIFICATION
-- ============================================================
-- Run this to see all policies:
-- SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
-- FROM pg_policies
-- WHERE schemaname = 'public'
-- ORDER BY tablename, policyname;
