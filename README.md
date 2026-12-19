# মারিফুল কোরআন — স্বয়ংক্রিয় ওয়েব আপডেট

এই রিপোজিটরিতে অ্যাপের ওয়েব কনটেন্ট ও লাইভ আপডেট ব্যবস্থা রাখা হয়েছে। প্রথমবার APK/IPA ইনস্টল করার পর শুধু ওয়েব ফাইল বদলাতে নতুন APK/IPA লাগবে না।

## প্রথমবার ইনস্টল

1. **Actions → Build Initial APK and IPA → Run workflow** চালান।
2. রান সফল হলে **Releases → Maariful Quran Initial Installers** থেকে APK ও IPA নামান।
3. Android-এ APK ইনস্টল করুন। iOS-এ unsigned IPA-টি Sideloadly/AltStore দিয়ে সাইন করে ইনস্টল করুন।
4. অ্যাপ ইন্টারনেটে চালু রেখে খুলুন।

পুরোনো `Maarifulquran_Live` অ্যাপটি আগের আপডেট ঠিকানায় তৈরি। নতুন রিপোজিটরিতে যেতে নতুন APK ও IPA একবার ইনস্টল করতে হবে।

## পরের ওয়েব আপডেট

1. `web/index.html` বদলান। প্রয়োজন হলে `web/pages/` বা `web/assets/`-এর ফাইলও আপলোড করুন।
2. `main` branch-এ **Commit changes** করুন।
3. `Publish OTA Update` workflow নিজে চলবে। সফল হলে `version.json` ও `bundle.zip` GitHub Pages-এ প্রকাশ হবে।
4. অ্যাপ ইন্টারনেটে চালু থাকলে আপডেট পরীক্ষা করবে, নতুন bundle নামাবে এবং নিজে reload হবে।

`version.json` নিজে upload করার দরকার নেই; workflow নিজে তৈরি করবে। HTML, CSS, JavaScript বা ছবি বদলালে APK/IPA build চালানোর দরকার নেই। Native plugin, permission বা app identifier বদলালে নতুন installer লাগবে।

## ঠিকানা

- OTA bundle: `https://nurdevloper.github.io/MaarifulQuran_AutoUpdate/bundle.zip`
- Manifest: `https://nurdevloper.github.io/MaarifulQuran_AutoUpdate/version.json`
- স্বয়ংক্রিয় প্রকাশ: `Publish OTA Update`
- APK/IPA build: `Build Initial APK and IPA`

IPA-তে signing certificate থাকে না। Sideload করার সময় Apple signing-এর মেয়াদ শেষ হলে refresh করতে হতে পারে; এটি ওয়েব OTA update থেকে আলাদা।
