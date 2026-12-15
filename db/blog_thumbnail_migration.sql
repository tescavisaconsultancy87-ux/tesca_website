-- Add unique per-post cover image storage column to blog_posts
-- Idempotent: safe to re-run anytime in Supabase SQL Editor.

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS thumbnail_url TEXT;
