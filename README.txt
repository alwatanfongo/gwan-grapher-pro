GWAN GRAPHER PRO WEBSITE
========================

WHAT IS INCLUDED
- index.html: complete responsive website
- images/: wedding photography, mascot and studio rental images
- videos/: three wedding highlight MP4 files

WEBSITE SECTIONS
1. Wedding photography gallery (click a photo to enlarge it, then use arrows or swipe)
2. Bridal portraits and ceremony photographs
3. GWAN FUN MASCOT rental services
4. GWAN Studio Rental equipment hire
5. Wedding video highlights (playable on the website)
6. Instagram, Facebook, WhatsApp and email contact links
7. Enquiry note that opens WhatsApp with the service, name, date and message

PUBLISHING TO THE EXISTING GITHUB REPOSITORY
Repository: https://github.com/alwatanfongo/gwan-grapher-pro
Branch: main

IMPORTANT: Upload the CONTENTS of this folder to the ROOT of the existing repository.
The repository root must directly contain index.html, images/, videos/ and README.txt.
Do not upload the enclosing folder as an extra nested directory. Do not delete or change
any other server projects or Coolify resources.

COOLIFY STATIC DEPLOYMENT (nginx)
This website is finished HTML, CSS and JavaScript. It does not need Node, npm or a build step.
In Coolify keep the build pack on Static so it is packaged with Nginx (nginx:alpine).
Base directory: /
Do not switch this repository to Nixpacks or a Node build pack.
Leave images/ and videos/ at the repository root next to index.html.
If you customise Nginx in Coolify, keep port 80, serve the site root, and allow video files
to be requested normally so the wedding highlights can play.

HOW TO ADD MORE PHOTOS LATER
1. Copy the new JPG, JPEG, PNG or WEBP image into images/.
2. Give it a simple filename, e.g. wedding-moment-06.webp. Avoid spaces where possible.
3. Open index.html and copy one existing photo button in the relevant gallery.
4. Change both occurrences of the old image filename in data-full and src to the new filename.
5. Save, commit and push the changes to the main branch. Coolify should redeploy from GitHub.

Example gallery entry:
<button class="photo" type="button" data-full="images/wedding-moment-06.webp">
  <img src="images/wedding-moment-06.webp" alt="Wedding photograph description">
</button>

HOW TO ADD MORE VIDEOS LATER
1. Copy the MP4 video into videos/. MP4 (H.264) is recommended for browser compatibility.
2. Use a simple filename, e.g. wedding-highlight-04.mp4.
3. Copy one existing video-card block in the Wedding Films section of index.html.
4. Change the source path to videos/wedding-highlight-04.mp4 and update its title/description.
5. Save, commit and push to GitHub.

Example video source:
<video controls playsinline preload="none" poster="images/wedding-moment-01.webp">
  <source src="videos/wedding-highlight-04.mp4" type="video/mp4">
</video>

CONTACT DETAILS INCLUDED
Phone / WhatsApp: +255 676 664 589
Email: oberty677@gmail.com
Instagram photography: https://www.instagram.com/gwan_grapher_pro
Facebook: https://www.facebook.com/share/1FowTEMAM1/
Instagram mascots: https://www.instagram.com/gwan_mascots

NOTE ABOUT VIDEO FILES
The included videos total about 35 MB. For faster mobile loading, keep future clips short
and compress them for web playback. The page does not download a video until someone presses play.
Uploaded videos must be MP4 or WEBM and 50 MB or smaller.

RESPONSIVE PICTURES AND FILMS
Gallery photographs, the mascot poster and the studio poster are shown at their real
proportions. They are not cropped or stretched. The hero banner is still a full-bleed
background. Videos use the player controls and stay inside the screen on phones.

OWNER DASHBOARD
Open admin.html and sign in. There is no public registration and only one owner.
Until Supabase is connected, the dashboard explains what is missing and does not pretend
that an upload succeeded. The public pages keep the photographs and films already in
images/ and videos/.

The dashboard can upload photos and videos, preview them, edit the title, description
and category, publish, unpublish and delete them. It can also edit the service text,
phone, email, WhatsApp number, and the three social profile cards.

Categories: Wedding gallery, Birthday & events, Wedding videos, Mascot hire,
Studio equipment. Profile pictures are stored separately and are not mixed into the
galleries.

Published catalogue items are added to the matching section the next time a visitor
opens the website. The original photographs and films stay on the page as well.

BACKEND
Supabase provides the database, login and private file storage.
Row Level Security is the server-side check: only the row in public.admins can change
anything. The website never receives the service_role key.

Environment variables, used by the Dockerfile entrypoint:
- SUPABASE_URL: the project URL, for example https://YOUR_PROJECT.supabase.co
- SUPABASE_ANON_KEY: the anon public key only

If Coolify stays on the Static build pack, it does not inject those variables.
Put the same two values in config.js instead. Do not put the service_role key there.

ONE-TIME SETUP
1. Create a Supabase project.
2. In the SQL Editor, run supabase/schema.sql.
3. Authentication: Email on. Turn off “Allow new users to sign up”.
4. Authentication → Users → Add user. Choose the owner email and a private password.
5. Run, with that email:
   insert into public.admins (id, email)
   select id, email from auth.users
   where email = 'owner@example.com';
6. Set the two environment variables and redeploy, or edit config.js.
7. Open admin.html and sign in.

COOLIFY
The public site is still static HTML. Keep the existing Static build pack and base
directory / if you edit config.js by hand.
To inject the environment variables, switch that resource to the Dockerfile in this
repository. The image is nginx:alpine and listens on port 80. Do not switch on a
Node or Nixpacks build.

The owner page is /admin.html.

