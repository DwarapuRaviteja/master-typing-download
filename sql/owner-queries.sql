-- Run these queries ONLY in the owner-controlled SQL Editor.
-- List and export the verified registrations:
select full_name, gender, email, email_verified, first_registered_at, last_registered_at
from mt_private.download_registrations
order by last_registered_at desc;

-- Number of registered people:
select count(*) as verified_registrations from mt_private.download_registrations;

-- Optional deletion on a legitimate visitor request (replace placeholder, uncomment):
-- delete from mt_private.download_registrations where email = lower('visitor@example.com');
-- You can also delete the corresponding Auth user in the private console.

-- Search by name or email (change the keyword):
select full_name, gender, email, last_registered_at
from mt_private.download_registrations
where full_name ilike '%search term%' or email ilike '%search term%'
order by last_registered_at desc;

-- Verified registrations grouped by chosen gender:
select gender, count(*) as registrations
from mt_private.download_registrations group by gender order by registrations desc;
