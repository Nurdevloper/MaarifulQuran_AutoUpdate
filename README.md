# মারিফুল কোরআন — স্বয়ংক্রিয় ওয়েব আপডেট

এই রিপোজিটরিতে অ্যাপের ওয়েব কনটেন্ট ও লাইভ আপডেট ব্যবস্থা রাখা হয়েছে। প্রথমবার APK/IPA ইনস্টল করার পর শুধু ওয়েব ফাইল বদলাতে নতুন APK/IPA লাগবে না।

## প্রথমবার ইনস্টল

1. **Actions → Build Android APK and iOS IPA → Run workflow** চালান; default `android`, চাইলে `ios` বা `both` বাছুন।
2. Actions run-এর artifact থেকে নির্বাচিত installer নামান। `both` বাছলে **Releases → Maariful Quran Initial Installers** থেকেও দুটোই পাবেন।
3. Android-এ APK ইনস্টল করুন। iOS-এ unsigned IPA-টি Sideloadly/AltStore দিয়ে সাইন করে ইনস্টল করুন।
4. অ্যাপ ইন্টারনেটে চালু রেখে খুলুন।

পুরোনো `Maarifulquran_Live` অ্যাপটি আগের আপডেট ঠিকানায় তৈরি। নতুন রিপোজিটরিতে যেতে নতুন Android APK অথবা iOS IPA একবার ইনস্টল করতে হবে।

## পরের ওয়েব আপডেট

1. `web/index.html` বদলান। প্রয়োজন হলে `web/pages/` বা `web/assets/`-এর ফাইলও আপলোড করুন।
2. শুধু live update চাইলে commit message-এ `[ota-only]` যোগ করুন।
3. `main` branch-এ **Commit changes** করুন। `Publish OTA Update` নিজে চলবে; `[ota-only]` থাকলে APK/IPA build এড়িয়ে যাবে।
4. আগে ইনস্টল করা অ্যাপ ইন্টারনেটে চালু থাকলে ছোট recovery bundle নিয়ে নিজে reload হবে, তারপর শুধু বদলানো ফাইলগুলো delta update হিসেবে নেবে।

`version.json` নিজে upload করার দরকার নেই; workflow নিজে তৈরি করবে। সাধারণ `web/` update-এ OTA এবং APK/IPA build দুটোই হবে; শুধু OTA চাইলে commit message-এ `[ota-only]` দিন। Native plugin, permission বা app identifier বদলালে নতুন installer-টি ইনস্টল করতে হবে।

Native OTA updater সর্বশেষ সক্রিয় bundle-এর version দেখে; ব্যর্থ update-এর version local storage-এ আটকে থাকে না। `notifyAppReady()` পেজের `<head>`-এর শুরুতেই চলে, যাতে ধীর পেজ লোডে updater নতুন bundle-কে ভুল করে rollback না করে। Delta manifest একই hash-যুক্ত built-in পৃষ্ঠা ফাইল পুনরায় ডাউনলোড না করে reuse করে। Recovery bundle-এ পৃষ্ঠা ফাইল না থাকলে delta শেষ হওয়া পর্যন্ত সেগুলো ইন্টারনেট থেকে দেখানো হয়, তাই আপডেটের সময় অ্যাপ অনলাইনে রাখুন। আপডেট ব্যর্থ হলে অ্যাপ retry করবে এবং toast দেখাবে।

## ঠিকানা

- OTA bundle: `https://nurdevloper.github.io/MaarifulQuran_AutoUpdate/bundle.zip`
- Manifest: `https://nurdevloper.github.io/MaarifulQuran_AutoUpdate/version.json`
- স্বয়ংক্রিয় প্রকাশ: `Publish OTA Update`
- APK/IPA build: `Build Android APK and iOS IPA`

IPA-তে signing certificate থাকে না। Sideload করার সময় Apple signing-এর মেয়াদ শেষ হলে refresh করতে হতে পারে; এটি ওয়েব OTA update থেকে আলাদা।
