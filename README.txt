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

COOLIFY DEPLOYMENT
The site is served by the Node.js server in this repository, not by the old static
Nginx pack. Use the Dockerfile. Set Ports Exposes to 3000 and leave Ports Mappings
empty, so Traefik reaches the container without binding port 3000 on the host.
PostgreSQL is a separate Coolify database. Uploads live on a volume at /data/uploads.
Follow deploy/COOLIFY.txt. Do not switch other applications, and do not use Supabase.
The original photographs and films in images/ and videos/ are still served.

HOW TO ADD MORE PHOTOS LATER
Use /admin.html after PostgreSQL is connected: upload the photo, then press Publish.
You can still add a built-in photograph by copying it into images/ and adding a photo
button in index.html, which is how the original gallery is stored.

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
Open /admin.html and sign in. There is no public registration and only one owner.
Until PostgreSQL is connected, the dashboard explains what is missing and does not
pretend that an upload succeeded. The public pages keep the photographs and films
already in images/ and videos/.

The dashboard can upload photos and videos, preview them, edit the title, description
and category, publish, unpublish and delete them. It can also edit the service text,
phone, email, WhatsApp number, and the three social profile cards.

Categories: Wedding gallery, Birthday & events, Wedding videos, Mascot hire,
Studio equipment. Profile pictures are stored separately and are not mixed into the
galleries.

Published catalogue items are added to the matching section the next time a visitor
opens the website. The original photographs and films stay on the page as well.

BACKEND
Node.js serves the website and the /api routes. PostgreSQL, created as its own
Coolify service, stores the owner account, sessions and catalogue. Uploaded files
are stored on a Docker volume at /data/uploads. Supabase is not used.

Passwords are stored with scrypt. The session cookie is HTTP-only. A separate
CSRF token is required for every change. Eight wrong passwords from the same
address lock sign-in for 15 minutes. The database URL never goes into the browser.

Environment variables are listed in .env.example. The Coolify steps are in
deploy/COOLIFY.txt.

The server creates the tables on startup. You do not run schema SQL by hand unless
you want to inspect postgres/schema.sql.

COOLIFY
Keep this GitHub repository and the existing website application.
Change that application from the static nginx build to the Dockerfile, port 3000.
Add a new PostgreSQL service and a volume mounted at /data/uploads.
Do not change or stop other applications on the Contabo server.
The site is not production-ready until that deploy has been done and you have
signed in and published a file. See deploy/COOLIFY.txt.


