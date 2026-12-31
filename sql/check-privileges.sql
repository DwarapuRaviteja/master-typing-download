-- Run as project owner after setup. Expected: both table_read and table_write false for each row.
select r.role,
  has_table_privilege(r.role, 'mt_private.download_registrations', 'SELECT') as table_read,
  has_table_privilege(r.role, 'mt_private.download_registrations', 'INSERT') as table_write,
  has_function_privilege(r.role, 'public.mt_register_download(text,text,text)', 'EXECUTE') as registration_rpc
from (values ('anon'), ('authenticated')) as r(role);
-- Expected registration_rpc: anon false, authenticated true.
select schemaname, tablename, rowsecurity
from pg_tables where schemaname = 'mt_private' and tablename = 'download_registrations';
-- Expected rowsecurity = true.
