-- Add atomic increment RPC for document downloads to prevent race conditions
CREATE OR REPLACE FUNCTION increment_doc_download(doc_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE public.doc_library
  SET download_count = COALESCE(download_count, 0) + 1
  WHERE id = doc_id;
END;
$$ LANGUAGE plpgsql;
