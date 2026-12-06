-- Enable live feed events for public posts, likes, and comments.
-- Row visibility remains governed by each table's existing SELECT RLS policies.
ALTER PUBLICATION supabase_realtime ADD TABLE public.posts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.post_likes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.post_comments;
