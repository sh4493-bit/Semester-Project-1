-- Real photos from the course teaching data (public, shared "common use" images),
-- each paired with a caption written for it.
-- Run in the Supabase SQL editor after schema.sql. Safe to re-run.
-- Only touches sample captions; caption ids are kept, so votes and favorites stay.

begin;

create temporary table photo_pairs (n int, url text, flavor text, content text) on commit drop;
insert into photo_pairs values
  (1, 'https://images.crackd.ai/fcbd8ed7-39aa-4c99-a4ad-220f298b9adb/0f7c872d-80fe-46e6-b362-0f54aab770f2.jpeg',
       'absurdist', 'Excuse me. Did I just hear a bread bag open?'),
  (2, 'https://images.crackd.ai/2877cb7c-4ef9-4fcc-921c-8ca87d6ed47f/0360bd19-83d7-4423-a95e-093fb4b8d4cb.jpeg',
       'sarcasm', 'You. Yes, you. You said “five more minutes” an hour ago.'),
  (3, 'https://images.crackd.ai/2877cb7c-4ef9-4fcc-921c-8ca87d6ed47f/212a3238-23bf-4b2b-9159-06293ae5e19d.png',
       'dry-wit', 'Me celebrating after submitting at 11:59:58.'),
  (4, 'https://images.crackd.ai/69ba98ef-af58-4d3b-84d4-a5bfd677707f/9d6d5e22-33ca-4e1b-a94e-2256696de1b6.jpeg',
       'sarcasm', 'Bought a lovely new bed. The cat chose the luggage.'),
  (5, 'https://images.crackd.ai/bf478bd5-f993-48cb-aa30-3d4df2aa5952/c793936e-a846-410a-9ac1-701b1b21bf0e.jpeg',
       'dad-jokes', 'Finally, a dessert with my seal of approval.'),
  (6, 'https://images.crackd.ai/fcbd8ed7-39aa-4c99-a4ad-220f298b9adb/4c12fe45-d99d-4cf2-947a-da625316c21c.jpeg',
       'dry-wit', 'Waiting for the campus shuttle like it owes me money.'),
  (7, 'https://images.crackd.ai/0fae3aa5-e009-4bbf-a1dc-6d7d84b9191b/0312945d-5f6c-428f-9f9e-e8b3faba409a.png',
       'dry-wit', 'The professor: “You should all be almost done by now.”'),
  (8, 'https://images.crackd.ai/2877cb7c-4ef9-4fcc-921c-8ca87d6ed47f/56873dda-bfbd-4831-a70b-0b1232ea20ef.png',
       'sarcasm', 'I don’t know the rules. I’m here for the drinks.'),
  (9, 'https://images.crackd.ai/0fae3aa5-e009-4bbf-a1dc-6d7d84b9191b/a63aacb1-99a3-4141-9483-d46ed3122e55.jpeg',
       'absurdist', 'Group project: one presenter and two people who just found out.'),
  (10, 'https://images.crackd.ai/3caa0904-5aa6-4e7a-ad80-6d9bc0a6be0b/73b0a209-624a-4a5a-8099-368559c6515c.jpeg',
       'absurdist', 'The restroom is for paying customers only, sir.'),
  (11, 'https://images.crackd.ai/2877cb7c-4ef9-4fcc-921c-8ca87d6ed47f/9dde9a74-1066-4c57-a999-0b92b1b1a07d.jpeg',
       'dry-wit', 'I saw you take the last dumpling.'),
  (12, 'https://images.crackd.ai/fcbd8ed7-39aa-4c99-a4ad-220f298b9adb/077d687f-f38c-4bf4-8ffc-e10a888bfc2e.jpeg',
       'absurdist', 'Sitting here until someone explains my student loans.'),
  (13, 'https://images.crackd.ai/fcbd8ed7-39aa-4c99-a4ad-220f298b9adb/54e4441c-9320-4e6f-9d7b-9ad8ddd8fa75.jpeg',
       'wholesome', 'Class got cancelled and the news reached his whole body at once.'),
  (14, 'https://images.crackd.ai/bcef7c06-f735-4913-9ed9-337681d19efb/517a7d1c-0025-437d-b513-fff1f4346f3f.jpeg',
       'wholesome', 'Bring-your-kid-to-campus day went very well.'),
  (15, 'https://images.crackd.ai/42129dcc-250b-45c1-af3e-bde1fb144111/da55ebcc-1b78-49c7-9ccc-b2a1e6abb551.webp',
       'wholesome', 'Tiny face. Huge pumpkin. Doing his best.'),
  (16, 'https://images.crackd.ai/42129dcc-250b-45c1-af3e-bde1fb144111/3150017d-3e21-4c71-bce9-2b46dae3360e.webp',
       'dad-jokes', 'Caught them without their wrappers. Very sweet, slightly awkward.');

insert into public.images (url, is_public, image_description, profile_id)
select p.url, true, p.content, (select id from public.profiles where is_superadmin limit 1)
from photo_pairs p
where not exists (select 1 from public.images i where i.url = p.url);

with sample as (
  select c.id, row_number() over (order by c.created_datetime_utc, c.id) as n
  from public.captions c
  join public.images i on i.id = c.image_id
  where i.url like 'https://picsum.photos/seed/lol%'
     or i.url like '/memes/%'
     or i.url in (select url from photo_pairs)
)
update public.captions c
set content = p.content,
    image_id = i.id,
    humor_flavor_id = f.id,
    voice = f.slug
from sample s
join photo_pairs p on p.n = s.n
join public.images i on i.url = p.url
join public.humor_flavors f on f.slug = p.flavor
where c.id = s.id;

delete from public.images i
where (i.url like 'https://picsum.photos/seed/lol%' or i.url like '/memes/%')
  and not exists (select 1 from public.captions c where c.image_id = i.id);

commit;
