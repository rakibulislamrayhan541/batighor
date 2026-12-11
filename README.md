# বাতিঘর (Batighor) — সেটআপ গাইড

## ফোল্ডার কাঠামো
```
batighor/
├── index.html        প্রচ্ছদ + লেখা ও ঘোষণা
├── gallery.html      গ্যালারি + লাইটবক্স
├── advisors.html     উপদেষ্টামণ্ডলী
├── committee.html    কার্যনির্বাহী কমিটি + সাধারণ সদস্য (সার্চসহ)
├── about.html        আমাদের কথা
├── admin.html        অ্যাডমিন প্যানেল (লগইন সুরক্ষিত)
├── css/style.css
├── js/app.js         Firebase/Cloudinary কনফিগ + সব পাবলিক পেজের কোড
├── js/admin.js       অ্যাডমিন ড্যাশবোর্ডের কোড
└── firestore.rules   Firestore নিরাপত্তা নিয়ম
```

## ১. Firebase (ফ্রি, ক্রেডিট কার্ড লাগবে না)
1. https://console.firebase.google.com → **Add project** → নাম দিন `batighor` → Analytics বন্ধ রাখতে পারেন → Create।
2. **Build → Authentication → Get started → Sign-in method → Email/Password → Enable**।
3. **Users** ট্যাবে **Add user** → আপনার ইমেইল ও শক্ত পাসওয়ার্ড দিন। তৈরি হলে তালিকা থেকে **User UID** কপি করুন।
4. **Build → Firestore Database → Create database** → লোকেশন `asia-south1` (বা কাছের যেকোনো) → **Start in production mode**।
5. Firestore-এর **Rules** ট্যাবে `firestore.rules` ফাইলের লেখা পেস্ট করুন, `YOUR_OWNER_UID` বদলে ধাপ ৩-এর UID বসান → **Publish**।
6. **Project settings (⚙️) → General → Your apps → Web (`</>`)** → অ্যাপের নাম দিন → Register। যে `firebaseConfig` দেখাবে, সেটি `js/app.js`-এর উপরের `firebaseConfig`-এ বসান।
7. **Authentication → Settings → Authorized domains**-এ পরে Netlify-এর ডোমেইন (যেমন `batighor.netlify.app`) যোগ করুন।

> প্রথমবার কোনো পেজ লোড হলে ব্রাউজার কনসোলে Firestore একটি "index" তৈরির লিংক দিতে পারে — সেই লিংকে ক্লিক করে Create দিন (সাধারণত লাগে না)।

## ২. Cloudinary (ফ্রি, ক্রেডিট কার্ড লাগবে না)
1. https://cloudinary.com → ফ্রি অ্যাকাউন্ট খুলুন।
2. Dashboard-এ আপনার **Cloud name** দেখুন।
3. **Settings (⚙️) → Upload → Upload presets → Add upload preset**।
4. **Signing mode: Unsigned** নির্বাচন করুন, ফোল্ডার `batighor` দিতে পারেন → Save। প্রিসেটের নাম কপি করুন।
5. `js/app.js`-এ `CLOUDINARY_CLOUD_NAME` ও `CLOUDINARY_UPLOAD_PRESET` বসান।

> দ্রষ্টব্য: Unsigned প্রিসেট দিয়ে ব্রাউজার থেকে ছবি মোছা যায় না। অ্যাডমিন প্যানেলে "মুছুন" দিলে ছবিটি ওয়েবসাইট থেকে সরে যায়; Cloudinary থেকেও মুছতে চাইলে Cloudinary-এর Media Library থেকে মুছুন।

## ৩. VS Code-এ চালানো
1. VS Code-এ `batighor` ফোল্ডারটি খুলুন (File → Open Folder)।
2. Extensions থেকে **Live Server** ইনস্টল করুন।
3. `index.html`-এ রাইট-ক্লিক → **Open with Live Server**।
   (ES module ব্যবহারের কারণে সরাসরি ফাইল ডাবল-ক্লিক করে খুললে কাজ করবে না — Live Server লাগবে।)
4. `http://127.0.0.1:5500/admin.html`-এ গিয়ে লগইন করে কনটেন্ট যোগ করুন।
   Firebase-এর Authorized domains-এ `127.0.0.1` না থাকলে যোগ করুন (`localhost` সাধারণত আগে থেকেই থাকে)।

## ৪. Netlify-তে ফ্রি হোস্টিং
1. https://app.netlify.com → ফ্রি অ্যাকাউন্ট খুলুন।
2. **Add new site → Deploy manually** → পুরো `batighor` ফোল্ডারটি টেনে ছেড়ে দিন।
3. কয়েক সেকেন্ডে লাইভ! **Site configuration → Change site name** দিয়ে নাম দিন `batighor` → ঠিকানা হবে `https://batighor.netlify.app` (নাম খালি থাকলে)।
4. এই ঠিকানাটি Firebase-এর **Authorized domains**-এ যোগ করুন।
5. পরে কোড বদলালে আবার **Deploys** পেজে ফোল্ডার টেনে দিন। (চাইলে GitHub-এ রেখে "Import from Git" দিলে স্বয়ংক্রিয় ডিপ্লয় হবে।)

## ব্যবহার
- অ্যাডমিন প্যানেল: `https://<আপনার-সাইট>.netlify.app/admin.html`
- সেখান থেকে লেখা, "আমাদের কথা", লোগো, গ্যালারি, উপদেষ্টা, কমিটি ও সদস্য — সব কিছু কোড না ছুঁয়েই পরিচালনা করুন।
- "ক্রম" ঘরে ছোট সংখ্যা দিলে সেই ব্যক্তি তালিকায় আগে দেখাবে (যেমন সভাপতি = ১)।
