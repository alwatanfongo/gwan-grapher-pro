GWAN GRAPHER PRO WEBSITE
========================

WHAT IS INCLUDED
- index.html: complete responsive website
- images/: wedding photography, mascot and studio rental images
- videos/: three wedding highlight MP4 files

WEBSITE SECTIONS
1. Wedding photography gallery (click a photo to enlarge it)
2. Bridal portraits and ceremony photographs
3. GWAN FUN MASCOT rental services
4. GWAN Studio Rental equipment hire
5. Wedding video highlights (playable on the website)
6. Instagram, Facebook, WhatsApp and email contact links

PUBLISHING TO THE EXISTING GITHUB REPOSITORY
Repository: https://github.com/alwatanfongo/gwan-grapher-pro
Branch: main

IMPORTANT: Upload the CONTENTS of this folder to the ROOT of the existing repository.
The repository root must directly contain index.html, images/, videos/ and README.txt.
Do not upload the enclosing folder as an extra nested directory. Do not delete or change
any other server projects or Coolify resources.

HOW TO ADD MORE PHOTOS LATER
1. Copy the new JPG, JPEG, PNG or WEBP image into images/.
2. Give it a simple filename, e.g. wedding-moment-06.webp. Avoid spaces where possible.
3. Open index.html and copy one existing photo button in the relevant gallery.
4. Change both occurrences of the old image filename in data-full and src to the new filename.
5. Save, commit and push the changes to the main branch. Coolify should redeploy from GitHub.

Example gallery entry:
<button class="photo" data-full="images/wedding-moment-06.webp">
  <img src="images/wedding-moment-06.webp" alt="Wedding photograph description">
</button>

HOW TO ADD MORE VIDEOS LATER
1. Copy the MP4 video into videos/. MP4 (H.264) is recommended for browser compatibility.
2. Use a simple filename, e.g. wedding-highlight-04.mp4.
3. Copy one existing video-card block in the Wedding Films section of index.html.
4. Change the source path to videos/wedding-highlight-04.mp4 and update its title/description.
5. Save, commit and push to GitHub.

Example video source:
<video controls playsinline preload="metadata">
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
and compress them for web playback.
