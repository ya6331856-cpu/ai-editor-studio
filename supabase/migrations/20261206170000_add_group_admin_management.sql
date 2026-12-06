-- Secure group rename, member removal, and self-leave.
-- Admins may rename groups and remove participants; members may leave.
-- A group can never be left without at least one admin.

REVOKE UPDATE ON TABLE public.conversations FROM authenticated;
GRANT UPDATE (name) ON TABLE public.conversations TO authenticated;

DROP POLICY IF EXISTS "Group admins can rename conversations" ON public.conversations;
CREATE POLICY "Group admins can rename conversations"
ON public.conversations
FOR UPDATE
TO authenticated
USING (
  kind = 'group'
  AND private.is_conversation_admin(id)
)
WITH CHECK (
  kind = 'group'
  AND private.is_conversation_admin(id)
);

GRANT DELETE ON TABLE public.conversation_participants TO authenticated;

DROP POLICY IF EXISTS "Group members can leave and admins can remove members" ON public.conversation_participants;
CREATE POLICY "Group members can leave and admins can remove members"
ON public.conversation_participants
FOR DELETE
TO authenticated
USING (
  private.is_conversation_member(conversation_id)
  AND (
    user_id = (SELECT auth.uid())
    OR private.is_conversation_admin(conversation_id)
  )
  AND EXISTS (
    SELECT 1
    FROM public.conversations c
    WHERE c.id = conversation_id
      AND c.kind = 'group'
  )
);

CREATE OR REPLACE FUNCTION private.prevent_last_group_admin_removal()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public, private
AS $function$
DECLARE
  group_kind text;
  admin_count integer;
BEGIN
  IF OLD.role <> 'admin' THEN
    RETURN OLD;
  END IF;

  SELECT c.kind
    INTO group_kind
    FROM public.conversations AS c
   WHERE c.id = OLD.conversation_id;

  IF group_kind <> 'group' THEN
    RETURN OLD;
  END IF;

  SELECT count(*)
    INTO admin_count
    FROM public.conversation_participants AS cp
   WHERE cp.conversation_id = OLD.conversation_id
     AND cp.role = 'admin';

  IF admin_count <= 1 THEN
    RAISE EXCEPTION 'A group must keep at least one admin.'
      USING ERRCODE = '23514';
  END IF;

  RETURN OLD;
END;
$function$;

DROP TRIGGER IF EXISTS prevent_last_group_admin_removal
  ON public.conversation_participants;
CREATE TRIGGER prevent_last_group_admin_removal
BEFORE DELETE ON public.conversation_participants
FOR EACH ROW
EXECUTE FUNCTION private.prevent_last_group_admin_removal();

REVOKE ALL ON FUNCTION private.prevent_last_group_admin_removal() FROM PUBLIC, anon, authenticated;
