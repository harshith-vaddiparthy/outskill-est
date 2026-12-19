ALTER POLICY "Studios read their own assistant messages" ON public.assistant_messages USING ((select auth.uid()) = user_id);
ALTER POLICY "Studios add their own assistant messages" ON public.assistant_messages WITH CHECK ((select auth.uid()) = user_id);
ALTER POLICY "Studios delete their own assistant messages" ON public.assistant_messages USING ((select auth.uid()) = user_id);