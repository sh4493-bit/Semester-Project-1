-- Matching pictures and captions for the sample data.
-- Run in the Supabase SQL editor AFTER schema.sql. Safe to re-run.
-- Only touches sample captions (stock-photo or /memes/ images); your own
-- captions are left alone. Caption ids are kept, so votes and favorites stay.

begin;

create temporary table meme_pairs (n int, file text, flavor text, content text) on commit drop;
insert into meme_pairs values
  (1,  'meeting',  'dry-wit',   'This meeting could have been an email. It could not, however, have been 112 slides.'),
  (2,  'dogdoor',  'wholesome', 'You were gone four whole minutes. He has aged. He has grieved. He forgives you.'),
  (3,  'salad',    'sarcasm',   'There is a leaf in it. Legally, this is a salad.'),
  (4,  'threeam',  'dry-wit',   'My brain at 3 a.m.: “Remember when you told the waiter ‘you too’?”'),
  (5,  'bus',      'sarcasm',   'My entire fitness routine is the 42 bus leaving without me.'),
  (6,  'pens',     'absurdist', 'Three exams tomorrow. Anyway, my pens are now sorted by emotional range.'),
  (7,  'dogboss',  'absurdist', 'New manager is a very good boy with very high expectations.'),
  (8,  'monday',   'dry-wit',   'Monday called. I let it go to voicemail.'),
  (9,  'cat',      'absurdist', 'Scientists need repeatable results. So do I. Hand me another mug.'),
  (10, 'plant',    'sarcasm',   'Plant parenting is going great. One of us is thriving.'),
  (11, 'soup',     'wholesome', 'Texted “im sick” once. Best friend materialized with soup.'),
  (12, 'beard',    'dad-jokes', 'I used to hate facial hair, but then it grew on me.'),
  (13, 'antigrav', 'dad-jokes', 'I’m reading a book about anti-gravity. I can’t put it down.'),
  (14, 'chair',    'sarcasm',   'Trust me, I did not need the instructions.'),
  (15, 'grandma',  'wholesome', 'Grandma learned one emoji and she is committed to it.'),
  (16, 'lost',     'dad-jokes', 'I’m not lost. I’m taking the scenic route to being found.');

insert into public.images (url, is_public, image_description, profile_id)
select '/memes/' || m.file || '.svg', true, m.content,
       (select id from public.profiles where is_superadmin limit 1)
from meme_pairs m
where not exists (select 1 from public.images i where i.url = '/memes/' || m.file || '.svg');

with sample as (
  select c.id, row_number() over (order by c.created_datetime_utc, c.id) as n
  from public.captions c
  join public.images i on i.id = c.image_id
  where i.url like 'https://picsum.photos/seed/lol%' or i.url like '/memes/%'
)
update public.captions c
set content = m.content,
    image_id = i.id,
    humor_flavor_id = f.id,
    voice = f.slug
from sample s
join meme_pairs m on m.n = s.n
join public.images i on i.url = '/memes/' || m.file || '.svg'
join public.humor_flavors f on f.slug = m.flavor
where c.id = s.id;

delete from public.images i
where i.url like 'https://picsum.photos/seed/lol%'
  and not exists (select 1 from public.captions c where c.image_id = i.id);

commit;
